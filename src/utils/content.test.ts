import { afterAll, beforeAll, expect, test } from "bun:test";
import { content } from "./content";

const { picture, optionalPicture, link, text } = content("en");

test("an optional picture with a description but no file counts as empty", () => {
  const size = { width: 800, height: 600 };
  expect([null, {}, { alt: { en: "Logo" }, asset: null, localFile: null }].map((raw) => optionalPicture(raw, size, "Logo"))).toEqual([undefined, undefined, undefined]);
  expect(optionalPicture({ asset, alt: { en: "Logo" } }, size, "Logo")).toEqual(picture({ asset, alt: { en: "Logo" } }, size, "Logo"));
  expect(() => optionalPicture({ asset: "broken" }, size, "Logo")).toThrow("Logo has no picture");
});

const before = { SANITY_PROJECT_ID: process.env.SANITY_PROJECT_ID, SANITY_DATASET: process.env.SANITY_DATASET };
beforeAll(() => void Object.assign(process.env, { SANITY_PROJECT_ID: "abcd1234", SANITY_DATASET: "test" }));
afterAll(() => Object.entries(before).forEach(([k, v]) => (v === undefined ? delete process.env[k] : (process.env[k] = v))));

const asset = "image-0a1b2c-2000x1000-jpg", FILE = "https://cdn.sanity.io/images/abcd1234/test/0a1b2c-2000x1000.jpg";
const read = (src: string) => Object.fromEntries(new URL(src).searchParams);

test("a picture is cut to its place", () => {
  const found = picture({ asset, alt: { en: "Beams" } }, { width: 800, height: 600 }, "Card");
  expect(found).toMatchObject({ alt: "Beams", width: 800, height: 600 });
  expect(found.src.split("?")[0]).toBe(FILE);
  expect(read(found.src)).toEqual({ w: "800", h: "600", fit: "crop", auto: "format" });
});
test("the editor's crop and hotspot are kept", () => {
  const { src } = picture({ asset, crop: { left: 0.5, right: 0, top: 0, bottom: 0 }, hotspot: { x: 0.75, y: 0.2 } }, { width: 800, height: 600 }, "Card");
  expect(read(src)).toMatchObject({ rect: "1000,0,1000,1000", crop: "focalpoint", "fp-x": "0.500", "fp-y": "0.200" });
});
test("a whole picture keeps its shape", () => expect(picture({ asset }, { width: 500, height: 1, whole: true }, "Logo")).toMatchObject({ width: 500, height: 250 }));
test("a missing or strange picture stops the build", () => {
  expect(() => picture(null, { width: 1, height: 1 }, "Card")).toThrow("Card has no picture");
  expect(() => picture({ localFile: "image@file://./../secret.png" }, { width: 1, height: 1 }, "Card")).toThrow("not a file in public/assets");
});
test("a link to a page and a typed address both work, in each language", () => {
  const label = { en: "About", ar: "حول" }, arabic = content("ar", "en");
  expect(link({ label, path: "/about" }, "Menu")).toEqual({ label: "About", href: "/about" });
  expect(arabic.link({ label, path: "/about" }, "Menu").href).toBe("/ar/about");
  expect(arabic.link({ label, path: "/" }, "Menu").href).toBe("/ar");
  expect(arabic.link({ label, href: "#faq" }, "Menu").href).toBe("#faq");
});
test("a missing text or a dangerous address stops the build", () => {
  expect(() => text({ ar: "حول" }, "Heading")).toThrow('Heading has no text in "en"');
  expect(() => link({ label: { en: "x" }, href: "javascript:alert(1)" }, "Menu")).toThrow("no usable address");
  expect(() => link({ label: { en: "x" } }, "Menu")).toThrow("no usable address");
});
