// SEO and GEO rules, without a browser. quality.mjs supplies the pages.
const SEARCH_BOTS = ["Googlebot", "Bingbot", "OAI-SearchBot", "Claude-SearchBot", "PerplexityBot"];
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e) => (e[0] === "#" ? String.fromCodePoint(/^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e.toLowerCase()] ?? all));
const noScripts = (h) => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|template|noscript)\b[\s\S]*?<\/\1>/gi, " ");
const textOf = (h) => decode(noScripts(h).replace(/<[^>]+>/g, " "));
const squash = (s) => decode(String(s)).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
const attrs = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map((m) => [m[1].toLowerCase(), decode(m[2] ?? m[3])]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, "gi"))].map((m) => attrs(m[0]));

export function readHead(html) {
  const clean = html.replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, "");
  const meta = {};
  for (const m of tags(clean, "meta")) { const k = (m.name ?? m.property)?.toLowerCase(); if (k) (meta[k] ??= []).push(m.content ?? ""); }
  const links = tags(clean, "link");
  return {
    title: decode(clean.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "").trim(), meta,
    lang: tags(clean, "html")[0]?.lang ?? "", canonical: links.filter((l) => l.rel === "canonical").map((l) => l.href ?? ""),
    manifest: links.find((l) => l.rel === "manifest")?.href,
    noindex: /noindex/i.test([...(meta.robots ?? []), ...(meta.googlebot ?? [])].join()),
    images: tags(clean, "img"),
    jsonLd: [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]),
  };
}
const flatten = (v) => Array.isArray(v) ? v.flatMap(flatten) : v && typeof v === "object" ? [v, ...Object.values(v).flatMap(flatten)] : [];
const types = (n) => [n["@type"]].flat().filter(Boolean);
const address = (base, url) => `${base.replace(/\/$/, "")}${url === "/" ? "" : url.replace(/\/$/, "")}`;

/** Text blocks that a browser shows but the page source does not have. */
export function missingWithoutScripts(source, blocks) {
  const have = squash(noScripts(source).replace(/<[^>]+>/g, " "));
  return blocks.filter(({ text }) => squash(text).length > 3 && !have.includes(squash(text)));
}

const bare = (url) => url.replace(/\/$/, "");
/** Is this page on a list of addresses, with or without a / at the end? */
export const onList = (list, url) => (list ?? []).some((p) => bare(p) === bare(url));
/** Only a person hides a page from search engines: the pages with noindex must be the ones on the list. */
export function hiddenProblems(pages, list) {
  return pages.flatMap(({ url, source }) => {
    const hidden = readHead(source).noindex;
    if (hidden === onList(list, url)) return [];
    return [hidden ? `${url}: hidden from search engines (noindex), but not on the list seo.hiddenPages in .agentic/config.json. Only a person adds a page there` : `${url}: on the list seo.hiddenPages, but without noindex`];
  });
}

/** pages: [{ url, source, blocks }]. source is the HTML before any script ran. */
export function seoProblems(pages, site) {
  const bad = [], seen = { title: new Map(), description: new Map() };
  if (!site?.name || !/^https:\/\/[^/]+$/.test(site?.url ?? "")) return ['fill in site.name and site.url in .agentic/config.json, such as "https://client.com"'];
  const siteText = squash(pages.map((p) => textOf(p.source)).join(" "));
  for (const { url, source, blocks } of pages) {
    const h = readHead(source), say = (m) => bad.push(`${url}: ${m}`), one = (k) => h.meta[k]?.[0]?.trim() ?? "";
    const missing = missingWithoutScripts(source, blocks ?? []), headings = missing.filter((b) => /^h[1-6]$/i.test(b.tag));
    // A few changing values, such as a live price, are normal. A missing heading means a whole section is missing.
    if (headings.length || missing.length > Math.max(2, (blocks?.length ?? 0) * 0.1))
      say(`${missing.length} of ${blocks.length} text blocks are not in the HTML, so AI crawlers cannot read them. First: ${[...headings, ...missing].slice(0, 3).map((b) => `"${b.text.slice(0, 60)}"`).join(", ")}. Remove "loadingStrategy": "lazy" from those sections`);
    if (h.noindex) continue;
    if (!h.lang) say("<html> has no lang");
    if (h.canonical.length !== 1) say(`${h.canonical.length} canonical links, there must be one`);
    else if (h.canonical[0].replace(/\/$/, "") !== address(site.url, url)) say(`canonical is "${h.canonical[0]}", expected "${address(site.url, url)}"`);
    for (const [k, v] of [["title", h.title], ["description", one("description")]]) {
      if (!v) say(`no ${k}`);
      else if (seen[k].has(v)) say(`same ${k} as ${seen[k].get(v)}`);
      else seen[k].set(v, url);
    }
    for (const k of ["og:title", "og:description", "og:url", "og:type", "og:site_name", "og:image", "twitter:card"]) if (!one(k)) say(`no ${k}`);
    const image = one("og:image");
    if (image && (!/^https:\/\//.test(image) || /\.(ico|svg)([?#]|$)/i.test(image))) say(`og:image must be a full address to a PNG, JPG or WebP: "${image}"`);
    for (const k of ["og:site_name", "application-name", "apple-mobile-web-app-title"])
      for (const v of h.meta[k] ?? []) if (v && squash(v) !== squash(site.name)) say(`${k} is "${v}", expected "${site.name}"`);
    const noAlt = h.images.filter((i) => i.alt === undefined && i["aria-hidden"] !== "true").length;
    if (noAlt) say(`${noAlt} images have no alt attribute`);

    const nodes = [], pageText = squash(textOf(source));
    for (const raw of h.jsonLd) try {
      const data = JSON.parse(raw);
      if (![data].flat().every((d) => /schema\.org/.test(JSON.stringify(d?.["@context"] ?? "")))) say("structured data has no schema.org @context");
      nodes.push(...flatten(data));
    } catch { say("structured data is not valid JSON"); }
    const all = nodes.flatMap(types), org = nodes.find((n) => n.name && squash(n.name) === squash(site.name) && types(n).some((t) => t !== "WebSite"));
    if (url === "/") {
      if (!org) say(`no Organization (or closer type) named "${site.name}" in the structured data`);
      if (!all.includes("WebSite")) say("no WebSite in the structured data");
    } else if (!all.includes("BreadcrumbList")) say("no BreadcrumbList in the structured data");
    for (const n of nodes) {
      for (const k of ["telephone", "email", "streetAddress", "foundingDate", "ratingValue", "reviewCount", "ratingCount", "price"]) {
        const v = n[k];
        if (v === undefined || typeof v === "object") continue;
        const want = squash(String(v).replace(/^mailto:/, "")), hidden = k === "telephone" ? !siteText.includes(want.replace(/^00/, "")) : k === "price" ? !pageText.includes(want.replace(/00$/, "")) : !siteText.includes(want);
        if (hidden) say(`structured data gives ${k} "${v}", which no checked page shows`);
      }
      if (types(n).includes("Question")) for (const v of [n.name, [n.acceptedAnswer].flat()[0]?.text]) if (!v || !pageText.includes(squash(String(v).replace(/<[^>]+>/g, " ")))) say(`FAQ structured data does not match the page: "${String(v).slice(0, 60)}"`);
    }
  }
  return [...new Set(bad)];
}

/** Bots that robots.txt keeps away from the home page. */
export function blockedBots(robots) {
  const groups = []; let agents = null;
  for (const line of robots.split(/\r?\n/).map((l) => l.replace(/#.*/, "").trim())) {
    const [, key, value] = line.match(/^([\w-]+)\s*:\s*(.*)$/) ?? [];
    if (/^user-agent$/i.test(key)) { if (!agents || agents.rules.length) groups.push(agents = { names: [], rules: [] }); agents.names.push(value.toLowerCase()); }
    else if (agents && /^(dis)?allow$/i.test(key)) agents.rules.push([key.toLowerCase(), value]);
  }
  return SEARCH_BOTS.filter((bot) => {
    const own = groups.filter((g) => g.names.includes(bot.toLowerCase())), rules = (own.length ? own : groups.filter((g) => g.names.includes("*"))).flatMap((g) => g.rules);
    return rules.some(([k, v]) => k === "disallow" && /^\/\*?$/.test(v)) && !rules.some(([k, v]) => k === "allow" && /^\/\$?$/.test(v));
  });
}
export function crawlFileProblems({ robots, sitemap, pages, site }) {
  const bad = [];
  if (!robots) bad.push("public/robots.txt is missing");
  else {
    const blocked = blockedBots(robots);
    if (blocked.length) bad.push(`robots.txt blocks ${blocked.join(", ")}`);
    if (!robots.includes(`Sitemap: ${site.url}/sitemap.xml`)) bad.push(`robots.txt must name ${site.url}/sitemap.xml`);
  }
  if (!sitemap) return [...bad, "public/sitemap.xml is missing"];
  const listed = new Set([...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => decode(m[1]).replace(/\/$/, "")));
  for (const p of pages) {
    const has = listed.has(address(site.url, p.url)), hidden = readHead(p.source).noindex;
    if (hidden === has) bad.push(`sitemap.xml ${has ? "lists the noindex page" : "does not list"} ${p.url}`);
  }
  return bad;
}
const xml = (s) => s.replace(/[<>&'"]/g, (c) => `&#${c.charCodeAt(0)};`);
export function crawlFiles(pages, site) {
  // The address a page gives itself, so both name the same one, with or without a / at the end
  const own = (p) => (p.canonical?.startsWith(`${site.url}/`) ? p.canonical : address(site.url, p.url) + (p.url === "/" ? "/" : ""));
  const live = pages.filter((p) => !p.noindex);
  return {
    // No Disallow for noindex pages: a crawler must open the page to see noindex.
    "robots.txt": `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`,
    "sitemap.xml": `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${live.map((p) => `  <url><loc>${xml(own(p))}</loc></url>`).join("\n")}\n</urlset>\n`,
    "llms.txt": `# ${site.name}\n\n> ${live.find((p) => p.url === "/")?.description ?? ""}\n\n## Pages\n\n${live.map((p) => `- [${p.title}](${own(p)}): ${p.description}`).join("\n")}\n`,
  };
}
/** Tracking IDs written into the code, and trackers that load before the page. */
export function trackerProblems(files, pages) {
  const bad = files.filter((f) => /\b(GTM-[A-Z0-9]{5,9}|G-(?=[A-Z0-9]*\d)[A-Z0-9]{8,12}|AW-\d{9,12})\b/.test(f.text)).map((f) => `${f.name}: tracking ID in the code. Read it from a setting or the CMS`);
  for (const p of pages) if (/<script\b[^>]*src=["'][^"']*(googletagmanager|google-analytics|connect\.facebook|hotjar|clarity\.ms)/i.test(p.source)) bad.push(`${p.url}: a tracker loads with the page. Load it later`);
  return bad;
}

const RTL = new Set(["ar", "he", "fa", "ur"]);
/** Language and direction of each page, and links between its versions. pages: [{ url, source }] */
export function languageProblems(pages, languages, { alternates: needed = true } = {}) {
  const problems = [];
  for (const { url, source } of pages) {
    const first = url.split("/")[1]?.split("-")[0], lang = languages.slice(1).includes(first) ? first : languages[0];
    const html = source.match(/<html\b[^>]*>/i)?.[0] ?? "", get = (tag, name) => tag.match(new RegExp(`\\s${name}=["']([^"']*)["']`, "i"))?.[1] ?? "";
    if (get(html, "lang").split("-")[0].toLowerCase() !== lang) problems.push(`${url}: <html lang> is "${get(html, "lang")}", it must be "${lang}"`);
    if (RTL.has(lang) !== (get(html, "dir") === "rtl")) problems.push(`${url}: <html dir> must be "${RTL.has(lang) ? "rtl" : "ltr"}"`);
    if (languages.length < 2 || !needed) continue;
    const alternates = [...source.matchAll(/<link\b[^>]*hreflang=[^>]*>/gi)].map((m) => get(m[0], "hreflang").toLowerCase());
    for (const want of [...languages, "x-default"]) if (!alternates.some((a) => a === want || a.startsWith(`${want}-`))) problems.push(`${url}: no hreflang link for "${want}"`);
  }
  return problems;
}
