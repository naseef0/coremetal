import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const open = async (page: Page, width?: number, height = 900) => {
  if (width) await page.setViewportSize({ width, height });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("site-consent", "declined"));
  await page.goto("/");
};

/** The approved photo table: place, photo name and what it shows. */
const PHOTOS = fs.readFileSync("specs/3.md", "utf8").split("| Place | Photo name | What it shows |")[1]!.split("\n\n")[0]!
  .split("\n").slice(2).map((row) => row.split("|").slice(1, 4).map((cell) => cell.trim()) as [string, string, string]);
const LOGO = /\/client-logo\.jpg$/;
const logoShape = (img: Element) => { const i = img as HTMLImageElement, b = i.getBoundingClientRect(); return { natural: i.naturalWidth / i.naturalHeight, shown: b.width / b.height, fit: getComputedStyle(i).objectFit, width: b.width }; };

for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  test(`AC-1: the logo replaces the name and links home at ${width} px`, async ({ page }) => {
    await open(page, width);
    const link = page.locator('#site-header .header-row > a[href="/"]'), logo = link.getByRole("img", { name: "Core Metal logo", exact: true });
    await expect(logo).toBeInViewport({ ratio: 1 });
    await expect(logo).toHaveAttribute("src", LOGO);
    await expect(link).toHaveText("");
    await expect.poll(async () => (await logo.evaluate(logoShape)).natural).toBeGreaterThan(1);
    const shape = await logo.evaluate(logoShape);
    // "contain" never distorts, so then the box may differ from the picture
    if (shape.fit !== "contain") expect(Math.abs(shape.shown / shape.natural - 1)).toBeLessThan(0.02);
    expect(shape.width).toBeGreaterThan(100);
  });
}

test("AC-2: the phone menu has the logo at its top and a whole close button", async ({ page }) => {
  for (const width of [320, 390]) {
    await open(page, width, 844);
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    const menu = page.getByRole("dialog", { name: "Menu" }), logo = menu.getByRole("img", { name: "Core Metal logo", exact: true }), close = menu.getByRole("button", { name: "Close" });
    await expect.poll(async () => (await menu.boundingBox())?.x).toBe(0);
    await expect(logo).toBeInViewport({ ratio: 1 });
    await expect(close).toBeInViewport({ ratio: 1 });
    await expect(menu.getByText("Core Metal", { exact: true })).toHaveCount(0);
    const [box, logoBox, closeBox] = [await menu.boundingBox(), await logo.boundingBox(), await close.boundingBox()];
    if (!box || !logoBox || !closeBox) throw new Error("Something in the menu has no size");
    expect(logoBox.y + logoBox.height).toBeLessThan(80);
    expect(closeBox.x + closeBox.width).toBeLessThanOrEqual(box.x + box.width);
    expect(closeBox.x).toBeGreaterThanOrEqual(logoBox.x + logoBox.width);
    await close.click();
    await expect(menu).toBeHidden();
  }
});

test("AC-3: at 320 px the logo is small enough, and the menu button is whole", async ({ page }) => {
  await open(page, 320, 640);
  const logo = await page.locator("#site-header .header-row img").boundingBox();
  expect(logo?.width).toBeGreaterThan(80);
  expect(logo?.width).toBeLessThanOrEqual(150);
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await page.evaluate(() => window.scrollTo(50, 0));
  expect(await page.evaluate(() => window.scrollX)).toBe(0);
});

test("AC-4, AC-7: every place shows its own photo undistorted, with an honest description", async ({ page }) => {
  await open(page);
  const pictures = page.locator("main img");
  await pictures.evaluateAll((all) => all.forEach((e) => ((e as HTMLImageElement).loading = "eager")));
  await expect.poll(() => pictures.evaluateAll((all) => all.filter((e) => !(e as HTMLImageElement).complete || !(e as HTMLImageElement).naturalWidth).length)).toBe(0);
  const found = await pictures.evaluateAll((all) => all.map((e) => {
    const img = e as HTMLImageElement, box = img.getBoundingClientRect();
    // The nearest part around the picture that has a heading, and the title in it
    let part = img.parentElement;
    while (part && !part.querySelector("h1, h2, h3")) part = part.parentElement;
    return { title: part?.querySelector("h1, h2, h3")?.textContent?.trim() ?? "", file: new URL(img.currentSrc).pathname, alt: img.alt, fit: getComputedStyle(img).objectFit, off: Math.abs(box.width / box.height / (img.naturalWidth / img.naturalHeight) - 1) };
  }));
  const phone = (page.viewportSize()?.width ?? 0) < 768, titles: Record<string, string> = { "Custom sizes": "Sizes and Shapes Beyond the Standard List", Stockyards: "Stock in Sharjah and Jebel Ali", "Opening, desktop": "Structural Steel Supplier in the UAE", "Opening, phone": "Structural Steel Supplier in the UAE", "Picture strip": "Why Buyers Work With Core Metal" };
  const wanted = PHOTOS.filter(([place]) => place !== (phone ? "Opening, desktop" : "Opening, phone"));
  expect(PHOTOS).toHaveLength(24);
  expect(found).toHaveLength(wanted.length);
  for (const [place, name, shows] of wanted) {
    const file = name === "none" ? "/assets/images/placeholder-industry-engineering.svg" : `/assets/images/placeholder-${name}.webp`;
    const here = found.filter((f) => f.file === file);
    expect(here, place).toHaveLength(1);
    expect(here[0]!.title, place).toBe(titles[place] ?? place);
    // The same tubes in another crop
    if (name !== "none") expect(here[0]!.alt, place).toBe(name === "home-hero-mobile" ? "Stacked square steel tubes, seen from the end" : shows);
  }
  expect(found.filter((f) => f.fit !== "cover" && f.off > 0.02)).toEqual([]);
  expect(found.filter((f) => f.file.endsWith(".svg")).map((f) => f.title)).toEqual(["Engineering"]);
  expect(found.filter((f) => /core ?metal|\bour\b|\bwe\b|yard|staff|stock\b|project/i.test(f.alt))).toEqual([]);
});

for (const [width, name] of [[320, "home-hero-mobile"], [767, "home-hero-mobile"], [768, "home-hero"], [1440, "home-hero"]] as const) {
  test(`AC-5: the opening shows ${name} at ${width} px`, async ({ page }) => {
    await open(page, width);
    await expect.poll(() => page.locator("main section").first().locator("img").evaluate((e) => new URL((e as HTMLImageElement).currentSrc).pathname)).toBe(`/assets/images/placeholder-${name}.webp`);
  });
}

for (const width of [320, 390, 768, 1440]) {
  test(`AC-6: the opening's text is readable on the photo at ${width} px`, async ({ page }) => {
    await open(page, width);
    const hero = page.locator("main section").first();
    await expect.poll(() => hero.locator("img").evaluate((e) => (e as HTMLImageElement).complete && (e as HTMLImageElement).naturalWidth > 0)).toBe(true);
    const lines = await hero.evaluate((section) => {
      const found: { text: string; color: string; large: boolean; box: number[] }[] = [];
      const walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
      for (let node = walk.nextNode(); node; node = walk.nextNode()) {
        const parent = node.parentElement;
        if (!node.textContent?.trim() || !parent?.checkVisibility() || parent.closest("script, style")) continue;
        const s = getComputedStyle(parent), size = parseFloat(s.fontSize), range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) found.push({ text: node.textContent.trim(), color: s.color, large: size >= 24 || (size >= 18.66 && Number(s.fontWeight) >= 700), box: [r.x, r.y, r.width, r.height] });
      }
      return found;
    });
    expect(new Set(lines.map((l) => l.text)).size).toBeGreaterThanOrEqual(5);
    // The page without its letters: what stands behind them
    await page.addStyleTag({ content: "main section:first-of-type * { color: transparent !important; transition: none !important; }" });
    const shot = (await page.screenshot({ scale: "css" })).toString("base64");
    const weak = await page.evaluate(async ({ shot, lines }) => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${shot}`;
      await picture.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height }), pen = canvas.getContext("2d", { willReadFrequently: true })!;
      const light = (d: Uint8ClampedArray, i: number) => [0.2126, 0.7152, 0.0722].reduce((sum, share, c) => { const v = (d[i + c] ?? 0) / 255; return sum + share * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); }, 0);
      return lines.map((line) => {
        pen.fillStyle = line.color;
        pen.fillRect(0, 0, 1, 1);
        const text = light(pen.getImageData(0, 0, 1, 1).data, 0);
        pen.drawImage(picture, 0, 0);
        const [x = 0, y = 0, w = 1, h = 1] = line.box.map(Math.round), d = pen.getImageData(x, y, w, h).data;
        let worst = 21;
        for (let i = 0; i < d.length; i += 4) { const b = light(d, i); worst = Math.min(worst, (Math.max(b, text) + 0.05) / (Math.min(b, text) + 0.05)); }
        return { text: line.text, worst, needed: line.large ? 3 : 4.5 };
      });
    }, { shot, lines });
    expect(weak.filter((l) => l.worst < l.needed)).toEqual([]);
  });
}

test("AC-13: Iran has the colour of regions that are not supplied, and the others keep theirs", async ({ page }) => {
  await open(page);
  const map = page.locator('svg[viewBox^="0 0 350"]');
  await expect(map).toBeVisible();
  const colours = await map.evaluate((svg) => {
    const places: Record<string, [number, number]> = { "Iran west": [48, 34.3], "Iran middle": [53, 32], "Iran north-east": [58, 34.3], "Iran south-east": [60, 27.4], Iraq: [43.5, 32], Turkey: [34, 39], "Saudi Arabia": [45, 25], China: [105, 34.3], "United States": [-100, 39], France: [2, 46], Australia: [134, -25], Russia: [100, 62], Brazil: [-52, -10] };
    // The map is made of level bars, one every 2.3 degrees from 78 north
    return Object.fromEntries(Object.entries(places).map(([name, [lon, lat]]) => {
      const point = (svg as SVGSVGElement).createSVGPoint();
      point.x = lon + 169;
      point.y = Math.round((78 - lat) / 2.3) * 2.3 * 1.18;
      const shape = [...svg.querySelectorAll("path")].reverse().find((p) => p.isPointInFill(point));
      return [name, shape ? getComputedStyle(shape).fill : "none"];
    }));
  });
  const [grey, blue, dark] = ["rgb(195, 204, 211)", "rgb(3, 78, 161)", colours["Saudi Arabia"]];
  expect([grey, blue, "none"]).not.toContain(dark);
  expect(colours).toEqual({ "Iran west": grey, "Iran middle": grey, "Iran north-east": grey, "Iran south-east": grey, Iraq: blue, Turkey: blue, "Saudi Arabia": dark, China: blue, "United States": blue, France: blue, Australia: grey, Russia: grey, Brazil: grey });
  await expect(page.locator("section", { has: page.getByRole("heading", { name: "Steel Supply Across the GCC and Beyond" }) }).getByText("Middle East", { exact: true })).toBeVisible();
});

test("AC-14: the page shows no text that is not in the approved copy", async ({ page }) => {
  // 1-home.e2e.ts tests the other direction: every approved text is on the page
  await open(page);
  const squash = (s: string) => s.replace(/\s+/g, " ").trim(), copy = squash(fs.readFileSync("specs/1/content.csv", "utf8").replace(/""/g, '"'));
  const shown = await page.locator("main").evaluate((main) => {
    const all: string[] = [], walk = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) if (node.textContent?.trim() && node.parentElement?.checkVisibility() && !node.parentElement.closest('script, style, label[for$="-trap"]')) all.push(node.textContent);
    return all;
  });
  // The trap for spam robots is never visible to people
  await expect(page.getByText("Leave this field empty")).not.toBeInViewport();
  expect(shown.length).toBeGreaterThan(80);
  expect(shown.map(squash).filter((text) => !copy.includes(text))).toEqual([]);
});

// Measured on the page before this ticket (commit ff5e2b8): header, 13 sections, footer
const BEFORE: Record<number, number[]> = {
  390: [65, 528, 116, 1262, 810, 891, 1105, 358, 1184, 1153, 868, 799, 1136, 375, 985],
  1440: [81, 437, 100, 872, 940, 756, 831, 221, 1083, 827, 576, 604, 716, 434, 627],
};
test("AC-15: the sections keep their order, size and place", async ({ page }) => {
  await open(page);
  const width = page.viewportSize()?.width ?? 0;
  const boxes = await page.locator("header, main section, footer").evaluateAll((all) => all.map((e) => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: Math.round(b.height) }; }));
  expect(boxes.map((b) => b.h)).toEqual(BEFORE[width]);
  expect(boxes.filter((b) => b.x !== 0 || b.w !== width)).toEqual([]);
  expect(boxes.slice(1).filter((b, i) => b.y <= (boxes[i]?.y ?? 0))).toEqual([]);
  expect((await page.locator("main section h2").allTextContents()).map((t) => t.trim())).toEqual(["Shop by Category", "Popular Products", "Steel Supply Across the GCC and Beyond", "Why Buyers Work With Core Metal", "Certified Quality", "Steel for Your Industry", "Sizes and Shapes Beyond the Standard List", "Stock in Sharjah and Jebel Ali", "Frequently Asked Questions", "Tell Us What You Need", "Structural Steel Stockist in the UAE"]);
});
