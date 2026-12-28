import { expect, test } from "bun:test";
import { pageData, type RawPage, readableDate } from "./sections";

const en = (text: string) => ({ en: text });
const picture = { localFile: "image@file://./assets/images/test.webp" };
const site = { name: "Test Steel", phone: "+971 6 1234 567", whatsapp: { number: "" } };
const page = (sections: RawPage["sections"], more: Partial<RawPage> = {}) => pageData({ path: "/", seo: { title: en("T"), description: en("D") }, sections, ...more }, "/", site);

test("the head has the full address and hides a page only if the editor says so", () => {
  expect(page([]).head).toMatchObject({ title: "T", canonicalUrl: "https://coremetal.net/", noindex: false, shareImage: undefined });
  expect(page([], { seo: { title: en("T"), description: en("D"), hidden: true, image: picture } }).head).toMatchObject({ noindex: true, shareImage: "https://coremetal.net/assets/images/test.webp" });
  expect(() => pageData(null, "/", site)).toThrow("not published");
});

test("a description without a file never stops the build where the picture is optional", () => {
  const empty = { alt: en("Beams"), asset: null }, shareImage = { src: "/assets/images/share.webp", width: 1200, height: 630 };
  const seo = { title: en("T"), description: en("D"), image: empty };
  const data = pageData({
    path: "/", seo, articles: [{ title: en("A"), date: "2026-01-31", path: "/a/", picture: empty }],
    sections: [
      { _type: "hero", heading: en("H"), picture, phonePicture: empty },
      { _type: "reasons", heading: en("H"), reasons: [{ icon: "bulk", title: en("R"), text: en("T") }], pictures: [empty, picture] },
      { _type: "certificateList", heading: en("H"), certificates: [{ name: en("ISO"), logo: empty }] },
      { _type: "articleList", heading: en("H"), linkLabel: en("Read") },
    ],
  }, "/", { ...site, shareImage });
  expect(data.head.shareImage).toBe("https://coremetal.net/assets/images/share.webp");
  expect([data.only("hero").phonePicture, data.only("certificateList").certificates[0]?.logo, data.only("articleList").articles[0]?.picture]).toEqual([undefined, undefined, undefined]);
  expect(data.only("reasons").pictures).toHaveLength(1);
});

test("an icon the site cannot draw stops the build", () => {
  const reasons = (icon?: string) => page([{ _type: "reasons", heading: en("H"), reasons: [{ icon, title: en("R"), text: en("T") }] }]).only("reasons").reasons[0]?.icon;
  expect(reasons("range")).toBe("range");
  expect(() => reasons("crane")).toThrow('point 1 has an unknown icon: "crane"');
  expect(() => reasons()).toThrow("unknown icon");
});

test("a section that is gone or there twice stops the build", () => {
  const text = { _type: "textBlock", heading: en("H"), paragraphs: [en("P")] };
  expect(page([text]).only("textBlock").paragraphs).toEqual(["P"]);
  expect(() => page([]).only("textBlock")).toThrow("textBlock exactly once");
  expect(() => page([text, text]).only("textBlock")).toThrow("textBlock exactly once");
});

test("a reference to a document that is offline names its place", () => {
  expect(() => page([{ _type: "faqList", heading: en("H"), questions: [{ question: en("Q"), answer: en("A") }, null] }]).only("faqList")).toThrow("question 2, refers to a document that is not published");
  expect(() => page([{ _type: "productTabs", heading: en("H"), addLabel: en("Add"), addedMessage: en("Added"), tabs: [{ name: en("Beams"), products: [null] }] }]).only("productTabs")).toThrow('"Beams", product 1,');
});

test("empty lists of logos, articles and products are allowed", () => {
  const data = page([{ _type: "logoStrip", heading: en("H") }, { _type: "articleList", heading: en("H"), linkLabel: en("Read") }, { _type: "productTabs", heading: en("H"), addLabel: en("Add"), addedMessage: en("Added"), tabs: [{ name: en("Beams") }] }]);
  expect([data.only("logoStrip").logos, data.only("articleList").articles, data.only("productTabs").tabs]).toEqual([[], [], [{ name: "Beams", products: [] }]]);
});

test("known products and tags get their drawing, new ones none", () => {
  const product = (path: string) => ({ name: en("Beam"), path, picture });
  const tabs = page([{ _type: "productTabs", heading: en("H"), addLabel: en("Add"), addedMessage: en("Added"), tabs: [{ name: en("Beams"), products: [product("/product/i-beams/"), product("/product/new/")] }] }]).only("productTabs").tabs;
  expect(tabs[0]?.products.map((p) => p.shape)).toEqual(["i-beam", undefined]);
  const [block] = page([{ _type: "textWithPicture", heading: en("H"), media: "picture", picture, tags: [{ _key: "oval", en: "Oval" }, { _key: "x1", en: "New" }] }]).all("textWithPicture");
  expect(block?.tags).toEqual([{ text: "Oval", shape: "oval" }, { text: "New", shape: undefined }]);
});

test("the map, the left and the right picture have their own look", () => {
  const block = (more: object) => ({ _type: "textWithPicture", heading: en("H"), picture, ...more });
  expect(page([block({ media: "map" }), block({ pictureSide: "left" }), block({ pictureSide: "right" })]).all("textWithPicture").map((b) => b.look)).toEqual(["map", "areas", "shapes"]);
  expect(() => page([{ _type: "textWithPicture", heading: en("H") }]).all("textWithPicture")).toThrow("has no picture");
});

test("a certificate shows its PDF and date only when they are there", () => {
  const list = (more: object) => page([{ _type: "certificateList", heading: en("H"), linkLabel: en("View"), expiryLabel: en("Valid until"), certificates: [{ name: en("ISO"), ...more }] }]).only("certificateList").certificates[0];
  expect(list({})).toMatchObject({ valid: undefined, link: undefined });
  expect(list({ expiryDate: "2028-01-31", pdf: "https://cdn.sanity.io/a.pdf" })).toMatchObject({ valid: "Valid until 31 January 2028", link: { label: "View", newTab: true } });
  expect(() => readableDate("soon", "The certificate")).toThrow("The certificate has a wrong date");
});
