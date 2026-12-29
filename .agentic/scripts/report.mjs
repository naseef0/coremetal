// What a ticket cost, how it went, and what people had to correct. Reads the shared ledger and log, calls no AI and changes nothing.
// node .agentic/scripts/report.mjs <ticket>   one ticket
// node .agentic/scripts/report.mjs lessons    what people sent back or found later, for each agent, with proposed instructions
// node .agentic/scripts/report.mjs models     cost and quality for each agent and model
// Env: GITHUB_REPOSITORY. Only this repository's tickets are read, because the log holds other clients' work too.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { STAGES, quiet, readConfig } from "./lib.mjs";
import { readLedger, readLog, ticketKey } from "./ledger.mjs";
import { loopOf } from "./loop.mjs";

const usd = (n) => `$${n.toFixed(2)}`, sum = (a) => a.reduce((x, y) => x + y, 0), title = (s) => STAGES[s]?.title ?? s;
const time = (m) => m < 90 ? `${Math.round(m)} min` : m < 2880 ? `${(m / 60).toFixed(1)} hours` : `${(m / 1440).toFixed(1)} days`;
/** Which agent's result a person was asked to approve. */
const ASKED_BY = { "requirements-approved": "business-analyst", "technical-plan-approved": "js-developer", "design-approved": ["design-reviewer", "ui-developer"], merge: "qa", "production-ready": "release" };

/** From asking until the approval. That is waiting time: nobody can see how long a person really looked. */
export function waits(events) {
  const ended = events.filter((e) => e.event === "run ended" && e.status !== "error"), found = new Map();
  const given = events.flatMap((e) => [...(e.approvals ?? []), ...(e.event === "approved" ? [e] : [])]).filter((a) => ASKED_BY[a.gate] && Date.parse(a.at));
  for (const a of given) {
    const asked = ended.filter((e) => [ASKED_BY[a.gate]].flat().includes(e.stage) && Date.parse(e.at) <= Date.parse(a.at)).at(-1); if (!asked) continue;
    const key = `${a.gate} ${asked.at}`, minutes = (Date.parse(a.at) - Date.parse(asked.at)) / 60_000;
    // An approval and the merge that follows are one decision, which ends with the later one.
    if (!(found.get(key)?.minutes >= minutes)) found.set(key, { gate: a.gate, minutes });
  }
  return [...found.values()];
}
/** How often work went back inside a loop. The count starts again after a person sends it back. */
export function fixRounds(events) {
  const last = {}; let n = 0;
  for (const e of events.filter((x) => x.event === "run started")) { const loop = loopOf(e.stage); if (!loop) continue; const before = last[loop] ?? 1; if (e.round > before) n += e.round - before; last[loop] = e.round; }
  return n;
}
export function ticketReport({ ledger, events, key }) {
  const runs = (ledger.runs ?? []).filter((r) => r.ticket === key), cost = (r) => r.cost ?? r.reserved, by = {}, ended = events.filter((e) => e.event === "run ended");
  for (const r of runs) { const s = (by[r.stage] ??= { runs: 0, usd: 0, unknown: 0 }); s.runs++; s.usd += cost(r); if (r.unknown || r.cost === undefined) s.unknown++; }
  const cached = sum(ended.map((e) => Number(e.tokens?.cached) || 0)), fresh = sum(ended.map((e) => Number(e.tokens?.new) || 0)), wait = {};
  for (const w of waits(events)) wait[w.gate] = (wait[w.gate] ?? 0) + w.minutes;
  const back = events.filter((e) => e.event === "rejected"), missed = events.filter((e) => e.event === "missed"), people = [...back, ...missed];
  const count = Object.entries(Object.groupBy(people, (e) => e.to)).map(([s, l]) => `${title(s)} ${l.length}`).join(", "), unknown = sum(Object.values(by).map((s) => s.unknown));
  return `## Report for this ticket

| | |
| --- | --- |
| Total cost | ${usd(sum(runs.map(cost)))}${unknown ? `, with ${unknown} run(s) of unknown cost counted at their limit` : ""} |
| Agents' working time | ${time(sum(ended.map((e) => Number(e.minutes) || 0)))} |
| Fix rounds | ${fixRounds(events)} |
| Found by people, not by agents | ${people.length}${people.length ? `: ${back.length} sent back, ${missed.length} recorded with \`/missed\` (${count})` : ""} |
| Waiting for approvals | ${Object.keys(wait).length ? `${time(sum(Object.values(wait)))}: ${Object.entries(wait).map(([g, m]) => `${g} ${time(m)}`).join(", ")}` : "not known"} |
| Input read from the cache | ${cached + fresh ? `${Math.round((100 * cached) / (cached + fresh))}%` : "not known"} |

| Agent | Runs | Cost |
| --- | --- | --- |
${Object.entries(by).sort(([, a], [, b]) => b.usd - a.usd).map(([s, v]) => `| ${title(s)} | ${v.runs} | ${usd(v.usd)} |`).join("\n")}

Waiting is the time from the request to the approval, nights and weekends included. It is not the time people spent looking.`;
}

/** tickets: { id: events }. The proposals are only text. A person changes the instructions, in the master copy. */
export function lessons(tickets, least = 2) {
  const all = Object.entries(tickets).flatMap(([id, events]) => events.filter((e) => ["rejected", "missed"].includes(e.event) && STAGES[e.to]).map((e) => ({ id, to: e.to, kind: e.event, text: String(e.reason ?? e.text ?? "").replace(/\s+/g, " ").trim().slice(0, 400), by: e.by })));
  const groups = Object.entries(Object.groupBy(all, (e) => e.to)).sort(([, a], [, b]) => b.length - a.length);
  return `# Lessons from ${Object.keys(tickets).length} ticket(s)

${groups.length ? "" : "Nobody has sent work back or recorded a missed fault yet.\n"}${groups.map(([s, l]) => `## ${title(s)}: ${l.length}\n${l.map((e) => `- Ticket ${e.id}, ${e.kind === "missed" ? "found later" : "sent back"}: ${e.text}`).join("\n")}\n
${l.length >= least ? `**Proposal, not applied.** Add under Rules in \`.claude/agents/${s}.md\`:\n\n${l.map((e) => `> - People had to correct this before, so check it: ${e.text}`).join("\n")}` : `No proposal yet: it takes ${least} cases.`}`).join("\n\n")}

These are people's own words, put together by a script. Before you use one, make it general and take out the client's details. Change the master copy, run its tests, and then copy it to the projects. Nothing here has changed any instruction.`;
}

/** Whether a cheaper model holds up. Needs the same kind of tickets for each model, or it proves nothing. */
export function modelTable(tickets, enough = 5) {
  const rows = new Map();
  for (const [id, events] of Object.entries(tickets)) for (const e of events) {
    if (e.event !== "run ended" || !STAGES[e.stage]) continue;
    const model = /^[\w.-]{1,60}$/.test(e.model ?? "") ? e.model : "unknown", key = `${e.stage} ${model}`, r = rows.get(key) ?? { stage: e.stage, model, tickets: new Set(), again: new Set(), runs: 0, usd: 0, errors: 0 };
    r.tickets.add(id); r.runs++; r.usd += Number(e.costUsd) || 0; if (e.status === "error") r.errors++; if (e.round > 1) r.again.add(id); rows.set(key, r);
  }
  // A fault belongs to the model that worked last before a person found it.
  for (const events of Object.values(tickets)) events.forEach((e, i) => { if (!["rejected", "missed"].includes(e.event)) return; const run = events.slice(0, i).filter((x) => x.event === "run ended" && x.stage === e.to).at(-1), r = run && rows.get(`${e.to} ${/^[\w.-]{1,60}$/.test(run.model ?? "") ? run.model : "unknown"}`); if (r) r.people = (r.people ?? 0) + 1; });
  const order = Object.keys(STAGES), list = [...rows.values()].sort((a, b) => order.indexOf(a.stage) - order.indexOf(b.stage) || a.model.localeCompare(b.model));
  return `# Agents and models

| Agent | Model | Tickets | Runs | Cost for each ticket | Done in one round | Stopped | Faults found by people | Enough to decide |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
${list.map((r) => `| ${title(r.stage)} | ${r.model} | ${r.tickets.size} | ${r.runs} | ${usd(r.usd / r.tickets.size)} | ${r.tickets.size - r.again.size} of ${r.tickets.size} | ${r.errors} | ${r.people ?? 0} | ${r.tickets.size >= enough ? "yes" : `no, under ${enough} tickets`} |`).join("\n")}

Change one agent at a time, and use the same past tickets for both models. Keep the cheaper one only if one round, stops and faults found by people are no worse. A later round counts for every agent that worked in it.`;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const what = process.argv[2] ?? "", config = readConfig(), repo = process.env.GITHUB_REPOSITORY; let text;
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo ?? "")) throw new Error("Set GITHUB_REPOSITORY, such as our-team/client-site");
  if (/^[1-9]\d{0,9}$/.test(what)) text = ticketReport({ ledger: readLedger(config), events: readLog(config, repo, what)[what], key: ticketKey(repo, what) });
  else if (what === "lessons") text = lessons(readLog(config, repo), config.lessons?.casesForProposal);
  else if (what === "models") text = modelTable(readLog(config, repo), config.lessons?.ticketsToCompare);
  else throw new Error("Use: report.mjs <ticket number>, lessons or models");
  text = quiet(text); console.log(text); if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}
