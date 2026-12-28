// Records a live site for a conversion. Stays on one host and submits nothing.
// node .agentic/scripts/crawl-site.mjs <url> --out <folder> [--max 200]
import fs from "node:fs";
import path from "node:path";
import { ROOT, arg, loadPlaywright, readConfig } from "./lib.mjs";
import { getPublic, publicAddress, startProxy } from "./public-proxy.mjs";
import { saveBrand } from "./brand.mjs";
const start = new URL(process.argv[2]);
if (!/^https?:$/.test(start.protocol)) throw new Error("Give an http or https address");
await publicAddress(start.hostname);
if (process.env.AGENTIC_CRAWL_HOSTS !== undefined && !process.env.AGENTIC_CRAWL_HOSTS.split(",").includes(start.host.replace(/^www\./, ""))) throw new Error("Only a website named in the ticket can be crawled");
const out = path.resolve(ROOT, arg("out")), max = Number(arg("max") ?? 200);
if (!out.startsWith(path.resolve(ROOT) + path.sep)) throw new Error("--out must be inside the project");
fs.mkdirSync(path.join(out, "screenshots"), { recursive: true });
const bare = (h) => h.replace(/^www\./, "");
const clean = (href) => { try { const u = new URL(href, start); if (bare(u.host) !== bare(start.host) || !/^https?:$/.test(u.protocol)) return null; u.protocol = start.protocol; u.host = start.host; u.hash = ""; return u.href; } catch { return null; } };
const isPage = (u) => !/\.(pdf|jpe?g|png|gif|webp|svg|avif|zip|mp4|docx?|xlsx?|css|js|xml|json|ico)$/i.test(new URL(u).pathname) && !/logout|signout|add-to-cart/i.test(u);
let brand = false;
const queue = [clean(start.href)], seen = new Set(queue), add = (u) => { const c = clean(u); if (c && isPage(c) && !seen.has(c)) { seen.add(c); queue.push(c); } };
const maps = [new URL("/sitemap.xml", start).href, new URL("/sitemap_index.xml", start).href];
for (let i = 0; i < maps.length && i < 30; i++) try {
  let at = maps[i], r;
  for (let hop = 0; hop < 5 && at; hop++) {
    r = await getPublic(at);
    const next = r.status >= 300 && r.status < 400 && r.location ? new URL(r.location, at).href : null;
    at = next && clean(next) ? next : null; // same site only, with or without www
  }
  if (r?.status === 200) for (const [, u] of r.text.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) { const c = clean(u); if (!c) continue; if (/\.xml$/i.test(c)) { if (!maps.includes(c)) maps.push(c); } else add(c); }
} catch { /* no sitemap */ }
const proxy = await startProxy();
const browser = await loadPlaywright(readConfig()).chromium.launch({ proxy: { server: proxy.url, bypass: "<-loopback>" }, args: ["--force-webrtc-ip-handling-policy=disable_non_proxied_udp"] }), pages = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  while (queue.length && pages.length < max) {
    const url = queue.shift(), page = await context.newPage(), services = new Set(), pictures = new Map();
    // GET only, so the crawl cannot submit anything.
    await page.route("**/*", (r) => (["GET", "HEAD"].includes(r.request().method()) ? r.continue() : r.abort()));
    page.on("request", (r) => { try { const h = new URL(r.url()).host; if (h && bare(h) !== bare(start.host)) services.add(h); } catch { /* data url */ } });
    if (!brand) page.on("response", (r) => { if (r.request().resourceType() === "image") pictures.set(r.url(), r); });
    try {
      const visit = async () => { const r = await page.goto(url, { waitUntil: "load", timeout: 45000 }); await page.waitForTimeout(800); return r; };
      const empty = () => page.evaluate(() => !document.body?.innerText.trim() && !document.querySelector("img, svg, video, canvas, iframe"));
      let res = await visit();
      // A server sometimes answers with nothing at all. Try once more, and never save an empty page as recorded.
      if (clean(page.url()) && res?.ok() && await empty()) { await page.waitForTimeout(3000); res = await visit(); if (clean(page.url()) && await empty()) throw new Error("the page was empty, twice"); }
      // After the last visit, so nothing is read from a page that led to another site.
      if (!clean(page.url())) { pages.push({ url, status: res?.status(), redirectedTo: page.url() }); await page.close(); continue; }
      const info = await page.evaluate(() => {
        const meta = (n) => document.querySelector(`meta[name="${n}"],meta[property="${n}"]`)?.getAttribute("content") ?? "";
        const all = (s, f) => [...document.querySelectorAll(s)].map(f);
        return {
          title: document.title, description: meta("description"), keywords: meta("keywords"), robots: meta("robots"), ogTitle: meta("og:title"), ogImage: meta("og:image"),
          canonical: document.querySelector('link[rel="canonical"]')?.href ?? "", lang: document.documentElement.lang,
          headings: all("h1,h2,h3", (e) => `${e.tagName}: ${e.textContent.trim().replace(/\s+/g, " ")}`),
          links: all("a[href]", (e) => ({ text: e.textContent.trim().replace(/\s+/g, " ").slice(0, 120), href: e.href })),
          images: all("img", (e) => ({ src: e.currentSrc || e.src, alt: e.alt, width: e.naturalWidth, height: e.naturalHeight })),
          forms: all("form", (e) => ({ action: e.action, method: e.method, fields: [...e.elements].filter((f) => f.name || f.type === "submit").map((f) => ({ name: f.name, type: f.type, required: !!f.required })) })),
          embeds: all("iframe", (e) => e.src), structuredData: all('script[type="application/ld+json"]', (e) => e.textContent.slice(0, 5000)),
          text: document.body.innerText.slice(0, 50000),
        };
      });
      // Once, on the first page that opens. The crawl goes on without it.
      if (!brand && res?.ok()) { brand = true; try { const b = await saveBrand(page, pictures, out); console.log(`Logo: ${b.logo ? b.logo.file ?? "only a picture of it" : "not found"}. Colours of the logo: ${b.logoColours.map((c) => c.hex).join(", ") || "none"}`); } catch (e) { console.log(`The logo and colours could not be read: ${e.message.split("\n")[0]}`); } }
      const slug = (new URL(url).pathname + new URL(url).search).replace(/\W+/g, "-").replace(/^-|-$/g, "").slice(0, 100) || "home", name = `${String(pages.length + 1).padStart(3, "0")}-${slug}`;
      for (const [size, width, height] of [["desktop", 1440, 900], ["phone", 390, 844]]) { await page.setViewportSize({ width, height }); await page.screenshot({ path: path.join(out, "screenshots", `${name}-${size}.png`), fullPage: true }); }
      const landed = clean(page.url());
      pages.push({ url, status: res?.status(), redirectedTo: landed !== url ? page.url() : "", screenshot: name, services: [...services], ...info });
      if (landed) { seen.add(landed); info.links.forEach((l) => add(l.href)); }
      console.log(`${res?.status()} ${url}`);
    } catch (e) { pages.push({ url, error: e.message.split("\n")[0] }); console.log(`ERR ${url}`); }
    await page.close();
  }
} finally { await browser.close(); proxy.close(); }
fs.writeFileSync(path.join(out, "pages.json"), JSON.stringify(pages, null, 2));
const cell = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\s+/g, " ");
const services = [...new Set(pages.flatMap((p) => p.services ?? []))].sort();
fs.writeFileSync(path.join(out, "summary.md"), `# Crawl of ${start.origin}

${pages.length} pages recorded${queue.length ? `, ${queue.length} more found but not visited (limit ${max})` : ""}.

| URL | Status | Title | Description | H1 | Forms |
| --- | --- | --- | --- | --- | --- |
${pages.map((p) => `| ${cell(p.url)} | ${cell(p.error ?? p.status)} | ${cell(p.title)} | ${cell(p.description)} | ${cell(p.headings?.filter((h) => h.startsWith("H1")).map((h) => h.slice(4)).join(" / "))} | ${p.forms?.length ?? ""} |`).join("\n")}

## Outside services seen
${services.map((s) => `- ${s}`).join("\n") || "None"}
`);
console.log(`${pages.length} pages saved.`);
