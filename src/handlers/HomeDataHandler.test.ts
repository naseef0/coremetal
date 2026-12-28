import { afterAll, beforeAll, expect, test } from "bun:test";
import path from "node:path";
import CommonHandler from "./CommonHandler";
import HomeDataHandler from "./HomeDataHandler";

// The approved content, as an editor's import would bring it to Sanity
const NAMES = ["SANITY_CONTENT_FILE", "GTM_ID", "QUOTE_FORM_URL"] as const;
const before = NAMES.map((name) => process.env[name]);
beforeAll(() => void Object.assign(process.env, { SANITY_CONTENT_FILE: path.join(import.meta.dir, "../../studio/import/1.ndjson"), GTM_ID: "GTM-TEST000", QUOTE_FORM_URL: "" }));
afterAll(() => NAMES.forEach((name, i) => (before[i] === undefined ? delete process.env[name] : (process.env[name] = before[i]))));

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

test("without the settings the page stops with a clear message", () => expect(HomeDataHandler()).rejects.toThrow("CommonHandler"));
