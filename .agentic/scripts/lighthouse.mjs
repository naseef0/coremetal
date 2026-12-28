// Scores pages with Google Lighthouse. Used by quality.mjs.
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { appPath, loadPlaywright } from "./lib.mjs";
import { onList } from "./seo-lib.mjs";

async function load(config) {
  const separate = process.env.PLAYWRIGHT_ROOT ? [path.join(process.env.PLAYWRIGHT_ROOT, "package.json")] : [];
  for (const root of process.env.GITHUB_ACTIONS ? separate : [...separate, appPath(config, "package.json")])
    try { return await import(pathToFileURL(createRequire(root).resolve("lighthouse"))); } catch { /* try the next place */ }
  throw new Error("Lighthouse is not installed. Run: bun add -d --exact lighthouse");
}
export const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const NAMES = { performance: "Performance", accessibility: "Accessibility", "best-practices": "Best practices", seo: "SEO" };
export const median = (a) => [...a].sort((x, y) => x - y)[Math.floor((a.length - 1) / 2)];

/**
 * The score of one category. Lighthouse takes a third off the SEO score of every page that is hidden from search engines.
 * For a page that a person put on the list seo.hiddenPages, only that one audit does not count. All others still do.
 */
export function scoreOf({ categories, audits }, category, hidden = false) {
  if (category !== "seo" || !hidden) return categories[category].score ?? 0;
  const counted = categories.seo.auditRefs.filter((a) => a.id !== "is-crawlable" && a.weight > 0 && audits[a.id].score !== null), all = counted.reduce((n, a) => n + a.weight, 0);
  return all ? counted.reduce((n, a) => n + a.weight * audits[a.id].score, 0) / all : 0;
}

/** One run is enough when it passes. Scores vary, so a low one is measured twice more and the middle one counts. */
export async function lighthouseScores(config, base, pages, { withSeo }) {
  const { default: lighthouse, desktopConfig } = await load(config);
  const min = config.quality.lighthouse?.min ?? 95, port = await freePort(), bad = [], scores = [];
  const browser = await loadPlaywright(config).chromium.launch({ args: [`--remote-debugging-port=${port}`] });
  const onlyCategories = Object.keys(NAMES).filter((c) => withSeo || c !== "seo");
  try {
    for (const url of pages) for (const hidden of [onList(config.seo?.hiddenPages, url)]) for (const [device, settings] of [["phone", undefined], ["desktop", desktopConfig]]) {
      const runs = [];
      do {
        const { lhr } = await lighthouse(base + url, { port, logLevel: "silent", onlyCategories, blockedUrlPatterns: ["*googletagmanager.com*", "*google-analytics.com*", "*connect.facebook.net*"] }, settings);
        if (lhr.runtimeError) throw new Error(`${url}: ${lhr.runtimeError.message}`);
        runs.push(lhr);
      } while (runs.length < 3 && (runs.length > 1 || onlyCategories.some((c) => scoreOf(runs[0], c, hidden) * 100 < min)));
      const row = {};
      for (const c of onlyCategories) {
        row[c] = Math.round(median(runs.map((r) => scoreOf(r, c, hidden))) * 100);
        if (row[c] >= min) continue;
        const { audits, categories } = runs.at(-1);
        const why = categories[c].auditRefs.filter((a) => a.weight > 0 || a.group === "insights").map((a) => audits[a.id]).filter((a) => a.score !== null && a.score < 0.9).slice(0, 5).map((a) => `${a.title}${a.displayValue ? ` (${a.displayValue})` : ""}`);
        bad.push(`${url} on ${device}: ${NAMES[c]} ${row[c]}, needs ${min}. ${why.join("; ")}`);
      }
      scores.push(`${url} ${device}: ${onlyCategories.map((c) => `${NAMES[c]} ${row[c]}`).join(", ")}`);
    }
  } finally { await browser.close(); }
  return { bad, scores };
}
