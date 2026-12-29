// What goes back to which agent, how often, and what a person must decide first. Pure rules, except for approvalBlockers.
import { createHash } from "node:crypto";
import { FAST_LABEL, PLAN_LABEL, STAGES, approvedSpec, draftProblems, field, git, isApprover, labelledBy, skipsDesign, specFingerprint, changesModel, lookOnly, wantsAnalytics, wantsSeo, parseSpec, parseRejection, qaProblems, section, specProblems, table, tableRows } from "./lib.mjs";

/** The agents that change the product, in the order they work. */
export const BUILDERS = ["ui-developer", "js-developer", "seo"];
/** Fix rounds are counted for each loop: one before the design is approved, one after. */
export const loopOf = (stage) => ["ui-developer", "design-reviewer"].includes(stage) ? "design" : ["js-developer", "seo", "code-reviewer", "qa"].includes(stage) ? "code" : null;
/** The first attempt, and then the fix rounds. */
export const maxRounds = (config) => 1 + config.limits.fixRounds;

/** Questions for the client without an answer. Only "Launch only" lets work start; anything else, or a list nobody can read, does not. */
export function openQuestions(text) {
  if (!text?.trim()) return { start: [], launch: [] };
  const { names, rows: raw } = table(text), rows = tableRows(text);
  // A row with a cell too many or too few would put the wrong text under Answer.
  if (!rows.length || raw.some((r) => r.length !== names.length) || !["blocks", "answer"].every((n) => names.filter((x) => x === n).length === 1)) return { start: ["the list of client questions cannot be read: each row needs one cell for every column, with one Blocks and one Answer column"], launch: [] };
  const open = rows.filter((r) => /^(|-|\?|none|tbc|tbd|n\/a|open|pending|start|launch only)$/i.test(r.answer)), show = (r) => [r.where, r["what we need"] || r["what we found"]].filter(Boolean).join(": ").slice(0, 300) || "a question without text";
  return { start: open.filter((r) => !/^launch only$/i.test(r.blocks)).map(show), launch: open.filter((r) => /^launch only$/i.test(r.blocks)).map(show) };
}
const show = (ref, file) => { try { return git("show", `${ref}:${file}`); } catch { return null; } };
/** Why the requirements cannot be approved yet, read from the branch. The same answer before the approval is asked for and before any later agent starts. */
export function approvalBlockers(ref, id) {
  const spec = show(ref, `specs/${id}.md`);
  if (spec === null) return { spec, problems: [`specs/${id}.md is not on agent/${id}`], questions: [], launch: [] };
  const { start, launch } = openQuestions(show(ref, `specs/${id}/client-questions.md`));
  try {
    const raw = git("ls-tree", "--name-only", "-z", ref, "--", `specs/${id}/source/raw/`).split("\0").filter((f) => f.endsWith(".csv"));
    return { spec, questions: start, launch, problems: [...draftProblems(raw.map((f) => ({ name: f.split("/").at(-1), csv: git("show", `${ref}:${f}`) }))), ...specProblems(spec).map((p) => `requirements: ${p}`)] };
  } catch (error) { return { spec, questions: start, launch, problems: [`the requirements could not be checked: ${error.message.split("\n")[0].slice(0, 200)}`] }; }
}

/** Why the tech lead must approve the technical plan before code is written. Empty: the plan is only recorded. */
export function planReasons(md, config, plan = "") {
  const c = config.technicalPlan, { ids, pages } = parseSpec(md), reasons = [];
  if (pages.length >= c.pages) reasons.push(`${pages.length} pages`);
  if (ids.length >= c.criteria) reasons.push(`${ids.length} acceptance criteria`);
  for (const t of c.types) if (field(md, "Type").includes(t)) reasons.push(`it is a ${t}`);
  for (const s of c.shopLevels) if (field(md, "Shop level").includes(s)) reasons.push(`shop level ${s}`);
  // What is out of scope does not make a ticket risky.
  const text = md.replace(section(md, "Out of scope") || "\0", "");
  for (const w of c.riskWords) if (new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}s?(?![\\p{L}\\p{N}])`, "iu").test(text)) reasons.push(`it mentions "${w}"`);
  if (field(plan, "Size").some((v) => v !== "small")) reasons.push("the JS Developer calls it large");
  if (field(plan, "Risk").some((v) => v !== "low")) reasons.push("the JS Developer calls it risky");
  return reasons;
}
/** Why a ticket is not small and low-risk enough to skip the design steps. Fixed rules, so neither an agent nor the person who confirms can stretch them. */
export function fastLaneProblems(md, config) {
  const f = config.fastLane, { ids, pages } = parseSpec(md), one = (k) => { const v = field(md, k); return v.length === 1 ? v[0] : ""; }, p = [];
  if (!f?.enabled) return ["the fast lane is off in .agentic/config.json"];
  if (!f.types.includes(one("Type"))) p.push(`only for: ${f.types.join(", ")}`);
  if (one("Design change") !== "no" && !lookOnly(md)) p.push('it needs "- Design change: no", or a design change with "- Behaviour change: no" and no tracking');
  // The level describes the site, not the change. A catalogue without a cart takes no money.
  if (!["none", "catalogue"].includes(one("Shop level"))) p.push("the site has a full shop, or its shop level is unclear");
  if (pages.length > f.pages) p.push(`${pages.length} pages, and at most ${f.pages} are allowed`);
  if (ids.length > f.criteria) p.push(`${ids.length} acceptance criteria, and at most ${f.criteria} are allowed`);
  if (changesModel(md)) p.push("it changes what editors can edit in Sanity");
  return [...p, ...planReasons(md, config)];
}
const isBug = (md) => { const t = field(md, "Type"); return t.length > 0 && t.every((v) => v === "bug"); };
/** Why a ticket cannot take the short route: one agent fixes it, then QA tests it. The same answer from the requirements alone, for every script that asks. */
export function shortProblems(md, config) {
  if (!isBug(md)) return fastLaneProblems(md, config);
  return [...(skipsDesign(md) || lookOnly(md) ? [] : ["it may change both the look and how something works"]), ...(changesModel(md) ? ["it changes what editors can edit in Sanity"] : []), ...planReasons(md, config)];
}
/**
 * Which agents a ticket needs.
 * noDesign: the JS Developer builds it, without the design steps. onlyDesign: the UI Developer alone builds it.
 * short: no Design Reviewer and no Code Reviewer. seo: the SEO agent runs. A large or risky bug keeps the Code Reviewer.
 * The size must be confirmed by someone on the list, for exactly these requirements, and before they were approved. So a ticket whose design work has begun cannot leave the normal route.
 * events and comments are functions, because most tickets never need them.
 */
export function routeOf(ref, id, config, { labels, events, comments }) {
  const spec = show(ref, `specs/${id}.md`);
  const full = { noDesign: false, onlyDesign: false, short: false, seo: true, refused: [] };
  if (spec === null) return full;
  if (isBug(spec)) {
    const short = !shortProblems(spec, config).length, noDesign = skipsDesign(spec), onlyDesign = short && !noDesign;
    return { noDesign, onlyDesign, short, seo: noDesign || onlyDesign ? wantsSeo(spec) : true, refused: [] };
  }
  if (!labels.includes(FAST_LABEL)) return full;
  const all = events(), by = labelledBy(FAST_LABEL, labels, all), approved = labelledBy("requirements-approved", labels, all), role = config.fastLane?.confirmedBy, refused = fastLaneProblems(spec, config);
  if (!by || !isApprover(config, role, by.user)) refused.push(`"${FAST_LABEL}" was not added by someone on the ${role} list`);
  else if (approvedSpec(comments(), by.at) !== specFingerprint(ref, id)) refused.push(`"${FAST_LABEL}" was added for another version of the requirements`);
  else if (!approved || Date.parse(by.at) > Date.parse(approved.at)) refused.push(`"${FAST_LABEL}" must be added before "requirements-approved"`);
  if (refused.length) return { ...full, refused };
  return { noDesign: !lookOnly(spec), onlyDesign: lookOnly(spec), short: true, seo: wantsSeo(spec), fast: { gate: FAST_LABEL, by: by.user, at: by.at, role }, refused };
}
/** What the person chose under "AI model" in the ticket form. Two answers, or anything else, count as no choice. */
export function modelChoice(body) {
  const found = [...String(body ?? "").replace(/\r/g, "").matchAll(/^### AI model[ \t]*\n+([^\n]*)/gm)].map((m) => m[1].trim());
  return found.length === 1 && ["Best quality", "Lower cost"].includes(found[0]) ? found[0] : "Automatic";
}
/** The builder finished once already on these requirements, so its work came back. */
export function builtBefore(stage, comments) {
  const own = comments.filter((c) => c.user?.login === "github-actions[bot]").map((c) => c.body.match(/^\*\*([\w &]+): (done|passed|failed|blocked|error)\*\*$/m)).filter(Boolean);
  return own.slice(own.findLastIndex((m) => m[1] === STAGES["business-analyst"].title) + 1).some((m) => m[1] === STAGES[stage].title && m[2] !== "error");
}
/** The model for the agent that builds. Empty: the one in the settings. Sonnet is only for small tickets, and only for the first try. */
export function builderModel(stage, choice, { short, onlyDesign }, again) {
  if (!["ui-developer", "js-developer"].includes(stage)) return "";
  if (choice === "Best quality") return "opus";
  if (!short || (choice === "Automatic" && !onlyDesign)) return "";
  return again ? "opus" : "sonnet";
}
export const planVersion = (plan) => createHash("sha256").update(plan).digest("hex");
export function planProblems(plan) {
  if (!plan?.trim()) return ["the technical plan is missing"];
  return [...["Approach", "Files", "Risks", "Tests"].filter((h) => !section(plan, h)).map((h) => `section "${h}" is missing or empty`), ...["Size", "Risk"].filter((k) => field(plan, k).length !== 1).map((k) => `it needs one "- ${k}:" line`)];
}

const hash = (t) => createHash("sha256").update(t).digest("hex").slice(0, 16);
const place = (t) => (t ?? "").toLowerCase().replace(/`/g, "").replace(/:\d+(?:[-:]\d+)*/g, "").split(",")[0].replace(/\s+/g, " ").trim();
/** Who caused it, as the reviewer wrote it. Without a clear answer it is the JS Developer. */
const cause = (r) => { const s = parseRejection(`${r["caused by"] ?? ""}: long enough`)?.stage; return s === "business-analyst" || BUILDERS.includes(s) ? s : "js-developer"; };
const words = (r) => Object.entries(r).filter(([k, v]) => v && !["level", "caused by"].includes(k)).map(([, v]) => v).join(" | ").slice(0, 600);
const rowsAs = (report, heading, source, level) => tableRows(section(report, heading)).filter((r) => (r.level ?? "").toLowerCase() === level).map((r) => ({ source, by: cause(r), key: hash(`${source}|${place(r.where ?? r["where and size"])}`), text: words(r) }));
/** Faults that must be fixed, or small ones with level "should fix". Each has a key that stays the same while the same place still has a fault. */
export const reviewFaults = (report, level = "must fix") => rowsAs(report, "Findings", "code-reviewer", level);
/** Before the design is approved, only the UI Developer builds, so its loop has no other agent to send a fault to. */
export const designFaultsOf = (report, source, level = "must fix") => rowsAs(report, "Design", source, level).map((f) => source === "design-reviewer" && f.by !== "business-analyst" ? { ...f, by: "ui-developer" } : f);
export function qaFaults(spec, report, code = "") {
  const ids = parseSpec(spec).ids, rows = tableRows(section(report, "Results") ?? report), data = tableRows(section(report, "Same cause, other data"));
  const bug = field(spec, "Type").includes("bug") ? ["Reported", "Missing", "Damaged", "Out of date"].flatMap((kind) => { const p = qaProblems(spec, report, code).find((x) => x.startsWith(`"${kind}" data is FAIL`)); return p ? [{ source: "qa", by: "js-developer", key: hash(`qa|${kind}`), text: `${p} | ${words(data.find((r) => r.data === kind) ?? {})}` }] : []; }) : [];
  return [...rows.filter((r) => ids.includes(r.criterion) && !/^pass$/i.test(r.result ?? "")).map((r) => ({ source: "qa", by: cause(r), key: hash(`qa|${r.criterion}`), text: words(r) })), ...bug, ...designFaultsOf(report, "qa")];
}
export const checkFaults = (stage, names) => (names.length ? names : ["The quality checks failed"]).map((n) => ({ source: "checks", by: stage, key: hash(`checks|${n}`), text: String(n).slice(0, 4000) }));

/** Faults go to agents that work on this ticket. A small one has one builder, and the SEO agent only if the ticket asks for it. */
export const ownersOf = (faults, { noDesign, onlyDesign, seo }) => { const own = (s) => s === "business-analyst" || (s === "seo" && seo) ? s : onlyDesign ? "ui-developer" : noDesign ? "js-developer" : s, all = faults.map((f) => own(f.by)); return [...BUILDERS, "business-analyst"].filter((b) => all.includes(b)); };

/** Remembers in the shared ledger how often each fault was seen in a row. Returns the faults that stayed after too many fixes. */
export function trackFaults(l, { key, loop, source, faults, same }) {
  l.tickets ??= {}; const t = (l.tickets[key] ??= {}), o = ((t.loops ??= {})[loop] ??= {}), old = o.seen?.[source] ?? {};
  const now = Object.fromEntries(faults.map((f) => [f.key, (old[f.key] ?? 0) + 1]));
  o.seen = { ...o.seen, [source]: now };
  // Seen once before the first fix, so after two fixes it was seen three times.
  return faults.filter((f) => now[f.key] > same);
}
export const loopState = (l, key, loop) => l.tickets?.[key]?.loops?.[loop] ?? {};
export function saveLoop(l, key, loop, change) { l.tickets ??= {}; const t = (l.tickets[key] ??= {}); (t.loops ??= {})[loop] = { ...t.loops[loop], ...change }; }
export function clearLoops(l, key, names) { const t = l.tickets?.[key]; for (const n of names) if (t?.loops) delete t.loops[n]; if (t?.loops && !Object.keys(t.loops).length) delete t.loops; if (t && !Object.keys(t).length) delete l.tickets[key]; }

/** The agents that work until a person is asked again. */
export function stagesAhead(gate, { noDesign, onlyDesign, short, seo, planOpen }) {
  const code = [...(onlyDesign ? [] : ["js-developer"]), ...((noDesign || onlyDesign) && !seo ? [] : ["seo"]), ...(short ? [] : ["code-reviewer"]), "qa"];
  if (gate === "requirements-approved" && !noDesign) return ["ui-developer", ...(onlyDesign ? [] : ["design-reviewer"])];
  if (gate === "merge") return short ? [] : ["release"];
  if (gate === PLAN_LABEL) return code;
  return planOpen ? ["js-developer plan"] : code;
}
/** From what these agents really cost before, in all projects. Never a guess. most: the most one run of a stage may cost. */
export function forecast(l, stages, most) {
  const known = [], missing = [];
  for (const s of stages) {
    const [stage, mode] = s.split(" "), title = `${STAGES[stage].title}${mode ? " (plan)" : ""}`;
    const cap = most(stage), costs = (l.runs ?? []).filter((r) => r.stage === stage && Boolean(r.plan) === Boolean(mode) && !r.unknown && !r.unfinished && r.cost > 0).slice(-10).map((r) => Math.min(r.cost, cap));
    if (costs.length) known.push({ title, usd: costs.reduce((a, b) => a + b, 0) / costs.length, n: costs.length }); else missing.push({ title, cap });
  }
  const usd = (n) => `$${n.toFixed(2)}`, total = known.reduce((n, k) => n + k.usd, 0);
  return `**Expected next cost:** ${known.length ? `about ${usd(total)}${missing.length ? ", without the agents named below," : ""} until a person is asked again: ${known.map((k) => `${k.title} ${usd(k.usd)}`).join(", ")}. This is the average of up to 10 earlier runs of each. Fix rounds cost extra.` : "not known yet."}${missing.length ? ` No earlier cost for: ${missing.map((m) => m.title).join(", ")}. One run can cost at most ${usd(Math.max(...missing.map((m) => m.cap)))}.` : ""}`;
}

const PAGE = 5000;
/** One page about the work so far. Code writes it, so it costs nothing and cannot grow. Reviewers get only the facts. */
export function handover({ id, spec, files, comments, facts }) {
  const list = (k) => field(spec ?? "", k)[0] || "not set", { ids, pages } = parseSpec(spec ?? ""), last = new Map();
  if (!facts) for (const c of comments) {
    const [, title, status] = c.body.match(/^\*\*([\w &]+): (done|passed|failed|blocked|error)\*\*$/m) ?? [], text = c.body.match(/<summary>Agent summary<\/summary>\n\n````text\n([\s\S]*?)\n````/)?.[1];
    if (title) { last.delete(title); last.set(title, `- **${title}** (${status}): ${(text ?? "no summary").replace(/\s+/g, " ").slice(0, 450)}`); }
  }
  const page = `# Handover: ticket ${id}

- Type: ${list("Type")}. Design change: ${list("Design change")}. Shop level: ${list("Shop level")}. Languages: ${list("Languages")}
- Pages (${pages.length}): ${pages.join(", ").slice(0, 600)}
- Acceptance criteria: ${ids.length}${ids.length ? `, ${ids[0]} to ${ids.at(-1)}` : ""}
- Files in specs/${id}: ${files.join(", ").slice(0, 600) || "none"}
${facts ? "" : `\n## What each agent said last\n${[...last.values()].join("\n") || "Nothing yet"}\n`}`;
  return page.length > PAGE ? `${page.slice(0, PAGE - 30)}\n(shortened to one page)\n` : page;
}
/** The newest fix list, in full, unless a person has sent the work back since. */
export function fixList(comments) {
  const bot = comments.filter((c) => c.user?.login === "github-actions[bot]"), at = bot.findLastIndex((c) => /^\*\*Fix list, /m.test(c.body));
  return at < 0 || bot.slice(at + 1).some((c) => /^(?:<!--[^\n]*-->\s*)*Sent back to the /.test(c.body)) ? "" : bot[at].body;
}
