// Builds and posts the release document and records the result on the merged commit. Env: ISSUE, SHA, PREVIOUS, QUALITY, DEFAULT_BRANCH
import fs from "node:fs";
import path from "node:path";
import { FEEDBACK_MARK, RELEASE_STATUS, RUN_DIR, api, apiAll, checkName, comment, gh, git, pullRequest, quiet, readConfig, secretValues, setStatus, stopText, ticketId } from "./lib.mjs";
import { RESUME_HELP, closeRun } from "./ledger.mjs";
import { gather, releaseDoc, usableNotes } from "./release-doc.mjs";
const id = ticketId(process.env.ISSUE), sha = process.env.SHA, config = readConfig();
const read = (f) => { try { return fs.readFileSync(path.join(RUN_DIR, f), "utf8"); } catch { return ""; } };
const json = (f) => { try { return JSON.parse(read(f)); } catch { return null; } };
const result = json("result.json") ?? { status: "error", summary: "The agent run failed." };
const quality = json("quality.json"), previous = process.env.PREVIOUS;
// First, so an earlier result cannot stay if something below fails.
if (api(`issues/${id}`).labels.some((l) => l.name === "production-ready")) gh("issue", "edit", id, "--remove-label", "production-ready");
setStatus(sha, RELEASE_STATUS, false, "The checklist is being made");
// Without these the document says that a person must look. The branch may be gone after the merge, but GitHub still has its last commit.
let head = "", comments = [];
try { const pr = pullRequest(id, "merged"); if (pr?.mergeCommit?.oid === sha && /^[0-9a-f]{40}$/.test(pr.headRefOid)) { git("fetch", "--quiet", "origin", pr.headRefOid); head = pr.headRefOid; } comments = apiAll(`issues/${id}/comments?per_page=100`); } catch (e) { console.error(e.message); }
const { doc, ok: met } = releaseDoc({ id, config, merged: sha, previous, notes: usableNotes(result), ...gather({ id, config, merged: sha, previous, quality, head, comments }) });
const checks = process.env.QUALITY === "success", ok = checks && met;
const failed = (Array.isArray(quality?.results) ? quality.results : []).filter((r) => r?.status === "fail").map((r) => `- ${checkName(r)}`);
let money = null;
try { money = closeRun(config, id, result, { commit: sha }); } catch (e) { console.error(e.message); }
if (money?.stopped) gh("issue", "edit", id, "--add-label", "needs-developer");
setStatus(sha, RELEASE_STATUS, ok, ok ? "Checklist complete" : "Checklist not complete");
const who = config.approvers.releaseOwner.map((u) => `@${u}`).join(" ");
comment(id, `${FEEDBACK_MARK}\n${ok ? `${who} ready for your decision on \`${sha.slice(0, 7)}\`. First check every item marked "Needs a person". To sign off, add the \`production-ready\` label. To send it back, comment \`/reject release: what is wrong\`.` : `**Not production ready.** ${checks ? "Some checklist items are not met." : `Final checks failed:\n${failed.join("\n")}`}\n\nFix this in a new ticket or by hand, then run the Release stage again.`}${result.status === "error" && result.cause ? `\n\nOnly the release notes are missing: ${stopText(result.cause === "budget" && process.env.LIMITED_BY === "month" ? "month" : result.cause, result.until)}` : ""}\n\n${money?.stopped ? `${RESUME_HELP(config)}\n\n` : ""}${(money?.lines ?? ["The cost of this run could not be saved in the shared budget. The amount set aside for it stays counted."]).join("\n\n")}\n\n${ok ? "**Expected next cost:** nothing. No agent runs after this approval.\n\n" : ""}${quiet(doc, secretValues(process.env.AGENTIC_TEST_ENV))}`);
if (!ok) process.exitCode = 1;
