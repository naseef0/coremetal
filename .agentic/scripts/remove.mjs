// Removes one file that is no longer used, if this agent may change it. Agents have no other way to delete.
// node .agentic/scripts/remove.mjs <file>
import fs from "node:fs";
import path from "node:path";
import { ROOT, forbiddenPaths, git, readConfig, ticketId } from "./lib.mjs";
const config = readConfig(), root = fs.realpathSync(ROOT), given = path.resolve(root, process.argv[2] ?? "");
const stop = (m) => { console.error(`FAIL ${m}`); process.exit(1); };
if (!fs.existsSync(given) || !fs.lstatSync(given).isFile()) stop("give one file that exists");
const file = path.relative(root, fs.realpathSync(given)).split(path.sep).join("/");
if (file.startsWith("..") || file !== path.relative(root, given).split(path.sep).join("/")) stop("the file must be inside the project");
if (forbiddenPaths(process.env.STAGE, ticketId(process.env.ISSUE), [file], config.appDir, config.studioDir).length) stop(`you may not change ${file}`);
// A file that Git does not know could not be brought back.
if (!git("ls-files", "--", file).trim() && !/\/(src|public|schemaTypes)\//.test(`/${file}`)) stop(`${file} is not in Git, so it could not be restored`);
fs.rmSync(given);
console.log(`Removed ${file}`);
