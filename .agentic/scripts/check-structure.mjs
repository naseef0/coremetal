// Checks that sitemap, handler, layout and widget names match. streak-forge validate does not do this.
// node .agentic/scripts/check-structure.mjs [app folder]
import fs from "node:fs";
import path from "node:path";
import { appPath, readConfig, sharedValueProblems } from "./lib.mjs";

const app = process.argv[2] ? path.resolve(process.argv[2]) : appPath(readConfig());
const errors = new Set(), warnings = new Set();
const read = (f) => fs.readFileSync(f, "utf8");
const names = (dir) => fs.existsSync(dir) ? new Set(fs.readdirSync(dir)) : new Set();
const cache = {};
// Reads directory listings, so upper and lower case must match even on macOS.
const find = (kind, name) => {
  const full = path.join(app, "src", kind, name), dir = path.dirname(full);
  cache[dir] ??= names(dir);
  const file = [".tsx", ".ts", ".jsx", ".js"].map((e) => path.basename(full) + e).find((f) => cache[dir].has(f));
  return file ? path.join(dir, file) : null;
};
const walk = (dir) => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
const noComments = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|\s)\/\/.*$/gm, "$1");

let sitemap;
try { sitemap = JSON.parse(read(path.join(app, "streak.sitemap.json"))); if (!Array.isArray(sitemap)) throw new Error("it must be a list"); }
catch (e) { console.error(`FAIL streak.sitemap.json cannot be read: ${e.message}`); process.exit(1); }

const ids = new Map(), urls = new Set(), slots = new Map();
for (const { url, renderConfig: r } of sitemap) {
  if (!r?.renderId) { errors.add(`${url}: renderId is missing`); continue; }
  if (!r.version) errors.add(`${url}: version is missing, so build will fail`);
  if (ids.has(r.renderId)) errors.add(`renderId "${r.renderId}" is used by ${ids.get(r.renderId)} and ${url}`);
  ids.set(r.renderId, url);
  if (urls.has(url)) errors.add(`url "${url}" is listed twice`);
  urls.add(url);
  if (r.dataHandler && !find("handlers", r.dataHandler)) errors.add(`handler "${r.dataHandler}" has no file`);
  const layout = find("layouts", r.rootLayout ?? "");
  if (!layout) { errors.add(`layout "${r.rootLayout}" has no file`); continue; }
  if (!slots.has(layout)) {
    const src = noComments(read(layout));
    const found = [...src.matchAll(/<WidgetPlaceholder\b[^>]*?\bid=(?:"([^"]+)"|\{["']([^"']+)["']\})/g)].map((m) => m[1] ?? m[2]);
    const dynamic = /<WidgetPlaceholder\b[^>]*?\bid=\{(?!["'])/.test(src) || /<WidgetPlaceholder\b[^>]*\{\.\.\./.test(src);
    slots.set(layout, { found, dynamic });
  }
  const { found, dynamic } = slots.get(layout);
  const seen = new Set();
  for (const w of r.widgets ?? []) {
    if (seen.has(w.id)) errors.add(`${url}: widget id "${w.id}" is listed twice`);
    seen.add(w.id);
    if (!find("widgets", w.type)) errors.add(`widget type "${w.type}" has no file (first seen on ${url})`.replace(/ \(first.*/, ""));
    if (!found.includes(w.id) && !dynamic) errors.add(`layout "${r.rootLayout}" has no WidgetPlaceholder for "${w.id}"`);
  }
}
for (const file of [...walk(path.join(app, "src/widgets")), ...walk(path.join(app, "src/layouts"))].filter((f) => /\.[jt]sx?$/.test(f))) {
  const src = noComments(read(file)), name = path.relative(app, file);
  if (/\buse(State|Effect|Ref|Memo|Callback|Context|Reducer|LayoutEffect)\s*[(<]/.test(src)) errors.add(`${name}: React hooks do not work in Streak.js`);
  if (/from\s+["']react["']/.test(src)) warnings.add(`${name}: imports react`);
  if (/\bprops\.data\.\w/.test(src)) warnings.add(`${name}: reads props.data without ?.`);
}
const source = walk(path.join(app, "src")).filter((f) => /\.[jt]sx?$/.test(f) && !/[._](test|spec)\.[jt]sx?$/.test(f));
let siteUrl; try { siteUrl = readConfig().site?.url; } catch { /* another project, without settings */ }
sharedValueProblems(source.map((f) => ({ name: path.relative(app, f), text: noComments(read(f)) })), siteUrl).forEach((p) => errors.add(p));
if (fs.existsSync(path.join(app, ".agentic/config.json")) || !process.argv[2]) {
  const pkg = JSON.parse(read(path.join(app, "package.json")));
  const have = pkg.dependencies?.["streak-forge"] ?? pkg.devDependencies?.["streak-forge"], want = readConfig().streakForge.version;
  if (have !== want) errors.add(`package.json has streak-forge "${have ?? "none"}"; the settings file says "${want}"`);
}
const show = (list, tag) => { [...list].slice(0, 40).forEach((m) => console.log(`${tag} ${m}`)); if (list.size > 40) console.log(`${tag} …and ${list.size - 40} more`); };
show(warnings, "WARN"); show(errors, "FAIL");
console.log(`${sitemap.length} pages checked: ${errors.size} errors, ${warnings.size} warnings.`);
process.exitCode = errors.size ? 1 : 0;
