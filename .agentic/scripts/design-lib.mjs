// Design faults a script can prove. Everything else needs eyes: see the design-review skill.
import { createHash } from "node:crypto";
export const WIDTHS = [320, 360, 390, 600, 768, 1024, 1280, 1440, 1920];
const MARK = "de519";

/** Gives every empty picture field a test picture, so faults that grey stand-ins hide can be seen. Changes no file. */
export function fillPictures(docs, schema, languages = ["en"]) {
  const types = new Map(schema.map((t) => [t.name, t.type === "document" ? { type: "object", attributes: t.attributes } : t.value]));
  const open = (d) => { for (let i = 0; d?.type === "inline" && i < 10; i++) d = types.get(d.name); return d; };
  const fields = (d) => { d = open(d); return d?.type === "object" ? { ...fields(d.rest), ...d.attributes } : {}; };
  const isPicture = (d) => fields(d).asset?.value?.name === "sanity.imageAsset.reference";
  let count = 0;
  const picture = (name) => {
    const n = count++, logo = /logo/i.test(name), shapes = logo ? ["834x125", "400x400", "300x500"] : /mobile|phone/i.test(name) ? ["768x900"] : ["1600x900", "900x1200"];
    return { _type: "image", asset: { _type: "reference", _ref: `image-${MARK}${String(n).padStart(35, "0")}-${name === "logo" && !n ? shapes[0] : shapes[n % shapes.length]}-png` }, alt: Object.fromEntries(languages.map((l) => [l, "Test picture"])) };
  };
  const fill = (def, value) => {
    if (!value || typeof value !== "object") return;
    def = open(def);
    if (def?.type === "union") def = def.of.find((d) => fields(d)._type?.value?.value === value._type);
    if (def?.type === "array") return void (Array.isArray(value) && value.forEach((v) => fill(def.of, v)));
    for (const [name, { value: d }] of Object.entries(fields(def))) {
      const v = value[name], list = open(d)?.type === "array" && open(d).of;
      if (isPicture(d)) { if (!v?.asset && !v?._sanityAsset) value[name] = picture(name); }
      else if (list && isPicture(list) && !v?.length) value[name] = [0, 1, 2, 3].map((i) => ({ _key: `test${i}`, ...picture(name) }));
      else fill(d, v);
    }
  };
  const copy = structuredClone(docs);
  // The company logo first: it is the wide one
  for (const doc of copy.sort((a, b) => Number(b._type === "siteSettings") - Number(a._type === "siteSettings"))) fill(types.get(doc._type), doc);
  return { docs: copy, count };
}

/** Answers requests for the test pictures. Nothing leaves this computer. */
const testPicture = (w, h) => ({ contentType: "image/svg+xml", body: `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="100%" height="100%" fill="#7aa5c9" stroke="#c0392b" stroke-width="12"/><circle cx="50%" cy="50%" r="${Math.min(w, h) * 0.35}" fill="#f4d35e"/><path d="M0 0L${w} ${h}M${w} 0L0 ${h}" stroke="#fff" stroke-width="4"/></svg>` });
/** Another shape than the stand-in, as real pictures have. The company logo is the wide one. */
export function standInShape(name) {
  if (/logo/i.test(name)) return /^(placeholder|company)-logo\./i.test(name) ? [834, 125] : [400, 400];
  if (/phone|mobile/i.test(name)) return [768, 900];
  return [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 2 ? [1600, 900] : [900, 1200];
}
export async function servePictures(page) {
  await page.route(new RegExp(`cdn\\.sanity\\.io/images/.*/${MARK}`), (route) => { const [, w, h] = route.request().url().match(/-(\d+)x(\d+)\./); return route.fulfill(testPicture(w, h)); });
  // Before the Studio exists, the stand-ins are files.
  await page.route(/\/placeholder-[\w-]+\.(svg|png|jpe?g|webp|avif)/i, (route) => route.fulfill(testPicture(...standInShape(new URL(route.request().url()).pathname.split("/").pop()))));
}

/** Runs in the page. Returns the faults at the current size. */
function faults() {
  const found = new Set(), seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  const name = (e) => `"${(e.getAttribute("aria-label") || e.innerText || e.alt || e.id || e.tagName).trim().replace(/\s+/g, " ").slice(0, 40)}"`;
  const clear = (c) => c === "transparent" || /[,/]\s*0\)$/.test(c);
  const box = (e) => { const s = getComputedStyle(e); return !clear(s.backgroundColor) || ["Top", "Right", "Bottom", "Left"].every((d) => parseFloat(s[`border${d}Width`]) > 0 && !clear(s[`border${d}Color`])); };
  if (document.documentElement.scrollWidth > innerWidth + 1) found.add("the page scrolls sideways");
  for (const i of document.images) {
    const s = getComputedStyle(i), w = i.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight), h = i.clientHeight - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom);
    // Only our own files: pictures from elsewhere may be out of reach for an agent.
    if (seen(i) && i.complete && !i.naturalWidth && i.currentSrc && new URL(i.currentSrc, location.href).origin === location.origin) found.add(`picture ${name(i)} does not load`);
    if (!seen(i) || s.objectFit !== "fill" || !i.naturalWidth || w < 16 || h < 16) continue;
    if (Math.abs(w / h / (i.naturalWidth / i.naturalHeight) - 1) > 0.05) found.add(`picture ${name(i)} is squashed or stretched`);
  }
  // A strip that is meant to scroll or slide may go past the edge.
  const strip = (e) => { for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible") return true; return false; };
  for (const e of document.querySelectorAll("a, button, input, select, textarea")) {
    if (!seen(e)) continue;
    const at = e.getBoundingClientRect();
    if (at.right > 0 && at.left < innerWidth && (at.right > innerWidth + 1 || at.left < -1) && !strip(e)) found.add(`${name(e)} sticks out of the screen`);
    if (!e.matches("a, button")) continue;
    const text = e.innerText.trim(), s = getComputedStyle(e);
    if (text && text.length <= 24 && !text.includes("\n") && box(e)) {
      const range = document.createRange(), tops = new Set(), walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) if (n.data.trim() && seen(n.parentElement)) { range.selectNodeContents(n); const lines = [...range.getClientRects()].filter((r) => r.width > 1).map((r) => Math.round(r.top / 4)); if (lines.length > 1) lines.forEach((t) => tops.add(t)); }
      if (tops.size > 1) found.add(`button ${name(e)} breaks onto two lines`);
    }
    if (text && s.overflowX !== "visible" && s.textOverflow !== "ellipsis" && e.scrollWidth > e.clientWidth + 1) found.add(`the text of ${name(e)} is cut off`);
  }
  // Dots and icon buttons in one row, measured by what you see instead of by the size of the button.
  const painted = (e) => {
    if (box(e)) return e.getBoundingClientRect();
    const parts = [...e.querySelectorAll("*")].filter((c) => seen(c) && (c.tagName === "svg" || c.tagName === "IMG" || (!c.closest("svg") && box(c)))).map((c) => c.getBoundingClientRect());
    return parts.length ? { left: Math.min(...parts.map((r) => r.left)), right: Math.max(...parts.map((r) => r.right)), top: Math.min(...parts.map((r) => r.top)), bottom: Math.max(...parts.map((r) => r.bottom)) } : null;
  };
  for (const row of new Set([...document.querySelectorAll("button, a")].map((e) => (e.parentElement.tagName === "LI" ? e.parentElement.parentElement : e.parentElement)))) {
    const items = [...row.children].map((c) => (c.tagName === "LI" ? c.querySelector("a, button") : c)).filter((e) => e?.matches("a, button") && seen(e) && !e.innerText.trim());
    if (items.length < 3 || items.length !== [...row.children].filter(seen).length) continue;
    const r = items.map(painted);
    if (r.some((x) => !x) || r.some((x) => Math.abs((x.top + x.bottom) / 2 - (r[0].top + r[0].bottom) / 2) > 3)) continue;
    r.sort((a, b) => a.left - b.left);
    const gaps = r.slice(1).map((x, i) => x.left - r[i].right);
    if (Math.max(...gaps) - Math.min(...gaps) > 3) found.add(`uneven gaps between ${items.slice(0, 2).map(name).join(", ")} and the rest: ${gaps.map(Math.round).join(", ")} px`);
  }
  return [...found];
}

/** Runs in the page. Things in every section that are worth a look. Some are meant to be so: a person or agent decides. */
function hints() {
  const found = new Set(), seen = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }); };
  const rect = (e) => e.getBoundingClientRect(), round = Math.round, spread = (l) => Math.max(...l) - Math.min(...l);
  const name = (e) => `"${(e.getAttribute("aria-label") || e.innerText || e.querySelector("img")?.alt || e.tagName).trim().replace(/\s+/g, " ").slice(0, 30)}"`;
  const parts = [...document.querySelectorAll("header, main > *, main section, footer")].filter((e) => seen(e) && !e.parentElement.closest("header, section, footer"));
  const starts = [];
  for (const part of parts) {
    const title = part.querySelector("h1, h2, h3"), at = part.tagName === "HEADER" ? "Header" : part.tagName === "FOOTER" ? "Footer" : title ? `Section ${name(title)}` : `Section ${name(part)}`, say = (t) => found.add(`${at}: ${t}`);
    if (title && part.tagName !== "HEADER" && getComputedStyle(title).textAlign !== "center") starts.push([at, rect(title).left]);
    // A logo belongs at the start or in the exact middle. Anywhere between looks like a mistake.
    const logo = part.tagName === "HEADER" && [...part.querySelectorAll('a[href="/"], a[href="/"] img')].filter(seen).at(-1);
    if (logo) {
      const r = rect(logo), off = (r.left + r.right) / 2 - innerWidth / 2, before = [...part.querySelectorAll("a, button, summary")].some((e) => seen(e) && rect(e).right <= r.left + 1 && rect(e).bottom > r.top && rect(e).top < r.bottom);
      if (before && Math.abs(off) > 8) say(`the logo is neither at the start nor in the middle: ${round(Math.abs(off))} px off the middle`);
    }
    // One line of controls, however deep they are nested
    const controls = [...part.querySelectorAll("a, button, summary")].filter((e) => seen(e) && e.innerText.trim() && rect(e).height < 80), lines = [];
    for (const e of controls) { const y = (rect(e).top + rect(e).bottom) / 2, line = lines.find((l) => Math.abs(l.y - y) < 3); if (line) line.items.push(e); else lines.push({ y, items: [e] }); }
    for (const { items } of lines) { const sizes = items.map((e) => parseFloat(getComputedStyle(e).fontSize)); if (spread(sizes) > 0.5 && spread(sizes) < 5) { const a = items[sizes.indexOf(Math.min(...sizes))], b = items[sizes.indexOf(Math.max(...sizes))]; say(`${name(a)} is ${Math.min(...sizes)} px and ${name(b)} beside it is ${Math.max(...sizes)} px`); } }
    for (const box of [part, ...part.querySelectorAll("*")]) {
      const kids = [...box.children].filter((e) => seen(e) && getComputedStyle(e).position !== "absolute" && e.tagName !== "SCRIPT"), style = getComputedStyle(box);
      if (kids.length < 2 || box.closest("svg")) continue;
      const rows = [];
      for (const k of kids) { const r = rect(k), row = rows.find((l) => Math.min(l.bottom, r.bottom) - Math.max(l.top, r.top) > Math.min(l.bottom - l.top, r.height) / 2); if (row) row.items.push(k); else rows.push({ top: r.top, bottom: r.bottom, items: [k] }); }
      for (const { items } of rows) {
        if (items.length < 2) continue;
        const r = items.map(rect).sort((a, b) => a.left - b.left), middles = r.map((x) => (x.top + x.bottom) / 2);
        if (/flex/.test(style.display) && style.alignItems === "center" && spread(middles) > 1.5 && spread(middles) < 12) say(`${name(items[0])} and what is beside it are ${round(spread(middles))} px apart in height`);
        const gaps = r.slice(1).map((x, i) => x.left - r[i].right);
        if (gaps.length > 1 && spread(gaps) > 3 && Math.min(...gaps) > -1) say(`gaps in the row that starts with ${name(items[0])}: ${gaps.map(round).join(", ")} px`);
      }
      const alike = kids.length > 3 && new Set(kids.map((k) => k.tagName + k.className)).size === 1;
      if (alike && rows.length > 1 && rows[0].items.length > 2 && rows.at(-1).items.length < rows[0].items.length) say(`the last row has ${rows.at(-1).items.length} of ${rows[0].items.length} places filled, from ${name(rows.at(-1).items[0])}`);
      if (alike && rows.length > 2) { const gaps = rows.slice(1).map((x, i) => x.top - rows[i].bottom); if (spread(gaps) > 3) say(`uneven space between the rows under ${name(kids[0])}: ${gaps.slice(0, 8).map(round).join(", ")} px`); }
    }
    for (const h of part.querySelectorAll("h1, h2, h3")) {
      const range = document.createRange(), words = [], walk = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
      for (let n; (n = walk.nextNode());) for (const m of n.data.matchAll(/\S+/g)) { range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length); words.push(round(range.getBoundingClientRect().bottom)); }
      if (seen(h) && words.length > 3 && new Set(words).size > 1 && words.filter((y) => y === Math.max(...words)).length === 1) say(`one word alone on the last line of ${name(h)}`);
    }
    for (const p of part.querySelectorAll("p")) if (seen(p) && p.innerText.length > 200 && rect(p).width / (parseFloat(getComputedStyle(p).fontSize) * 0.5) > 95) say(`long lines in ${name(p)}: about ${round(rect(p).width / (parseFloat(getComputedStyle(p).fontSize) * 0.5))} characters`);
    for (const i of part.querySelectorAll("img")) if (seen(i) && i.naturalWidth && !/svg/.test(i.currentSrc) && !i.currentSrc.includes("de519") && rect(i).width * devicePixelRatio > i.naturalWidth * 1.3) say(`picture ${name(i)} is blurred: ${i.naturalWidth} px shown at ${round(rect(i).width)} px`);
  }
  // Signs of a dated look. Judged on a desktop, where the difference shows. Lists of products and small headings are right on other pages, so those two count on the home page only.
  const home = /^\/([a-z]{2}(-[a-z]{2})?\/?)?$/i.test(location.pathname);
  if (innerWidth === 1440) {
    const h1 = [...document.querySelectorAll("h1")].find(seen);
    if (h1) {
      const s = getComputedStyle(h1), size = parseFloat(s.fontSize), family = s.fontFamily.split(",")[0].replace(/["']/g, "").trim();
      if (home && size < 40) found.add(`Whole page: the H1 is only ${round(size)} px on a desktop`);
      if (![...document.fonts].some((f) => f.status === "loaded" && f.family.replace(/["']/g, "") === family)) found.add(`Whole page: headings use a system font (${family})`);
    }
    const cards = (part) => [...part.querySelectorAll("*")].some((box) => {
      const kids = [...box.children].filter(seen), r = kids.map(rect);
      return kids.length > 2 && !box.closest("svg, form, nav, table") && kids.every((k) => k.querySelector("h2, h3, h4, img, svg") && k.innerText.trim()) && r.slice(0, 3).every((x) => x.width > 150 && Math.abs(x.top - r[0].top) < 3 && Math.abs(x.width - r[0].width) < 3);
    });
    const body = parts.filter((p) => !/HEADER|FOOTER/.test(p.tagName)), rows = body.filter(cards);
    if (home && rows.length > 2) found.add(`Whole page: ${rows.length} of ${body.length} sections are rows of equal cards`);
  }
  for (const [at, left] of starts) { const off = starts.map(([, l]) => Math.abs(l - left)).filter((d) => d > 1 && d < 16); if (off.length > starts.length / 2) found.add(`${at}: starts ${round(off[0])} px beside the other sections`); }
  return [...found];
}

/** Points at one of each kind of card, link and button, and says which ones move. */
async function hovers(page) {
  const found = [];
  let missed = 0;
  // Sections that fade in while scrolling must have finished first.
  await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 450) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
  await page.waitForTimeout(900);
  const kinds = await page.evaluate(() => {
    const kinds = new Map();
    for (const e of document.querySelectorAll("main li, main article, main a, main button, footer a, header a")) { const r = e.getBoundingClientRect(); if (r.width > 1 && r.height > 1 && e.checkVisibility({ visibilityProperty: true })) { const k = e.tagName + e.className; if (!kinds.has(k)) kinds.set(k, e); } }
    return [...kinds.values()].slice(0, 40).map((e, i) => { e.dataset.designHover = i; return i; });
  });
  for (const i of kinds) {
    const e = page.locator(`[data-design-hover="${i}"]`), at = () => e.evaluate((x) => { const r = x.getBoundingClientRect(), s = getComputedStyle(x); return { y: r.top + scrollY, h: r.height, w: r.width, shift: s.transform + s.translate + s.scale }; });
    try {
      await page.mouse.move(0, 0); await e.scrollIntoViewIfNeeded({ timeout: 3000 }); const before = await at();
      await e.hover({ timeout: 3000, force: true }); await page.waitForTimeout(260);
      const after = await at(), up = Math.round(before.y - after.y);
      if (after.shift !== before.shift && (Math.abs(up) > 1 || Math.abs(after.w - before.w) > 2)) found.push(`"${(await e.innerText()).trim().replace(/\s+/g, " ").slice(0, 30)}": moves out of its row by ${Math.abs(up)} px when pointed at`);
    } catch { missed++; }
  }
  if (missed) found.push(`${missed} of ${kinds.length} kinds of cards, links and buttons could not be pointed at by the script. Point at them yourself`);
  return found;
}

/** Runs the work for every item, a few at once. More would only wait for the one dev server. The first error stops it. */
export async function atOnce(items, work, most = 3) {
  const waiting = [...items];
  let failed = false;
  await Promise.all(Array.from({ length: Math.min(most, items.length) }, async () => {
    while (waiting.length && !failed) { try { await work(waiting.shift()); } catch (e) { failed = true; throw e; } }
  }));
}
/** Pages deeper in one folder, such as 30 products, mostly share a layout. Of more than four, the first, the shortest and the longest are enough to judge it. */
export function onePerKind(pages, sizes) {
  const kinds = new Map(), folder = (p) => p.replace(/\/$/, "").split("/").slice(0, -1).join("/");
  for (const p of pages) { const key = folder(p) || p; kinds.set(key, [...(kinds.get(key) ?? []), p]); }
  const look = [...kinds.values()].flatMap((all) => { if (all.length <= 4) return all; const by = [...all].sort((a, b) => sizes.get(a) - sizes.get(b)); return [...new Set([all[0], by[0], by.at(-1)])]; });
  return { look: pages.filter((p) => look.includes(p)), alike: pages.filter((p) => !look.includes(p)) };
}
/** Opens each page at every width. One line per finding, with the widths that show it. With `look`, also returns what is worth a look, on the pages in `at` or on all. */
export async function designReview(browser, base, urls, { prepare = async () => {}, look: wanted = false, at: only = urls } = {}) {
  const all = new Map(), maybe = new Map(), add = (map, url, f, width) => { const key = `${url}: ${f}`.replace(/: [-\d, ]+ px$/, ""), numbers = f.match(/: ([-\d, ]+ px)$/)?.[1]; if (!map.has(key)) map.set(key, { at: [], numbers }); map.get(key).at.push(width); };
  await atOnce(urls, async (url) => { const look = wanted && only.includes(url); for (let tries = 0, done = false; !done; ) {
    const page = await browser.newPage();
    try {
      await prepare(page);
      await page.setViewportSize({ width: WIDTHS[0], height: 900 });
      await page.goto(base + url, { waitUntil: "load", timeout: 60_000 });
      await page.evaluate(async () => { for (const i of document.images) i.loading = "eager"; await document.fonts.ready; await Promise.race([Promise.all([...document.images].map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 5000))]); });
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 900 });
        await page.waitForTimeout(250);
        for (const f of await page.evaluate(faults)) add(all, url, f, width);
        if (look) for (const f of await page.evaluate(hints)) add(maybe, url, f, width);
      }
      if (look) { await page.setViewportSize({ width: 1440, height: 900 }); for (const f of await hovers(page)) add(maybe, url, f, 1440); }
      done = true;
    } catch (e) {
      // The dev server reloads the page when a file changes. Start this page again, twice at most.
      if (!/context was destroyed|navigation/i.test(e.message) || tries++ > 1) throw e;
      for (const map of [all, maybe]) for (const key of map.keys()) if (key.startsWith(`${url}: `)) map.delete(key);
    } finally { await page.close(); }
  } });
  // Pages finish in any order. The report keeps the order they were given in.
  const place = ([key]) => urls.findIndex((url) => key.startsWith(`${url}: `));
  const lines = (map) => [...map].sort((a, b) => place(a) - place(b)).map(([f, { at, numbers }]) => `${f}${numbers ? `: ${numbers}` : ""} (${at.length === WIDTHS.length ? "at every width" : `at ${at.join(", ")} px wide`})`);
  return { faults: lines(all), look: lines(maybe) };
}
export const designProblems = async (...a) => (await designReview(...a)).faults;

/** The six sizes at which people and agents look at a page. */
export const SIZES = [["phone", 390, 844], ["large-phone", 600, 900], ["tablet", 768, 1024], ["laptop", 1024, 768], ["desktop", 1440, 900], ["wide", 1920, 1080]];
/** The sections of the page with their place, named as in the measured lines. Two with one name get a number. */
export const sectionPlaces = (page) => page.evaluate(() => {
  const parts = [...document.querySelectorAll("header, main > *, main section, footer")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && e.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !e.parentElement.closest("header, section, footer"); });
  const count = {}, label = (e) => `"${(e.getAttribute("aria-label") || e.innerText || e.querySelector("img")?.alt || e.tagName).trim().replace(/\s+/g, " ").slice(0, 30)}"`;
  // A box around other sections would change with each of them, so only the sections inside count.
  return parts.filter((p) => !parts.some((q) => q !== p && p.contains(q))).map((e) => {
    const title = e.querySelector("h1, h2, h3"), base = e.tagName === "HEADER" ? "Header" : e.tagName === "FOOTER" ? "Footer" : `Section ${label(title ?? e)}`, n = (count[base] = (count[base] ?? 0) + 1), r = e.getBoundingClientRect();
    return { name: n > 1 ? `${base} (${n})` : base, top: Math.floor(r.top + scrollY), bottom: Math.ceil(r.bottom + scrollY) };
  });
});
/** A fingerprint of the picture of each section. Any difference, however small, gives another one. */
export async function sectionPrints(page) {
  const width = page.viewportSize().width, prints = {};
  for (const { name, top, bottom } of await sectionPlaces(page)) prints[name] = createHash("sha256").update(await page.screenshot({ clip: { x: 0, y: top, width, height: bottom - top }, fullPage: true, animations: "disabled", timeout: 10_000 })).digest("hex").slice(0, 16);
  return prints;
}
/** Which sections still look exactly as approved, at all sizes. approved and now: page, then section, then one fingerprint for each size. What cannot be compared counts as changed. */
export function compareSections(approved, now) {
  const changed = {}, unchanged = {}, gone = {};
  for (const [url, parts] of Object.entries(now)) {
    const old = approved?.[url] ?? {}, same = (n) => Object.hasOwn(old, n) && SIZES.every(([size]) => (old[n][size] ?? "") === (parts[n][size] ?? ""));
    changed[url] = Object.keys(parts).filter((n) => !same(n)); unchanged[url] = Object.keys(parts).filter(same); gone[url] = Object.keys(old).filter((n) => !Object.hasOwn(parts, n));
  }
  return { changed, unchanged, gone };
}

/** Pictures of the page in readable parts. One long picture is shrunk so much that small faults disappear. wanted(from, to) says whether a part is needed. */
export async function pictureParts(page, save, wanted = () => true, most = 1300) {
  const cuts = await page.evaluate(() => { const all = [...document.querySelectorAll("header, main > *, main section, footer")].map((e) => Math.round(e.getBoundingClientRect().top + scrollY)); return { tops: [...new Set(all)].sort((a, b) => a - b), end: document.documentElement.scrollHeight, width: innerWidth }; });
  const files = [];
  for (let y = 0; y < cuts.end;) {
    const next = cuts.tops.filter((t) => t > y + 200 && t <= y + most).at(-1), to = cuts.end - y <= most ? cuts.end : next ?? y + most;
    if (wanted(y, to)) files.push(await save(files.length + 1, { x: 0, y, width: cuts.width, height: to - y }));
    y = to;
  }
  return files;
}
