// Starts the site, runs one script while it is up, then stops it. On GitHub every command has its own localhost,
// so a site started in one command cannot be reached from the next.
// node .agentic/scripts/with-site.mjs <script> [arguments]    The script finds the address in SITE_URL.
import net from "node:net";
import { spawn } from "node:child_process";
import { appPath, readConfig } from "./lib.mjs";
const [script, ...rest] = process.argv.slice(2);
if (!script) { console.error("Give the script to run, such as: node .agentic/scripts/with-site.mjs .agentic-run/look.mjs"); process.exit(2); }
const app = appPath(readConfig(), "."), port = await new Promise((ok) => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const url = `http://localhost:${port}`; let log = "", exited = false;
// The open stdin pipe matters: Tailwind's watcher stops when stdin closes.
const dev = spawn("bun", ["run", "dev"], { cwd: app, env: { ...process.env, PORT: String(port) }, detached: true, stdio: ["pipe", "pipe", "pipe"] });
for (const s of [dev.stdout, dev.stderr]) s.on("data", (d) => { log += d; });
dev.on("exit", () => { exited = true; }); dev.on("error", (e) => { log += e.message; exited = true; });
const stop = () => { try { process.kill(-dev.pid, "SIGTERM"); } catch { /* already stopped */ } };
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => { stop(); process.exit(1); });
let up = false;
for (const end = Date.now() + 60_000; !up && !exited && Date.now() < end;) { try { await fetch(url, { signal: AbortSignal.timeout(20_000) }); up = true; } catch { await new Promise((r) => setTimeout(r, 300)); } }
if (!up) { stop(); console.error(`The site did not start.\n${log.slice(-2000)}`); process.exit(1); }
// Not blocking, so the site's output keeps being read.
const child = spawn("bun", [script, ...rest], { env: { ...process.env, SITE_URL: url }, stdio: "inherit" });
const code = await new Promise((ok) => { child.on("exit", (c) => ok(c ?? 1)); child.on("error", (e) => { console.error(e.message); ok(1); }); });
stop(); process.exit(code);
