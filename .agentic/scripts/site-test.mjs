// The site test: started by a person, for a ticket, the whole site, or a website on the list. It stands beside the ticket route: it changes no code and gives no approval.
// node .agentic/scripts/site-test.mjs gate | collect | finish
// gate: may it start, and is there money. collect: keeps only the report, without keys. finish: books the cost, and posts only what the person ticked.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FAST_LABEL, GATES, RUN_DIR, STAGES, STOP_LABEL, api, apiAll, comment, envValues, appPath, gh, git, isApprover, output, quiet, readConfig, readRun, redact, runLimit, saveRun, secretValues, stopText, ticketId, validateConfig } from "./lib.mjs";
import { closeRun, log, reserve, runId, settle, withLedger } from "./ledger.mjs";

export const STAGE = "site-test", OUT = path.join(RUN_DIR, "site-test-out"), MAX_ISSUES = 20;
/** Labels that start an agent, approve something or stop the work. This test may never add them. */
export const POWER_LABELS = [...Object.values(STAGES).map((s) => s.start).filter(Boolean), ...Object.keys(GATES), FAST_LABEL, STOP_LABEL];

/** What to test: a ticket number, "full", or a web address. */
export function target(what) {
  const text = String(what ?? "").trim();
  if (/^[1-9]\d{0,9}$/.test(text)) return { kind: "ticket", id: ticketId(text) };
  if (/^full$/i.test(text)) return { kind: "full" };
  let u; try { u = new URL(text); } catch { throw new Error('give a ticket number, "full", or an address that starts with https://'); }
  if (u.protocol !== "https:" || u.username || u.password || u.port) throw new Error("the address must start with https://, without a login or a port");
  if (/[^\w\-.~/?=&%:]/.test(u.href)) throw new Error("the address has characters that are not allowed");
  return { kind: "address", url: u.href, host: u.hostname };
}
/** The order for the agent. Built only from checked values, so nothing in it comes from a ticket or a page. */
export function orders(t, { forms = false, password = false } = {}) {
  if (t.kind === "ticket") return `Test ticket ${t.id}, on this machine. Read specs/${t.id}.md.`;
  if (t.kind === "full") return "Test the whole site, on this machine.";
  return `Test the website ${t.url} . ${forms ? "A person confirmed that this is a test site, and that its forms may be sent, with made-up data." : "Only look: send no form."}${password ? " Its password is in the environment variable SITE_PASSWORD, for that site's own password page only. Never write it anywhere." : ""}`;
}
/** A listed website is only for loading files, unless "test": true. Only the one with "password": true gets the test site's password. */
export const listed = (config, host) => (config.network?.[STAGE] ?? []).find((n) => n.host === host);
export const mayTest = (config, host) => listed(config, host)?.test === true;
export const getsPassword = (config, host) => mayTest(config, host) && listed(config, host).password === true;
/** Reasons not to start. */
export function startProblems({ t, config, actor, forms, wantsComment, label, labels }) {
  const problems = validateConfig(config);
  if (!Object.keys(config.approvers ?? {}).some((role) => isApprover(config, role, actor))) problems.push(`${actor} is not on any list of approvers in .agentic/config.json`);
  if (t.kind === "address" && !mayTest(config, t.host)) problems.push(`${t.host} is not on the list of sites to test. Add it with "test": true, and every other host that its pages load files from without it, under network, "${STAGE}" in .agentic/config.json`);
  if ((config.network?.[STAGE] ?? []).filter((n) => n.password === true).length > 1) problems.push('only one website may have "password": true, because there is one password');
  const bare = (h) => h.replace(/^www\./, ""), live = (() => { try { return bare(new URL(config.site.url).hostname); } catch { return ""; } })();
  if (forms && t.kind !== "address") problems.push("sending forms can only be ticked for a web address. On this machine, forms are always answered by the test itself");
  if (forms && t.kind === "address" && bare(t.host) === live) problems.push(`${t.host} is the live site, so its forms may not be sent`);
  if ((wantsComment || label) && t.kind !== "ticket") problems.push("a comment or a label needs a ticket number");
  if (label && POWER_LABELS.includes(label)) problems.push(`the label "${label}" starts agents, approves or stops work, so a person must add it by hand`);
  else if (label && !labels.includes(label)) problems.push(`the label "${label}" does not exist in this repository`);
  return problems;
}
/** A bug or question file, as the agent wrote it. Null if it does not follow the form. */
export function readIssue(name, text, hidden = []) {
  const m = /^(BUG|Q)-\d{1,3}\.md$/.test(name) && text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]+)$/); if (!m) return null;
  const field = (k) => m[1].match(new RegExp(`^${k}:[ \\t]*(.*)$`, "m"))?.[1].trim().replace(/^(["'])(.*)\1$/, "$2") ?? "";
  // GitHub shows a title as plain text, so it is only cleaned of keys here, and made harmless where it goes into a comment.
  const title = redact(field("title").replace(/[\x00-\x1f]/g, " "), hidden).slice(0, 200).trim(); if (!title) return null;
  return { name, title, severity: /^(critical|serious|minor)$/.test(field("severity")) ? field("severity") : "", body: quiet(m[2].trim(), hidden).slice(0, 50000) };
}
const plain = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Splits the findings in new ones and ones that GitHub already has under the same title. */
export function sortIssues(found, existing) {
  const known = new Map(existing.map((i) => [plain(i.title), i])), fresh = [], old = [];
  for (const f of found) { const same = known.get(plain(f.title)); if (same) old.push({ ...f, url: same.html_url }); else { fresh.push(f); known.set(plain(f.title), { html_url: "" }); } }
  return { fresh, old };
}
const yes = (v) => v === "true", budgetId = () => `site-test-${process.env.GITHUB_RUN_ID}`;
const summary = (text) => { if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`); else console.log(text); };

function gate() {
  const config = readConfig(), problems = [], label = (process.env.LABEL ?? "").trim();
  const stop = () => { summary(`**The site test did not start**\n\n${problems.map((p) => `- ${quiet(p)}`).join("\n")}`); output({ proceed: false }); process.exitCode = 1; };
  let t; try { t = target(process.env.WHAT); } catch (e) { problems.push(e.message); return stop(); }
  problems.push(...startProblems({ t, config, actor: process.env.ACTOR, forms: yes(process.env.FORMS), wantsComment: yes(process.env.COMMENT), label, labels: label ? apiAll("labels?per_page=100").map((l) => l.name) : [] }));
  let sha = git("rev-parse", `origin/${process.env.DEFAULT_BRANCH}`).trim();
  if (t.kind === "ticket") {
    if (api(`issues/${t.id}`).pull_request) problems.push("give the ticket number, not the pull request number");
    const branch = `agent/${t.id}`, has = (ref) => { try { git("cat-file", "-e", `${ref}:specs/${t.id}.md`); return true; } catch { return false; } };
    if (has(sha)) { /* merged, so the default branch has it */ }
    else if (git("ls-remote", "--heads", "origin", branch).trim()) { git("fetch", "origin", `+refs/heads/${branch}:refs/remotes/origin/${branch}`); sha = git("rev-parse", `origin/${branch}`).trim(); if (!has(sha)) problems.push(`specs/${t.id}.md does not exist yet, so there is nothing to test against`); }
    else problems.push(`specs/${t.id}.md does not exist yet, so there is nothing to test against`);
  }
  if (problems.length) return stop();
  // Its own entry in the shared budget: it counts for the month, but uses up no ticket's limit.
  const repo = process.env.GITHUB_REPOSITORY, id = budgetId(), run = runId();
  let b; try {
    b = withLedger(config, `${repo}: site test`, (l) => reserve(l, { repo, id, stage: STAGE, round: 1, run, now: Date.now(), budget: config.budget, runMax: runLimit(config, STAGE) }));
    if (!b.problem) try { log(config, id, { event: "run started", stage: STAGE, by: process.env.ACTOR, what: t.id ?? t.url ?? "full", commit: sha, maxUsd: b.cap }); } catch (e) { withLedger(config, `${repo}: site test`, (l) => settle(l, { run, repo, id, cost: 0, budget: config.budget })); throw e; }
  } catch (e) { b = { problem: `the shared budget could not be checked: ${e.message}` }; }
  if (b.problem) { problems.push(b.problem); return stop(); }
  output({ proceed: true, sha, app_dir: config.appDir, timeout: STAGES[STAGE].minutes, max_usd: b.cap, limited_by: b.limitedBy, attempt: process.env.GITHUB_RUN_ATTEMPT || 1 });
}

/** The keys that may not leave the agent's job: the test site's password and the project's own settings. */
const keys = (config) => [process.env.SITE_TEST_PASSWORD, ...[".env", ".env.local"].flatMap((f) => { try { return envValues(fs.readFileSync(appPath(config, f), "utf8")); } catch { return []; } })].filter(Boolean);
function collect() {
  const from = path.join(RUN_DIR, "site-test"), hidden = keys(readConfig()); let pictures = 0;
  fs.rmSync(OUT, { recursive: true, force: true });
  const files = (dir) => { try { return fs.lstatSync(path.join(from, dir)).isDirectory() ? fs.readdirSync(path.join(from, dir)).sort() : []; } catch { return []; } };
  const real = (dir) => { try { return fs.lstatSync(RUN_DIR).isDirectory() && fs.lstatSync(from).isDirectory() && (!dir || fs.lstatSync(path.join(from, dir)).isDirectory()); } catch { return false; } };
  // Only what the form allows. A link that an agent left could lead to a private file, so it is never followed.
  const report = real("") ? readRun("report.md", from) : ""; if (report) saveRun("report.md", redact(report, hidden), OUT);
  if (real("issues")) for (const f of files("issues").filter((f) => /^(BUG|Q)-\d{1,3}\.md$/.test(f))) { const text = readRun(f, path.join(from, "issues")); if (text) saveRun(f, redact(text, hidden), path.join(OUT, "issues")); }
  if (real("pictures")) for (const f of files("pictures").filter((f) => /^[\w-]{1,80}\.(png|jpe?g)$/.test(f)).slice(0, 100)) {
    const file = path.join(from, "pictures", f), s = fs.lstatSync(file); if (!s.isFile() || s.size > 5e6) continue;
    fs.mkdirSync(path.join(OUT, "pictures"), { recursive: true }); fs.copyFileSync(file, path.join(OUT, "pictures", f)); pictures++;
  }
  const result = readRun("result.json"); if (result) saveRun("result.json", redact(result, hidden), OUT);
  console.log(`Kept ${report ? "the report" : "no report"} and ${pictures} pictures.`);
}

function finish() {
  const config = readConfig(), t = target(process.env.WHAT), hidden = [process.env.SITE_TEST_PASSWORD, ...secretValues(process.env.AGENTIC_TEST_ENV)].filter(Boolean);
  let result; try { result = JSON.parse(readRun("result.json", OUT)); } catch { result = { status: "error", summary: "The agent stopped before it finished." }; }
  if (process.env.AGENT !== "success" && result.status !== "error") result = { ...result, status: "error" };
  const lines = [], bad = []; let closed;
  // First, so that no later mistake leaves the money set aside.
  try { closed = closeRun(config, budgetId(), result); } catch (e) { bad.push(`The cost could not be booked: ${e.message}`); }
  const report = readRun("report.md", OUT), dir = path.join(OUT, "issues"), done = result.status !== "error" && Boolean(report);
  const found = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).sort((a, b) => a.localeCompare(b, "en", { numeric: true })).map((f) => readIssue(f, readRun(f, dir), hidden)).filter(Boolean);
  const run = `${process.env.GITHUB_SERVER_URL ?? "https://github.com"}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`, what = t.kind === "ticket" ? `ticket ${t.id}` : t.kind === "full" ? "the whole site" : t.host;
  lines.push(`**Site test of ${what}: ${done ? result.status : "not finished"}**`);
  if (!done) lines.push(result.status === "error" ? stopText(result.cause, result.until) : "The agent wrote no report, so its answer does not count.");
  if (yes(process.env.ISSUES) && done && found.length) try {
    const { fresh, old } = sortIssues(found, apiAll("issues?state=all&per_page=100").filter((i) => !i.pull_request));
    for (const f of fresh.slice(0, MAX_ISSUES)) {
      saveRun("issue.md", `${f.body}\n\n---\nFound by the site test of ${what}${f.severity ? `. Severity: ${f.severity}` : ""}. The report and pictures are in [this run](${run}). No label was added, so no agent has started.`);
      f.url = gh("issue", "create", "--title", f.title, "--body-file", path.join(RUN_DIR, "issue.md")).trim();
    }
    for (const f of old) f.url ||= "";
    if (fresh.length > MAX_ISSUES) bad.push(`Only the first ${MAX_ISSUES} of ${fresh.length} new issues were created. The others are in the report`);
    for (const f of found) { const p = [...fresh, ...old].find((x) => x.name === f.name); f.url = p?.url; f.known = old.includes(p); }
  } catch (e) { bad.push(`Not every issue could be created: ${String(e.message).split("\n")[0]}`); }
  if (found.length) lines.push(found.map((f) => `- ${f.severity ? `${f.severity}: ` : ""}${quiet(f.title, hidden)}${f.url ? ` (${f.known ? "already there: " : ""}${f.url})` : ""}`).join("\n")); else if (done) lines.push("No bugs or questions.");
  if (closed) lines.push([`This test cost ${closed.unknown ? "an unknown amount, so all the money set aside is counted" : `$${closed.spent.toFixed(2)}`}. It counts for the month, not for a ticket.`, ...closed.lines.slice(1).filter((l) => /monthly budget alert/.test(l))].join("\n\n"));
  lines.push(`The report and pictures: ${run}. This is advice, not an approval.`);
  if (t.kind === "ticket" && yes(process.env.COMMENT)) try { comment(t.id, lines.join("\n\n")); } catch { bad.push("The comment could not be added"); }
  if (t.kind === "ticket" && process.env.LABEL?.trim() && done) { const label = process.env.LABEL.trim(); try { if (POWER_LABELS.includes(label)) throw new Error(); gh("issue", "edit", t.id, "--add-label", label); } catch { bad.push("The label could not be added"); } }
  summary([...lines, ...bad.map((b) => `**Problem:** ${quiet(b, hidden)}`), report ? `\n---\n\n${quiet(report, hidden).slice(0, 900_000)}` : ""].join("\n\n"));
  if (bad.length || !done) process.exitCode = 1;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const job = { gate, collect, finish }[process.argv[2]];
  if (!job) throw new Error("Use: site-test.mjs gate, collect or finish");
  job();
}
