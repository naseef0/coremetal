// Gate 4: tags the exact merged commit. Deploys nothing. Env: ISSUE, DEFAULT_BRANCH
import { GATES, RELEASE_STATUS, api, apiAll, comment, gh, isApprover, labelledBy, onDefaultBranch, pullRequest, readConfig, ticketId } from "./lib.mjs";
import { log, readLedger, readLog, ticketKey } from "./ledger.mjs";
import { ticketReport } from "./report.mjs";
const id = ticketId(process.env.ISSUE), config = readConfig(), label = "production-ready", problems = [];
if (!config.deploymentChecked) problems.push("deploymentChecked is false, so tagging is not allowed");
const by = labelledBy(label, api(`issues/${id}`).labels.map((l) => l.name), apiAll(`issues/${id}/events?per_page=100`));
if (!by) problems.push(`"${label}" is missing`);
else if (!isApprover(config, GATES[label], by.user)) problems.push(`"${label}" was added by ${by.user}, who is not on the releaseOwner list`);
const sha = pullRequest(id, "merged")?.mergeCommit?.oid;
if (!sha) problems.push(`no pull request merged into ${process.env.DEFAULT_BRANCH} was found`);
else if (!onDefaultBranch(sha)) problems.push(`the merged version is not on ${process.env.DEFAULT_BRANCH}`);
else if (api(`commits/${sha}/status`).statuses.find((s) => s.context === RELEASE_STATUS)?.state !== "success") problems.push("the Release stage has not passed for the merged version");
if (problems.length) {
  if (by) gh("issue", "edit", id, "--remove-label", label);
  log(config, id, { event: "tag refused", by: by?.user, problems });
  comment(id, `**Not tagged**\n\n${problems.map((p) => `- ${p}`).join("\n")}`);
  process.exitCode = 1;
} else {
  const tag = `ready-${id}-${sha.slice(0, 7)}`;
  let existing = null;
  try { existing = api(`git/ref/tags/${tag}`); } catch { /* not there yet */ }
  if (!existing) gh("api", "-X", "POST", `repos/${process.env.GITHUB_REPOSITORY}/git/refs`, "-f", `ref=refs/tags/${tag}`, "-f", `sha=${sha}`);
  log(config, id, { event: "approved", gate: label, role: GATES[label], by: by.user, at: by.at, commit: sha, tag });
  // Only information, so a problem here must not hide the approval.
  const repo = process.env.GITHUB_REPOSITORY; let report = "";
  try { report = `\n\n${ticketReport({ ledger: readLedger(config), events: readLog(config, repo, id)[id], key: ticketKey(repo, id) })}`; } catch (e) { console.error(e.message); report = "\n\nThe report could not be made. See the Actions tab."; }
  comment(id, `**Production ready.** \`${sha}\` is tagged \`${tag}\`. Approved by ${by.user}. Nothing was deployed.${report}\n\nIf you find a fault later that an agent should have seen, comment \`/missed <agent>: what was wrong\`.`);
}
