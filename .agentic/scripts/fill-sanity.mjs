// Fills the test dataset with the ticket's content. Runs no agent and no project code. Never touches documents that exist.
// On GitHub: after the JS Developer's checks pass, with the secret SANITY_TEST_TOKEN. Yourself: with your own Sanity login.
// node .agentic/scripts/fill-sanity.mjs <ticket-id>
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, appPath, output, readConfig, testDatasetProblem, ticketId } from "./lib.mjs";
import { importProblems, parseNdjson, sampleProblems, withPictures } from "./studio-lib.mjs";
const config = readConfig(), id = ticketId(process.argv[2] ?? process.env.ISSUE), github = Boolean(process.env.GITHUB_ACTIONS), token = process.env.SANITY_TEST_TOKEN;
// Filling is extra: a problem here is reported, and the ticket goes on.
const end = (state, message, documents = 0) => { console.log(message); output({ state, documents }); process.exit(state === "failed" && !github ? 1 : 0); };
if (process.env.SANITY_AUTH_TOKEN === "none") { console.error("Agents may not write to Sanity"); process.exit(1); }
if (!config.studioDir || !config.sanityTest?.projectId) end("off", "sanityTest is not set in .agentic/config.json, so nothing was filled.");
const wrong = testDatasetProblem(config.sanityTest);
if (wrong) end("failed", `Not filled: ${wrong}`);
if (github && !token) end("no-token", "The secret SANITY_TEST_TOKEN is not set, so nothing was filled.");
const { projectId, dataset } = config.sanityTest, folder = path.join(ROOT, config.studioDir, "import"), problems = [];
const docs = [`${id}.ndjson`, `${id}-sample.ndjson`].filter((f) => fs.existsSync(path.join(folder, f))).flatMap((f) => { const r = parseNdjson(fs.readFileSync(path.join(folder, f), "utf8")); problems.push(...r.problems, ...importProblems(r.docs), ...(f.includes("sample") ? sampleProblems(r.docs) : [])); return r.docs; }).map((d) => withPictures(d, appPath(config, "public"), problems));
if (problems.length) end("failed", `Not filled: the import file has ${problems.length} problem(s). Run check-studio.mjs ${id} to see them.`);
if (!docs.length) end("off", `Ticket ${id} has no content for Sanity.`);
// Outside the project, so the command cannot load the project's own Sanity settings.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fill-sanity-"));
fs.writeFileSync(path.join(tmp, "content.ndjson"), docs.map((d) => JSON.stringify(d)).join("\n"));
const env = { PATH: process.env.PATH, HOME: process.env.HOME, CI: "1", ...(token ? { SANITY_IMPORT_TOKEN: token, SANITY_AUTH_TOKEN: token } : {}) };
// Never the copy in the project: an agent can change that folder. The version is the same as in agentic-run.yml.
const [command, ...first] = github ? ["sanity"] : ["npx", "--yes", "@sanity/cli@8.43.1"];
const r = spawnSync(command, [...first, "dataset", "import", "content.ndjson", "--project", projectId, "--dataset", dataset, "--missing"], { cwd: tmp, env, encoding: "utf8", timeout: 9 * 60_000 });
fs.rmSync(tmp, { recursive: true, force: true });
const said = `${r.stdout ?? ""}${r.stderr ?? ""}${r.error?.message ?? ""}`;
if (r.status !== 0) end("failed", `Not filled. Sanity's importer said:\n${(token ? said.replaceAll(token, "[hidden]") : said).replace(/^::/gm, "| ::").slice(-1500)}`);
end("filled", `Filled the dataset "${dataset}": ${docs.length} documents. Any that already existed were left as they are.`, docs.length);
