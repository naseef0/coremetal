// All quality checks, the same locally and in GitHub Actions.
// node .agentic/scripts/quality.mjs [--ticket 12] [--final] [--quick] [--report]
// --quick leaves out Lighthouse and the browser tests, for use while fixing. It never counts as evidence, so it saves no result.
// --report checks only that the Design Reviewer's report is complete, in a second.
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { lighthouseScores } from "./lighthouse.mjs";
import { designProblems } from "./design-lib.mjs";
import { studioCheck } from "./studio-lib.mjs";
import { crawlFileProblems, hiddenProblems, languageProblems, seoProblems, trackerProblems } from "./seo-lib.mjs";
import { notBuiltOnSite, trackingSetting, SECRET, envValues, secretValues, redact, ROOT, RUN_DIR, UNCONFIRMED, appPath, arg, copyProblems, limitedChecks, loadPlaywright, parseCsv, flag, parseSpec, readConfig, reviewProblems, sectionProblems, specProblems, ticketId } from "./lib.mjs";

const config = readConfig(), app = appPath(config), final = flag("final"), quick = flag("quick") && !final;
if (flag("report")) {
  const file = path.join(ROOT, `specs/${ticketId(arg("ticket"))}/design-review.md`), text = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
  const missing = text === null ? ["design-review.md is missing"] : [...reviewProblems(text, "Design").filter((p) => !/must be fixed$/.test(p)), ...sectionProblems(text)];
  console.log(missing.length ? missing.join("\n") : "The report is complete.");
  process.exit(missing.length ? 1 : 0);
}
// Starts itself again inside the limits, unless it already runs there.
if (!process.env.AGENTIC_SANDBOX) {
  const [command, args, env] = limitedChecks(process.execPath, process.argv.slice(1), { config, home: os.homedir() });
  const r = spawnSync(command, args, { cwd: ROOT, env, stdio: "inherit" });
  if (r.error) console.error(`The checks could not start inside their limits, so nothing was checked: ${r.error.message}`);
  process.exit(r.status ?? 1);
}
const id = arg("ticket") ? ticketId(arg("ticket")) : null;
const env = { ...process.env, CI: process.env.CI ?? "1" };
if (config.site?.url) env.SITE_BASE_URL = config.site.url;
// Only the dev-build command uses these, to upload pages. No check may do that.
for (const k of Object.keys(env)) if (k.startsWith("STREAK_BUILD_") || k === "STREAK_SITE_ID" || k === "READ_FROM_PREBUILD") delete env[k];
const pkg = JSON.parse(fs.readFileSync(path.join(app, "package.json"), "utf8"));
const has = (s) => Boolean(pkg.scripts?.[s]);
// Projects set up before Lighthouse was added have no setting for it.
const LIGHTHOUSE = { min: 95, maxPages: 5, ...config.quality.lighthouse };
if (!quick) fs.rmSync(path.join(RUN_DIR, "quality.json"), { force: true }); // a crash must not leave old results
const results = [];
// Which version these results belong to. Empty if there is no commit yet.
const commit = (spawnSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).stdout ?? "").trim();
// Test settings must not reach the log or the ticket.
const hidden = [".env", ".env.local"].flatMap((f) => { try { return envValues(fs.readFileSync(path.join(app, f), "utf8")); } catch { return []; } });
const record = (name, status, text = "") => { const detail = redact(text, hidden).replace(/\x1b\[[0-9;]*[A-Za-z]/g, "").replaceAll(ROOT + path.sep, ""); results.push({ name, status, detail: detail.slice(-3000) }); console.log(`${status.toUpperCase().padEnd(7)} ${name}${status === "fail" ? `\n${detail.slice(-3000)}` : ""}`); };
const run = (name, cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { cwd: app, env, encoding: "utf8", timeout: 20 * 60_000, maxBuffer: 64 * 1024 * 1024, ...opts });
  record(name, r.status === 0 ? "pass" : "fail", `${r.stdout ?? ""}${r.stderr ?? ""}${r.error?.message ?? ""}`);
  return r.status === 0;
};
const SKIP = new Set(["node_modules", ".git", "out", ".cache", ".prebuild", ".streak", ".streak-cache", ".agentic", ".agentic-run", "dist", "test-results"]);
const walk = (dir) => !fs.existsSync(dir) ? [] : fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => SKIP.has(e.name) ? [] : e.isDirectory() ? walk(path.join(dir, e.name)) : e.isFile() ? [path.join(dir, e.name)] : []);
const files = walk(app);

const specFile = id && path.join(ROOT, `specs/${id}.md`);
const spec = specFile && fs.existsSync(specFile) ? fs.readFileSync(specFile, "utf8") : null;
// A made-up tracking ID, so the browser tests can check that tracking starts. Never a real account.
// Read from every ticket, because earlier tickets' tracking tests run too.
const specs = path.join(ROOT, "specs");
for (const f of fs.existsSync(specs) ? fs.readdirSync(specs).filter((f) => /^\d+\.md$/.test(f)) : []) {
  const name = trackingSetting(fs.readFileSync(path.join(specs, f), "utf8"));
  if (name) env[name] = "GTM-TEST000";
}
if (id) { const p = spec ? specProblems(spec) : ["requirements file is missing"]; record("requirements file", p.length ? "fail" : "pass", p.join("\n")); }

// The agent's sandbox puts stand-ins, such as .bash_profile, in the project. They look readable, but opening them is refused.
// The check after each push runs outside the sandbox and reads every file.
const contents = (f) => { try { return fs.readFileSync(f, "utf8"); } catch (e) { if (["EACCES", "EPERM"].includes(e.code)) return ""; throw e; } };
const own = [".env", ".env.local"].flatMap((f) => { try { return secretValues(fs.readFileSync(path.join(app, f), "utf8")); } catch { return []; } });
const leaks = files.filter((f) => !/(^|\/)\.env/.test(f) && fs.statSync(f).size < 2e6 && ((t) => SECRET.test(t) || own.some((v) => t.includes(v)))(contents(f))).map((f) => path.relative(app, f));
record("no keys in files", leaks.length ? "fail" : "pass", leaks.join("\n"));

if (has("typecheck")) run("type check", "bun", ["run", "typecheck"]);
if (has("css-build")) run("css build", "bun", ["run", "css-build"]);
if (files.some((f) => /(\.|_)(test|spec)\.[jt]sx?$/.test(f))) run("bun test", "bun", ["test"]);
else record("bun test", "skipped", "no unit tests");
run("streak-forge validate", "bunx", ["--no-install", "streak-forge", "validate"]);
run("names match", process.execPath, [path.join(ROOT, ".agentic/scripts/check-structure.mjs")], { cwd: ROOT });
// The JS Developer builds the Studio, so earlier stages must not be told that it fails.
const imports = path.join(ROOT, config.studioDir || ".", "import");
const studio = config.studioDir ? studioCheck({ id, imports: fs.existsSync(imports) ? fs.readdirSync(imports) : [], due: final || process.env.STAGE === "js-developer" }) : null;
if (studio?.skip) record("Sanity Studio", "skipped", studio.skip);
if (studio?.args) {
  run("Sanity Studio", process.execPath, [path.join(ROOT, ".agentic/scripts/check-studio.mjs"), ...studio.args], { cwd: ROOT });
  // The approved content, so pages can be checked before a person imports it.
  const content = path.join(RUN_DIR, "sanity-content.ndjson");
  if (fs.existsSync(content)) env.SANITY_CONTENT_FILE = content;
}
const built = run("streak-forge build", "bunx", ["--no-install", "streak-forge", "build"]);

// build does not start the site, so run dev as well and check real pages.
if (built) await checkRunningSite();
else record("running site", "skipped", "the build failed");

// The development server drops structured data. The build output keeps it, so it is read from there.
function builtJsonLd(url) {
  try {
    const entry = JSON.parse(fs.readFileSync(path.join(app, "streak.sitemap.json"), "utf8")).find((p) => p.url === url);
    const out = JSON.parse(fs.readFileSync(path.join(app, "out", url, entry.renderConfig.version, "raw-content.json"), "utf8"));
    return (out.widgets.map((w) => w.out).join("").match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) ?? []).join("");
  } catch { return ""; }
}

async function checkRunningSite() {
  const port = await new Promise((ok) => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => ok(port)); }); });
  const base = `http://localhost:${port}`;
  let log = "", exited = false, browser;
  // The open stdin pipe matters: Tailwind's watcher stops when stdin closes.
  const dev = spawn("bun", ["run", "dev"], { cwd: app, env: { ...env, PORT: String(port) }, detached: true, stdio: ["pipe", "pipe", "pipe"] });
  dev.stdout.on("data", (d) => { log += d; }); dev.stderr.on("data", (d) => { log += d; });
  dev.on("exit", () => { exited = true; }); dev.on("error", (e) => { log += e.message; exited = true; });
  const get = (u) => fetch(base + u, { redirect: "manual", signal: AbortSignal.timeout(60_000) });
  // Lazy widgets are not in the page source. They appear in the browser after scrolling.
  const rendered = async (address) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message.split("\n")[0]));
    try {
      await page.goto(address, { waitUntil: "load", timeout: 60_000 });
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight && y < 50_000; y += 450) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
      await page.waitForTimeout(400);
      const blocks = await page.evaluate(() => [...document.querySelectorAll("h1,h2,h3,h4,p,li,summary,td,th,dt,dd,figcaption,blockquote")]
        .filter((e) => !e.querySelector("p,li,h1,h2,h3,h4,td") && e.textContent.trim()).map((e) => ({ tag: e.tagName, text: e.textContent.trim().replace(/\s+/g, " ") })));
      // Loads each picture itself, so one that is waiting to be scrolled to is not taken for a broken one.
      const pictures = await page.evaluate(() => Promise.all([...new Set([...document.images].map((i) => i.currentSrc || i.src).filter(Boolean))].map((src) => new Promise((done) => {
        const i = new Image(), t = setTimeout(() => done(src), 10_000);
        i.onload = () => { clearTimeout(t); done(null); }; i.onerror = () => { clearTimeout(t); done(src); }; i.src = src;
      }))));
      return { html: await page.content(), blocks, errors, pictures: pictures.filter(Boolean).map((s) => s.replace(base, "").slice(0, 200)) };
    } finally { await page.close(); }
  };
  try {
    const sitemap = JSON.parse(fs.readFileSync(path.join(app, "streak.sitemap.json"), "utf8"));
    const known = new Set(sitemap.map((p) => p.url));
    let up = false;
    for (let i = 0; i < 120 && !up && !exited; i++) { try { await get(sitemap[0]?.url ?? "/"); up = true; } catch { await new Promise((r) => setTimeout(r, 500)); } }
    if (!up) return record("dev server starts", "fail", log);
    record("dev server starts", "pass");
    try { browser = await loadPlaywright(config).chromium.launch(); } catch (e) { return record("browser starts", "fail", e.message); }
    const listed = spec ? parseSpec(spec).pages : [];
    const all = sitemap.filter((p) => !p.renderConfig?.notFound).map((p) => p.url);
    const pages = (config.quality.pages === "spec" && listed.length ? listed : all).slice(0, config.quality.maxPages);
    const bad = [], wrongCopy = [], checked = [];
    // Agreed by the product owner, in the approved requirements. The final check still counts them as broken.
    const folder = path.join(ROOT, "specs"), every = fs.existsSync(folder) ? fs.readdirSync(folder).filter((f) => /^\d+\.md$/.test(f)).map((f) => fs.readFileSync(path.join(folder, f), "utf8")) : [];
    const later = final ? new Set() : notBuiltOnSite(every), skipped = new Set();
    const contentFile = id && path.join(ROOT, `specs/${id}/content.csv`);
    const content = contentFile && fs.existsSync(contentFile) ? parseCsv(fs.readFileSync(contentFile, "utf8")) : null;
    for (const url of pages) {
      if (!known.has(url) && !/[:*[]/.test([...known].join())) bad.push(`${url}: not in the sitemap`);
      let res, html, source = "";
      try { res = await get(url); html = await res.text(); if (res.status === 200) { source = html; const r = await rendered(base + url); html = r.html; bad.push(...r.errors.map((e) => `${url}: script error in the browser: ${e}`), ...r.pictures.map((p) => `${url}: broken picture ${p}`)); checked.push({ url, source: source + builtJsonLd(url), blocks: r.blocks }); } } catch (e) { bad.push(`${url}: ${e.message}`); continue; }
      if (res.status !== 200) { bad.push(`${url}: status ${res.status}`); continue; }
      const body = html.replace(/<script\b[\s\S]*?<\/script>/gi, "");
      const text = body.replace(/<[^>]+>/g, " ");
      if (!/<title[^>]*>\s*[^<\s]/i.test(body)) bad.push(`${url}: no title`);
      if (!/<meta\b(?=[^>]*name=["']description["'])(?=[^>]*content=["'][^"'])/i.test(body)) bad.push(`${url}: no meta description`);
      if (content) wrongCopy.push(...copyProblems(content, url, html + source));
      const h1 = (body.match(/<h1\b/gi) ?? []).length;
      if (h1 !== 1) bad.push(`${url}: ${h1} H1 headings`);
      if (UNCONFIRMED.test(text)) bad.push(`${url}: "[to confirm]" or "[x]" on the page`);
      if (/lorem ipsum/i.test(text)) bad.push(`${url}: lorem ipsum text`);
      if (final && /placeholder-[\w-]+\.(png|jpe?g|webp|avif|svg)/i.test(body)) bad.push(`${url}: placeholder image`);
      for (const [, href] of body.matchAll(/<a\b[^>]*?\bhref=["']([^"']*)["']/gi)) {
        if (href === "" || href === "#") { bad.push(`${url}: link without a target`); continue; }
        if (!href.startsWith("/") || href.startsWith("//")) continue;
        const target = href.split(/[?#]/)[0];
        if (known.has(target) || known.has(target.replace(/\/$/, "")) || fs.existsSync(path.join(app, "public", decodeURIComponent(target)))) continue;
        if (later.has(target.replace(/\/$/, ""))) { skipped.add(target); continue; }
        try { if ((await get(target)).status >= 400) bad.push(`${url}: broken link ${href}`); } catch { bad.push(`${url}: broken link ${href}`); }
      }
    }
    if (skipped.size) console.log(`NOTE    ${skipped.size} links lead to pages the requirements list as not built yet. They must exist before release.`);
    record(`rendered pages (${pages.length} of ${all.length})`, bad.length ? "fail" : "pass", [...new Set(bad)].join("\n"));
    const design = await designProblems(browser, base, checked.map((c) => c.url));
    for (const name of ["design-review.md"]) {
      const written = id && path.join(ROOT, `specs/${id}/${name}`);
      if (written && fs.existsSync(written)) design.push(...sectionProblems(fs.readFileSync(written, "utf8")).map((p) => `${name}: ${p}`));
    }
    record("design basics", design.length ? "fail" : "pass", design.join("\n"));
    if (content) record("copy matches the requirements", wrongCopy.length ? "fail" : "pass", wrongCopy.join("\n"));
    // Before the SEO agent has run, its work is not expected yet.
    const specs = path.join(ROOT, "specs"), begun = fs.existsSync(specs) && fs.readdirSync(specs).some((f) => /^\d+\.md$/.test(f));
    const seoDue = final || (!id && begun) || fs.existsSync(path.join(ROOT, `specs/${id}/seo-report.md`));
    const l = languageProblems(checked, config.languages ?? ["en"], { alternates: seoDue });
    record("languages", l.length ? "fail" : "pass", l.join("\n"));
    if (seoDue) {
      const found = [...seoProblems(checked, config.site), ...hiddenProblems(checked, config.seo?.hiddenPages)], noShare = (x) => /: no og:image$/.test(x);
      // Clients often send the share image late. No agent can make one, so it only stops the release.
      const p = final ? found : found.filter((x) => !noShare(x));
      if (p.length < found.length) console.log(`NOTE    ${found.length - p.length} pages have no share image (og:image). It must exist before release.`);
      record("SEO and GEO", p.length ? "fail" : "pass", p.join("\n"));
      const read = (f) => { try { return fs.readFileSync(path.join(app, "public", f), "utf8"); } catch { return ""; } };
      if (config.seo?.files === "static") { const c = crawlFileProblems({ robots: read("robots.txt"), sitemap: read("sitemap.xml"), pages: checked, site: config.site }); record("robots.txt and sitemap", c.length ? "fail" : "pass", c.join("\n")); }
      else record("robots.txt and sitemap", "skipped", "published by a worker; a person must check them on the live site");
    } else record("SEO and GEO", "skipped", begun ? "the SEO agent has not run yet" : "new project: these start with the first ticket");
    const code = files.filter((f) => /\/src\/.*\.[jt]sx?$/.test(f) && !/\.test\./.test(f)).map((f) => ({ name: path.relative(app, f), text: fs.readFileSync(f, "utf8") }));
    const trackers = trackerProblems(code, checked);
    record("tracking", trackers.length ? "fail" : "pass", trackers.join("\n"));
    if (quick) return;
    const measured = pages.filter((u) => checked.some((c) => c.url === u)).slice(0, LIGHTHOUSE.maxPages);
    try {
      const l = await lighthouseScores(config, base, measured, { withSeo: seoDue });
      record(`Lighthouse ${LIGHTHOUSE.min}+ (${measured.length} of ${pages.length} pages)`, l.bad.length ? "fail" : "pass", [...l.bad, ...l.scores].join("\n"));
      l.scores.forEach((s) => console.log(`        ${s}`));
    } catch (e) { record("Lighthouse", "fail", e.message); }
    const idle = files.filter((f) => /\.e2e\.ts$/.test(f) && /networkidle/.test(fs.readFileSync(f, "utf8"))).map((f) => path.relative(app, f));
    if (idle.length) record("browser tests", "fail", `Not run. "networkidle" never happens on the dev server, so these tests would only time out. Wait for what the visitor sees instead, such as await expect(locator).toHaveText(...): ${idle.join(", ")}`);
    else if (files.some((f) => /\.e2e\.ts$/.test(f))) run("browser tests", "bunx", ["--no-install", "playwright", "test"], { env: { ...env, BASE_URL: base } });
    else record("browser tests", final ? "fail" : "skipped", "no *.e2e.ts files");
  } finally {
    await browser?.close();
    if (!exited) try { process.kill(-dev.pid, "SIGTERM"); } catch { /* already stopped */ }
    dev.stdin.destroy(); dev.stdout.destroy(); dev.stderr.destroy(); dev.unref();
  }
}

const failed = results.filter((r) => r.status === "fail");
fs.mkdirSync(RUN_DIR, { recursive: true });
if (!quick) fs.writeFileSync(path.join(RUN_DIR, "quality.json"), JSON.stringify({ ticket: id, commit, final, passed: !failed.length, results }, null, 2));
console.log(failed.length ? `\n${failed.length} check(s) failed.` : quick ? "\nThe quick checks passed. Lighthouse and the browser tests did not run." : "\nAll checks passed.");
process.exitCode = failed.length ? 1 : 0;
