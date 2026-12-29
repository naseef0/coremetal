// Builds the production-ready document from evidence: the final checks, the reports and Git. No AI decides what is met.
// The Release agent only writes the release notes. If it fails, the document is still complete.
// On your own computer: node .agentic/scripts/release-doc.mjs <ticket>. Writes .agentic-run/release.md
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { asData, changedCode, checkName, git, isNone, parseSpec, productPaths, qaProblems, readConfig, readRun, reviewProblems, reviewedVersion, saveRun, section, specProblems, testedVersion, ticketId, trackingSetting, wantsAnalytics } from "./lib.mjs";
import { openQuestions, shortProblems } from "./loop.mjs";

const MET = "Met", NOT = "Not met", PERSON = "Needs a person";
const cell = (t) => String(t).replace(/\|/g, "/").replace(/\s*\n\s*/g, "; ").trim().slice(0, 600);
const list = (p) => `${p.slice(0, 8).join("; ")}${p.length > 8 ? `; and ${p.length - 8} more` : ""}`;

const BUGS_HELP = "`None`, or one entry for each bug in the form below. Remove what you do not use. Severity is only `serious` or `minor`: a script reads it.";
/** Only bugs that are clearly called minor may stay open. Anything a script cannot read, or that stands in another place, counts as serious. */
export function bugProblems(report) {
  if (!report) return ["there is no QA report"];
  const lines = report.split("\n"), text = section(report, "Bugs"), heads = lines.filter((l) => /^\s*#+\s*bugs?\b/i.test(l)).length, severities = lines.filter((l) => /severity\W*:/i.test(l) && l.trim() !== BUGS_HELP).length;
  if (text === null) return ["the QA report needs one Bugs section"];
  const [before, ...bugs] = text.split("\n").filter((l) => l.trim() !== BUGS_HELP).join("\n").split(/^### /m);
  const good = bugs.filter((b) => /^BUG-\d+\b/.test(b) && (b.match(/^\s*-\s*Severity:\s*minor\s*$/gim) ?? []).length === 1).length;
  return [...(isNone(before.trim()) ? [] : ["the Bugs section has text outside its list"]), ...(good < bugs.length ? [`${bugs.length - good} bug(s) in the QA report are serious or have no clear severity`] : []), ...(heads !== 1 + bugs.length || severities !== bugs.length ? ["the QA report names bugs outside its Bugs section"] : [])];
}
/** A report proves something only for the version it was written about. p: { version, same, changed }, from workflow comments and Git. */
function bound([item, status, evidence], who, p) {
  if (status !== MET) return [item, status, evidence];
  if (!p?.version) return [item, PERSON, `${evidence}. But no workflow comment says which version ${who} passed`];
  if (!p.same) return [item, NOT, `The report was changed after ${who} passed ${p.version.slice(0, 7)}`];
  return p.changed.length ? [item, PERSON, `The code changed after ${who} passed ${p.version.slice(0, 7)}: ${list(p.changed)}`] : [item, status, `${evidence}. ${who[0].toUpperCase()}${who.slice(1)} passed ${p.version.slice(0, 7)}`];
}

/** e: spec, qa, review, seo, analytics, questions (texts), quality (the results file), code (changed website code), tested and reviewed (which version each report is about). Returns one row for each item. */
export function checklist(e, { id, merged }) {
  const q = e.quality, right = q && q.commit === merged && String(q.ticket) === String(id) && q.final === true, results = right && Array.isArray(q.results) ? q.results : [];
  const find = (name) => results.find((r) => String(r?.name ?? "").startsWith(name));
  // From one check: passed, failed, left out, or never run. A check that did not run is never evidence.
  const check = (item, name, note) => { const r = find(name); return r?.status === "pass" ? [item, MET, `Final check "${checkName(r)}" passed${note ? `. ${note(r)}` : ""}`] : r?.status === "skipped" ? [item, PERSON, `The check was left out: ${r.detail || "no reason given"}`] : [item, NOT, r ? `Final check "${checkName(r)}" failed` : `The final check "${name}" has no result`]; };
  const failed = results.filter((r) => r?.status === "fail").map(checkName);
  const spec = e.spec ?? "", qa = e.qa ? qaProblems(spec, e.qa, e.code ?? "", undefined, e.small) : ["there is no QA report"];
  const unread = !e.review && e.small, review = unread ? [] : e.review ? reviewProblems(e.review) : ["there is no code review"], bugs = [...review.map((p) => `code review: ${p}`), ...bugProblems(e.qa)];
  const asked = openQuestions(e.questions), questions = [...asked.start, ...asked.launch], open = spec ? specProblems(spec) : ["there are no requirements"];
  return [
    ["Merged version passes all quality checks", ...(right && q.passed === true && !failed.length ? [MET, `${results.length} final checks on ${merged.slice(0, 7)}`] : [NOT, !right ? "The final checks have no result for this version" : `Failed: ${list(failed) || "unknown"}`])],
    bound(["Every acceptance criterion has a passing test", ...(qa.length ? [NOT, list(qa)] : [MET, `${parseSpec(spec).ids.length} criteria pass in the QA report`])], "QA", e.tested),
    bound(bound(["No serious bugs open", ...(bugs.length ? [NOT, list(bugs)] : unread ? [PERSON, "The QA report names none. This small ticket had no code review, so the tech lead read the change at the merge"] : [MET, "Code review and QA report"])], "the code review", e.reviewed), "QA", e.tested),
    check("Works on phone and desktop", "browser tests", () => "They run in both sizes"),
    check("Lighthouse on phone and desktop", "Lighthouse", (r) => `Measured before release: ${String(r.detail ?? "").split("\n").filter(Boolean).slice(0, 10).join("; ") || "no scores saved"}`),
    check("Search engines and AI crawlers can read every page", "SEO and GEO"),
    check("robots.txt and sitemap are right", "robots.txt and sitemap"),
    !wantsAnalytics(spec) ? ["Tracking works and respects consent, if any was asked for", MET, "None was asked for"] : e.analytics ? check("Tracking works and respects consent, if any was asked for", "tracking", () => "The criteria for its events pass in the QA report") : ["Tracking works and respects consent, if any was asked for", NOT, "There is no analytics report"],
    check("No placeholder text, sample data or temporary images", "rendered pages"),
    check("No passwords or keys in the code", "no keys in files"),
    check("Every page has a title and description", "rendered pages"),
    check("Every button and link has a real target", "rendered pages"),
    ["Client approved every item once marked \"to confirm\"", ...(open.length ? [NOT, list(open)] : questions.length ? [PERSON, `The client has not answered: ${list(questions)}`] : [MET, "No open questions in the requirements"])],
  ].map(([item, status, evidence]) => ({ item, status, evidence: cell(evidence) }));
}

/** Names of settings the new version reads, never values. example: .env.example before and now. */
export function settingNames({ code, spec, before = "", now = "" }) {
  const names = (t) => [...(t ?? "").matchAll(/^\s*(?:export\s+)?([A-Z][A-Z0-9_]*)\s*=/gm)].map((m) => m[1]), old = new Set(names(before)), tracking = trackingSetting(spec ?? "");
  const used = [...(code ?? "").matchAll(/\b(?:process\.env|Bun\.env|import\.meta\.env)(?:\.|\[["'])([A-Z][A-Z0-9_]*)/g)].map((m) => m[1]);
  return [...new Set([...names(now).filter((n) => !old.has(n)), ...used, ...(tracking ? [tracking] : [])])].filter((n) => !["CI", "PORT", "NODE_ENV"].includes(n)).sort();
}

/** The agent's text, if it can be used. It may not say that the site is live, because it is not. */
export function usableNotes(result) {
  const t = String(result?.summary ?? "").trim();
  return result?.status === "done" && t && !/\b(deployed|launched|(is|are|goes|went|now) live|in production)\b/i.test(t) ? t.slice(0, 2500) : null;
}

export function releaseDoc({ id, config, merged, previous, tag, notes, evidence: e, settings }) {
  const rows = checklist(e, { id, merged }), left = rows.filter((r) => r.status === NOT), people = rows.filter((r) => r.status === PERSON);
  const todo = [["SEO", e.seo], ["Tracking", e.analytics]].map(([k, t]) => [k, section(t ?? "", "For a person to do")]).filter(([, t]) => t && !isNone(t)).map(([k, t]) => `**${k}**\n\n${t.slice(0, 1500)}`);
  const story = section(e.spec ?? "", "User story") ?? "", back = tag ? `${previous} (${tag})` : previous;
  const doc = `# Production ready: ${id}

- Version: ${merged}
- Previous version: ${back}

## Checklist
A script filled this in from the final checks, the reports and Git.

| Item | Status | Evidence |
| --- | --- | --- |
${rows.map((r) => `| ${r.item} | ${r.status} | ${r.evidence} |`).join("\n")}

## For a person to do
${[...people.map((r) => `- ${r.item}`), "- Measure Lighthouse again on the live site after deployment", ...todo].join("\n")}

## Release notes
${notes ? `Written by AI. Read them before you use them.\n\n${notes}` : `The AI could not write them, so this is the user story from the requirements:\n\n${story.slice(0, 1500) || "No user story"}`}

## Required settings
${settings.length ? `Names only, never values:\n${settings.map((n) => `- ${n}`).join("\n")}` : "No new ones found."}

## Rollback
1. In the Actions tab, run "Rollback" for ticket ${id}, with a reason. It opens a pull request that undoes ${merged.slice(0, 7)}, and runs the checks on it.
2. The tech lead approves and merges it. Later tickets stay.
3. Whoever deploys the site deploys that version, or ${back} if nothing else was merged since.
${config.contentSource === "sanity" ? "4. Content in Sanity is not undone by this. Use the history of each document in the Studio.\n" : ""}
Nothing has been deployed.
`;
  return { doc, ok: !left.length, rows };
}

const show = (ref, f) => { try { return git("show", `${ref}:${f}`); } catch { return ""; } };
/**
 * What changed after a report was written, up to the merged version. head: the last commit of the merged pull request. Unknown counts as no version.
 * paths: what counts. After QA nothing may change. After the code review, QA still adds its tests and its report.
 */
function proof({ id, version, head, merged, previous, file, paths }) {
  const names = (...a) => git("diff", "--name-only", "--no-renames", "-z", ...a).split("\0").filter(Boolean), report = (ref) => git("show", `${ref}:specs/${id}/${file}`);
  if (!version || !head) return null;
  try {
    // A file that another ticket changed too can end up different from what was tested, without any conflict.
    const own = names(git("merge-base", previous, head).trim(), head), mixed = own.length ? names(head, merged, "--", ...own.map((f) => `:(literal)${f}`)) : [];
    return { version, same: report(version) === report(merged), changed: [...new Set([...names(version, head, "--", ...paths), ...mixed])] };
  } catch { return null; }
}
/** Everything the document needs, read from the merged version. quality: the results of the final checks. comments: of the ticket. */
export function gather({ id, config, merged, previous, quality, comments = [], head = "" }) {
  const at = (f) => show(merged, `specs/${id}/${f}`), spec = show(merged, `specs/${id}.md`), example = path.posix.join(config.appDir, ".env.example");
  // What this merge brought in, also when the ticket's branch was old.
  let code = ""; try { code = git("diff", "--name-only", "--diff-filter=d", "-z", previous, merged).split("\0").filter((f) => /\.[jt]sx?$/.test(f) && !/(^|\/)(tests|\.agentic|\.github)\/|\.test\./.test(f)).map((f) => show(merged, f)).join("\n"); } catch { /* no evidence */ }
  let tag = ""; try { tag = git("describe", "--tags", "--exact-match", "--match", "ready-*", previous).trim(); } catch { /* never released */ }
  return { evidence: { spec, small: Boolean(spec) && !shortProblems(spec, config).length, qa: at("qa-report.md"), review: at("code-review.md"), seo: at("seo-report.md"), analytics: at("analytics-report.md"), questions: at("client-questions.md"), quality, code: changedCode(id, merged), tested: proof({ id, version: testedVersion(comments), head, merged, previous, file: "qa-report.md", paths: ["."] }), reviewed: proof({ id, version: reviewedVersion(comments, true), head, merged, previous, file: "code-review.md", paths: productPaths(id, config) }) }, settings: settingNames({ code, spec, before: show(previous, example), now: show(merged, example) }), tag };
}

/** The only thing the agent reads: short, and marked as data. */
export function notesInput({ id, merged, previous, comments = "" }) {
  const spec = show(merged, `specs/${id}.md`), part = (h, n) => `## ${h}\n${(section(spec, h) ?? "").slice(0, n)}`;
  return asData("merged work", `${spec.split("\n")[0]}\n\n${part("User story", 1000)}\n\n${part("Bug", 1500)}\n\n${part("Sections and behaviour", 4000)}\n\n${part("Acceptance criteria", 4000)}\n\n## Files changed\n${git("diff", "--stat=120", "--no-ext-diff", "--no-textconv", previous, merged).slice(-3000)}\n\n## What people asked for\n${comments.slice(-2000)}`);
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = ticketId(process.argv[2]), config = readConfig(), json = (f) => { try { return JSON.parse(readRun(f)); } catch { return null; } };
  const { merged, previous } = json("release-context.json") ?? {}; if (!merged || !previous) throw new Error("release-context.json is missing");
  const result = json("result.json"), { doc, ok } = releaseDoc({ id, config, merged, previous, notes: result?.stage === "release" ? usableNotes(result) : null, ...gather({ id, config, merged, previous, quality: json("quality.json") }) });
  saveRun("release.md", doc);
  console.log(`Saved .agentic-run/release.md. ${ok ? "Nothing is marked Not met." : "Some items are not met."}`); if (!ok) process.exitCode = 1;
}
