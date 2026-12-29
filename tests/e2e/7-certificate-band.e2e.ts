import fs from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";

const BLUE = "rgb(3, 78, 161)", WHITE = "rgb(255, 255, 255)", WIDTHS = [320, 390, 768, 1440, 1920];
// The spacing, lines and colours of the section before this ticket (commit ae1925b): pb-12 md:pb-16, and on its grid border-y-2 py-7 lg:py-9
const BEFORE = `.before-7 { background: #edf0f2 !important; color: #1e252b !important; padding-block: 0 3rem !important; }
.before-7 .grid { border-block: 2px solid #1e252b; padding-block: 1.75rem; }
@media (width >= 48rem) { .before-7 { padding-block-end: 4rem !important; } }
@media (width >= 64rem) { .before-7 .grid { padding-block: 2.25rem; } }`;

const band = (page: Page) => page.locator("main section").filter({ has: page.getByRole("heading", { name: "Certified Quality", exact: true }) });
const button = (page: Page) => band(page).getByRole("link", { name: "View All Certifications", exact: true });
const open = async (page: Page) => {
  await page.addInitScript(() => localStorage.setItem("site-consent", "declined"));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(band(page)).toBeVisible();
};
/** Every picture loaded, so nothing moves or fills in between two measurements. */
const settle = (page: Page) => page.evaluate(async () => {
  document.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
  await Promise.all([...document.images].map((i) => i.decode().catch(() => undefined)));
  await document.fonts.ready;
});
const contrast = (a: string, b: string) => {
  const light = (c: string) => {
    const [r = 0, g = 0, bl = 0] = (c.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => { const x = Number(v) / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi = 0, lo = 0] = [light(a), light(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const look = (link: Locator) => link.evaluate((e) => {
  const s = getComputedStyle(e), clear = s.backgroundColor === "rgba(0, 0, 0, 0)";
  return { text: s.color, fill: clear ? "" : s.backgroundColor, edge: s.borderTopColor, edgeWidth: parseFloat(s.borderTopWidth), outline: s.outlineStyle, outlineColor: s.outlineColor, outlineWidth: parseFloat(s.outlineWidth) };
});

test("AC-1: the section is solid #034ea1 from edge to edge, without the two dark lines", async ({ page }) => {
  test.setTimeout(45_000);
  await open(page);
  await settle(page);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await expect(band(page), `${width} px`).toHaveCSS("background-color", BLUE);
    const box = await band(page).boundingBox();
    expect([box?.x, box?.width], `${width} px`).toEqual([0, width]);
    const png = (await band(page).screenshot()).toString("base64");
    // What is drawn: the outer columns, and the full rows above and below the content, hold only the blue
    const other = await page.evaluate(async (data) => {
      const image = new Image();
      image.src = `data:image/png;base64,${data}`;
      await image.decode();
      const canvas = document.createElement("canvas"), w = (canvas.width = image.width), h = (canvas.height = image.height), pen = canvas.getContext("2d");
      if (!pen) throw new Error("No canvas");
      pen.drawImage(image, 0, 0);
      const { data: px } = pen.getImageData(0, 0, w, h), wrong: string[] = [];
      // The first and last 2 rows can hold half a pixel of the next section
      for (let y = 2; y < h - 2; y++) for (let x = 0; x < w; x++) {
        if (x >= 16 && x < w - 16 && y >= 50 && y < h - 50) continue;
        const i = (y * w + x) * 4, c = [px[i], px[i + 1], px[i + 2]].join();
        if (c !== "3,78,161") wrong.push(`${x},${y}: ${c}`);
      }
      return wrong.slice(0, 5);
    }, png);
    expect(other, `${width} px`).toEqual([]);
    const lines = await band(page).evaluate((s) => [s, ...s.querySelectorAll("*:not(a)")].filter((e) => {
      const c = getComputedStyle(e);
      return [c.borderTopWidth, c.borderBottomWidth, c.borderLeftWidth, c.borderRightWidth].some((b) => b !== "0px") || c.boxShadow !== "none" || c.backgroundImage !== "none" || (e !== s && c.backgroundColor !== "rgba(0, 0, 0, 0)");
    }).map((e) => e.tagName));
    expect(lines, `${width} px`).toEqual([]);
  }
});

test("AC-2: all text is white on the blue, and ISO 9001:2015 is the largest", async ({ page }) => {
  await open(page);
  expect(contrast(WHITE, BLUE)).toBeGreaterThanOrEqual(4.5);
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const texts = await band(page).evaluate((s) => [...s.querySelectorAll("*:not(script)")].filter((e) => [...e.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim())).map((e) => {
      const c = getComputedStyle(e);
      return { text: e.textContent?.trim(), color: c.color, opacity: c.opacity, size: parseFloat(c.fontSize) };
    }));
    expect(texts.length).toBe(5);
    expect(texts.filter((t) => t.color !== WHITE || t.opacity !== "1"), `${width} px`).toEqual([]);
    const iso = texts.find((t) => t.text === "ISO 9001:2015")?.size ?? 0;
    expect(texts.filter((t) => t.text !== "ISO 9001:2015" && t.size >= iso), `${width} px, ISO is ${iso} px`).toEqual([]);
  }
});

test("AC-3: the button is readable and has a clear edge at rest, under the mouse and with the keyboard", async ({ page }) => {
  await open(page);
  const check = async (state: string) => {
    const s = await look(button(page));
    expect(contrast(s.text, s.fill || BLUE), `label, ${state}`).toBeGreaterThanOrEqual(4.5);
    expect(Math.max(s.edgeWidth >= 1 ? contrast(s.edge, BLUE) : 1, s.fill ? contrast(s.fill, BLUE) : 1), `edge or fill, ${state}`).toBeGreaterThanOrEqual(3);
    return s;
  };
  expect((await check("rest")).outline).toBe("none");
  await button(page).hover();
  await expect(button(page)).toHaveCSS("background-color", WHITE);
  await expect(button(page)).toHaveCSS("color", "rgb(30, 37, 43)");
  await check("hover");
  await page.mouse.move(0, 0);
  await expect(button(page)).toHaveCSS("color", WHITE);
  // With the Tab key, from the last link before the section
  await page.getByRole("link", { name: "See Our Stockyards" }).first().focus();
  await page.keyboard.press("Tab");
  await expect(button(page)).toBeFocused();
  const s = await check("focus");
  expect(s.outline).toBe("solid");
  expect(s.outlineWidth).toBeGreaterThanOrEqual(2);
  expect(contrast(s.outlineColor, BLUE)).toBeGreaterThanOrEqual(3);
});

test("AC-4, AC-6: the section is as high as before, and the others keep their place and look", async ({ page }) => {
  test.setTimeout(60_000);
  const parts = page.locator("header, main section, footer");
  const read = () => parts.evaluateAll((all) => all.map((e) => { const b = e.getBoundingClientRect(); return { y: b.top + scrollY, h: b.height }; }));
  /** The boxes, once two readings in a row are the same. */
  const stable = async () => {
    let last = await read();
    await expect(async () => { const next = await read(), same = JSON.stringify(next) === JSON.stringify(last); last = next; expect(same).toBe(true); }).toPass({ intervals: [100] });
    return last;
  };
  for (const width of WIDTHS) {
    // A fresh load for each width: right after a resize the page is still moving
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await settle(page);
    await page.addStyleTag({ content: BEFORE });
    const at = await parts.evaluateAll((all) => all.findIndex((e) => e.querySelector("h2")?.textContent?.trim() === "Certified Quality"));
    const now = { boxes: await stable(), pictures: [] as string[] };
    await band(page).evaluate((e) => e.classList.add("before-7"));
    await expect(band(page)).toHaveCSS("background-color", "rgb(237, 240, 242)");
    const before = { boxes: await stable(), pictures: [] as string[] };
    // The sections above and below, without the outer rows where half a pixel of the band can show
    const shoot = async ({ boxes, pictures }: typeof now) => {
      for (const b of [boxes[at - 1], boxes[at + 1]]) if (b) pictures.push((await page.screenshot({ fullPage: true, animations: "disabled", clip: { x: 0, y: Math.ceil(b.y) + 2, width, height: Math.floor(b.h) - 5 } })).toString("base64"));
    };
    await shoot(before);
    await band(page).evaluate((e) => e.classList.remove("before-7"));
    await expect(band(page)).toHaveCSS("background-color", BLUE);
    await shoot(now);
    const height = now.boxes[at]?.h ?? 0;
    expect(Math.abs(height - (before.boxes[at]?.h ?? 0)), `${width} px`).toBeLessThanOrEqual(1);
    if (width === 1440) expect(Math.round(height)).toBe(221);
    if (width === 390) expect(Math.round(height)).toBe(358);
    now.boxes.forEach((b, i) => { expect(Math.abs(b.y - (before.boxes[i]?.y ?? -9)), `${width} px, part ${i}`).toBeLessThanOrEqual(1); });
    expect(now.pictures.length).toBe(2);
    expect(now.pictures.map((p, i) => p === before.pictures[i]), `${width} px: the sections above and below`).toEqual([true, true]);
  }
});

test("AC-5: the approved texts in order, the same target, and nothing new", async ({ page }) => {
  await open(page);
  // The approved lines of this section have no commas or quotes
  const approved = fs.readFileSync("specs/1/content.csv", "utf8").split(/\r?\n/).filter((l) => l.startsWith("/,Certificates,")).map((l) => l.split(",")[3]);
  expect(approved).toHaveLength(5);
  const found = await band(page).evaluate((s) => {
    const walk = document.createTreeWalker(s, NodeFilter.SHOW_TEXT), texts: string[] = [];
    while (walk.nextNode()) { const t = walk.currentNode.textContent?.trim(); if (t && !walk.currentNode.parentElement?.closest("script")) texts.push(t); }
    return texts;
  });
  expect(found).toEqual(approved);
  await expect(band(page).getByRole("link")).toHaveCount(1);
  await expect(button(page)).toHaveAttribute("href", "/quality-certifications/");
  await expect(band(page).locator("img, svg, picture, video, canvas")).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const moving = await band(page).evaluate((s) => [s, ...s.querySelectorAll("*")].flatMap((e) => [getComputedStyle(e), getComputedStyle(e, "::before"), getComputedStyle(e, "::after")]).filter((c) => c.animationName !== "none" || !["none", "normal"].includes(c.content)).length);
  expect(moving).toBe(0);
});
