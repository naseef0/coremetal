import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const WIDTHS = [320, 390, 768, 1440, 1920];
const ORDER = ["i-beam", "channel", "angle", "round-pipe", "square-hollow", "flat-bar"];

/** The visitor already declined, so the cookie choice covers nothing. */
const open = async (page: Page) => {
  await page.addInitScript(() => localStorage.setItem("site-consent", "declined"));
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
};
const rowOf = (page: Page) => page.locator("footer div:has(> svg[data-section])");

test("AC-1: the large name is gone and the six sections stand in its place, once each and in order", async ({ page }) => {
  await open(page);
  const row = rowOf(page), shapes = row.locator("> *");
  await expect(row).toHaveCount(1);
  await expect(shapes).toHaveCount(6);
  expect(await shapes.evaluateAll((all) => all.map((e) => e.getAttribute("data-section")))).toEqual(ORDER);
  for (const shape of await shapes.all()) await expect(shape).toBeVisible();
  await expect(page.locator("footer").getByText("Core Metal", { exact: true })).toHaveCount(0);
  // Between the menu and the copyright line
  expect(await row.evaluate((e) => [!!e.previousElementSibling?.querySelector("nav"), e.nextElementSibling?.textContent?.includes("©")])).toEqual([true, true]);
});

test("AC-2: thin lines in white, grey and blue only, and each outline has a contrast of at least 3:1", async ({ page }) => {
  await open(page);
  const found = await rowOf(page).evaluate((row) => {
    const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const rgb = (c: string) => {
      if (!pen) return [];
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = c;
      pen.fillRect(0, 0, 1, 1);
      return [...pen.getImageData(0, 0, 1, 1).data];
    };
    const footer = row.closest("footer");
    return {
      background: rgb(footer ? getComputedStyle(footer).backgroundColor : ""),
      shapes: [...row.children].map((svg) => [...svg.querySelectorAll("path")].filter((p) => !p.closest("clipPath")).map((p) => {
        const s = getComputedStyle(p);
        return { stroke: rgb(s.stroke), fill: s.fill, width: parseFloat(s.strokeWidth), opacity: Number(s.opacity) };
      })),
    };
  });
  const light = (c: number[]) => {
    const [r = 0, g = 0, b = 0] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: number[], b: number[]) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
  expect(found.background[3]).toBe(255);
  expect(light(found.background)).toBeLessThan(0.03);
  expect(found.shapes).toHaveLength(6);
  for (const lines of found.shapes) {
    for (const { stroke, fill, width, opacity } of lines) {
      const [r = 0, g = 0, b = 0, a = 0] = stroke;
      expect(`${r},${g},${b}` === "3,78,161" || Math.max(r, g, b) - Math.min(r, g, b) <= 30, `colour ${stroke}`).toBe(true);
      expect([a, fill, opacity]).toEqual([255, "none", 1]);
      expect(width).toBeLessThanOrEqual(2);
    }
    expect(Math.max(...lines.map((l) => contrast(l.stroke, found.background)))).toBeGreaterThanOrEqual(3);
  }
});

for (const width of WIDTHS) {
  test(`AC-3: height and spaces are those of the text before, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const measure = () => page.locator("footer").evaluate((footer) => {
      const row = footer.querySelector("[data-before]") ?? footer.querySelector("div:has(> svg[data-section])");
      const r = row?.getBoundingClientRect(), above = row?.previousElementSibling?.getBoundingClientRect(), below = row?.nextElementSibling?.getBoundingClientRect();
      return { footer: footer.getBoundingClientRect().height, row: r?.height ?? 0, above: (r?.top ?? 0) - (above?.bottom ?? 0), below: (below?.top ?? 0) - (r?.bottom ?? 0) };
    });
    const now = await measure();
    // The text of before, with its own measures, back in the same place
    await rowOf(page).evaluate((row) => {
      const p = document.createElement("p");
      p.dataset.before = "";
      p.textContent = "Core Metal";
      p.style.cssText = "margin:48px 0 0 -0.04em;font-size:clamp(3rem,15vw,16rem);line-height:.85;font-weight:800;letter-spacing:-.04em;white-space:nowrap";
      const footer = row.closest("footer");
      row.replaceWith(p);
      // The logo came with this ticket, and so did the classes that make room for it beside "Cookie settings"
      footer?.querySelectorAll("img").forEach((e) => e.remove());
      const cookies = footer?.querySelector("#cookie-settings")?.closest("li"), legal = cookies?.closest("ul");
      if (cookies) cookies.className = "";
      if (legal) legal.className = "flex flex-wrap gap-x-6";
    });
    const before = await measure();
    const expected = { row: Math.min(Math.max(width * 0.15, 48), 256) * 0.85, above: 48, below: 32 };
    for (const key of ["row", "above", "below"] as const) {
      expect(Math.abs(now[key] - expected[key]), `${key}: ${now[key]}`).toBeLessThanOrEqual(1);
      expect(Math.abs(now[key] - before[key]), `${key} before: ${before[key]}`).toBeLessThanOrEqual(1);
    }
    expect(Math.abs(now.footer - before.footer)).toBeLessThanOrEqual(1);
    const known: Record<number, number> = { 390: 985, 1440: 627 };
    if (known[width]) expect(Math.abs(now.footer - known[width])).toBeLessThanOrEqual(1);
  });

  test(`AC-4: the row fills the width with whole, undistorted, separate shapes at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const found = await rowOf(page).evaluate((row) => {
      const next = row.nextElementSibling?.getBoundingClientRect();
      return {
        left: next?.left ?? 0, right: next?.right ?? 0, scroll: document.documentElement.scrollWidth,
        shapes: [...row.children].map((svg) => {
          const outline = [...svg.querySelectorAll("path")].filter((p) => !p.closest("clipPath")).at(-1), b = outline?.getBoundingClientRect(), m = outline?.getScreenCTM();
          return { left: b?.left ?? 0, right: b?.right ?? 0, top: b?.top ?? 0, bottom: b?.bottom ?? 0, scale: [m?.a ?? 0, m?.b ?? 1, m?.c ?? 1, m?.d ?? 0] };
        }),
        top: row.getBoundingClientRect().top, bottom: row.getBoundingClientRect().bottom,
      };
    });
    expect(found.shapes).toHaveLength(6);
    expect(Math.abs((found.shapes[0]?.left ?? 0) - found.left)).toBeLessThanOrEqual(2);
    expect(Math.abs((found.shapes[5]?.right ?? 0) - found.right)).toBeLessThanOrEqual(2);
    found.shapes.forEach((s, i) => {
      const [a = 0, b = 1, c = 1, d = 0] = s.scale;
      expect(Math.abs(a - d)).toBeLessThan(0.001);
      expect([b, c]).toEqual([0, 0]);
      // Lines may stand out by their own thickness
      expect(s.top).toBeGreaterThanOrEqual(found.top - 2);
      expect(s.bottom).toBeLessThanOrEqual(found.bottom + 2);
      if (i) expect(s.left - (found.shapes[i - 1]?.right ?? 0), `gap before ${ORDER[i]}`).toBeGreaterThan(2);
    });
    expect(found.scroll).toBeLessThanOrEqual(width);
  });

  test(`AC-6: the footer shows one logo, whole and clear of the texts, at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    const logo = page.locator("footer img:visible");
    await expect(logo).toHaveCount(1);
    await logo.scrollIntoViewIfNeeded();
    await expect.poll(() => logo.evaluate((e) => (e as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    const found = await logo.evaluate((e) => {
      const img = e as HTMLImageElement, b = img.getBoundingClientRect(), footer = img.closest("footer");
      const covered = [...(footer?.querySelectorAll("p, address > *, a, button, h2, h3, svg") ?? [])].filter((o) => {
        const r = o.getBoundingClientRect();
        return r.width > 0 && r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top;
      }).map((o) => o.textContent);
      return { alt: img.getAttribute("alt"), off: Math.abs(b.width / b.height / (img.naturalWidth / img.naturalHeight) - 1), left: b.left, right: b.right, covered };
    });
    expect(found.alt).toBe("");
    expect(found.off).toBeLessThan(0.02);
    expect(found.left).toBeGreaterThanOrEqual(0);
    expect(found.right).toBeLessThanOrEqual(width);
    expect(found.covered).toEqual([]);
  });
}

test("AC-5: the row is not announced, cannot be focused, adds no text and does not move", async ({ page }) => {
  await open(page);
  const row = rowOf(page), footer = page.locator("footer");
  await expect(row).toHaveAttribute("aria-hidden", "true");
  expect(await row.evaluate((e) => e.textContent)).toBe("");
  await expect(row.locator("title, desc, text, animate, animateTransform, a, button, [tabindex], [aria-label]")).toHaveCount(0);
  expect(await footer.ariaSnapshot()).not.toMatch(/img|i-beam|channel|Core Metal"?$/m);

  // By keyboard from the first to the last control of the footer: each one once, and nothing else
  const controls = footer.locator("a:visible, button:visible"), count = await controls.count();
  await controls.first().focus();
  for (let i = 1; i < count; i++) {
    await page.keyboard.press("Tab");
    await expect(controls.nth(i)).toBeFocused();
  }

  await row.scrollIntoViewIfNeeded();
  const still = await row.screenshot();
  await row.hover();
  expect(await row.evaluate((e) => e.getAnimations({ subtree: true }).length)).toBe(0);
  expect((await row.screenshot()).equals(still)).toBe(true);
});

test("AC-6: the footer holds exactly the approved texts and links, in order", async ({ page }) => {
  await open(page);
  const approved = fs.readFileSync("specs/1/content.csv", "utf8").split(/\r?\n/).filter((l) => l.startsWith("/,Footer,")).map((l) => {
    const cells = [...l.matchAll(/("(?:[^"]|"")*"|[^,]*)(?:,|$)/g)].map((m) => (m[1] ?? "").replace(/^"|"$/g, "").replace(/""/g, '"'));
    const [, , field, content = "", link = ""] = cells;
    return { text: field === "copyright" ? `© ${new Date().getFullYear()} ${content}` : content, link };
  });
  expect(approved.length).toBe(30);
  const shown = await page.locator("footer").evaluate((footer) => [...footer.querySelectorAll("p, address > span, a, button")].map((e) => ({ text: (e.textContent ?? "").replace(/\s+/g, " ").trim(), link: e.getAttribute("href") ?? "" })));
  expect(shown).toEqual([...approved, { text: "Cookie settings", link: "" }]);
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(page.locator("#cookie-banner")).toBeVisible();
});
