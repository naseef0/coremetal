// Writes robots.txt, sitemap.xml and llms.txt to public/. Not for sites where a worker publishes them.
// node .agentic/scripts/seo-files.mjs
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { appPath, readConfig } from "./lib.mjs";
import { crawlFiles, readHead } from "./seo-lib.mjs";
const config = readConfig(), { site } = config, app = appPath(config);
const stop = (m) => { console.error(`FAIL ${m}`); process.exit(1); };
if (config.seo?.files !== "static") stop('seo.files is not "static": a worker publishes these files');
if (!site?.name || !/^https:\/\/[^/]+$/.test(site?.url ?? "")) stop("fill in site.name and site.url in .agentic/config.json");
const env = { ...process.env, SITE_BASE_URL: site.url };
for (const k of Object.keys(env)) if (k.startsWith("STREAK_BUILD_") || k === "STREAK_SITE_ID" || k === "READ_FROM_PREBUILD") delete env[k];
const built = spawnSync("bunx", ["--no-install", "streak-forge", "build"], { cwd: app, env, encoding: "utf8", timeout: 20 * 60_000 });
if (built.status !== 0) stop(`streak-forge build failed\n${built.stdout}${built.stderr}`);
const pages = [];
for (const { url, renderConfig: r } of JSON.parse(fs.readFileSync(path.join(app, "streak.sitemap.json"), "utf8"))) {
  if (/[:*[]/.test(url)) stop(`${url} is a pattern, not a page, so these files cannot list it. Use a worker`);
  const file = path.join(app, "out", url, r.version, "raw-content.json");
  if (!fs.existsSync(file)) stop(`no build output for ${url}`);
  const out = JSON.parse(fs.readFileSync(file, "utf8")), h = readHead(out.widgets.map((w) => w.out).join("\n"));
  pages.push({ url, title: h.title, description: h.meta.description?.[0] ?? "", canonical: h.canonical[0], noindex: h.noindex || Boolean(r.notFound) || url === "/404" });
}
for (const [name, text] of Object.entries(crawlFiles(pages, site))) { fs.writeFileSync(path.join(app, "public", name), text); console.log(`public/${name}`); }
console.log(`${pages.filter((p) => !p.noindex).length} pages listed.`);
