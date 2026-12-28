// The only step that writes to the repository. It runs no agent and no project code.
// Env: STAGE, ISSUE, BASE_SHA, DEFAULT_BRANCH, AGENTIC_TEST_ENV. Reads .agentic-run/changes.patch and result.json
import fs from "node:fs";
import path from "node:path";
import { RUN_DIR, STAGES, api, comment, forbiddenPaths, gh, git, output, SECRET, secretValues, pullRequest, readConfig, ticketId } from "./lib.mjs";
import { planReasons } from "./loop.mjs";
const stage = process.env.STAGE, id = ticketId(process.env.ISSUE), branch = `agent/${id}`, config = readConfig(), { title, clears } = STAGES[stage];
const patch = path.join(RUN_DIR, "changes.patch");
let sha = process.env.BASE_SHA, changed = false;
if (fs.existsSync(patch) && fs.statSync(patch).size) {
  git("checkout", "--quiet", "-B", branch, sha);
  git("apply", "--index", "--binary", "--whitespace=nowarn", patch);
  const raw = git("diff", "--cached", "--raw", "--no-renames", "-z").split("\0").filter(Boolean);
  const files = [], links = [], added = [];
  for (let i = 0; i < raw.length; i += 2) { files.push(raw[i + 1]); if (["120000", "160000"].includes(raw[i].split(" ")[1])) links.push(raw[i + 1]); if (raw[i].endsWith(" A")) added.push(raw[i + 1]); }
  let bad = [...new Set([...forbiddenPaths(stage, id, files, config.appDir, config.studioDir, process.env.MODE), ...links])];
  // A new test file that QA put in the wrong folder is left out, so a paid report is not lost for it. Anything else still stops the run.
  const tests = path.posix.join(config.appDir, "tests/"), extra = stage === "qa" ? bad.filter((f) => added.includes(f) && f.startsWith(tests)) : [];
  if (extra.length && extra.length === bad.length) {
    git("rm", "--quiet", "--cached", "--force", "--", ...extra.map((f) => `:(literal)${f}`));
    for (const f of extra) fs.rmSync(f, { force: true });
    files.splice(0, files.length, ...files.filter((f) => !extra.includes(f))); bad = [];
    comment(id, `**${title}: ${extra.length} file(s) left out**\n\nTests belong in \`${tests}e2e/\`. The rest was saved:\n${extra.slice(0, 30).map((f) => `- \`${f.replace(/[`\r\n]/g, "")}\``).join("\n")}`);
  }
  if (bad.length) {
    comment(id, `**${title}: changes not saved**\n\nThe agent changed files outside its job, so nothing was pushed:\n${bad.slice(0, 30).map((f) => `- \`${f.replace(/[`\r\n]/g, "")}\``).join("\n")}`);
    console.error(`Blocked: ${bad.join(", ")}`);
    process.exit(1);
  }
  // A plan that calls the ticket large or risky needs the tech lead first, so only the plan is saved and not the code.
  const planFile = `specs/${id}/technical-plan.md`, show = (f) => { try { return git("show", `:${f}`); } catch { return ""; } };
  if (stage === "js-developer" && process.env.MODE === "record" && files.some((f) => f !== planFile) && planReasons(show(`specs/${id}.md`), config, show(planFile)).length) {
    const plan = show(planFile);
    git("reset", "--quiet", "--hard", sha); fs.mkdirSync(path.dirname(planFile), { recursive: true }); fs.writeFileSync(planFile, plan); git("add", "--", planFile);
    files.splice(0, files.length, ...git("diff", "--cached", "--name-only", "-z").split("\0").filter(Boolean));
    comment(id, `**${title}: only the plan was saved**\n\nIts plan calls this ticket large or risky, so the code it wrote was left out. The tech lead must approve the plan first.`);
  }
  const lines = git("diff", "--cached", "--no-ext-diff", "--no-textconv", "--text", "-U0").split("\n").filter((l) => l.startsWith("+")).join("\n");
  // The test settings are compared exactly, because not every key has a shape we know.
  if (SECRET.test(lines) || secretValues(process.env.AGENTIC_TEST_ENV).some((v) => lines.includes(v))) {
    comment(id, `**${title}: changes not saved**\n\nThe changes contain something that looks like a key, so nothing was pushed. Check whether it is real, and replace it if so.`);
    console.error("Blocked: possible key in the changes");
    process.exit(1);
  }
  if (files.length) {
    git("-c", "user.name=github-actions[bot]", "-c", "user.email=41898282+github-actions[bot]@users.noreply.github.com", "commit", "--quiet", "--no-verify", "-m", `${title}: ticket ${id}`);
    git("push", "--quiet", "origin", `HEAD:refs/heads/${branch}`);
    sha = git("rev-parse", "HEAD").trim();
    changed = true;
  }
}
if (changed) {
  // New output needs a new approval.
  const labels = api(`issues/${id}`).labels.map((l) => l.name);
  for (const label of clears) if (labels.includes(label)) gh("issue", "edit", id, "--remove-label", label);
  if (!pullRequest(id, "open")) {
    const body = path.join(RUN_DIR, "pr.md");
    fs.writeFileSync(body, `Refs #${id}\n\nWork from the delivery agents. Requirements: \`specs/${id}.md\`.\n\nThe tech lead approves and merges this. Agents cannot.`);
    const create = (...more) => gh("pr", "create", "--head", branch, "--base", process.env.DEFAULT_BRANCH, "--title", `Ticket ${id}: ${api(`issues/${id}`).title}`.slice(0, 200), "--body-file", body, ...more);
    // Private repositories on the Free plan have no draft pull requests.
    try { create("--draft"); } catch (e) { if (!/draft/i.test(String(e.stderr))) throw e; create(); }
  }
}
output({ sha, changed });
