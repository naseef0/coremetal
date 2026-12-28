// Gets the stock photos listed under "Stand-in photos" in the requirements, before the UI Developer starts.
// node .agentic/scripts/photos.mjs <ticket-id>   Env: PEXELS_API_KEY
// It also copies the logo that was recorded from the client's old website, which needs no key.
// Without a key, or if a photo cannot be found, it says so and the UI Developer uses grey boxes. It never stops the run.
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ROOT, appPath, readConfig, safeFile, section, ticketId } from "./lib.mjs";
import { placeLogo } from "./brand.mjs";

const MOST = 40, FOLDER = "public/assets/images";
/** Reads the rows `| name | search words | 1920x700 |`. The name becomes part of a file name, so its shape is strict. */
export function photoRows(md) {
  const rows = [], problems = [], text = section(md, "Stand-in photos") ?? "";
  for (const line of text.split("\n").filter((l) => /^\s*\|/.test(l))) {
    const [name = "", words = "", size = ""] = line.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.replace(/`/g, "").trim());
    if (/^:?-+:?$/.test(name) || /^name$/i.test(name)) continue;
    const [, w, h] = /^(\d{2,4})\s*[x×]\s*(\d{2,4})$/i.exec(size) ?? [];
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 60) problems.push(`"${name.slice(0, 60)}": use small letters, numbers and dashes for the name`);
    else if (!words || words.length > 80) problems.push(`"${name}": needs a few search words`);
    else if (!w || w > 2400 || h > 2400) problems.push(`"${name}": needs a size such as 1920x700, at most 2400`);
    else if (rows.some((r) => r.name === name)) problems.push(`"${name}" is listed twice`);
    else rows.push({ name, words, width: Number(w), height: Number(h) });
  }
  if (rows.length > MOST) problems.push(`only the first ${MOST} photos are used`);
  return { rows: rows.slice(0, MOST), problems };
}
/** The first photo that is not on the site yet and is large enough, or else the first new one. */
export const choose = (photos, { width, height }, used) => {
  const free = photos.filter((p) => Number.isInteger(p?.id) && !used.has(p.id));
  return free.find((p) => p.width >= width && p.height >= height) ?? free[0];
};
// Built from the ID only, so an address in the answer is never followed. The size is cut by Pexels.
export const address = (id, { width, height }) => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&w=${width}&h=${height}&fm=webp&q=60`;
// Shortened first: cutting after the quotes are doubled could leave half a pair and open the cell.
const cell = (v) => `"${String(v ?? "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 120).replace(/^[=+@-]/, "'$&").replace(/"/g, '""')}"`;
export async function getPhotos({ md, key, app, creditsFile, root = ROOT, get = fetch, say = console.log }) {
  const { rows, problems } = photoRows(md), note = (m) => say(`NOTE    ${m}`), saved = [];
  problems.forEach((p) => note(`Stand-in photos: ${p}`));
  if (!rows.length) return saved;
  const missing = rows.filter((r) => !fs.existsSync(path.join(app, FOLDER, `placeholder-${r.name}.webp`))).length;
  if (!missing) return saved;
  if (!key) { note(`No PEXELS_API_KEY, so ${missing} pictures will be grey boxes. See "Stand-in photos" in GUIDE.md.`); return saved; }
  safeFile(root, creditsFile);
  const folder = path.join(app, FOLDER), old = fs.existsSync(creditsFile) ? fs.readFileSync(creditsFile, "utf8").trimEnd() : "name,photo,photographer";
  // A photo that was fetched before stays as it is, also if someone removed it on purpose.
  const known = new Set([...old.matchAll(/^"([^"]+)"/gm)].map((m) => m[1])), used = new Set([...old.matchAll(/\/photo\/(\d+)\//g)].map((m) => Number(m[1])));
  const credits = [];
  for (const r of rows) {
    const file = path.join(folder, `placeholder-${r.name}.webp`);
    if (known.has(r.name)) continue;
    try {
      if (fs.existsSync(safeFile(root, file))) continue;
      const orientation = r.width > r.height * 1.2 ? "landscape" : r.height > r.width * 1.2 ? "portrait" : "square";
      const found = await get(`https://api.pexels.com/v1/search?${new URLSearchParams({ query: r.words, orientation, per_page: "20" })}`, { headers: { Authorization: key }, redirect: "error", signal: AbortSignal.timeout(15_000) });
      if ([401, 403, 429].includes(found.status)) { note(found.status === 429 ? "Pexels allows no more searches for now. The other pictures will be grey boxes." : "Pexels refused the key. Check PEXELS_API_KEY."); break; }
      if (!found.ok) throw new Error(`the search answered ${found.status}`);
      const photo = choose((await found.json()).photos ?? [], r, used);
      if (!photo) { note(`No photo found for "${r.name}" (${r.words}).`); continue; }
      const picture = await get(address(photo.id, r), { redirect: "error", signal: AbortSignal.timeout(20_000) }), bytes = Buffer.from(await picture.arrayBuffer());
      if (!picture.ok || bytes.length > 3_000_000 || bytes.toString("latin1", 0, 4) !== "RIFF" || bytes.toString("latin1", 8, 12) !== "WEBP") throw new Error("the answer was not a usable picture");
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(safeFile(root, file), bytes, { flag: "wx" });
      used.add(photo.id); saved.push(path.basename(file));
      credits.push([r.name, `https://www.pexels.com/photo/${photo.id}/`, photo.photographer].map(cell).join(","));
    } catch (e) { note(`No photo for "${r.name}": ${e.message}`); }
  }
  if (credits.length) { fs.mkdirSync(path.dirname(creditsFile), { recursive: true }); fs.writeFileSync(safeFile(root, creditsFile), `${[old, ...credits].join("\n")}\n`); }
  say(`${saved.length} stand-in photos saved in ${FOLDER}.`);
  return saved;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  const id = ticketId(process.argv[2]), file = path.join(ROOT, `specs/${id}.md`);
  try { placeLogo({ root: ROOT, id, app: appPath(readConfig()) }); } catch (e) { console.log(`NOTE    The client's logo was not copied: ${e.message}`); }
  try {
    await getPhotos({ md: fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "", key: process.env.PEXELS_API_KEY, app: appPath(readConfig()), creditsFile: path.join(ROOT, `specs/${id}/photos.csv`) });
  } catch (e) { console.log(`NOTE    No stand-in photos: ${e.message}`); }
}
