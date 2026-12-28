// The logo and the brand colours of the client's present website. crawl-site.mjs records them, and photos.mjs puts the logo where the UI Developer can use it.
import fs from "node:fs";
import path from "node:path";
import { safeFile } from "./lib.mjs";

// Only plain drawing parts. An SVG with anything else is refused, not repaired.
const DRAWING = new Set("svg g defs title desc path rect circle ellipse line polyline polygon text tspan use symbol image clipPath mask linearGradient radialGradient stop pattern style".split(" "));
/** The kind of picture, from its first bytes and never from its name. An SVG is a small program, so one that could run or load something is refused. */
export function pictureKind(bytes) {
  if (!bytes?.length || bytes.length > 500_000) return null;
  if (bytes.subarray(0, 4).toString("hex") === "89504e47") return "png";
  if (bytes.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (bytes.toString("latin1", 0, 4) === "RIFF" && bytes.toString("latin1", 8, 12) === "WEBP") return "webp";
  // The browser must read the same text as this check, so only plain UTF-8 without control characters counts.
  let text; try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes); } catch { return null; }
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(text) || /<\?xml[^>]*encoding(?!\s*=\s*["']utf-8["'])/i.test(text)) return null;
  if (!/^\s*(?:<\?xml[^>]*>\s*)?(?:<!--[\s\S]*?-->\s*)*(?:<!DOCTYPE svg[^>[]*>\s*)?<svg[\s>]/i.test(text)) return null;
  if ([...text.matchAll(/<\/?([^\s<>\/!?]+)/g)].some(([, name]) => !DRAWING.has(name))) return null;
  return /\\|<!ENTITY|&(?!(?:amp|lt|gt|quot|apos);)|1999\/xhtml|[\s"'\/]on[a-z]+\s*=|javascript:|@import|url\((?!["'\s]*#)|(?:href|src)\s*=\s*["']?\s*(?!["'#]|data:image\/(?:png|jpe?g|webp);)/i.test(text) ? null : "svg";
}

/** Runs in the page. Marks the logo and counts every colour that is not a grey, by what it is used for. */
function look() {
  const seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  const ink = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true }), known = new Map();
  const hex = (c) => { if (!known.has(c)) { ink.clearRect(0, 0, 1, 1); ink.fillStyle = c; ink.fillRect(0, 0, 1, 1); const [r, g, b, a] = ink.getImageData(0, 0, 1, 1).data; known.set(c, a < 200 || Math.max(r, g, b) - Math.min(r, g, b) < 24 ? null : `#${[r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("")}`); } return known.get(c); };
  const colours = {}, count = (c, use) => { const h = hex(c); if (h) { colours[h] ??= { hex: h, buttons: 0, links: 0, headings: 0, areas: 0 }; colours[h][use]++; } };
  for (const e of [...document.querySelectorAll("body *")].slice(0, 5000)) {
    if (!seen(e)) continue;
    const s = getComputedStyle(e), r = e.getBoundingClientRect(), button = e.matches("button, input[type=submit], [role=button], a") && r.height < 100;
    if (button) count(s.backgroundColor, "buttons"); else if (r.width > innerWidth / 3 && r.height > 30) count(s.backgroundColor, "areas");
    if (e.matches("a")) count(s.color, "links"); if (e.matches("h1, h2, h3")) count(s.color, "headings");
  }
  const score = (e) => {
    const r = e.getBoundingClientRect(), link = e.closest("a[href]"), words = [e, e.parentElement, link].map((x) => `${x?.id} ${x?.getAttribute?.("class")} ${x?.getAttribute?.("src")} ${x?.getAttribute?.("alt")}`).join(" ");
    if (r.top + scrollY > 400 || r.width < 24 || r.width > 700 || r.height < 12 || r.height > 300 || (link && link.host !== location.host)) return 0;
    return (link && /^\/([a-z]{2}(-[a-z]{2})?\/?)?$|^\/(index|home)\b/i.test(link.pathname) ? 3 : 0) + (/logo|brand/i.test(words) ? 3 : 0) + (e.closest("header, nav") ? 1 : 0) - (r.width < 40 && r.height < 40 ? 2 : 0);
  };
  const [logo] = [...document.querySelectorAll("img, svg")].filter(seen).map((e) => ({ e, s: score(e) })).filter((x) => x.s > 2).sort((a, b) => b.s - a.s);
  if (logo) logo.e.setAttribute("data-agentic-logo", "");
  const uses = (c) => c.buttons * 5 + c.areas * 3 + c.headings * 2 + c.links;
  return { colours: Object.values(colours).sort((a, b) => uses(b) - uses(a)).slice(0, 8), logo: logo ? { src: logo.e.currentSrc || logo.e.src || "", alt: logo.e.alt ?? "" } : null };
}
/** Runs in an empty page. The strongest colours of a picture that are not greys, with their share of the coloured part. */
async function strongest(src) {
  const i = new Image(); i.src = src; await i.decode();
  const w = 200, h = Math.max(1, Math.round((w * (i.naturalHeight || 1)) / (i.naturalWidth || 1))), c = Object.assign(document.createElement("canvas"), { width: w, height: Math.min(h, 400) }).getContext("2d");
  c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.drawImage(i, 0, 0, w, h);
  const d = c.getImageData(0, 0, w, Math.min(h, 400)).data, groups = new Map(); let all = 0;
  for (let p = 0; p < d.length; p += 4) { const [r, g, b] = d.subarray(p, p + 3); if (Math.max(r, g, b) - Math.min(r, g, b) < 40) continue; all++; const k = d[p] + d[p + 1] * 256 + d[p + 2] * 65536; groups.set(k, (groups.get(k) ?? 0) + 1); }
  // Soft edges make many mixed colours, so only the most used ones count, and neighbours are put together.
  const kept = [];
  for (const [k, n] of [...groups].sort((a, b) => b[1] - a[1])) { const v = [k & 255, (k >> 8) & 255, k >> 16], near = kept.find((x) => Math.hypot(...x.v.map((y, j) => y - v[j])) < 48); if (near) near.n += n; else if (kept.length < 12) kept.push({ v, n }); }
  return kept.sort((a, b) => b.n - a.n).map((x) => ({ hex: `#${x.v.map((y) => y.toString(16).padStart(2, "0")).join("")}`, share: Math.round((100 * x.n) / all) })).filter((x) => x.share >= 8).slice(0, 3);
}

/** page: the first page of the old website, open on a desktop. answers: the pictures it loaded, by address. Writes brand.json, logo-seen.png and, if there is a usable file, logo.<kind>. */
export async function saveBrand(page, answers, out) {
  const { colours, logo } = await page.evaluate(look), brand = { page: page.url(), logo: null, logoColours: [], pageColours: colours };
  if (logo) {
    const seen = await page.locator("[data-agentic-logo]").first().screenshot({ timeout: 10_000 }), file = await answers.get(logo.src)?.body().catch(() => null), kind = pictureKind(file);
    fs.writeFileSync(path.join(out, "logo-seen.png"), seen);
    if (kind) fs.writeFileSync(path.join(out, `logo.${kind}`), file);
    brand.logo = { seen: "logo-seen.png", file: kind ? `logo.${kind}` : null, alt: logo.alt.slice(0, 120) };
    const empty = await page.context().newPage();
    try {
      const read = async (bytes, type) => empty.evaluate(strongest, `data:image/${type};base64,${bytes.toString("base64")}`).catch(() => []);
      // The file first: a picture of the screen can have a cookie message in front. A white logo has no colour of its own.
      if (kind) brand.logoColours = await read(file, { svg: "svg+xml", jpg: "jpeg" }[kind] ?? kind);
      if (!brand.logoColours.length) brand.logoColours = await read(seen, "png");
    } finally { await empty.close(); }
  }
  fs.writeFileSync(path.join(out, "brand.json"), `${JSON.stringify(brand, null, 2)}\n`);
  return brand;
}

/** Copies the recorded logo into the site, once. It is read again here, because another agent could have changed the file since. */
export function placeLogo({ root, id, app, say = console.log }) {
  const folder = path.join(app, "public/assets/images"), kinds = ["svg", "png", "webp", "jpg"];
  if (kinds.some((k) => fs.existsSync(path.join(folder, `client-logo.${k}`)))) return null;
  for (const from of [`specs/${id}/reference`, `specs/${id}/planning/old-site`]) for (const k of kinds) {
    const file = path.join(root, from, `logo.${k}`);
    if (!fs.existsSync(file)) continue;
    const bytes = fs.readFileSync(safeFile(root, file));
    if (pictureKind(bytes) !== k) { say(`NOTE    ${from}/logo.${k} is not a safe picture, so it was not used.`); continue; }
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(safeFile(root, path.join(folder, `client-logo.${k}`)), bytes, { flag: "wx" });
    say(`The client's logo from the old website is saved as public/assets/images/client-logo.${k}.`);
    return `client-logo.${k}`;
  }
  return null;
}
