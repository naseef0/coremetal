// Approval 3. Runs from the default branch's version, so a pull request cannot change its own check. Env: DEFAULT_BRANCH, GITHUB_REPOSITORY
// Looks at every open agent or rollback pull request again: someone on the techLead list must have approved exactly its latest commit,
// and the free checks must have passed on it for the same ticket. GitHub's own rule sees only that some checks passed, not for which ticket.
import { APPROVAL_STATUS, api, apiAll, isApprover, qualityPassed, readConfig, reviewApproved, setStatus, ticketId } from "./lib.mjs";
import { log } from "./ledger.mjs";
import { sendBack } from "./send-back.mjs";
const config = readConfig(), repo = process.env.GITHUB_REPOSITORY;
for (const pr of apiAll("pulls?state=open&per_page=100")) {
  const [, kind, number] = (pr.head?.ref ?? "").match(/^(agent|rollback)\/([1-9]\d{0,9})$/) ?? [];
  if (!kind || pr.head.repo?.full_name !== repo || pr.base?.ref !== process.env.DEFAULT_BRANCH) continue;
  const sha = pr.head.sha, set = (ok, text) => setStatus(sha, APPROVAL_STATUS, ok, text);
  try {
    const id = ticketId(number);
    const reviews = apiAll(`pulls/${pr.number}/reviews?per_page=100`), ok = reviewApproved(config, reviews, sha);
    // The last decision of anyone on the list. A plain comment decides nothing.
    const latest = reviews.filter((r) => isApprover(config, "techLead", r.user?.login) && ["APPROVED", "CHANGES_REQUESTED"].includes(r.state)).at(-1);
    if (ok && !qualityPassed(sha, kind === "agent" ? id : "site")) { set(false, `Approved, but the automatic checks have not passed for ${kind === "agent" ? `ticket ${id}` : "the whole site"}`); continue; }
    if (ok) {
      const before = api(`commits/${sha}/status`).statuses.find((s) => s.context === APPROVAL_STATUS);
      if (before?.state !== "success") log(config, id, { event: "approved", gate: kind === "agent" ? "merge" : "rollback", role: "techLead", by: latest.user.login, commit: sha });
      set(true, "Approved by the tech lead");
      continue;
    }
    set(false, "Needs approval of the latest commit by someone on the techLead list");
    // No agent works on a rollback, so there is nobody to send it back to.
    if (kind === "rollback" || latest?.state !== "CHANGES_REQUESTED") continue;
    const mark = `<!-- agentic:review ${latest.id} -->\n`, notes = apiAll(`issues/${id}/comments?per_page=100`).filter((c) => c.user?.login === "github-actions[bot]");
    if (!notes.some((c) => c.body.startsWith(mark))) sendBack({ config, id, user: latest.user.login, text: latest.body ?? "", mark });
  } catch (e) {
    // One pull request with a problem does not stop the others, and is not approved.
    console.error(`${pr.head.ref}: ${e.message}`); process.exitCode = 1;
    try { set(false, "The approval could not be checked or logged. See the Actions tab"); } catch (e2) { console.error(`${pr.head.ref}: ${e2.message}`); }
  }
}
