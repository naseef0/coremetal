// Writes the settings that are not secret to the site's .env, for the agents and the checks. Env: PUBLIC_ENV, in .env format
import fs from "node:fs";
import { appPath, publicSettings, readConfig } from "./lib.mjs";
const config = readConfig(), { values, leftOut } = publicSettings(config, process.env.PUBLIC_ENV);
if (leftOut.length) console.log(`Left out, because publicSettings in .agentic/config.json does not name them: ${leftOut.join(", ")}`);
if (Object.keys(values).length) fs.writeFileSync(appPath(config, ".env"), Object.entries(values).map(([k, v]) => `${k}=${JSON.stringify(v)}\n`).join(""));
