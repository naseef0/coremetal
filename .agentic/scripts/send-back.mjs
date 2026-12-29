// Sends work back to an agent, and reopens every approval that this makes out of date.
import { STAGES, api, apiAll, comment, dispatch, git, gh, isApprover, pullRequest, rejection, setStatus, APPROVAL_STATUS } from "./lib.mjs";
import { log, ticketKey, withLedger } from "./ledger.mjs";
import { clearLoops, routeOf } from "./loop.mjs";
/** mark: goes before our comment, so the same review is not handled twice. Returns whether the work was sent back. */
export function sendBack({ config, id, user, text, mark = "" }) {
  const say = (t) => comment(id, `${mark}${t}`), labels = api(`issues/${id}`).labels.map((l) => l.name), open = pullRequest(id, "open");
  let route = {};
  try { git("fetch", "--quiet", "origin", `agent/${id}`); route = routeOf(git("rev-parse", "FETCH_HEAD").trim(), id, config, { labels, events: () => apiAll(`issues/${id}/events?per_page=100`), comments: () => apiAll(`issues/${id}/comments?per_page=100`) }); } catch { /* no requirements yet */ }
  const r = rejection({ config, user, text, labels, noDesign: route.noDesign, onlyDesign: route.onlyDesign, merged: !open && Boolean(pullRequest(id, "merged")) });
  if (r.problem) { say(`**Not sent back.** ${r.problem}`); log(config, id, { event: "rejection refused", by: user, text }); return false; }
  const cleared = r.clears.filter((l) => labels.includes(l));
  for (const l of cleared) gh("issue", "edit", id, "--remove-label", l);
  if (open) {
    // Approval 3 is given on the pull request. New work will need a new one.
    for (const v of apiAll(`pulls/${open.number}/reviews?per_page=100`)) if (v.state === "APPROVED") gh("api", "-X", "PUT", `repos/${process.env.GITHUB_REPOSITORY}/pulls/${open.number}/reviews/${v.id}/dismissals`, "-f", `message=Sent back to the ${STAGES[r.stage].title}`);
    if (open.headRefOid) setStatus(open.headRefOid, APPROVAL_STATUS, false, "Sent back, so it needs a new approval");
  }
  // A person decided, so the agents get their fix rounds back. After new requirements both loops start again.
  const loops = { "business-analyst": ["design", "code"], "site-planner": ["design", "code"], "ui-developer": route.onlyDesign ? ["design", "code"] : ["design"], release: [] }[r.stage] ?? ["code"];
  withLedger(config, `${process.env.GITHUB_REPOSITORY}#${id}: new rounds`, (l) => clearLoops(l, ticketKey(process.env.GITHUB_REPOSITORY, id), loops));
  log(config, id, { event: "rejected", by: user, to: r.stage, reason: r.reason, reopened: cleared });
  dispatch(r.stage, id);
  say(`Sent back to the ${STAGES[r.stage].title} by ${user}.${cleared.length ? ` These approvals are open again: ${cleared.map((l) => `\`${l}\``).join(", ")}.` : ""}`);
  return true;
}
