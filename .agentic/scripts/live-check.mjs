// Looks at the live site after somebody has deployed it. Started by a person. It only reads: no clicks, no forms, no deployment.
// Env: ISSUE, ACTOR. Opens only the address in site.url, from the approved requirements on the default branch.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT, UNCONFIRMED, comment, copyProblems, fence, isApprover, parseCsv, parseSpec, readConfig, section, tableRows, ticketId } from "./lib.mjs";
import { blockedBots, crawlFileProblems, readHead, seoProblems, trackerProblems } from "./seo-lib.mjs";
import { getPublic } from "./public-proxy.mjs";
import { log } from "./ledger.mjs";

const MAX_LINKS = 100, clean = (s) => String(s).replace(/\s+/g, " ").trim();
/** get(address) gives { status, location, robots, text }. robots: the X-Robots-Tag header. Returns what is wrong, and the pages that were read. */
export async function liveProblems({ config, spec, content = null, get }) {
  const site = config.site.url, bad = [], checked = [], links = new Map(), host = new URL(site).host;
  // Follows a redirect only on the same site, so a ticket cannot send this anywhere else.
  const open = async (url) => {
    let at = `${site}${url}`;
    for (let i = 0; i < 4; i++) {
      const r = await get(at); if (![301, 302, 303, 307, 308].includes(r.status)) return r;
      const to = new URL(r.location ?? "", at); if (to.host !== host || to.protocol !== "https:") throw new Error(`it redirects to another address: ${to.origin}`);
      at = to.href;
    }
    throw new Error("it redirects too often");
  };
  const plan = tableRows(section(spec, "SEO")), all = parseSpec(spec).pages, pages = all.filter((p) => !/[:*[\]{}]/.test(p)).slice(0, config.quality.maxPages);
  for (const url of pages) {
    let r; try { r = await open(url); } catch (e) { bad.push(`${url}: ${e.message}`); continue; }
    if (r.status !== 200) { bad.push(`${url}: status ${r.status}`); continue; }
    const html = r.text, head = readHead(html), body = html.replace(/<script\b[\s\S]*?<\/script>/gi, ""), text = body.replace(/<[^>]+>/g, " "), want = plan.find((x) => x.page?.replace(/`/g, "") === url);
    checked.push({ url, source: html, blocks: [] });
    if (head.noindex || /noindex/i.test(r.robots ?? "")) bad.push(`${url}: noindex, so search engines leave it out`);
    if (want?.title && clean(head.title) !== clean(want.title)) bad.push(`${url}: the title is "${clean(head.title).slice(0, 100)}", approved is "${want.title}"`);
    const about = head.meta.description?.[0] ?? ""; if (want?.description && clean(about) !== clean(want.description)) bad.push(`${url}: the description is not the approved one`);
    const h1 = (body.match(/<h1\b/gi) ?? []).length; if (h1 !== 1) bad.push(`${url}: ${h1} H1 headings`);
    if (UNCONFIRMED.test(text) || /lorem ipsum/i.test(text)) bad.push(`${url}: sample text on the page`);
    if (/placeholder-[\w-]+\.(png|jpe?g|webp|avif|svg)/i.test(body)) bad.push(`${url}: placeholder image`);
    if (/GTM-TEST000/.test(html)) bad.push(`${url}: the made-up tracking ID for tests is on the live site`);
    if (content) bad.push(...copyProblems(content, url, html));
    for (const [, href] of body.matchAll(/<a\b[^>]*?\bhref=["'](\/(?!\/)[^"'#?]*)/gi)) if (!links.has(href)) links.set(href, url);
  }
  for (const [href, from] of [...links].filter(([h]) => !pages.includes(h)).slice(0, MAX_LINKS)) try { const r = await open(href); if (r.status >= 400) bad.push(`${from}: broken link ${href}, status ${r.status}`); } catch (e) { bad.push(`${from}: link ${href}: ${e.message}`); }
  // Nothing answered, for example because the address is wrong or not live yet. Then robots.txt is not "missing" either.
  if (!checked.length) return { bad: [...new Set(bad)], read: 0, left: all.filter((p) => !pages.includes(p)), links: 0 };
  bad.push(...seoProblems(checked, config.site), ...trackerProblems([], checked));
  const file = async (f) => { try { const r = await open(f); return r.status === 200 ? r.text : ""; } catch { return ""; } }, robots = await file("/robots.txt");
  if (config.seo?.files === "static") bad.push(...crawlFileProblems({ robots, sitemap: await file("/sitemap.xml"), pages: checked, site: config.site }).map((p) => p.replaceAll("public/", "/")));
  // A worker can split its sitemap over many files, so only the door is checked.
  else { if (!robots) bad.push("/robots.txt is missing"); const b = blockedBots(robots); if (b.length) bad.push(`/robots.txt blocks ${b.join(", ")}`); }
  return { bad: [...new Set(bad)], read: checked.length, left: all.filter((p) => !pages.includes(p)), links: links.size };
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = ticketId(process.env.ISSUE), user = process.env.ACTOR, config = readConfig(), read = (f) => { try { return fs.readFileSync(path.join(ROOT, f), "utf8"); } catch { return ""; } };
  const spec = read(`specs/${id}.md`), csv = read(`specs/${id}/content.csv`), site = config.site?.url ?? "", stop = (why) => { comment(id, `**The live site was not checked:** ${why}.`); process.exit(1); };
  if (!["techLead", "releaseOwner"].some((role) => isApprover(config, role, user))) stop("only someone on the techLead or releaseOwner list can start this");
  if (!/^https:\/\/[^/]+$/.test(site)) stop("site.url is not filled in");
  if (!spec) stop(`specs/${id}.md is not on the default branch, so there is nothing approved to compare with`);
  const r = await liveProblems({ config, spec, content: csv ? parseCsv(csv) : null, get: getPublic });
  log(config, id, { event: "live check", by: user, pages: r.read, problems: r.bad });
  comment(id, `**Live site check: ${!r.read ? "no page could be read" : r.bad.length ? `${r.bad.length} problem(s)` : "no problems found"}**\n\nRead ${r.read} page(s) and ${r.links} link(s) on ${site}, started by ${user}. Nothing was changed.${r.bad.length ? `\n\n${fence(r.bad.slice(0, 60).join("\n"))}` : ""}${r.left.length ? `\n\nNot opened, because the address holds a changing part: ${r.left.length} page(s).` : ""}\n\nThis reads the pages without a browser. A person still checks forms, tracking with the real account, and Lighthouse on the live site.${!r.read ? ` No page could be read. Check that ${site} is the right address in \`site.url\` and that the site is live.` : r.bad.length ? " To undo the release, run \"Rollback\" from the Actions tab." : ""}`);
  if (r.bad.length || !r.read) process.exitCode = 1;
}
