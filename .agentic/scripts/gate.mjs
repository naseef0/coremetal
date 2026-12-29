// Decides whether a stage may start. Env: STAGE, ISSUE, ROUND, EVENT_NAME, GITHUB_REPOSITORY, DEFAULT_BRANCH
import fs from "node:fs";
import path from "node:path";
import { RUN_DIR, STAGES, api, apiAll, approvedPlan, approvedSpec, canWrite, comment, dispatch, editedSince, pendingStages, gateProblems, git, isApprover, linkedTickets, startsOnLabel, labelledBy, onDefaultBranch, output, productPaths, pullRequest, qualityPassed, readConfig, reviewApproved, reviewProblems, reviewedVersion, runLimit, specFingerprint, ticketId, GATES, PLAN_LABEL, STOP_LABEL, gh } from "./lib.mjs";
import { approvalBlockers, builderModel, builtBefore, loopOf, modelChoice, loopState, planReasons, planVersion, routeOf } from "./loop.mjs";
import { RESUME_HELP, log, reserve, runId, settle, ticketKey, withLedger } from "./ledger.mjs";

const stage = process.env.STAGE, id = ticketId(process.env.ISSUE), config = readConfig();
let round = Number(process.env.ROUND || 1), mode = "";
if (!STAGES[stage] || !Number.isInteger(round) || round < 1) throw new Error("Invalid stage or round");
const branch = `agent/${id}`, base = process.env.DEFAULT_BRANCH;
const common = { branch, app_dir: config.appDir, timeout: config.limits.timeoutMinutes };

const issue = api(`issues/${id}`), labels = issue.labels.map((l) => l.name), events = apiAll(`issues/${id}/events?per_page=100`);
if (issue.pull_request) throw new Error("Give the ticket number, not the pull request number");
const starter = labelledBy(STAGES[stage].start, labels, events);
const exists = git("ls-remote", "--heads", "origin", branch).trim() !== "";
if (exists) git("fetch", "origin", `+refs/heads/${branch}:refs/remotes/origin/${branch}`);

const comments = apiAll(`issues/${id}/comments?per_page=100`);
let spec = null, route = {}, noDesign = false, specMatchesApproval = true, sha = git("rev-parse", `origin/${exists ? branch : base}`).trim(), previous = "";
const extra = [], approvals = [];
let refused = [];
if (!STAGES[stage].start && stage !== "release") {
  const b = approvalBlockers(`origin/${branch}`, id); spec = b.spec;
  extra.push(...b.questions.map((q) => `the client has not answered: ${q}`), ...b.problems);
  if (spec !== null) {
    route = routeOf(`origin/${branch}`, id, config, { labels, events: () => events, comments: () => comments });
    ({ noDesign, refused } = route);
    if (route.fast) approvals.push(route.fast);
    const by = labelledBy("requirements-approved", labels, events);
    if (by) specMatchesApproval = approvedSpec(comments, by.at) === specFingerprint(`origin/${branch}`, id);
  }
}
if (starter && editedSince(id, starter.at)) extra.push(`the ticket was edited after "${STAGES[stage].start}" was added. Read it again, then remove the label and add it back`);
if (starter) for (const t of linkedTickets(id) ?? []) if (t.changed(starter.at)) extra.push(`the linked ticket ${t.number} is newer than "${STAGES[stage].start}". Read it, then remove the label and add it back`);
// In manual mode, approvals are recorded but a person starts each agent.
if (config.automation === "manual" && process.env.EVENT_NAME === "issues") {
  output({ proceed: false, ...common });
  console.log("automation is manual: start this stage from the Actions tab.");
  process.exit(0);
}

if (process.env.EVENT_NAME === "issues" && !startsOnLabel(stage, process.env.LABEL, noDesign, route.onlyDesign)) {
  output({ proceed: false, ...common });
  // The label of a small design fix also wakes the JS Developer's workflow. It passes the ticket on. The next agent's own gate checks who added the label.
  const next = stage === "js-developer" && route.onlyDesign && process.env.LABEL === "design-approved" ? pendingStages(spec, id, (file) => Number(git("log", "-1", "--format=%ct", `origin/${branch}`, "--", file).trim() || 0), !route.seo)[0] ?? "qa" : null;
  if (next) { dispatch(next, id); console.log(`The design is approved, so ${STAGES[next].title} starts.`); process.exit(0); }
  console.log("Another agent is next for this ticket.");
  process.exit(0);
}

if (["js-developer", "seo", "code-reviewer", "qa"].includes(stage) && spec !== null) {
  // Fixed rules decide whether the tech lead must see the plan first. The agent can only make them stricter.
  let plan = ""; try { plan = git("show", `origin/${branch}:specs/${id}/technical-plan.md`); } catch { /* not written yet */ }
  const by = labelledBy(PLAN_LABEL, labels, events), need = planReasons(spec, config, plan).length > 0;
  if (stage === "js-developer") mode = !need ? (route.short ? "short" : "record") : by ? "build" : "plan";
  else if (need && !by) extra.push(`"${PLAN_LABEL}" is missing: this ticket is large or risky, so the tech lead must approve the technical plan first`);
  if (process.env.EVENT_NAME === "issues" && process.env.LABEL === PLAN_LABEL && !need) { output({ proceed: false, ...common }); console.log("This ticket needs no approved technical plan."); process.exit(0); }
  if (need && by) {
    if (!isApprover(config, "techLead", by.user)) extra.push(`"${PLAN_LABEL}" was added by ${by.user}, who is not on the techLead list`);
    else if (!plan || approvedPlan(comments, by.at) !== planVersion(plan)) extra.push(`the technical plan is not the version that was approved. Remove the "${PLAN_LABEL}" label and run the JS Developer again for a new plan`);
    approvals.push({ gate: PLAN_LABEL, by: by.user, at: by.at });
  }
}
if (route.short && ["ui-developer", "qa"].includes(stage)) mode = "short";
// A paid review starts only on code that passed the free checks, and QA only on code that passed the review.
// The short route has no code review. A person confirmed or approved the size, and fixed rules allowed it.
if (["design-reviewer", "code-reviewer", "qa"].includes(stage) && spec !== null) {
  const product = productPaths(id, config), head = `origin/${branch}`, code = git("log", "-1", "--format=%H", head, "--", ...product).trim();
  if (!qualityPassed(code, id) && !qualityPassed(sha, id)) extra.push("the automatic checks have not passed on this version, so no paid review starts. Run the agent that changed it last again");
  if (stage === "qa" && !route.short) {
    const seen = reviewedVersion(comments, true), report = (ref) => git("show", `${ref}:specs/${id}/code-review.md`); let ok = false;
    try { ok = Boolean(seen) && !git("diff", "--name-only", seen, head, "--", ...product).trim() && report(seen) === report(head) && !reviewProblems(report(seen)).length; } catch { /* that version is not on this branch */ }
    if (!ok) extra.push("the Code Reviewer has not passed this version. Run the Code Reviewer first");
  }
}
if (stage === "release") {
  const pr = pullRequest(id, "merged");
  if (!pr) extra.push(`no pull request merged into ${base} was found`);
  else if (!onDefaultBranch(pr.mergeCommit.oid)) extra.push(`the merged version is not on ${base}`);
  else {
    sha = pr.mergeCommit.oid;
    previous = git("rev-parse", `${sha}^1`).trim();
    // The tech lead merged it, or approved exactly the code that was merged.
    const reviews = apiAll(`pulls/${pr.number}/reviews?per_page=100`);
    approvals.push({ gate: "merge", by: pr.mergedBy?.login, at: pr.mergedAt });
    const approved = isApprover(config, "techLead", pr.mergedBy?.login) || reviewApproved(config, reviews, pr.headRefOid);
    if (!approved) extra.push(`pull request ${pr.number} was merged without the tech lead's approval`);
    // A small ticket ends here. Release checks the whole site for launch, so a person starts it when that is wanted.
    else if (process.env.EVENT_NAME === "pull_request" && routeOf(sha, id, config, { labels, events: () => events, comments: () => comments }).short) {
      try { log(config, id, { event: "approved", gate: "merge", role: "techLead", by: pr.mergedBy?.login, at: pr.mergedAt, commit: sha }); } catch { console.error("The merge could not be logged"); }
      comment(id, `**Done, merged.** This small ticket ends here, and you can close it. Nothing was deployed.\n\nThe launch check of the whole site did not run. Before launch, run "${STAGES.release.title}" from the Actions tab with the number of the ticket that was merged last.`);
      output({ proceed: false, ...common });
      process.exit(0);
    }
  }
}
for (const l of [STAGES[stage].start, ...STAGES[stage].needs].filter(Boolean)) { const by = labelledBy(l, labels, events); if (by) approvals.push({ gate: l, by: by.user, at: by.at }); }
// The ledger knows how many fix rounds were used, so starting an agent by hand does not give it new ones.
if (loopOf(stage)) try { round = Math.max(round, withLedger(config, "read", (l) => loopState(l, ticketKey(process.env.GITHUB_REPOSITORY, id), loopOf(stage)).round ?? 1)); } catch (e) { extra.push(`the shared budget could not be checked: ${e.message}`); }
const problems = [...gateProblems({ stage, config, labels, events, round, specMatchesApproval, noDesign, onlyDesign: route.onlyDesign, starterCanWrite: Boolean(starter && canWrite(starter.user)) }), ...extra];
// The choice counts as it was when the work was started. A later edit could come from anybody who may edit the ticket.
let model = "", modelNote = "";
if (["ui-developer", "js-developer"].includes(stage) && !problems.length) {
  const by = labelledBy("agent-ready", labels, events), wish = modelChoice(issue.body), again = builtBefore(stage, comments), late = wish !== "Automatic" && (!by || editedSince(id, by.at));
  model = builderModel(stage, late ? "Automatic" : wish, route, again);
  if (!again && (stage === "ui-developer" || noDesign)) modelNote = late ? `**The AI model "${wish}" was not used,** because the ticket was edited after \`agent-ready\` was added. The automatic choice counts.` : wish === "Lower cost" && !route.short ? "**The AI model \"Lower cost\" was not used,** because this ticket is not on the short route. The usual models work on it." : "";
}
const event = { stage, round, ...(mode ? { mode } : {}), approvals: approvals.map((a) => ({ ...a, role: a.role ?? GATES[a.gate] ?? (a.gate === "merge" ? "techLead" : undefined) })), commit: sha };
// Last, so money is set aside only for a run that may start. If the shared budget or the log cannot be used, nothing starts.
let budget = null;
if (!problems.length) {
  const repo = process.env.GITHUB_REPOSITORY, name = `${repo}#${id}: ${stage}`;
  try {
    budget = withLedger(config, name, (l) => reserve(l, { repo, id, stage, round, run: runId(), now: Date.now(), budget: config.budget, runMax: runLimit(config, stage), plan: mode === "plan" }));
    if (!budget.problem) try { log(config, id, { event: "run started", ...event, maxUsd: budget.cap }); } catch (e) { withLedger(config, name, (l) => settle(l, { run: runId(), repo, id, cost: 0, budget: config.budget })); throw e; }
  } catch (e) { budget = { problem: `the shared budget could not be checked: ${e.message}` }; }
  if (budget.problem) problems.push(budget.problem);
  if (budget.kind === "ticket" && !labels.includes(STOP_LABEL)) gh("issue", "edit", id, "--add-label", STOP_LABEL);
}
if (problems.length) try { log(config, id, { event: "start refused", ...event, problems }); } catch { console.error("The refusal could not be logged"); }
if (problems.length) {
  comment(id, `**${STAGES[stage].title} did not start**\n\n${problems.map((p) => `- ${p}`).join("\n")}${budget?.kind === "ticket" ? `\n\n${RESUME_HELP(config)}` : ""}`);
  output({ proceed: false, ...common });
  process.exitCode = 1;
} else {
  if (modelNote) comment(id, modelNote);
  // Said once, where the two routes part.
  if (stage === "ui-developer" && round === 1 && refused.length) comment(id, `**The fast lane was not used**, so this ticket takes the normal route:\n\n${refused.map((p) => `- ${p}`).join("\n")}`);
  fs.mkdirSync(RUN_DIR, { recursive: true });
  fs.writeFileSync(path.join(RUN_DIR, "gate.json"), JSON.stringify({ stage, id, sha, previous }));
  output({ proceed: true, round, mode, model, sha, previous, max_usd: budget.cap, limited_by: budget.limitedBy, attempt: process.env.GITHUB_RUN_ATTEMPT || 1, ...common });
}
