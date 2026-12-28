// Checks the Sanity Studio and the import files. Contacts no Sanity project.
// node .agentic/scripts/check-studio.mjs [ticket-id]
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ROOT, RUN_DIR, appPath, parseCsv, readConfig, ticketId } from "./lib.mjs";
import { blockProblems, copiedParts, documentProblems, linkProblems, localeProblems, parseNdjson, sampleProblems, withPictures } from "./studio-lib.mjs";
const config = readConfig(), id = process.argv[2] ? ticketId(process.argv[2]) : null, languages = config.languages ?? ["en"];
const stop = (m) => { console.error(`FAIL ${m}`); process.exit(1); };
if (!config.studioDir) stop("studioDir is empty in .agentic/config.json");
const studio = path.join(ROOT, config.studioDir), list = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []);
if (!fs.existsSync(path.join(studio, "node_modules/sanity"))) stop(`install the Studio first: cd ${config.studioDir} && bun install`);
// Made-up values: nothing here needs or may reach a real project.
const env = { ...process.env, SANITY_AUTH_TOKEN: "none", SANITY_STUDIO_API_PROJECT_ID: "abcd1234", SANITY_STUDIO_API_DATASET: "check", CI: "1" };
const run = (what, ...a) => { const r = spawnSync("bunx", ["--no-install", ...a], { cwd: studio, env, encoding: "utf8", timeout: 5 * 60_000 }); if (r.status !== 0) stop(`${what}\n${`${r.stdout}${r.stderr}`.slice(-2500)}`); };
fs.mkdirSync(RUN_DIR, { recursive: true });
const schemaFile = path.join(RUN_DIR, "sanity-schema.json");
fs.rmSync(schemaFile, { force: true });
// An old import file must not be left to import if a check fails.
for (const f of list(RUN_DIR).filter((f) => /^sanity-(content|import-\d+)\.ndjson$/.test(f))) fs.rmSync(path.join(RUN_DIR, f));
run("Studio type check", "tsc", "--noEmit");
run("Studio types", "sanity", "schema", "extract", "--enforce-required-fields", "--path", schemaFile);
const schema = JSON.parse(fs.readFileSync(schemaFile, "utf8")), problems = localeProblems(schema, languages);
const blocks = list(path.join(studio, "schemaTypes/blocks")).filter((f) => /\.tsx?$/.test(f) && !/^index\./.test(f)).map((f) => fs.readFileSync(path.join(studio, "schemaTypes/blocks", f), "utf8").match(/defineType\(\{\s*name:\s*["']([a-z]\w*)["']/)?.[1]).filter(Boolean);
problems.push(...copiedParts(["blocks", "documents", "singletons"].flatMap((d) => list(path.join(studio, "schemaTypes", d)).filter((f) => /\.tsx?$/.test(f)).map((f) => ({ name: `schemaTypes/${d}/${f}`, text: fs.readFileSync(path.join(studio, "schemaTypes", d, f), "utf8") })))));
const walk = (d) => (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : []).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : /\.tsx?$/.test(e.name) ? [path.join(d, e.name)] : []));
problems.push(...linkProblems(walk(appPath(config, "src")).map((f) => ({ name: path.relative(ROOT, f), text: fs.readFileSync(f, "utf8") }))));
const spec = id && path.join(ROOT, `specs/${id}.md`);
if (blocks.includes("homeIntro") && spec && fs.existsSync(spec) && !/\bhomeIntro\b/.test(fs.readFileSync(spec, "utf8"))) problems.push("homeIntro is only an example. Take it out of blocks/index.ts, then remove the block and its widget with remove.mjs");
problems.push(...blockProblems(blocks, list(appPath(config, "src/widgets")).map((f) => f.replace(/\.tsx$/, ""))));

// Later tickets may replace a document from an earlier one.
const all = new Map(), byTicket = new Map(), folder = path.join(studio, "import");
for (const f of list(folder).filter((f) => /^\d+\.ndjson$/.test(f)).sort((a, b) => parseInt(a) - parseInt(b))) {
  const r = parseNdjson(fs.readFileSync(path.join(folder, f), "utf8"));
  problems.push(...r.problems.map((p) => `import/${f}: ${p}`)); byTicket.set(f.replace(".ndjson", ""), r.docs);
  for (const d of r.docs) all.set(d._id, d);
}
for (const [ticket, docs] of byTicket) {
  const csv = path.join(ROOT, `specs/${ticket}/content.csv`), copy = fs.existsSync(csv) ? parseCsv(fs.readFileSync(csv, "utf8")).map((r) => r.content ?? "") : [];
  problems.push(...documentProblems(schema, docs, { all: [...all.values()], languages, copy }).map((p) => `import/${ticket}.ndjson: ${p}`));
}
// Made-up content for the test dataset only. It is never part of the approved content.
for (const f of list(folder).filter((f) => /^\d+-sample\.ndjson$/.test(f))) {
  const r = parseNdjson(fs.readFileSync(path.join(folder, f), "utf8")), at = `import/${f}`;
  problems.push(...[...r.problems, ...sampleProblems(r.docs), ...documentProblems(schema, r.docs, { all: [...all.values(), ...r.docs], languages, copy: [] })].map((p) => `${at}: ${p}`));
  r.docs.forEach((d) => withPictures(d, appPath(config, "public"), problems));
}
for (const docs of byTicket.values()) docs.forEach((d) => withPictures(d, appPath(config, "public"), problems));
const save = (f, docs) => fs.writeFileSync(path.join(RUN_DIR, f), docs.map((d) => JSON.stringify(d)).join("\n"));
if (problems.length) stop([...new Set(problems)].join("\n"));
if (all.size) save("sanity-content.ndjson", [...all.values()]);
if (id && byTicket.has(id)) save(`sanity-import-${id}.ndjson`, byTicket.get(id).map((d) => withPictures(d, appPath(config, "public"), [])));
console.log(`The Studio is valid: ${schema.filter((t) => t.type === "document" && !/^(system|sanity)\./.test(t.name)).length} document types, ${blocks.length} blocks, ${all.size} documents to import.`);
if (id && byTicket.has(id)) console.log(config.sanityTest?.projectId ? `To fill the test dataset yourself: node .agentic/scripts/fill-sanity.mjs ${id}` : `A person imports them, into the test dataset first:\ncd ${config.studioDir} && bunx sanity dataset import ../.agentic-run/sanity-import-${id}.ndjson <dataset> --missing`);
