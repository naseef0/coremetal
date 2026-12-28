// Rules for the Sanity Studio and its import file. Works on the output of "sanity schema extract". No dependencies.
import fs from "node:fs";
import path from "node:path";
import { ROOT, safeFile } from "./lib.mjs";
const LOCALE = /^locale[A-Z]/;
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const clean = (s) => String(s).replace(/\s+/g, " ").trim();

/** Every type that holds one text per language must have exactly the languages of the site. */
export function localeProblems(schema, languages) {
  const found = schema.filter((t) => LOCALE.test(t.name)), want = [...languages].sort().join();
  if (!found.length) return ["there is no localeString type: every text a visitor reads needs one"];
  return found.flatMap((t) => {
    const attributes = t.attributes ?? t.value?.attributes ?? {}, have = Object.keys(attributes).filter((k) => !k.startsWith("_")).sort().join();
    return have === want ? [] : [`${t.name} has "${have}", but the site has "${want}". Set the same list in languages.ts in the Studio folder`];
  });
}

export function parseNdjson(text) {
  const docs = [], problems = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim()) return;
    try { const d = JSON.parse(line); if (!isObject(d)) throw new Error(); docs.push(d); } catch { problems.push(`line ${i + 1} is not a JSON document`); }
  });
  return { docs, problems };
}

/** Compares documents with the schema. all: every document they may refer to. copy: approved texts. */
export function documentProblems(schema, docs, { all = docs, languages = ["en"], copy = [] } = {}) {
  const problems = new Set(), types = new Map(schema.map((t) => [t.name, t])), ids = new Map(all.map((d) => [d._id, d._type])), seen = new Set();
  const approved = new Set(copy.map(clean).filter((c) => c.split(" ").length >= 3));
  const resolve = (t) => { let r = t; for (let i = 0; r?.type === "inline" && i < 9; i++) { const n = types.get(r.name); r = n && { ...(n.type === "type" ? n.value : n), named: r.name }; }
    // Items of a list are written as an object with a _key, plus "rest" with the real type
    if (r?.type === "object" && r.rest) { const rest = resolve(r.rest); return { ...r, ...rest, type: "object", attributes: { ...r.attributes, ...rest?.attributes } }; }
    return r; };
  const nameOf = (t) => (t.type === "inline" ? t.name : t.rest ? nameOf(t.rest) : t.attributes?._type?.value?.value);

  const fields = (value, attributes, at) => {
    for (const k of Object.keys(value)) if (!(k in attributes) && !/^_(key|type|id|rev|createdAt|updatedAt|sanityAsset)$/.test(k)) problems.add(`${at}: the Studio has no field "${k}"`);
    for (const [k, a] of Object.entries(attributes)) {
      if (k.startsWith("_") || (k === "asset" && value._sanityAsset)) continue;
      if (value[k] === undefined || value[k] === null) { if (!a.optional) problems.add(`${at}.${k} is required`); } else check(value[k], a.value, `${at}.${k}`);
    }
  };
  const check = (value, type, at) => {
    const t = resolve(type);
    if (!t || t.type === "unknown" || t.type === "null") return;
    if (t.type === "union") {
      const kinds = t.of.filter((o) => o.type !== "null"), objects = kinds.filter((o) => ["object", "inline"].includes(o.type));
      if (isObject(value) && objects.length) {
        const match = objects.find((o) => nameOf(o) === value._type) ?? (objects.length === 1 ? objects[0] : null);
        return match ? check(value, match, at) : void problems.add(`${at}: "${value._type}" is not allowed here`);
      }
      const plain = kinds.filter((o) => !["object", "inline"].includes(o.type));
      if (plain.every((o) => o.value !== undefined) ? !plain.some((o) => o.value === value) : !plain.some((o) => o.type === typeof value)) problems.add(`${at}: "${clean(JSON.stringify(value)).slice(0, 40)}" is not one of the choices`);
      return;
    }
    if (t.type === "array") {
      if (!Array.isArray(value)) return void problems.add(`${at} must be a list`);
      const keys = value.filter(isObject).map((v) => v._key);
      if (keys.some((k) => !k)) problems.add(`${at}: every item needs a _key`); else if (new Set(keys).size !== keys.length) problems.add(`${at}: a _key is used twice`);
      return value.forEach((v, i) => check(v, t.of, `${at}[${i}]`));
    }
    if (t.type === "object" || t.type === "document") {
      if (!isObject(value)) return void problems.add(`${at} must be an object`);
      if (value._ref !== undefined || t.dereferencesTo) {
        if (!ids.has(value._ref)) problems.add(`${at} refers to "${value._ref}", which is not in the import files`);
        else if (t.dereferencesTo && ids.get(value._ref) !== t.dereferencesTo) problems.add(`${at} must refer to a ${t.dereferencesTo}, not a ${ids.get(value._ref)}`);
        return;
      }
      if (t.named && value._type !== undefined && value._type !== t.named) problems.add(`${at}: _type is "${value._type}", not "${t.named}"`);
      if (LOCALE.test(t.named ?? "")) {
        const missing = languages.filter((l) => !String(value[l] ?? "").trim());
        if (missing.length) problems.add(`${at} has no text in: ${missing.join(", ")}`);
        for (const k of Object.keys(value)) if (!k.startsWith("_") && !languages.includes(k)) problems.add(`${at}: "${k}" is not a language of the site`);
        return;
      }
      return fields(value, t.attributes ?? {}, at);
    }
    if (["string", "number", "boolean"].includes(t.type)) {
      if (typeof value !== t.type) problems.add(`${at} must be a ${t.type}`);
      else if (t.value !== undefined && t.value !== value) problems.add(`${at} must be "${t.value}"`);
      else if (t.type === "string" && approved.has(clean(value))) problems.add(`${at} holds approved copy in a plain field: use localeString or localeText`);
    }
  };
  for (const d of docs) {
    const t = types.get(d._type), at = d._id || `a ${d._type ?? "document"} without _id`;
    if (!d._id || /^drafts\.|[^\w.-]/.test(d._id)) problems.add(`${at}: use a fixed _id with letters, numbers, - and _`);
    if (seen.has(d._id)) problems.add(`${at} is there twice`); seen.add(d._id);
    if (t?.type !== "document") problems.add(`${at}: the Studio has no document type "${d._type}"`); else fields(d, t.attributes, at);
  }
  return [...problems];
}

/** Parts that exist in objects/ may not be built again inside a block. files: [{ name, text }] */
export const copiedParts = (files) => files.flatMap(({ name, text }) => [
  [/name:\s*["'](href|url)["']/, "a link: use the type link"], [/name:\s*["']alt["']|type:\s*["']image["']/, "a picture: use the type imageWithAlt"], [/name:\s*["'](en|ar|fr|de|es|ur|he|fa)["']/, "a translated text: use localeString or localeText"],
].filter(([re]) => re.test(text)).map(([, what]) => `${name} builds its own version of ${what}`));
/** The shared link type holds a page or an address. A query that reads only the address loses links to pages. files: [{ name, text }] */
export const linkProblems = (files) => files.filter(({ text }) => /_type\s*==/.test(text) && [...text.matchAll(/`[^`]*`/g)].some(([q]) => /_type\s*==/.test(q) && /\bhref\b/.test(q) && !/page\s*->/.test(q)))
  .map(({ name }) => `${name} reads only the typed address of a link, so a link to a page would disappear. Use "href": coalesce(page->path, href)`);
/**
 * Which Studio check a ticket needs now. Before its JS Developer has run, only the content of earlier tickets is checked:
 * it also gives the site its local content, so that no check asks the real Sanity project for it.
 */
export function studioCheck({ id, imports, due }) {
  if (due || !id || imports.includes(`${id}.ndjson`)) return { args: id ? [id] : [] };
  return imports.some((f) => /^\d+\.ndjson$/.test(f)) ? { args: [] } : { skip: "the JS Developer has not built it yet" };
}
/** A block is only useful if a widget of the same name shows it. */
export const blockProblems = (blocks, widgets) => blocks.filter((b) => !widgets.includes(b[0].toUpperCase() + b.slice(1))).map((b) => `the block "${b}" has no widget ${b[0].toUpperCase()}${b.slice(1)}`);

/**
 * Gives every picture its full path, as Sanity's importer needs. Only files really inside the public folder are allowed, and no links, also not for the folder itself:
 * the importer uploads whatever it is told to, from the computer of the person who runs it.
 */
export function withPictures(value, folder, problems) {
  if (Array.isArray(value)) return value.map((v) => withPictures(v, folder, problems));
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => {
    if (k !== "_sanityAsset") return [k, withPictures(v, folder, problems)];
    const [, kind, name] = /^(image|file)@file:\/\/\.\/([\w./ -]+)$/.exec(String(v)) ?? [];
    try {
      const root = fs.realpathSync(safeFile(ROOT, folder)), real = fs.realpathSync(safeFile(folder, path.resolve(folder, name)));
      if (real.startsWith(root + path.sep) && fs.statSync(real).isFile() && !/(^|\/)\./.test(path.relative(root, real))) return [k, `${kind}@file://${real}`];
    } catch { /* reported below */ }
    problems.push(`picture not allowed or not found: ${String(v).slice(0, 100)}. Use image@file://./assets/name.png, for a file in public/assets that is not a link`);
    return [k, null];
  }));
}

/** Sample documents must be easy to recognise, and may never replace a real one. */
export const sampleProblems = (docs) => docs.flatMap((d) => [
  ...(/^sample-/.test(d._id ?? "") ? [] : [`${d._id}: the _id of a sample must start with "sample-"`]),
  ...(/\bsample\b/i.test(JSON.stringify(Object.entries(d).filter(([k]) => !k.startsWith("_") && !/path|slug/.test(k)).map(([, v]) => v))) ? [] : [`${d._id}: write "Sample" in a text that visitors see`]),
]);
/** What may be written with a key, whatever the earlier checks said. */
export const importProblems = (docs) => docs.flatMap((d) => [
  ...(typeof d?._id === "string" && /^[A-Za-z0-9][\w-]{0,127}$/.test(d._id) ? [] : ["an _id may only have letters, numbers, - and _"]),
  ...(typeof d?._type === "string" && /^[A-Za-z]\w*$/.test(d._type) ? [] : ["a _type may not be one of Sanity's own"]),
]);
