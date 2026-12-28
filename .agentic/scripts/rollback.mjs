// Prepares the undoing of a merged ticket: a branch and a pull request. It deploys nothing and merges nothing.
// Runs no agent and no project code. The checks run in another job, without a write token. Env: ISSUE, ACTOR, REASON, DEFAULT_BRANCH
// node rollback.mjs            makes rollback/<ticket> and its pull request
// node rollback.mjs result     says how the checks ended. Env: ISSUE, QUALITY, SHA
import fs from "node:fs";
import path from "node:path";
import { APPROVAL_STATUS, RUN_DIR, api, apiAll, comment, fence, gh, git, isApprover, output, pullRequest, readConfig, setStatus, ticketId } from "./lib.mjs";
import { log } from "./ledger.mjs";
const id = ticketId(process.env.ISSUE), config = readConfig(), base = process.env.DEFAULT_BRANCH, branch = `rollback/${id}`, lead = config.approvers.techLead.map((u) => `@${u}`).join(" ");
const refuse = (why) => { comment(id, `**No rollback was prepared:** ${why}.`); output({ proceed: false }); process.exit(1); };

if (process.argv[2] === "result") {
  const pr = pullRequest(id, "open", branch), ok = process.env.QUALITY === "success";
  comment(id, ok ? `${lead} **The rollback is ready and passed the checks.** Approve and merge ${pr?.url ?? "its pull request"}. Nothing is deployed by this: whoever deploys the site deploys the result.` : `${lead} **The rollback did not pass the checks.** Do not merge ${pr?.url ?? "its pull request"}. The reasons are in the Actions tab. If the fault is in the site, a developer closes this pull request and undoes the ticket in a new one.`);
  if (!ok) process.exitCode = 1;
} else {
  const user = process.env.ACTOR, reason = String(process.env.REASON ?? "").trim().slice(0, 500);
  if (!["techLead", "releaseOwner"].some((role) => isApprover(config, role, user))) refuse("only someone on the techLead or releaseOwner list can start this");
  if (!config.deploymentChecked) refuse("deploymentChecked is false, so nobody has confirmed that a merge deploys nothing");
  if (reason.length < 10) refuse("it needs a reason of at least 10 characters");
  if (pullRequest(id, "open", branch)) refuse("there is an open rollback for this ticket already");
  const pr = pullRequest(id, "merged"), sha = pr?.mergeCommit?.oid;
  if (!sha) refuse(`no pull request merged into ${base} was found`);
  git("fetch", "--quiet", "origin", base);
  const head = `origin/${base}`, inside = git("rev-list", head).split("\n").includes(sha), parents = git("rev-list", "--parents", "-n", "1", sha).trim().split(" ").length - 1;
  if (!inside) refuse(`the merged version is not on ${base}`);
  // With "rebase and merge" the last commit is only a part of the ticket, so undoing it would leave the rest.
  const files = git("diff", "--name-only", "--no-renames", "-z", `${sha}^1`, sha).split("\0").filter(Boolean).sort(), merged = apiAll(`pulls/${pr.number}/files?per_page=100`).flatMap((f) => [f.filename, ...(f.status === "renamed" && f.previous_filename ? [f.previous_filename] : [])]).sort();
  if (files.join("\n") !== [...new Set(merged)].join("\n")) refuse("the merge commit does not hold exactly the files of the pull request, for example after \"Rebase and merge\". A developer must undo it by hand");
  if (files.some((f) => /^\.(github|agentic|claude)\//.test(f))) refuse("the pull request also changed workflows, rules or settings. A developer must undo it by hand");
  git("checkout", "--quiet", "-B", branch, head);
  try { git("-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "revert", "--no-edit", ...(parents > 1 ? ["-m", "1"] : []), sha); } catch {
    const conflicts = git("diff", "--name-only", "--diff-filter=U").trim();
    try { git("revert", "--abort"); } catch { /* nothing was started */ }
    refuse(conflicts ? `later work changed the same lines, so a developer must undo it by hand:\n\n${fence(conflicts)}` : "the ticket is undone already, or Git could not undo it");
  }
  // An older try may have left the branch. Its pull request is closed, so it can be replaced.
  git("push", "--quiet", "--force", "origin", `HEAD:refs/heads/${branch}`);
  const now = git("rev-parse", "HEAD").trim(), body = path.join(RUN_DIR, "rollback.md");
  fs.mkdirSync(RUN_DIR, { recursive: true });
  fs.writeFileSync(body, `Refs #${id}\n\nUndoes ${sha} from pull request ${pr.number}, asked for by ${user}. Later work stays.\n\nReason:\n\n${fence(reason)}\n\nThe tech lead approves and merges this. Nothing is deployed by it.`);
  gh("pr", "create", "--head", branch, "--base", base, "--title", `Rollback of ticket ${id}`, "--body-file", body);
  setStatus(now, APPROVAL_STATUS, false, "Needs approval of the latest commit by someone on the techLead list");
  // The version is no longer the one to deploy.
  if (api(`issues/${id}`).labels.some((l) => l.name === "production-ready")) gh("issue", "edit", id, "--remove-label", "production-ready");
  log(config, id, { event: "rollback prepared", by: user, reason, undoes: sha, commit: now });
  comment(id, `**A rollback is prepared** by ${user}. It undoes \`${sha.slice(0, 7)}\` and keeps later work. The checks run now. The \`production-ready\` label is off this ticket.`);
  output({ proceed: true, sha: now });
}
