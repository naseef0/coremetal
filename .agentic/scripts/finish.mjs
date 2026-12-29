// Reports the result and starts or requests the next step. Env: STAGE, ISSUE, ROUND, SHA, QUALITY, PUBLISH, DEFAULT_BRANCH
import fs from "node:fs";
import path from "node:path";
import { changedCode, designFaults, untestedData, FAST_LABEL, FEEDBACK_MARK, GATES, PLAN_LABEL, RUN_DIR, STAGES, STOP_LABEL, api, apiAll, checkName, comment, dispatch, fence, gh, git, nextStep, offeredPlanNote, offeredSpecNote, pendingStages, pullRequest, qaProblems, readConfig, runLimit, reviewProblems, reviewedNote, sectionProblems, skipsDesign, lookOnly, wantsSeo, specFingerprint, stopText, testedNote, ticketId, trackingProblems } from "./lib.mjs";
import { RESUME_HELP, closeRun, ticketKey, withLedger } from "./ledger.mjs";
import { approvalBlockers, checkFaults, clearLoops, designFaultsOf, forecast, loopOf, loopState, maxRounds, ownersOf, planProblems, planReasons, planVersion, qaFaults, reviewFaults, routeOf, saveLoop, shortProblems, stagesAhead, trackFaults } from "./loop.mjs";
const { MODE: mode = "", STAGE: stage, SHA: sha, QUALITY: quality, PUBLISH: publish } = process.env;
const id = ticketId(process.env.ISSUE), round = Number(process.env.ROUND || 1), config = readConfig();
const json = (f) => { try { return JSON.parse(fs.readFileSync(path.join(RUN_DIR, f), "utf8")); } catch { return null; } };
const result = json("result.json") ?? { status: "error", summary: "The agent run failed or reached its time limit." }, checks = json("quality.json");
// The file comes from the job the agent ran in, so only expected values are shown as ours.
if (publish !== "success" || !["done", "passed", "failed", "blocked"].includes(result.status)) result.status = "error";
result.summary = String(result.summary ?? "");
const stopped = result.status === "error" && publish === "success" && result.cause;
const lines = [];
let qa = [], untested = [], design = null;
// faults: what must be fixed, each with the agent that caused it. small: worth fixing in the same visit.
let faults = [], small = [];
const at = (file) => { try { git("fetch", "--quiet", "origin", sha); return git("show", `${sha}:${file}`); } catch { return ""; } };
const spec = stage === "site-planner" ? "" : at(`specs/${id}.md`), route = spec ? routeOf(sha, id, config, { labels: (api(`issues/${id}`).labels ?? []).map((l) => l.name), events: () => apiAll(`issues/${id}/events?per_page=100`), comments: () => apiAll(`issues/${id}/comments?per_page=100`) }) : {}, { noDesign = false, onlyDesign = false, short = false } = route;
if (stage === "qa" && result.status !== "error") {
  try { git("fetch", "--quiet", "origin", sha); const report = git("show", `${sha}:specs/${id}/qa-report.md`); const code = changedCode(id, sha); let sections = null; try { sections = JSON.parse(at(`specs/${id}/evidence/sections.json`)); } catch { /* no comparison was made */ } qa = qaProblems(git("show", `${sha}:specs/${id}.md`), report, code, sections, !shortProblems(spec, config).length); faults = qaFaults(spec, report, code); small = [...designFaultsOf(report, "qa", "should fix"), ...reviewFaults(at(`specs/${id}/code-review.md`), "should fix")]; untested = untestedData(report); if (!reviewProblems(report, "Design").some((p) => !/ must be fixed$/.test(p))) design = designFaults(report); } catch { qa = ["the QA report is missing"]; }
}
if (["ui-developer", "design-reviewer"].includes(stage) && result.status !== "error") {
  try {
    git("fetch", "--quiet", "origin", sha);
    const report = git("show", `${sha}:specs/${id}/${stage === "ui-developer" ? "design-report" : "design-review"}.md`);
    // "None" is only said about a report that could be read. A fault that must be fixed is listed for the design lead.
    if (reviewProblems(report, "Design").some((p) => !/ must be fixed$/.test(p))) throw new Error();
    design = designFaults(report);
    if (stage === "design-reviewer") { faults = designFaultsOf(report, stage); small = designFaultsOf(report, stage, "should fix"); }
    if (!onlyDesign && sectionProblems(report).length) lines.push("The design report does not list every section, so parts of the page may not have been looked at.");
  } catch { lines.push("The design report is missing or cannot be read, so nobody has listed the design problems. Look closely before you approve."); }
}
let review = [], reviewed = "";
if (stage === "code-reviewer" && result.status !== "error") {
  try { git("fetch", "--quiet", "origin", sha); const report = git("show", `${sha}:specs/${id}/code-review.md`); review = reviewProblems(report); faults = reviewFaults(report); small = reviewFaults(report, "should fix"); if (["passed", "failed"].includes(result.status) && /^[0-9a-f]{40}$/.test(sha)) reviewed = sha; } catch { review = ["the report is missing"]; }
}
let pending = [], tracking = [];
if ((["js-developer", "seo"].includes(stage) || (stage === "ui-developer" && onlyDesign)) && result.status !== "error") {
  git("fetch", "--quiet", "origin", sha);
  pending = pendingStages(git("show", `${sha}:specs/${id}.md`), id, (file) => Number(git("log", "-1", "--format=%ct", sha, "--", file).trim() || 0), (noDesign || onlyDesign) && !route.seo);
}
if (stage === "js-developer" && result.status === "done" && mode !== "plan" && spec) {
  const file = `specs/${id}/analytics-report.md`; let then = "";
  try { const saved = git("log", "-1", "--format=%H", sha, "--", file).trim(); if (saved) then = git("show", `${saved}:specs/${id}.md`); } catch { /* counts as changed */ }
  tracking = trackingProblems(spec, at(file), then);
}
// First, so the next agent sees the right amounts. If it fails, the money stays set aside and nothing goes on.
let money = null;
try { money = closeRun(config, id, result, { commit: sha }); } catch (e) { console.error(e.message); }
const failed = checks?.results?.filter((r) => r.status === "fail") ?? [], checksFailed = !["success", "skipped"].includes(quality);
// Failed checks are the fault of the agent that ran last, because every version before it passed them.
if (checksFailed && ["ui-developer", "js-developer", "seo"].includes(stage)) faults = checkFaults(stage, failed.map((r) => `${checkName(r)}`));
if (!checksFailed && tracking.length) faults = checkFaults(stage, tracking);
const loop = loopOf(stage), key = ticketKey(process.env.GITHUB_REPOSITORY, id), book = (what, change) => withLedger(config, `${process.env.GITHUB_REPOSITORY}#${id}: ${what}`, change);
let stuck = [], waiting = [];
if (money && loop && result.status !== "error") try {
  const source = ["design-reviewer", "code-reviewer", "qa"].includes(stage) ? stage : "checks";
  ({ stuck, waiting } = book("fix rounds", (l) => ({ waiting: loopState(l, key, loop).waiting ?? [], stuck: trackFaults(l, { key, loop, source, faults, same: config.limits.sameFaultRounds }) })));
} catch (e) { console.error(e.message); money = null; }
const plan = stage === "js-developer" ? at(`specs/${id}/technical-plan.md`) : "", planBad = plan ? planProblems(plan) : ["the technical plan is missing"], reasons = spec ? planReasons(spec, config, plan) : [];
const planOpen = stage === "js-developer" && mode !== "build" && reasons.length > 0 && Boolean(plan) && (mode !== "plan" || !planBad.length);
const ready = stage === "business-analyst" && result.status !== "error" ? approvalBlockers(sha, id) : { questions: [], launch: [], problems: [] };
let next = nextStep({ stage, pending, tracking, status: result.status, quality, qa, review, faults, onlyDesign, short, owners: ownersOf(faults, route), waiting, stuck, round, maxRounds: maxRounds(config), mode, planOpen, blockers: [...ready.questions, ...ready.problems] });
if (!money && next.action === "run") next = { action: "stop", reason: "the cost could not be saved in the shared budget" };
const people = (role) => config.approvers[role].map((u) => `@${u}`).join(" ");
const pr = pullRequest(id, "open");
// The UI Developer's rounds are counted in the design loop. Its work needs the design lead again, and the other fixes wait for that.
const first = next.action === "run" ? { stage: next.stage, round: loop === "code" && next.stage === "ui-developer" ? 1 : next.round } : null;
if (money && loop) try {
  book("next step", (l) => {
    if (next.action === "run") { saveLoop(l, key, loop, { round: next.round, waiting: next.waiting ?? [] }); if (loop === "code" && next.stage === "ui-developer") clearLoops(l, key, ["design"]); }
    else if (["merge", "escalate"].includes(next.action) || next.gate === "design-approved") clearLoops(l, key, [loop]);
  });
} catch (e) { console.error(e.message); next = { action: "stop", reason: "the fix rounds could not be saved in the shared budget" }; }
if (money && stage === "business-analyst" && next.action !== "stop") try { book("new requirements", (l) => clearLoops(l, key, ["design", "code"])); } catch (e) { console.error(e.message); }
if (next.action === "approve") {
  git("fetch", "--quiet", "origin", sha);
  lines.push(`${people(GATES[next.gate])} please review${pr ? ` ${pr.url}` : ""}. To approve, add the \`${next.gate}\` label. To send it back, comment \`/reject ${{ "business-analyst": stage, "js-developer": stage }[stage] ?? "ui-developer"}: what is wrong\`.`);
  if (next.gate === PLAN_LABEL) lines.push(`The technical plan is \`specs/${id}/technical-plan.md\`. It needs approval because of: ${reasons.join(", ")}.\n\n${fence(plan.slice(0, 6000))}${plan.length > 6000 ? "\n\nThis is only the first part. Read the whole file before you approve: the approval covers all of it." : ""}`);
  if (next.gate === "requirements-approved") {
    const small = !shortProblems(spec, config).length, chain = [lookOnly(spec) ? "UI Developer" : "JS Developer", ...(lookOnly(spec) ? ["design approval"] : []), ...(wantsSeo(spec) ? ["SEO and GEO"] : []), "QA"].join(" → "), what = `${lookOnly(spec) ? "Only the look changes" : "Nothing changes in the design"}, so this is enough: **${chain}**. The Design Reviewer${lookOnly(spec) ? "" : ", design approval"} and the Code Reviewer are skipped, and the merge approval stays`;
    if (short) lines.push(`**This is a small bug, so it takes the short route.** ${what}. If that is wrong, send it back.`);
    else if (skipsDesign(spec)) lines.push("This is a bug with no design change. If you approve it, the UI Developer and design approval are skipped, and the JS Developer is next. It is large or risky, so the Code Reviewer stays. If the look should change, send it back.");
    else if (small) lines.push(`**This ticket is small enough for the fast lane.** ${what}. To confirm the size, ${people(config.fastLane.confirmedBy)} adds the \`${FAST_LABEL}\` label first, and then \`requirements-approved\` is added. Without it, the ticket takes the normal route.`);
  }
  if (next.warning) lines.push(`Note: ${next.warning}.`);
}
if (next.action === "answer") {
  lines.push(`${people("productOwner")} **The requirements cannot be approved yet.** Adding the label now does nothing.`);
  if (ready.questions.length) lines.push(`The client must answer first:\n\n${fence(ready.questions.join("\n"))}`);
  if (ready.problems.length) lines.push(`Also open:\n\n${fence(ready.problems.join("\n"))}`);
  lines.push("Write the answers in a comment on this ticket, then start the Business Analyst again from the Actions tab.");
}
if (ready.launch.length) lines.push(`Not needed to start, but needed before launch:\n\n${fence(ready.launch.join("\n"))}`);
if (stage === "js-developer" && result.status !== "error" && !["build", "short"].includes(mode) && planBad.length) lines.push(`About the technical plan: ${planBad.join("; ")}.`);
if (next.owner) lines.push(`${people("productOwner")} to change the requirements, comment \`/reject business-analyst: what is wrong\`.`);
if (design) lines.push(design.length ? `**Design problems found:**\n\n${fence(design.join("\n"))}` : "**Design problems found:** none.");
if (next.action === "review") lines.push(`${people("productOwner")} the draft sheet is \`specs/${id}/planning/architecture-sheet.xlsx\`${pr ? ` in ${pr.url}` : ""}. Review it with the client. Upload the corrected file to the same place on branch \`agent/${id}\`, with its rows set to Approved, then add the \`agent-ready\` label. For a new draft, comment \`/reject site-planner: what is wrong\`.`);
if (next.action === "merge") {
  if (pr?.isDraft) gh("pr", "ready", String(pr.number));
  lines.push(`${people("techLead")} every criterion passes. Please review and merge ${pr?.url ?? "the pull request"}, or request changes. A request must name the agent and the reason, such as \`js-developer: what is wrong\`. Any new commit cancels the approval.`);
  if (untested.length) lines.push(`QA did not test this data for the bug. Check that the reason is right:\n\n${fence(untested.join("\n"))}`);
}
if (money?.stopped) { gh("issue", "edit", id, "--add-label", STOP_LABEL); lines.push(`${people("techLead")} **The ticket has reached its limit of $${money.limit}.**\n\n${RESUME_HELP(config)}`); }
else if (next.action === "stop") lines.push(stopped ? stopText(result.cause === "budget" && process.env.LIMITED_BY === "month" ? "month" : result.cause, result.until) : `Stopped: ${next.reason}. A person needs to look at this.`);
if (next.action === "escalate") { gh("issue", "edit", id, "--add-label", STOP_LABEL); lines.push(`${people("techLead")} stopped: ${next.reason}. A developer needs to take over.`); }
// Fixed text, chosen by the state the fill step reported.
const filled = { filled: `The Sanity test dataset is filled: ${Number(process.env.FILLED_DOCUMENTS) || 0} documents. Any that already existed were left as they are.`, "no-token": "The Sanity test dataset was not filled, because the secret `SANITY_TEST_TOKEN` is not set.", failed: "The Sanity test dataset could not be filled. The reason is in the log of the step \"Fill the Sanity test dataset\"." }[process.env.FILLED];
if (stage === "js-developer" && filled) lines.push(filled);
// The design lead sees the design before the paid review. A first design waits for them; a repaired one is shown and goes on.
const fixed = stage === "ui-developer" && next.gate === "design-approved", after = STAGES[pending[0] ?? "qa"].title;
const shown = fixed || (next.action === "run" && next.stage === "design-reviewer"), hold = shown && !fixed && first.round === 1;
if (shown) {
  let files = []; try { files = git("ls-tree", "--name-only", sha, `specs/${id}/screenshots/`).split("\n").filter((f) => /^specs\/\d+\/screenshots\/[\w-]+\.png$/.test(f)); } catch { /* said below */ }
  const url = (f) => `${process.env.GITHUB_SERVER_URL ?? "https://github.com"}/${process.env.GITHUB_REPOSITORY}/blob/${sha}/${f}`, name = (f) => path.basename(f, ".png");
  lines.push(files.length ? `**The design${files.length > 8 ? `, the first 8 of ${files.length} pictures` : ""}:**\n\n${files.slice(0, 8).map((f) => `<details><summary>${name(f)}</summary>\n\n[![${name(f)}](${url(f)}?raw=true)](${url(f)})\n</details>`).join("\n")}` : "**The design has no screenshots.** Look at the site itself before you go on.");
  if (fixed) lines.push(`Look at the screenshots before you add the label. ${config.automation === "connected" ? `Then ${after} starts by itself` : `Then start ${after} from the Actions tab`}. No Design Reviewer looked at this small design fix.`);
  if (hold) lines.push(`${people("designLead")} look at the design before the review is paid for. If the direction is right, start ${STAGES[first.stage].title} from the Actions tab with ticket ${id}. If not, comment \`/reject ui-developer: what is wrong\`. This is not the approval yet: that comes after the review.`);
}
if (next.action === "run") {
  const what = `${STAGES[first.stage].title}, round ${first.round} of ${maxRounds(config)}`;
  if (next.reason) lines.push(`Going back: ${next.reason}.`);
  if (!hold) lines.push(config.automation === "connected" ? `Next: ${what}.` : `Next: start ${what} from the Actions tab.`);
  if (next.waiting?.length) lines.push(`After that: ${next.waiting.map((s) => STAGES[s].title).join(", ")}. Then the checks, the Code Reviewer and QA run again.`);
}
if (faults.length && result.status !== "error" && next.action !== "merge" && !next.gate) {
  // Checks report their details, so the agent need not run them again to see what is wrong.
  const all = checksFailed && faults[0].source === "checks" ? failed.length ? failed.map((r) => ({ by: stage, text: `${r.name}\n${r.detail}` })) : faults : faults, own = (f) => ownersOf([f], route)[0];
  const part = (s) => { const must = all.filter((f) => own(f) === s), extra = small.filter((f) => own(f) === s); return must.length ? `${STAGES[s].title}:\n\n${fence([...must.map((f) => `MUST FIX: ${f.text}`), ...extra.map((f) => `If quick and safe: ${f.text}`)].join("\n\n"))}` : ""; };
  lines.push(`**Fix list, round ${round}**\n\n${Object.keys(STAGES).map(part).filter(Boolean).join("\n\n")}`);
}
if (money && ["approve", "merge"].includes(next.action)) {
  const ahead = stagesAhead(next.gate ?? "merge", { ...route, planOpen: Boolean(spec) && planReasons(spec, config).length > 0 && !(api(`issues/${id}`).labels ?? []).some((l) => l.name === PLAN_LABEL) });
  money.lines.push(ahead.length ? forecast(money.book, ahead, (s) => runLimit(config, s)) : "**Expected next cost:** none. This small ticket ends at the merge.");
}
lines.push(...(money?.lines ?? ["The cost of this run could not be saved in the shared budget. The amount set aside for it stays counted."]));
const cost = !Number.isFinite(result.costUsd) ? "" : `\n\nTime: ${Number.isFinite(result.minutes) ? result.minutes : "?"} minutes. Cost: $${result.costUsd.toFixed(2)}, ${Number.isInteger(result.turns) ? result.turns : "?"} turns${result.tokens ? `, ${["new", "cached", "written"].map((k) => `${Number(result.tokens[k]) || 0} ${k}`).join(", ")} tokens` : ""}.${Number(result.tokens?.cached) + Number(result.tokens?.new) > 0 ? ` Read from the cache: ${Math.round((100 * Number(result.tokens.cached)) / (Number(result.tokens.cached) + Number(result.tokens.new)))}%.` : ""}${/^claude-[a-z\d-]{1,40}$/.test(result.model ?? "") ? ` Model: ${result.model}.` : ""}`;
const slow = Array.isArray(result.slow) && result.slow.length ? `\n\n**Slow steps:**\n\n${fence(result.slow.slice(0, 10).map((s) => String(s).slice(0, 120)).join("\n"))}` : "";
// Must be the first line, so text written by an agent can never pass for it.
const offered = next.gate === "requirements-approved" ? `${offeredSpecNote(specFingerprint(sha, id))}\n` : next.gate === PLAN_LABEL ? `${offeredPlanNote(planVersion(plan))}\n` : "";
// "passed" is written here only, so a report that somebody changes later cannot open the way to QA.
const seen = reviewed ? `${reviewedNote(reviewed, next.action === "run" && next.stage === "qa")}\n` : stage === "qa" && result.status !== "error" && /^[0-9a-f]{40}$/.test(sha) ? `${testedNote(sha, next.action === "merge")}\n` : "";
comment(id, `${offered}${seen}${FEEDBACK_MARK}\n**${STAGES[stage].title}: ${result.status}**\n\n${lines.join("\n\n")}\n\n<details><summary>Agent summary</summary>\n\n${fence(result.summary)}\n</details>${slow}${stopped && failed.length ? `\n\nThe version saved so far also fails: ${failed.map(checkName).join(", ")}. That is unfinished work, not the reason it stopped.` : failed.length ? `\n\n<details><summary>Failed checks (${failed.length})</summary>\n\n${fence(failed.map((r) => `${r.name}\n${r.detail}`).join("\n\n"))}\n</details>` : ""}${cost}`);
if (next.action === "run" && !hold && config.automation === "connected") dispatch(first.stage, id, first.round);
if (["stop", "escalate"].includes(next.action)) process.exitCode = 1;
