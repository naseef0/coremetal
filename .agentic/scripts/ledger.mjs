// The shared budget and the log. They live in a small private repository of their own, so all projects share one budget
// and no agent can reach them. Only jobs that run no agent-written code hold its token, AGENTIC_LEDGER_TOKEN.
// ledger.json: every run with its cost, and raised ticket limits. log/<owner>-<repo>/<ticket>/: what happened, one file each.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { redact, secretValues } from "./lib.mjs";

const HOUR = 3_600_000, cents = (n) => Math.round(n * 100) / 100;
export const month = (at) => new Date(at).toISOString().slice(0, 7);
export const ticketKey = (repo, id) => `${repo.toLowerCase()}#${id}`;
/** A run that has not reported its cost counts in full, so the budget can never look emptier than it is. */
const counted = (r) => r.cost ?? r.reserved;
const sum = (rows) => cents(rows.reduce((n, r) => n + counted(r), 0));
export const ticketSpent = (l, key) => sum((l.runs ?? []).filter((r) => r.ticket === key));
export const monthSpent = (l, m) => sum((l.runs ?? []).filter((r) => month(r.at) === m));
export const ticketLimit = (l, key, budget) => l.tickets?.[key]?.limit ?? budget.ticketStopUsd;

/** Sets money aside before a run starts. Returns { problem, kind } or { cap, limitedBy }, and changes the ledger. */
export function reserve(l, { repo, id, stage, round, run, now, budget, runMax, plan = false }) {
  l.runs ??= []; l.tickets ??= {};
  if ((l.monthlyUsd ??= budget.monthlyUsd) !== budget.monthlyUsd) return { kind: "config", problem: `the monthly budget here is $${budget.monthlyUsd}, but the shared ledger says $${l.monthlyUsd}. Every project must use the same amount` };
  const key = ticketKey(repo, id), open = l.runs.find((r) => r.ticket === key && r.cost === undefined && now - Date.parse(r.at) < 3 * HOUR);
  if (l.runs.some((r) => r.run === run)) return { kind: "busy", problem: "this run was started before. Use Run workflow, not Re-run jobs" };
  if (open) return { kind: "busy", problem: `the ${open.stage} is still working on this ticket. Only one agent at a time may. If that run is gone, wait until 3 hours after it started` };
  const spent = ticketSpent(l, key), limit = ticketLimit(l, key, budget), used = monthSpent(l, month(now));
  const room = { run: runMax + budget.marginUsd, ticket: limit - spent, month: budget.monthlyUsd - used };
  const limitedBy = Object.entries(room).sort(([, a], [, b]) => a - b)[0][0], amount = cents(room[limitedBy]), cap = cents(amount - budget.marginUsd);
  if (cap < budget.minRunUsd) {
    if (limitedBy === "month") return { kind: "month", problem: `the monthly budget for all projects is used up: $${used.toFixed(2)} of $${budget.monthlyUsd} is spent or set aside. No agent can start until next month, or until the budget is raised` };
    l.tickets[key] = { ...l.tickets[key], stopped: { stage, round } };
    return { kind: "ticket", problem: `this ticket has used $${spent.toFixed(2)} of its $${limit} limit, which is not enough for another run` };
  }
  l.runs.push({ run, ticket: key, stage, ...(plan ? { plan } : {}), round, at: new Date(now).toISOString(), reserved: amount });
  return { cap, limitedBy };
}

/** Records what a run cost. cost: null if nobody knows, which counts the whole amount that was set aside. */
export function settle(l, { run, repo, id, cost, stopped = false, unfinished = false, budget }) {
  const r = l.runs?.find((x) => x.run === run), key = ticketKey(repo, id);
  if (!r || r.ticket !== key) throw new Error("this run is not in the ledger");
  const others = cents(ticketSpent(l, key) - counted(r)), known = Number.isFinite(cost) && cost >= 0;
  const first = r.cost === undefined;
  if (first) { r.cost = known ? cents(cost) : r.reserved; if (!known) r.unknown = true; if (unfinished) r.unfinished = true; }
  const m = month(r.at), spent = ticketSpent(l, key), limit = ticketLimit(l, key, budget);
  if (stopped) { l.tickets ??= {}; l.tickets[key] = { ...l.tickets[key], stopped: { stage: r.stage, round: r.round } }; }
  // Only money that is really spent counts for the alert, and each month gives it once.
  const real = cents(l.runs.filter((x) => month(x.at) === m && x.cost !== undefined).reduce((n, x) => n + x.cost, 0));
  const alert = real >= (budget.monthlyUsd * budget.monthlyAlertPercent) / 100 && !l.alerts?.[m];
  if (alert) (l.alerts ??= {})[m] = true;
  return { spent, limit, month: real, unknown: Boolean(r.unknown), warn: first && others < budget.ticketWarnUsd && spent >= budget.ticketWarnUsd, alert };
}

/** Lets a stopped ticket go on. Returns { problem } or { stage, round }. */
export function resume(l, { repo, id, limit, reason, by, now, budget }) {
  const key = ticketKey(repo, id), t = l.tickets?.[key], spent = ticketSpent(l, key), least = spent + budget.minRunUsd + budget.marginUsd;
  if (!t?.stopped) return { problem: "this ticket is not stopped for its budget" };
  if (!(limit >= least) || limit <= ticketLimit(l, key, budget)) return { problem: `the new limit must be above $${ticketLimit(l, key, budget)} and at least $${Math.ceil(least)}, because $${spent.toFixed(2)} is already used` };
  if (limit > budget.monthlyUsd) return { problem: `the new limit cannot be above the monthly budget of $${budget.monthlyUsd}` };
  const { stage, round } = t.stopped;
  l.tickets[key] = { ...(t.loops ? { loops: t.loops } : {}), limit, raised: [...(t.raised ?? []), { limit, reason, by, at: new Date(now).toISOString() }] };
  return { stage, round };
}

const call = (args, input) => execFileSync("gh", args, { encoding: "utf8", input, maxBuffer: 64 * 1024 * 1024, stdio: ["pipe", "pipe", "pipe"], env: { ...process.env, GH_TOKEN: process.env.AGENTIC_LEDGER_TOKEN } });
const pause = (i) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100 + Math.random() * 400 * (i + 1));
/** Changes one file so that two runs can never overwrite each other: GitHub refuses the save if the file changed since it was read. */
function update(config, file, message, change) {
  if (!process.env.AGENTIC_LEDGER_TOKEN) throw new Error("the secret AGENTIC_LEDGER_TOKEN is not set");
  const url = `repos/${config.budget.ledgerRepo}/contents/${file}`;
  for (let i = 0; i < 12; i++) {
    let now = null;
    try { now = JSON.parse(call(["api", url])); } catch { throw new Error(`${file} in ${config.budget.ledgerRepo} could not be read`); }
    if (now.encoding !== "base64") throw new Error(`${file} in ${config.budget.ledgerRepo} is too large`);
    const before = Buffer.from(now.content, "base64").toString("utf8"), { text, result } = change(before);
    if (text === before) return result;
    try { call(["api", "-X", "PUT", url, "--input", "-"], JSON.stringify({ message, content: Buffer.from(text).toString("base64"), sha: now.sha })); return result; } catch (e) {
      if (!/HTTP (409|422)/.test(String(e.stderr))) throw new Error(`${file} in ${config.budget.ledgerRepo} could not be saved`);
      pause(i);
    }
  }
  throw new Error(`${file} in ${config.budget.ledgerRepo} is changed by too many runs at once`);
}
export const withLedger = (config, message, change) => update(config, "ledger.json", message, (before) => {
  const l = JSON.parse(before), result = change(l);
  return { text: `${JSON.stringify(l, null, 1)}\n`, result };
});
export function readLedger(config) {
  try { return JSON.parse(Buffer.from(JSON.parse(call(["api", `repos/${config.budget.ledgerRepo}/contents/ledger.json`])).content, "base64").toString("utf8")); } catch { throw new Error(`ledger.json in ${config.budget.ledgerRepo} could not be read`); }
}
/** Every event of one repository, oldest first, as { ticket: events }. Only one ticket with id. One request for each ticket, however many events it has. */
export function readLog(config, repo, id) {
  const [owner, name] = config.budget.ledgerRepo.split("/"), folder = `log/${repo.toLowerCase().replace("/", "-")}`;
  const tree = (p, more) => { let r; try { r = JSON.parse(call(["api", "graphql", "-f", `query=query($o:String!,$r:String!,$e:String!){repository(owner:$o,name:$r){object(expression:$e){...on Tree{entries{name ${more}}}}}}`, "-f", `o=${owner}`, "-f", `r=${name}`, "-f", `e=HEAD:${p}`])); } catch { throw new Error(`the log in ${config.budget.ledgerRepo} could not be read`); } return r.data.repository.object?.entries ?? []; };
  const ids = id ? [String(id)] : tree(folder, "").map((e) => e.name).filter((n) => /^[1-9]\d*$/.test(n));
  return Object.fromEntries(ids.map((n) => [n, tree(`${folder}/${n}`, "object{...on Blob{text}}").sort((a, b) => (a.name < b.name ? -1 : 1)).flatMap((e) => { try { return [JSON.parse(e.object.text)]; } catch { return []; } })]));
}
/** Adds one event to the ticket's log. Text is shortened, and anything that looks like a key is hidden. */
export function log(config, id, event) {
  const repo = process.env.GITHUB_REPOSITORY, clean = (v) => typeof v === "string" ? redact(v, secretValues(process.env.AGENTIC_TEST_ENV)).slice(0, 2000) : Array.isArray(v) ? v.slice(0, 500).map(clean) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)])) : v;
  const line = JSON.stringify(clean({ at: new Date().toISOString(), ...event, ...(process.env.GITHUB_RUN_ID ? { url: `https://github.com/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}` } : {}) }));
  // One new file for each event, saved without reading: nothing is overwritten, and a long ticket never gets too large to save.
  const file = `log/${repo.toLowerCase().replace("/", "-")}/${id}/${new Date().toISOString().replace(/[:.]/g, "-")}-${randomBytes(3).toString("hex")}.json`;
  if (!process.env.AGENTIC_LEDGER_TOKEN) throw new Error("the secret AGENTIC_LEDGER_TOKEN is not set");
  for (let i = 0; ; i++) try { call(["api", "-X", "PUT", `repos/${config.budget.ledgerRepo}/contents/${file}`, "--input", "-"], JSON.stringify({ message: `${repo}#${id}: ${event.event}`, content: Buffer.from(`${line}\n`).toString("base64") })); return; } catch (e) {
    // GitHub refuses a save while another run saves to the same repository.
    if (i >= 11 || !/HTTP 409/.test(String(e.stderr))) throw new Error(`the log in ${config.budget.ledgerRepo} could not be saved`);
    pause(i);
  }
}
/** The attempt is the one that passed the budget check, also when only the last job is run again. */
export const runId = () => `${process.env.GITHUB_REPOSITORY}/${process.env.GITHUB_RUN_ID}/${process.env.GATE_ATTEMPT || process.env.GITHUB_RUN_ATTEMPT || 1}`.toLowerCase();

/** Records the end of a run and returns the lines for the ticket. AGENT: the job's result. STARTED: "true" if Claude was started, "no" if the job ended before that, empty if the machine was lost. */
export function closeRun(config, id, result, more = {}) {
  const { AGENT, STARTED, LIMITED_BY } = process.env, never = AGENT === "skipped" || (AGENT === "failure" && STARTED === "no");
  const stopped = result.status === "error" && result.cause === "budget" && LIMITED_BY === "ticket";
  let book;
  const t = withLedger(config, `${process.env.GITHUB_REPOSITORY}#${id}: cost`, (l) => settle((book = l), { run: runId(), repo: process.env.GITHUB_REPOSITORY, id, cost: never ? 0 : result.costUsd, stopped, unfinished: result.status === "error", budget: config.budget }));
  log(config, id, { event: "run ended", stage: process.env.STAGE, round: Number(process.env.ROUND || 1), status: result.status, cause: result.cause, costUsd: never ? 0 : result.costUsd, costUnknown: t.unknown || undefined, minutes: result.minutes, turns: result.turns, model: result.model, tokens: result.tokens, steps: result.steps, ...more });
  const lead = config.approvers.techLead.map((u) => `@${u}`).join(" "), lines = [`This ticket so far: $${t.spent.toFixed(2)} of $${t.limit}.${t.unknown ? " The cost of this run is not known, so the whole amount set aside for it is counted." : ""}`];
  if (t.warn) lines.push(`${lead} **budget warning:** this ticket has passed $${config.budget.ticketWarnUsd}. It stops at $${t.limit}.`);
  if (t.alert) lines.push(`${lead} **monthly budget alert:** all projects together have used $${t.month.toFixed(2)} of $${config.budget.monthlyUsd} this month. No new agent starts at 100%.`);
  return { lines, stopped, book, ...t };
}
export const RESUME_HELP = (config) => `The work so far is saved on the ticket's branch. To go on, someone on the techLead list (${config.approvers.techLead.join(", ")}) comments:\n\n\`/resume 50: why this ticket needs more\`\n\nThe number is the ticket's new limit in dollars.`;
