// "/missed <agent>: <what>" records a fault that the agents missed, and changes nothing else. "/reject <agent>: <reason>" sends work back. "/resume <limit>: <reason>" lets a ticket that reached its budget go on. Env: ISSUE, ACTOR, BODY, DEFAULT_BRANCH
import { STAGES, STOP_LABEL, parseRejection, api, canWrite, comment, dispatch, gh, isApprover, readConfig, ticketId } from "./lib.mjs";
import { RESUME_HELP, log, resume, withLedger } from "./ledger.mjs";
import { sendBack } from "./send-back.mjs";
const id = ticketId(process.env.ISSUE), user = process.env.ACTOR, text = process.env.BODY ?? "", config = readConfig();
// Strangers get no answer and no line in the log, so they cannot fill either.
if (!canWrite(user) && !Object.keys(config.approvers).some((role) => isApprover(config, role, user))) { console.log("Ignored: not from someone with write access or on an approver list"); process.exit(0); }
try {
  if (/^\s*\/missed\b/.test(text)) {
    const r = parseRejection(text.replace(/^\s*\/missed\s*/, ""));
    if (!r) { comment(id, `**Not recorded.** Write it like this:\n\n\`/missed qa: what was wrong, and where\`\n\nName the agent that should have found or prevented it: ${Object.keys(STAGES).map((s) => `\`${s}\``).join(", ")}. It needs at least 10 characters.`); process.exitCode = 1; }
    else { log(config, id, { event: "missed", by: user, to: r.stage, text: r.reason }); comment(id, `Recorded for the ${STAGES[r.stage].title}. Nothing was started. To have it fixed, use \`/reject\` or write a new ticket.`); }
  } else if (!/^\s*\/resume\b/.test(text)) { if (!sendBack({ config, id, user, text })) process.exitCode = 1; } else {
    const [, amount, reason] = text.match(/^\s*\/resume\s+\$?(\d{1,4}(?:\.\d{1,2})?)\s*:\s*(\S[\s\S]{9,})$/) ?? [];
    const r = !isApprover(config, "techLead", user) ? { problem: "only someone on the techLead list can do this" } : !amount ? { problem: "it needs a new limit and a reason of at least 10 characters" }
      : withLedger(config, `${process.env.GITHUB_REPOSITORY}#${id}: resume`, (l) => resume(l, { repo: process.env.GITHUB_REPOSITORY, id, limit: Number(amount), reason: reason.trim().slice(0, 500), by: user, now: Date.now(), budget: config.budget }));
    log(config, id, { event: r.problem ? "resume refused" : "resumed", by: user, limit: Number(amount) || undefined, reason: reason?.trim(), to: r.stage });
    if (r.problem) { comment(id, `**Not resumed:** ${r.problem}.\n\n${RESUME_HELP(config)}`); process.exitCode = 1; } else {
      if (api(`issues/${id}`).labels.some((l) => l.name === STOP_LABEL)) gh("issue", "edit", id, "--remove-label", STOP_LABEL);
      dispatch(r.stage, id, r.round);
      comment(id, `Resumed by ${user}, with a new limit of $${amount}. The ${STAGES[r.stage].title} continues from the saved work.`);
    }
  }
} catch (e) {
  // Said on the ticket, because nobody looks at the Actions tab after a comment.
  console.error(e.message);
  comment(id, "**This could not be finished**, so no agent was started. Approvals may be open again. The reason is in the Actions tab. Fix it, then write the comment again.");
  process.exitCode = 1;
}
