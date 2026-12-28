// Saves the agent's changes as a patch, without the files that came from the default branch.
import { execFileSync } from "node:child_process";
import { ROOT, git, saveRun } from "./lib.mjs";
git("add", "--all", "--", ".");
git("reset", "--quiet", "HEAD", "--", ".agentic", ".claude", ".github", ".agentic-run", ":(glob)**/.env");
saveRun("changes.patch", execFileSync("git", ["diff", "--cached", "--binary", "--no-renames", "--no-ext-diff", "--no-color", "HEAD"], { cwd: ROOT, maxBuffer: 1024 ** 3 }));
