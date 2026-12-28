// node .agentic/scripts/check-spec.mjs <ticket-id> [--draft]
import fs from "node:fs";
import path from "node:path";
import { ROOT, draftProblems, flag, specProblems, ticketId } from "./lib.mjs";
const id = ticketId(process.argv[2]);
const problems = specProblems(fs.readFileSync(path.join(ROOT, `specs/${id}.md`), "utf8"), { draft: flag("draft") });
if (fs.existsSync(path.join(ROOT, `specs/${id}/content.csv`)) && !fs.readFileSync(path.join(ROOT, `specs/${id}.md`), "utf8").includes(`specs/${id}/content.csv`)) problems.push(`the requirements must name specs/${id}/content.csv as the approved copy`);
const raw = path.join(ROOT, `specs/${id}/source/raw`);
const drafts = fs.existsSync(raw) ? draftProblems(fs.readdirSync(raw).filter((f) => f.endsWith(".csv")).map((name) => ({ name, csv: fs.readFileSync(path.join(raw, name), "utf8") }))) : [];
if (flag("draft")) drafts.forEach((d) => console.log(`NOTE ${d}`)); else problems.push(...drafts);
problems.forEach((p) => console.error(`FAIL ${p}`));
if (!problems.length) console.log("Requirements file is valid.");
process.exitCode = problems.length ? 1 : 0;
