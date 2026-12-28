// Records the old website before the agent starts, because agents cannot reach websites themselves. Env: STAGE, ISSUE
// The ticket names it on a line of its own: "Live site address" or "Old website", then the address.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, RUN_DIR, oldSite, ticketHosts, ticketId } from "./lib.mjs";
const id = ticketId(process.env.ISSUE), read = (f) => { try { return fs.readFileSync(path.join(RUN_DIR, f), "utf8"); } catch { return ""; } };
const job = { "business-analyst": [`specs/${id}/reference`, "200"], "site-planner": [`specs/${id}/planning/old-site`, "60"] }[process.env.STAGE], url = oldSite(read("ticket.md"));
// On GitHub the list holds only addresses written by people.
const hosts = process.env.GITHUB_ACTIONS ? JSON.parse(read("crawl-hosts.json") || "[]") : ticketHosts(read("ticket.md"));
if (!job || !url) console.log("The ticket names no old website.");
else if (fs.existsSync(path.join(ROOT, job[0], "pages.json"))) console.log("The old website was recorded before.");
else process.exitCode = spawnSync(process.execPath, [".agentic/scripts/crawl-site.mjs", url, "--out", job[0], "--max", job[1]], { cwd: ROOT, stdio: "inherit", timeout: 25 * 60_000, env: { ...process.env, AGENTIC_CRAWL_HOSTS: hosts.join(",") } }).status ?? 1;
