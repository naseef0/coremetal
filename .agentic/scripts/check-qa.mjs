// node .agentic/scripts/check-qa.mjs <ticket-id>
import fs from "node:fs";
import path from "node:path";
import { ROOT, changedCode, qaProblems, readConfig, ticketId } from "./lib.mjs";
import { shortProblems } from "./loop.mjs";
const id = ticketId(process.argv[2]);
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
let sections = null; try { sections = JSON.parse(read(`specs/${id}/evidence/sections.json`)); } catch { /* no comparison was made */ }
const problems = qaProblems(read(`specs/${id}.md`), read(`specs/${id}/qa-report.md`), changedCode(id, "HEAD"), sections, !shortProblems(read(`specs/${id}.md`), readConfig()).length);
problems.forEach((p) => console.error(`FAIL ${p}`));
if (!problems.length) console.log("Every criterion passes, and no design fault must be fixed.");
process.exitCode = problems.length ? 1 : 0;
