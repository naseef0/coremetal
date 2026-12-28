// Gets one Google font for the site, so that visitors never contact Google. For the UI Developer.
// node .agentic/scripts/font.mjs "<Family>" [weights] [subsets]
//   weights: 400..800 for a font with adjustable weight (the default), or 400,700 for fixed ones
//   subsets: latin (the default), or latin,arabic
// Saves woff2 files to public/fonts and prints the @font-face rules for input.css.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { appPath, readConfig, safeFile } from "./lib.mjs";

/** The address of the font's rules. The shapes are strict, so nothing else can be sent along. */
export function fontAddress(family, weights) {
  if (!/^[A-Za-z0-9]+( [A-Za-z0-9]+)*$/.test(family) || family.length > 50) throw new Error("the font needs its name as on Google Fonts, such as \"Hanken Grotesk\"");
  if (!/^[1-9]\d\d(\.\.[1-9]\d\d|(,[1-9]\d\d){0,3})$/.test(weights)) throw new Error("weights are 400..800, or up to four fixed ones such as 400,700");
  return `https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weights.replace(/,/g, ";")}&display=swap`;
}
/** The rules for the wanted subsets, each with its file on Google's font server. */
export function fontFaces(css, subsets) {
  return [...css.matchAll(/\/\*\s*([\w-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g)].filter(([, s]) => subsets.includes(s)).map(([, subset, body]) => {
    const value = (name) => body.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1].trim();
    return { subset, weight: value("font-weight"), range: value("unicode-range"), url: body.match(/url\((https:\/\/fonts\.gstatic\.com\/[\w./-]+\.woff2)\)/)?.[1] };
  }).filter((f) => f.url && /^\d{3}( \d{3})?$/.test(f.weight ?? "") && /^[U+\dA-Fa-f?, -]+$/.test(f.range ?? ""));
}
// curl uses the proxy of the sandbox. Node's own fetch does not.
const curl = (url) => execFileSync("curl", ["-sS", "--fail", "--proto", "=https", "--max-time", "30", "--max-filesize", "2000000", "-A", "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36", url], { maxBuffer: 3_000_000, stdio: ["ignore", "pipe", "pipe"] });

export function getFont({ app, family, weights = "400..800", subsets = ["latin"], get = curl }) {
  const address = fontAddress(family, weights);
  let css;
  try { css = get(address).toString("utf8"); } catch (e) {
    const why = String(e.stderr ?? e.message).trim().slice(0, 200);
    throw new Error(/\b400\b/.test(why) ? `Google Fonts has no "${family}" with weights ${weights}. Check the name, or ask for fixed weights such as 400,700` : `Google Fonts cannot be reached: ${why}`);
  }
  const faces = fontFaces(css, subsets), missing = subsets.filter((s) => !faces.some((f) => f.subset === s));
  if (missing.length) throw new Error(`"${family}" has no ${missing.join(" or ")} letters`);
  // Everything is fetched and checked before the first file is written.
  const files = faces.map((f) => {
    const bytes = get(f.url);
    if (bytes.toString("latin1", 0, 4) !== "wOF2") throw new Error("the answer was not a font");
    return { ...f, bytes, name: `${family.toLowerCase().replace(/ /g, "-")}-${f.subset}-${f.weight.replace(" ", "-")}.woff2` };
  });
  for (const f of files) { const file = safeFile(app, path.join(app, "public/fonts", f.name)); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, f.bytes); }
  return files.map((f) => ({ file: `public/fonts/${f.name}`, kb: Math.round(f.bytes.length / 1024), css: `@font-face {\n  font-family: "${family}";\n  font-style: normal;\n  font-weight: ${f.weight};\n  font-display: swap;\n  src: url("/fonts/${f.name}") format("woff2");\n  unicode-range: ${f.range};\n}` }));
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [family = "", weights, subsets] = process.argv.slice(2);
  try {
    const saved = getFont({ app: appPath(readConfig()), family, weights, subsets: subsets?.split(",") });
    for (const f of saved) console.log(`Saved ${f.file}, ${f.kb} KB`);
    console.log(`\nAdd to input.css:\n\n${saved.map((f) => f.css).join("\n")}`);
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
