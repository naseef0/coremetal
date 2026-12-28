// Saves phone and desktop screenshots of the ticket's pages. Starts the dev server itself.
// node .agentic/scripts/screenshots.mjs <ticket-id> [--evidence] [--filled [--changed]] [--first]
// --evidence is for QA. It also compares every section with the approved design, at six sizes, and names the ones that changed.
// --filled --changed shows and measures only the sections that --evidence named.
// --first looks at the first page only, on phone and desktop, and saves to .agentic-run/first-look. For judging the look before the rest is built.
// --filled takes six sizes with test pictures in the empty places, measures every section, and saves to .agentic-run/design. It works before and after the Studio is built.
// Without any of these it replaces the design screenshots, which only the UI Developer may do.
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { spawn } from "node:child_process";
import { SIZES, atOnce, compareSections, designReview, fillPictures, onePerKind, pictureParts, sectionPlaces, sectionPrints, servePictures } from "./design-lib.mjs";
import { ROOT, RUN_DIR, appPath, flag, loadPlaywright, parseSpec, readConfig, ticketId } from "./lib.mjs";
const config = readConfig(), id = ticketId(process.argv[2]);
const first = flag("first"), all = parseSpec(fs.readFileSync(path.join(ROOT, `specs/${id}.md`), "utf8")).pages, pages = first ? all.slice(0, 1) : all;
const filled = flag("filled"), out = first ? path.join(RUN_DIR, "first-look") : filled ? path.join(RUN_DIR, "design") : path.join(ROOT, `specs/${id}/${flag("evidence") ? "evidence" : "screenshots"}`);
// The record of the approved design. Only the UI Developer can save there, so QA compares with what people approved.
const json = (f) => { try { return JSON.parse(fs.readFileSync(path.join(ROOT, `specs/${id}`, f), "utf8")); } catch { return null; } };
const evidence = !first && !filled && flag("evidence"), record = !first && !filled, approved = evidence ? json("screenshots/sections.json") : null;
// Per page, the sections to look at. Without a comparison everything counts as changed.
const changed = filled && flag("changed") ? json("evidence/sections.json")?.changed ?? {} : {}, all6 = (url) => !Array.isArray(changed[url]);
const compared = pages.filter((url) => !all6(url));
if (compared.length && compared.every((url) => !changed[url].length)) { console.log("No section changed since the design was approved, so there is nothing to look at again."); process.exit(0); }
if (first || filled) fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
// A free port, so this never takes pictures of another project that is running.
const port = String(await new Promise((r) => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => r(p)); }); }));
// The approved content, from check-studio.mjs, for a site that is not connected to Sanity yet.
const content = path.join(RUN_DIR, "sanity-content.ndjson"), local = config.studioDir && fs.existsSync(content) ? { SANITY_CONTENT_FILE: content } : {};
if (filled) {
  const schema = path.join(RUN_DIR, "sanity-schema.json");
  if (local.SANITY_CONTENT_FILE && fs.existsSync(schema)) {
    const r = fillPictures(fs.readFileSync(content, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)), JSON.parse(fs.readFileSync(schema, "utf8")), config.languages);
    local.SANITY_CONTENT_FILE = path.join(RUN_DIR, "design-content.ndjson");
    fs.writeFileSync(local.SANITY_CONTENT_FILE, r.docs.map((d) => JSON.stringify(d)).join("\n"));
    console.log(`${r.count} test pictures added.`);
  } else console.log("No Studio content yet, so the files named placeholder-… are shown with pictures of other shapes.");
}
const base = `http://localhost:${port}`;
const dev = spawn("bun", ["run", "dev"], { cwd: appPath(config), env: { ...process.env, ...local, PORT: port }, detached: true, stdio: ["pipe", "ignore", "inherit"] });
let browser, shown = pages, printed = pages, alike = [];
const prints = {};
try {
  for (let i = 0; ; i++) { try { await fetch(base + pages[0]); break; } catch (e) { if (i > 120) throw e; await new Promise((r) => setTimeout(r, 500)); } }
  if (approved) { alike = pages.filter((p) => approved.alike?.includes(p)); printed = pages.filter((p) => !alike.includes(p)); }
  else if (!first && pages.length > 4) {
    const sizes = new Map(); await atOnce(pages, async (url) => { sizes.set(url, (await (await fetch(base + url)).text()).length); });
    const kinds = onePerKind(pages, sizes); printed = kinds.look; alike = kinds.alike;
    if (filled) shown = compared.length ? compared : kinds.look;
    if (filled && !compared.length && alike.length) console.log(`These pages share a layout with the ones below, so they get no pictures. Provable faults are still checked: ${kinds.alike.join(", ")}`);
  }
  shown = shown.filter((url) => all6(url) || changed[url].length);
  browser = await loadPlaywright(config).chromium.launch();
  const saved = (name) => filled || ["phone", "desktop"].includes(name);
  await atOnce(SIZES.filter(([name]) => record || saved(name)), async ([name, width, height]) => {
    const fresh = async () => { const p = await browser.newPage({ viewport: { width, height } }); if (filled) await servePictures(p); return p; };
    let page = await fresh();
    const open = async (url) => {
      const answer = await page.goto(base + url, { waitUntil: "load" });
      if (answer?.status() !== 200) throw new Error(`${url} answered ${answer?.status()}, so there is nothing to take a picture of: ${(await page.innerText("body")).slice(0, 200)}${config.studioDir ? `. If this is about Sanity, run check-studio.mjs ${id} first` : ""}`);
      await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } scrollTo(0, 0); });
      if (!record || !printed.includes(url)) return;
      await page.evaluate(async () => { for (const i of document.images) i.loading = "eager"; await document.fonts.ready; await Promise.race([Promise.all([...document.images].map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 5000))]); });
      // Scrolling back to the top can set something moving, such as a header that grows again. Wait until nothing has moved for half a second, 5 seconds at most.
      for (let before = "", still = 0, i = 0; still < 2 && i < 20; i++) { const now = JSON.stringify(await sectionPlaces(page)); still = now === before ? still + 1 : 0; before = now; await page.waitForTimeout(250); }
      const found = await sectionPrints(page);
      for (const [section, print] of Object.entries(found)) ((prints[url] ??= {})[section] ??= {})[name] = print;
    };
    for (const url of saved(name) ? shown : printed) {
      // The dev server reloads the page when a file changes, such as the styles just after the start. Start this page again, twice at most.
      for (let tries = 0; ;) try { await open(url); break; } catch (e) { if (!/Timeout|context was destroyed|navigation/i.test(e.message) || tries++ > 1) throw e; await page.close(); page = await fresh(); }
      if (!saved(name)) continue;
      if (filled) {
        // Full size, in parts. Three sizes are enough to read closely; the others show the layout.
        const part = `${url === "/" ? "home" : url.replace(/\W+/g, "-").replace(/^-|-$/g, "")}-${name}`;
        if (["phone", "tablet", "desktop"].includes(name)) {
          const places = all6(url) ? [] : (await sectionPlaces(page)).filter((s) => changed[url].includes(s.name)), wanted = (from, to) => all6(url) || places.some((s) => s.top < to && s.bottom > from);
          const files = await pictureParts(page, async (n, clip) => { const f = path.join(out, `${part}-part-${String(n).padStart(2, "0")}.png`); await page.screenshot({ path: f, clip, fullPage: true }); return f; }, wanted);
          if (files.length) console.log(`${path.relative(ROOT, files[0])} to part-${String(files.length).padStart(2, "0")}`);
          continue;
        }
      }
      const file = path.join(out, `${url === "/" ? "home" : url.replace(/\W+/g, "-").replace(/^-|-$/g, "")}-${name}.png`);
      await page.screenshot({ path: file, fullPage: true });
      console.log(path.relative(ROOT, file));
    }
    await page.close();
  });
  if (record) {
    const file = path.join(out, "sections.json"), r = compareSections(approved?.pages, Object.fromEntries(printed.map((url) => [url, prints[url] ?? {}])));
    fs.writeFileSync(file, `${JSON.stringify(evidence ? r : { pages: prints, alike }, null, 1)}\n`);
    if (evidence) {
      if (!approved) console.log("\nThe approved design has no record of its sections, so all of them count as changed.");
      console.log("\nCompared with the approved design, at all six sizes:");
      for (const url of printed) console.log(`${url}: ${r.changed[url].length ? `CHANGED: ${r.changed[url].join(", ")}` : "nothing changed"}. ${r.unchanged[url].length} section(s) look exactly as approved.${r.gone[url].length ? ` NO LONGER THERE under this name: ${r.gone[url].join(", ")}` : ""}`);
      if (alike.length) console.log(`Same layout as a page above, so not compared: ${alike.join(", ")}`);
    }
  }
  const r = await designReview(browser, base, pages, { prepare: filled ? servePictures : undefined, look: filled || first, at: shown });
  console.log(r.faults.length ? `Design faults:\n${r.faults.join("\n")}` : "No design faults that a script can prove. Now look at the pictures yourself.");
  // Lines about a section that looks as approved were judged by the Design Reviewer.
  const named = (l) => l.match(/^(\S+): (Header|Footer|Section "[^"]*"): /), look = r.look.filter((l) => { const [, url, part] = named(l) ?? []; return !part || all6(url) || changed[url].some((n) => n.replace(/ \(\d+\)$/, "") === part); });
  if (look.length) console.log(`\nMeasured in every ${flag("changed") ? "changed " : ""}section. Judge each one: a fault goes in the report, the rest is meant to be so:\n${look.slice(0, 80).join("\n")}${look.length > 80 ? `\n… and ${look.length - 80} more` : ""}`);
} finally {
  await browser?.close();
  try { process.kill(-dev.pid, "SIGTERM"); } catch { /* already stopped */ }
  dev.stdin.destroy(); dev.unref();
}
