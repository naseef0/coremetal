// Copies ready-made parts into the site. Never replaces a file that is there. See parts.md in the streakjs skill.
// node .agentic/scripts/part.mjs form tracking links sanity
import fs from "node:fs";
import path from "node:path";
import { ROOT, appPath, readConfig } from "./lib.mjs";
const PARTS = {
  form: ["components/FormScript.tsx", "constants.ts"],
  tracking: ["widgets/Tracking.tsx", "constants.ts"],
  links: ["widgets/PageLinks.tsx"],
  sanity: ["services/sanity.ts", "utils/content.ts", "utils/content.test.ts"],
};
const names = process.argv.slice(2), unknown = names.filter((n) => !Object.hasOwn(PARTS, n));
if (!names.length || unknown.length) { console.error(`${unknown.length ? `Unknown: ${unknown.join(", ")}. ` : ""}Choose from: ${Object.keys(PARTS).join(", ")}`); process.exit(2); }
const config = readConfig(), from = path.join(ROOT, ".agentic/parts");
for (const file of new Set(names.flatMap((n) => PARTS[n]))) {
  const to = appPath(config, "src", file), shown = path.relative(ROOT, to);
  if (fs.existsSync(to)) { console.log(file === "constants.ts" ? `${shown} exists. Add what is missing from this:\n${fs.readFileSync(path.join(from, file), "utf8")}` : `${shown} exists and was left as it is. Compare it with ${path.relative(ROOT, path.join(from, file))}`); continue; }
  fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(path.join(from, file), to); console.log(`Copied ${shown}`);
}
if (names.includes("sanity")) console.log("Also run, beside the site's package.json: bun add -d -E groq-js@2.0.4");
