// Runs only some browser tests: this ticket's own, and those of earlier tickets that you name. For QA on the short route.
// The checks after the push still run every browser test, without Claude.
// node .agentic/scripts/some-tests.mjs <ticket-id> [part of a file name ...]    Such as: some-tests.mjs 12 1-header 3-pictures
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { ROOT, RUN_DIR, appPath, readConfig, ticketId, trackingSetting } from "./lib.mjs";
import { studioCheck } from "./studio-lib.mjs";
const [ticket, ...parts] = process.argv.slice(2), id = ticketId(ticket), config = readConfig(), app = appPath(config), folder = path.join(app, "tests/e2e");
const all = fs.existsSync(folder) ? fs.readdirSync(folder).filter((f) => f.endsWith(".e2e.ts")).sort() : [];
const unknown = parts.filter((p) => !all.some((f) => f.includes(p))), files = all.filter((f) => f.startsWith(`${id}-`) || parts.some((p) => f.includes(p)));
if (unknown.length || !files.length) { console.error(`${unknown.length ? `No test file is named like: ${unknown.join(", ")}` : `Ticket ${id} has no tests yet`}.\nThere are: ${all.join(", ") || "none"}`); process.exit(2); }
if (process.env.LIST_ONLY) { console.log(files.join("\n")); process.exit(0); }
if (!process.env.SITE_URL) {
  // The same made-up tracking IDs as in the full checks.
  const specs = path.join(ROOT, "specs"), env = { ...process.env, CI: process.env.CI ?? "1" };
  for (const f of fs.readdirSync(specs).filter((f) => /^\d+\.md$/.test(f))) { const name = trackingSetting(fs.readFileSync(path.join(specs, f), "utf8")); if (name) env[name] = "GTM-TEST000"; }
  // The approved content, as in the full checks. Without it the site is empty, and every test waits for texts that never come.
  if (config.studioDir) {
    const imports = path.join(ROOT, config.studioDir, "import"), content = path.join(RUN_DIR, "sanity-content.ndjson");
    const studio = studioCheck({ id, imports: fs.existsSync(imports) ? fs.readdirSync(imports) : [], due: false });
    if (studio.args) { const r = spawnSync(process.execPath, [path.join(ROOT, ".agentic/scripts/check-studio.mjs"), ...studio.args], { cwd: ROOT, env, encoding: "utf8" }); if (r.status) { console.error(`The content for Sanity is not ready, so no test ran.\n${r.stdout}${r.stderr}`); process.exit(1); } }
    if (fs.existsSync(content)) env.SANITY_CONTENT_FILE = content; else delete env.SANITY_CONTENT_FILE;
  }
  process.exit(spawnSync(process.execPath, [path.join(ROOT, ".agentic/scripts/with-site.mjs"), fileURLToPath(import.meta.url), id, ...parts], { cwd: ROOT, env, stdio: "inherit" }).status ?? 1);
}
console.log(`Running ${files.length} of ${all.length} test files: ${files.join(", ")}`);
process.exit(spawnSync("bunx", ["--no-install", "playwright", "test", ...files.map((f) => `tests/e2e/${f}`)], { cwd: app, env: { ...process.env, BASE_URL: process.env.SITE_URL }, stdio: "inherit" }).status ?? 1);
