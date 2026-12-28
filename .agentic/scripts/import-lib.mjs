// Helps the JS Developer write the import file. Texts come from the approved content.csv, never retyped. Contacts no Sanity project.
// The recipe is a short script in .agentic-run/. See "The import file" in sanity-studio.md.
import fs from "node:fs";
import path from "node:path";
import { ROOT, parseCsv, readConfig, ticketId } from "./lib.mjs";

const slug = (s) => String(s).toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

/** Gives every object in a list a _key. One that is there stays. The place in the list decides, so a second run gives the same file. */
export function withKeys(value) {
  if (Array.isArray(value)) {
    const used = new Set(value.filter(isObject).map((v) => v._key).filter(Boolean));
    let n = 0;
    const next = () => { do n++; while (used.has(`k${n}`)); return `k${n}`; };
    return value.filter((v) => v !== undefined).map((v) => (isObject(v) ? { _key: v._key ?? next(), ...withKeys(v) } : v));
  }
  return isObject(value) ? Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined).map(([k, v]) => [k, withKeys(v)])) : value;
}

/** rows: the rows of content.csv. languages: the site's, default first. */
export function recipe(rows, languages = ["en"]) {
  const used = new Set(), [main] = languages;
  const inLanguage = (page, lang) => (lang === main ? page : `/${lang}${page.replace(/^\/(?=$| )/, "")}`);
  const same = (a, b) => String(a ?? "").trim() === b;
  const find = (page, section, field) => rows.filter((r) => same(r.page, page) && same(r.section, section) && (field instanceof RegExp ? field.test(r.field ?? "") : same(r.field, field)));
  const where = (page, section, field) => `${page} > ${section} > ${field}`;

  return (page) => {
    /** Matching rows of the default language, each with the same row of the other languages. field: a name or a pattern. */
    const all = (section, field) => {
      const lists = languages.map((l) => find(inLanguage(page, l), section, field));
      if (!lists[0].length) throw new Error(`content.csv has no row ${where(page, section, field)}`);
      lists.forEach((list, i) => { if (list.length !== lists[0].length) throw new Error(`${where(page, section, field)}: ${lists[0].length} rows in "${main}", but ${list.length} in "${languages[i]}"`); });
      return lists[0].map((_, i) => lists.map((list) => list[i]));
    };
    const one = (section, field) => {
      const found = all(section, field);
      if (found.length > 1) throw new Error(`${found.length} rows match ${where(page, section, field)}: use the list version`);
      return found[0];
    };
    // part: takes a piece out of a text, such as the label before a phone number
    const local = (type, row, part = (s) => s) => ({ _type: type, ...Object.fromEntries(languages.map((l, i) => {
      const approved = String(row[i].content ?? "").trim(), text = part(approved);
      if (!text || !approved.includes(text)) throw new Error(`${where(page, row[i].section, row[i].field)}: "${text ?? ""}" is not in the approved text in "${l}"`);
      used.add(row[i]);
      return [l, text];
    })) });
    const linkOf = (row) => {
      const href = String(row[0].link ?? "").trim();
      if (!href) throw new Error(`${where(page, row[0].section, row[0].field)} has no link`);
      return { _type: "link", label: local("localeString", row), href };
    };
    const item = (row) => ({ field: row[0].field, content: row[0].content, address: row[0].link, id: slug(row[0].content), string: (part) => local("localeString", row, part), text: (part) => local("localeText", row, part), link: () => linkOf(row) });
    return {
      /** One approved text, as localeString or localeText. */
      string: (section, field, part) => local("localeString", one(section, field), part),
      text: (section, field, part) => local("localeText", one(section, field), part),
      /** One approved text with its address. */
      link: (section, field) => linkOf(one(section, field)),
      /** Every matching row in order: { field, content, address, id, string(), text(), link() }. */
      list: (section, field) => all(section, field).map(item),
      /** Visible texts of this page that no document uses yet. */
      unused: () => rows.filter((r) => languages.some((l) => same(r.page, inLanguage(page, l))) && String(r.content ?? "").trim() && !used.has(r)).map((r) => `${where(r.page, r.section, r.field)}: ${r.content.slice(0, 60)}`),
    };
  };
}

/** A text that is not in content.csv, such as an image description: words("localeString", { en: "A steel yard" }). Name each one in your summary. */
export const words = (type, texts) => ({ _type: type, ...texts });
export const ref = (id) => ({ _type: "reference", _ref: id });
/** file: in public/assets, such as "images/hero.webp". alt: from string(). Leave it out if the picture is only decoration. */
export const image = (file, alt) => ({ _type: "imageWithAlt", _sanityAsset: `image@file://./assets/${file}`, alt });

/** For a recipe: the pages of a ticket's content.csv, and save(documents). */
export function importFile(id) {
  const config = readConfig(), ticket = ticketId(id);
  if (!config.studioDir) throw new Error("studioDir is empty in .agentic/config.json");
  const page = recipe(parseCsv(fs.readFileSync(path.join(ROOT, `specs/${ticket}/content.csv`), "utf8")), config.languages);
  const pages = new Map();
  return {
    page: (url) => { if (!pages.has(url)) pages.set(url, page(url)); return pages.get(url); },
    save: (docs) => {
      const file = path.join(ROOT, config.studioDir, "import", `${ticket}.ndjson`), unused = [...pages.values()].flatMap((p) => p.unused());
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, `${docs.map((d) => JSON.stringify(withKeys(d))).join("\n")}\n`);
      console.log(`${docs.length} documents saved in ${path.relative(ROOT, file)}.`);
      if (unused.length) console.log(`Approved texts that no document uses. Fine for a text that comes from another document, such as a product's name:\n${unused.map((u) => `- ${u}`).join("\n")}`);
    },
  };
}
