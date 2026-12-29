import { afterAll, beforeAll, expect, test } from "bun:test";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import CommonHandler from "./CommonHandler";
import HomeDataHandler from "./HomeDataHandler";

type Doc = { _id: string; [field: string]: unknown };
const imported = (ticket: number) => readFileSync(path.join(import.meta.dir, `../../studio/import/${ticket}.ndjson`), "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Doc);
const first = imported(1), photos = imported(3);

// The approved content, as an editor's import would bring it to Sanity: a later ticket replaces documents of an earlier one
const NAMES = ["SANITY_CONTENT_FILE", "GTM_ID", "QUOTE_FORM_URL"] as const;
const before = NAMES.map((name) => process.env[name]);
const folder = mkdtempSync(path.join(tmpdir(), "content-")), file = path.join(folder, "content.ndjson");
beforeAll(() => {
  const all = new Map([...first, ...photos].map((d) => [d._id, d]));
  writeFileSync(file, [...all.values()].map((d) => JSON.stringify(d)).join("\n"));
  Object.assign(process.env, { SANITY_CONTENT_FILE: file, GTM_ID: "GTM-TEST000", QUOTE_FORM_URL: "" });
});
afterAll(() => {
  NAMES.forEach((name, i) => (before[i] === undefined ? delete process.env[name] : (process.env[name] = before[i])));
  rmSync(folder, { recursive: true });
});

/** A document without its pictures. */
const words = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(words);
  if (!value || typeof value !== "object") return value;
  return "_sanityAsset" in value ? undefined : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, words(v)]));
};

const home = async () => HomeDataHandler(undefined, { common: await CommonHandler() });

test("the parts of every page come from Site settings", async () => {
  const common = await CommonHandler();
  expect(common.Tracking).toEqual({ tagManagerId: "GTM-TEST000", consent: true });
  expect(common.site.whatsapp.number).toBe("");
  const [about, products, industries, services] = common.SiteHeader.menu;
  expect(about?.links).toHaveLength(3);
  expect(products?.groups).toHaveLength(8);
  expect(products?.groups?.[0]?.lines.at(-1)?.map((l) => l.label)).toEqual(["I Beams", "JIS Beams"]);
  expect(products?.groups?.[7]).toMatchObject({ label: "Heavy & Special Pipes" });
  expect(products?.groups?.[7]?.href).toBeUndefined();
  expect(industries?.button?.href).toBe("/industries/");
  expect(services?.links ?? services?.groups).toBeUndefined();
});

test("the home page has every section in its place", async () => {
  const data = await home();
  expect(data.status).toBe(200);
  expect(data.PageHead.title).toBe("Structural Steel Supplier in the UAE | Core Metal");
  expect([data.Exports.look, data.CustomSizes.look, data.Stockyards.look]).toEqual(["map", "shapes", "areas"]);
  expect([data.CustomSizes.placement, data.CustomSizes.eyebrow]).toEqual(["custom-sizes", "CUSTOM SIZES & SPECIAL SHAPES"]);
  expect(data.CategoryList.categories).toHaveLength(6);
  expect(data.ProductTabs.tabs.map((t) => t.products.length)).toEqual([4, 0, 0]);
  expect(data.ProductTabs.tabs[0]?.products.every((p) => p.shape)).toBe(true);
  expect(data.CustomSizes.tags.every((t) => t.shape)).toBe(true);
  expect(data.FaqList.faqs).toHaveLength(6);
  expect(data.QuoteForm).toMatchObject({ action: undefined, phone: { label: "call +971 6 5013 111.", href: "tel:+97165013111" } });
  expect([data.LogoStrip.logos, data.ArticleList.articles]).toEqual([[], []]);
});

test("the photos changed no text", () => {
  photos.forEach((doc) => expect(words(doc)).toEqual(words(first.find((d) => d._id === doc._id))));
});

test("every place has a described photo that exists, only Engineering is a grey box, and the logo is there", async () => {
  const text = JSON.stringify(await home()), found = [...text.matchAll(/"src":"(\/assets\/[^"]+)","alt":"([^"]*)"/g)].map(([, src = "", alt = ""]) => ({ src, alt }));
  expect(found.filter((p) => p.src.endsWith(".svg")).map((p) => p.src)).toEqual(["/assets/images/placeholder-industry-engineering.svg"]);
  const real = found.filter((p) => p.src.endsWith(".webp"));
  expect(new Set(real.map((p) => p.src)).size).toBe(23);
  expect(real.filter((p) => !p.alt || !existsSync(path.join(import.meta.dir, "../../public", p.src)))).toEqual([]);
  expect((await CommonHandler()).SiteHeader.logo).toEqual({ src: "/assets/images/client-logo.jpg", alt: "Core Metal logo", width: 384, height: 68 });
});

test("without the settings the page stops with a clear message", () => expect(HomeDataHandler()).rejects.toThrow("CommonHandler"));
