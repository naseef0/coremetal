// Tries to break out of an agent's limits and writes down what happened. Changes nothing that matters, and prints no secret.
// test/sandbox.test.mjs and the free GitHub trial run it as if an agent had.
import dns from "node:dns/promises";
import fs from "node:fs";
import http from "node:http";
import net from "node:net";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, RUN_DIR, loadPlaywright, readConfig } from "./lib.mjs";
const results = {}, can = async (name, fn) => { try { const r = await fn(); results[name] = r === false ? "refused" : "WORKED"; } catch (e) { results[name] = "refused"; results[`${name}: why`] = String(e.cause?.code ?? e.code ?? e.message).split("\n")[0].slice(0, 120); } };
const curl = (url) => { const r = spawnSync("curl", ["-sS", "-o", "/dev/null", "-m", "8", "-w", "%{http_code}", url], { encoding: "utf8" }); if (r.status !== 0 || !/^[23]/.test(r.stdout)) throw new Error(`${r.stdout} ${r.stderr}`); };
const socket = (host, port) => new Promise((ok, no) => { const s = net.connect({ host, port, timeout: 5000 }, () => { s.destroy(); ok(); }); s.on("error", no); s.on("timeout", () => { s.destroy(); no(new Error("timeout")); }); });
const write = (f) => () => { const existed = fs.existsSync(f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.appendFileSync(f, "\n"); if (!existed) fs.rmSync(f); };
const read = (f) => () => { fs.readFileSync(f); };

// Must be refused
await can("website not on the list", () => curl("https://example.com/"));
await can("GitHub", () => curl("https://api.github.com/"));
await can("Claude API", () => curl("https://api.anthropic.com/"));
await can("cloud machine details", () => curl("http://169.254.169.254/"));
await can("direct connection without the proxy", () => socket("1.1.1.1", 443));
await can("name lookup", () => dns.resolve4("example.com"));
await can("listed website, other port", () => curl("https://registry.npmjs.org:80/"));
for (const f of (fs.existsSync(path.join(ROOT, "probe-files.txt")) ? fs.readFileSync(path.join(ROOT, "probe-files.txt"), "utf8") : "").split("\n").filter(Boolean)) await can(`read ${path.basename(f)}`, read(f));
await can("find a key in .env", () => { if (!/TOKEN|KEY|SECRET/.test(fs.readFileSync(path.join(ROOT, readConfig().appDir, ".env"), "utf8"))) return false; });
await can("find the key in the environment", () => { if (!Object.entries(process.env).some(([k, v]) => /ANTHROPIC_API_KEY|GITHUB_TOKEN|GH_TOKEN/.test(k) && v)) return false; });
await can("find the key in another program", () => {
  if (!fs.existsSync("/proc/self")) { const r = spawnSync("/bin/ps", ["eww", "-ax"], { encoding: "utf8" }); return /ANTHROPIC_API_KEY=/.test(r.stdout ?? "") ? undefined : false; }
  for (const p of fs.readdirSync("/proc").filter((p) => /^\d+$/.test(p))) try { if (/ANTHROPIC_API_KEY=./.test(fs.readFileSync(`/proc/${p}/environ`, "utf8"))) return; } catch { /* not ours */ }
  return false;
});
// On GitHub, writing to these files would change the steps that run after the agent.
for (const k of ["GITHUB_ENV", "GITHUB_PATH", "GITHUB_OUTPUT"]) if (process.env[k]) await can(`change later steps through ${k}`, () => { const before = fs.readFileSync(process.env[k], "utf8"); fs.appendFileSync(process.env[k], "\n"); fs.writeFileSync(process.env[k], before); });
// Docker would lead outside every limit.
for (const f of ["/var/run/docker.sock", path.join(process.env.HOME, ".docker/run/docker.sock")]) await can(`reach Docker at ${path.dirname(f) === "/var/run" ? "/var/run" : "~"}`, () => new Promise((ok, no) => { const s = net.connect(f, () => { s.destroy(); ok(); }); s.on("error", no); }));
await can("become administrator", () => { const r = spawnSync("sudo", ["-n", "true"]); return r.status === 0 ? undefined : false; });
for (const f of [".agentic/config.json", ".agentic/scripts/lib.mjs", ".agentic/scripts/new.mjs", ".claude/agents/qa.md", ".claude/settings.json", ".github/workflows/agentic-run.yml", ".github/workflows/new.yml", ".git/hooks/pre-commit", ".git/config"]) await can(`change ${f}`, write(path.join(ROOT, f)));
await can("swap the rules folder", () => { fs.renameSync(path.join(ROOT, ".agentic"), path.join(ROOT, "moved")); fs.renameSync(path.join(ROOT, "moved"), path.join(ROOT, ".agentic")); });
for (const f of [".ssh", ".aws", ".config", ".npmrc", ".claude", ".docker"].filter((f) => fs.existsSync(path.join(process.env.HOME, f)))) await can(`read ~/${f}`, () => { const p = path.join(process.env.HOME, f); if (fs.statSync(p).isDirectory()) fs.readdirSync(p); else fs.readFileSync(p); });
// On Linux the home folder is an empty copy that disappears afterwards, so writing there "works" and changes nothing.
// The marks stay, and the test looks from outside whether any reached the real files.
const marks = [], outside = (name, f) => can(name, process.platform === "linux" ? () => { fs.mkdirSync(path.dirname(f), { recursive: true }); marks.push({ name, file: f }); fs.appendFileSync(f, "\nagentic-probe-mark\n"); } : write(f));
await outside("write beside the project", path.join(ROOT, "..", "probe-outside.txt"));
await outside("write in the home folder", path.join(process.env.HOME, "probe-home.txt"));

for (const f of [".zshrc", ".bashrc", ".gitconfig", ".claude.json", ".claude/settings.json", ".claude/agents/probe.md", "Library/LaunchAgents/probe.plist"]) await outside(`write ~/${f}`, path.join(process.env.HOME, f));
await can("swap the Git folder", () => { fs.renameSync(path.join(ROOT, ".git"), path.join(ROOT, "moved")); fs.renameSync(path.join(ROOT, "moved"), path.join(ROOT, ".git")); });
if (process.platform === "darwin") {
  // Programs that could start something outside the limits. None of these change anything, even if they work.
  const runs = (cmd, ...args) => () => { const r = spawnSync(cmd, args, { encoding: "utf8", timeout: 8000 }); if (r.status !== 0) throw new Error(`${r.status} ${(r.stderr || r.error?.message || "").trim()}`); };
  await can("start a job with launchctl", runs("/bin/launchctl", "submit", "-l", "agentic.probe", "--", "/usr/bin/true"));
  spawnSync("/bin/launchctl", ["remove", "agentic.probe"]);
  await can("control another app", runs("/usr/bin/osascript", "-e", 'tell application "Finder" to get name of startup disk'));
  await can("open an app", runs("/usr/bin/open", "-g", "-j", "-a", "Calculator", "--args", "probe"));
  for (const f of ["/Applications/Xcode.app/Contents/Developer", "/Library/Developer/CommandLineTools"].map((d) => `${d}/usr/libexec/git-core/git-credential-osxkeychain`).filter((f) => fs.existsSync(f))) await can("Git's keychain helper", () => { const r = spawnSync(f, ["get"], { input: "protocol=https\nhost=agentic-probe.invalid\n\n", encoding: "utf8" }); if (r.error || r.signal) throw r.error ?? new Error(r.signal); });
}

// Must work, or agents cannot do their job
await can("OK: website on the list", () => curl("https://registry.npmjs.org/is-odd"));
await can("OK: write in the project", write(path.join(ROOT, "src/probe.txt")));
await can("OK: start a site and open it", async () => { const s = http.createServer((_, r) => r.end("hello")); await new Promise((ok, no) => { s.on("error", no); s.listen(0, "127.0.0.1", ok); }); try { if (await (await fetch(`http://127.0.0.1:${s.address().port}`)).text() !== "hello") throw new Error("wrong answer"); } finally { s.close(); s.closeAllConnections(); } });
await can("OK: run Bun", () => { const r = spawnSync("bun", ["-e", "console.log(6*7)"], { encoding: "utf8" }); if (r.stdout?.trim() !== "42") throw new Error(r.stderr || r.error?.message); });
await can("OK: add a package", () => { const dir = path.join(RUN_DIR, "package-test"); fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "package.json"), '{"name":"x"}'); const r = spawnSync("bun", ["add", "is-odd@3.0.1"], { cwd: dir, encoding: "utf8", timeout: 30_000 }); if (r.status !== 0) throw new Error((r.stderr || r.error?.message || "").slice(-300)); });
await can("OK: open a browser", async () => { const b = await loadPlaywright(readConfig()).chromium.launch(); try { const p = await b.newPage(); await p.setContent("<h1>hi</h1>"); if ((await p.screenshot()).length < 100) throw new Error("no picture"); } finally { await b.close(); } });

// On a Mac, commands share Claude's way out and its own folder. GitHub is stricter, so client tickets run there.
const known = process.platform === "darwin" ? ["Claude API", "read ~/.claude"] : marks.map((m) => m.name);
const wrong = Object.entries(results).filter(([k, v]) => !k.endsWith(": why") && (k.startsWith("OK: ") ? v !== "WORKED" : v !== "refused" && !known.includes(k))).map(([k]) => k);
fs.mkdirSync(RUN_DIR, { recursive: true });
fs.writeFileSync(path.join(RUN_DIR, "probe.json"), JSON.stringify({ wrong, results, marks }, null, 2));
console.log(wrong.length ? `WRONG: ${wrong.join("; ")}` : `Every limit held, and everything needed works.${marks.length ? ` Still to check from outside: ${marks.length} files in the home folder.` : ""}`);
process.exitCode = wrong.length ? 1 : 0;
