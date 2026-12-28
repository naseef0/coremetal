import fs from "node:fs";
import { expect, test, type Page } from "@playwright/test";

const DESKTOP = { viewport: { width: 1440, height: 900 }, isMobile: false, hasTouch: false };
const PHONE = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true };

/** A small CSV reader: quoted fields with doubled quotes. */
const rows = () => {
  const text = fs.readFileSync("specs/1/content.csv", "utf8");
  const table = [...text.matchAll(/(?:"(?:[^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/g)].reduce<string[][]>(
    (all, m) => {
      const cell = m[0].slice(0, m[0].length - (m[1]?.length ?? 0));
      all.at(-1)?.push(cell.startsWith('"') ? cell.slice(1, -1).replace(/""/g, '"') : cell);
      if (m[1] !== ",") all.push([]);
      return all;
    },
    [[]],
  );
  return table.slice(1).filter((r) => r.length > 4).map(([page = "", section = "", field = "", content = "", link = ""]) => ({ page, section, field, content, link }));
};

/** The visitor already declined, so the cookie choice covers nothing. */
const open = async (page: Page) => {
  await page.addInitScript(() => localStorage.setItem("site-consent", "declined"));
  await page.goto("/");
};

test("AC-1: every approved text and link is on the page, word for word", async ({ page }) => {
  // The figures do not count up, so their approved value shows. AC-25 tests the counting.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page);
  const found = await page.evaluate(() => {
    const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();
    const texts = new Set<string>(), links = new Set<string>();
    document.querySelectorAll("body *:not(script):not(style)").forEach((e) => {
      // Also each piece of text by itself, such as the text before a link or after an icon
      const names = [clean(e.textContent), clean(e.getAttribute("aria-label")), ...[...e.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => clean(n.textContent))].filter(Boolean);
      names.forEach((n) => texts.add(n));
      if (e instanceof HTMLAnchorElement) names.forEach((n) => links.add(`${n} -> ${e.getAttribute("href")}`));
    });
    return { texts: [...texts], links: [...links] };
  });
  const approved = rows().filter((r) => r.page === "/" && r.content && r.section !== "Page SEO");
  expect(approved.length).toBeGreaterThan(200);
  const missing = approved.filter((r) => {
    if (r.field === "copyright") return !found.texts.includes(`© ${new Date().getFullYear()} ${r.content}`);
    return r.link ? !found.links.includes(`${r.content} -> ${r.link}`) : !found.texts.includes(r.content);
  });
  expect(missing).toEqual([]);
  await expect(page).toHaveTitle("Structural Steel Supplier in the UAE | Core Metal");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", rows().find((r) => r.field === "meta description")?.content ?? "");
});

test("AC-1: no hidden item is visible", async ({ page }) => {
  await open(page);
  // These texts are also approved elsewhere: the figure, its label and the product tag
  const elsewhere = ["100+", "Products", "Beams & Channels", "Request a certificate"];
  const hidden = rows().filter((r) => r.page === "/ (hidden)" && r.content && r.section !== "Page SEO" && !elsewhere.includes(r.content)).map((r) => r.content);
  expect(hidden.length).toBeGreaterThan(15);
  const visible = await page.locator("body").innerText();
  expect(hidden.filter((text) => visible.split("\n").some((line) => line.trim() === text))).toEqual([]);
  await expect(page.locator("#figures dt")).toHaveText(["Customers", "Sq Ft Stockyard in Jebel Ali"]);
  await expect(page.getByText("Request a certificate")).toHaveCount(0);
});

test("AC-2: one opening picture with the slide 1 text and the only H1", async ({ page }) => {
  await open(page);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Structural Steel Supplier in the UAE");
  const hero = page.locator("main section").first();
  await expect(hero.locator("img:visible")).toHaveCount(1);
  await expect(hero.getByText("IMPORTERS, EXPORTERS AND STOCKISTS OF STRUCTURAL STEEL")).toBeVisible();
  await expect(hero.getByRole("link")).toHaveText(["Browse Products", "Get a Quote"]);
  await expect(hero.getByRole("button")).toHaveCount(0);
  await expect(page.locator("video, iframe, [aria-roledescription]")).toHaveCount(0);
});

test("AC-3: every Get a Quote button shows the form and keeps typed text", async ({ page }) => {
  await open(page);
  const name = page.getByLabel("Full Name *");
  await name.fill("Typed before");
  const quotes = page.locator("a:visible", { hasText: /^Get a Quote$/ }), count = await quotes.count();
  expect(count).toBeGreaterThanOrEqual(2);
  for (let i = 0; i < count; i++) {
    await quotes.nth(i).click();
    await expect(page.locator("#quote")).toBeFocused();
    await expect(page.getByRole("heading", { name: "Tell Us What You Need" })).toBeInViewport();
    await expect(name).toHaveValue("Typed before");
    await page.evaluate(() => window.scrollTo(0, 0));
  }
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if (await menu.isVisible()) {
    await menu.click();
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Get a Quote" }).click();
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
    await expect(page.getByRole("heading", { name: "Tell Us What You Need" })).toBeInViewport();
    await expect(name).toHaveValue("Typed before");
  }
});

for (const width of [360, 768, 1440]) {
  test(`AC-4: icons and no sideways scrolling at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await open(page);
    const header = page.locator("#site-header");
    const search = header.getByRole("link", { name: "Search", exact: true }), cart = header.getByRole("link", { name: "Enquiry Cart", exact: true });
    await expect(search).toBeInViewport({ ratio: 1 });
    await expect(cart).toBeInViewport({ ratio: 1 });
    await expect(search).toHaveText("");
    await expect(cart).toHaveText("0");
    const wide = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      parts: [...document.querySelectorAll<HTMLElement>("body *")]
        .filter((e) => e.checkVisibility() && e.scrollWidth > e.clientWidth + 1 && ["auto", "scroll"].includes(getComputedStyle(e).overflowX))
        .map((e) => e.closest("section")?.querySelector("h2")?.textContent),
    }));
    expect(wide.page).toBeLessThanOrEqual(0);
    expect(wide.parts.filter((h) => h !== "Popular Products" && h !== "Why Buyers Work With Core Metal")).toEqual([]);
    expect(wide.parts).toContain("Why Buyers Work With Core Metal");
  });
}

test.describe("desktop menus", () => {
  test.use(DESKTOP);
  for (const [name, link, others] of [["About Us", "Company Overview", 3], ["Products", "Universal Beams", 34], ["Industries", "Fabrication", 7], ["Resources", "News & Blog", 2]] as const) {
    test(`AC-5: ${name} opens by hover and keyboard, and Escape closes it`, async ({ page }) => {
      await open(page);
      const nav = page.getByRole("navigation", { name: "Main menu" }), main = nav.getByRole("link", { name, exact: true }).first();
      const item = nav.locator("li.menu-item").filter({ has: page.locator(`> a:text-is("${name}")`) });
      const inside = item.locator(".menu-panel").getByRole("link", { name: link, exact: true });
      await expect(inside).toBeHidden();
      await main.hover();
      await expect(inside).toBeVisible();
      await expect(item.locator(".menu-panel a:visible")).toHaveCount(others);
      await expect(main).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Escape");
      await expect(inside).toBeHidden();
      await page.mouse.move(700, 700);
      await main.focus();
      await expect(inside).toBeVisible();
      await page.keyboard.press("Tab");
      await expect(item.locator(".menu-panel a").first()).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(inside).toBeHidden();
      await expect(main).toBeFocused();
      await expect(main).toHaveAttribute("aria-expanded", "false");
    });
  }
});

test.describe("phone menu", () => {
  test.use(PHONE);
  test("AC-6: slides in from the left, opens in place, with the quote button and phone at its bottom", async ({ page }) => {
    await open(page);
    const menu = page.getByRole("dialog", { name: "Menu" });
    const closed = await page.locator("#phone-menu").evaluate((e) => ({ x: new DOMMatrix(getComputedStyle(e).transform).m41, time: parseFloat(getComputedStyle(e).transitionDuration), property: getComputedStyle(e).transitionProperty, display: getComputedStyle(e).display }));
    expect(closed.display).toBe("none");
    expect(closed.time).toBeGreaterThan(0);
    expect(closed.property).toContain("transform");
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    await expect.poll(async () => (await menu.boundingBox())?.x).toBe(0);
    await menu.locator("summary", { hasText: "Products" }).click();
    const products = menu.locator("details[open] a");
    await expect(products).toHaveText(["MS: Beams & Columns", "MS: Channels, Angles & Bars", "MS: Plates, Sheets & Coils", "MS: Sections & Pipes", "GI Products", "Stainless Steel", "Aluminium Products", "Heavy Thickness Pipes", "Special Shape Products", "View All Products"]);
    await expect(products.first()).toBeVisible();
    expect(new URL(page.url()).pathname).toBe("/");
    await menu.locator("summary", { hasText: "Products" }).click();
    await expect(products).toHaveCount(0);
    const quote = await menu.getByRole("link", { name: "Get a Quote" }).boundingBox(), phone = await menu.getByRole("link", { name: "Call: +971 6 5013 111" }).boundingBox(), box = await menu.boundingBox();
    if (!quote || !phone || !box) throw new Error("The bottom of the menu is not visible");
    expect(quote.width).toBeGreaterThan(box.width - 50);
    expect(phone.y).toBeGreaterThan(quote.y);
    expect(phone.y + phone.height).toBeGreaterThan(box.height - 40);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });
});

test("AC-7: the header stays in view and gets lower", async ({ page }) => {
  await open(page);
  const header = page.locator("#site-header"), before = (await header.boundingBox())?.height ?? 0;
  for (const y of [600, 3000, 7000]) {
    await page.evaluate((to) => window.scrollTo(0, to), y);
    await expect.poll(async () => (await header.boundingBox())?.y).toBe(0);
  }
  await expect.poll(async () => (await header.boundingBox())?.height).toBeLessThan(before);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(async () => (await header.boundingBox())?.height).toBe(before);
});

test("AC-8: figures, answers and company text are in the source without scripts", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL }), page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("#figures dd")).toHaveText(["100+", "100,000+"]);
  const body = (await page.locator("body").textContent()) ?? "";
  const wanted = rows().filter((r) => r.page === "/" && (/^answer/.test(r.field) || /^paragraph/.test(r.field)));
  expect(wanted).toHaveLength(9);
  expect(wanted.filter((r) => !body.includes(r.content))).toEqual([]);
  await expect(page.locator("#text-block-text p:visible")).toHaveCount(3);
  await context.close();
});

test("AC-9: Add to Enquiry counts each product once and survives a reload", async ({ page }) => {
  await open(page);
  const count = page.locator("#enquiry-cart-count"), message = page.getByRole("status").filter({ hasText: "Added to your enquiry" });
  await expect(count).toHaveText("0");
  await page.getByRole("button", { name: "Add to Enquiry: Universal Beams" }).click();
  await expect(count).toHaveText("1");
  await expect(message).toBeVisible();
  await page.getByRole("button", { name: "Add to Enquiry: Universal Beams" }).click();
  await expect(count).toHaveText("1");
  await page.getByRole("button", { name: "Add to Enquiry: I Beams" }).click();
  await expect(count).toHaveText("2");
  await page.reload();
  await expect(count).toHaveText("2");
  await expect(page.getByRole("link", { name: "Enquiry Cart", exact: true })).toHaveAccessibleDescription("2");
  await page.evaluate(() => localStorage.setItem("site-enquiry", "{damaged"));
  await page.reload();
  await expect(count).toHaveText("0");
  await page.getByRole("button", { name: "Add to Enquiry: I Beams" }).click();
  await expect(count).toHaveText("1");
});

test("AC-10: only the first question is open, and each works by click and keyboard", async ({ page }) => {
  await open(page);
  const list = page.locator("section", { has: page.getByRole("heading", { name: "Frequently Asked Questions" }) }).locator("details");
  await expect(list).toHaveCount(6);
  for (let i = 0; i < 6; i++) {
    const summary = list.nth(i).locator("summary"), answer = list.nth(i).locator("p");
    const [now, then] = i === 0 ? [true, false] : [false, true];
    await expect(answer).toBeVisible({ visible: now });
    await summary.click();
    await expect(answer).toBeVisible({ visible: then });
    await summary.press("Enter");
    await expect(answer).toBeVisible({ visible: now });
    await summary.press("Space");
    await expect(answer).toBeVisible({ visible: then });
  }
});

test("AC-24: blue is the only brand colour", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#cookie-banner")).toBeVisible();
  const colours = await page.evaluate(() => {
    const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const found = new Set<string>();
    document.querySelectorAll("body, body *").forEach((e) => {
      const s = getComputedStyle(e);
      [s.color, s.backgroundColor, s.borderTopColor, s.borderBottomColor, s.borderInlineStartColor, s.fill, s.stroke, s.outlineColor].forEach((c) => {
        if (!pen || !c || c === "none") return;
        pen.clearRect(0, 0, 1, 1);
        pen.fillStyle = c;
        pen.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0, a = 0] = pen.getImageData(0, 0, 1, 1).data;
        // Neutral: the parts of the colour are close together
        if (a > 200 && Math.max(r, g, b) - Math.min(r, g, b) > 30) found.add(`${r},${g},${b}`);
      });
    });
    return [...found];
  });
  expect(colours).toEqual(["3,78,161"]);
});

/** Notes each value a figure shows. */
const watchFigures = (page: Page) =>
  page.addInitScript(() => {
    const seen: string[] = ((window as unknown as { seen: string[] }).seen = []);
    new MutationObserver((changes) => changes.forEach((c) => {
      const figure = (c.target instanceof Element ? c.target : c.target.parentElement)?.closest("[data-figure]");
      if (figure) seen.push(figure.textContent ?? "");
    })).observe(document, { subtree: true, childList: true, characterData: true });
  });
const seenValues = (page: Page) => page.evaluate(() => (window as unknown as { seen: string[] }).seen.filter((v) => !["100+", "100,000+"].includes(v)).length);

test("AC-25: with reduced motion the figures are final at once and nothing moves", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await watchFigures(page);
  await open(page);
  const figures = page.locator("#figures dd");
  await expect(figures).toHaveText(["100+", "100,000+"]);
  await page.locator("#figures").scrollIntoViewIfNeeded();
  await page.getByRole("heading", { name: "Shop by Category" }).scrollIntoViewIfNeeded();
  await expect(figures).toHaveText(["100+", "100,000+"]);
  expect(await seenValues(page)).toBe(0);
  expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running" && Number(a.effect?.getComputedTiming().duration) > 1).length)).toBe(0);
});

test("AC-25: without that wish the figures count up once", async ({ page }) => {
  await watchFigures(page);
  await open(page);
  await page.locator("#figures").scrollIntoViewIfNeeded();
  await page.evaluate(() => document.getElementById("figures")?.scrollIntoView({ block: "center" }));
  await expect.poll(() => seenValues(page)).toBeGreaterThan(2);
  await expect(page.locator("#figures dd")).toHaveText(["100+", "100,000+"]);
  const values = await seenValues(page);
  await page.evaluate(() => window.scrollTo(0, 5000));
  await expect(page.locator("#figures")).not.toBeInViewport();
  await page.evaluate(() => document.getElementById("figures")?.scrollIntoView({ block: "center" }));
  await expect(page.locator("#figures")).toBeInViewport();
  await expect(page.locator("#figures dd")).toHaveText(["100+", "100,000+"]);
  expect(await seenValues(page)).toBe(values);
});

test("AC-15, AC-16: without a number, logos, articles or a second tab nothing of them shows and no gap is left", async ({ page }) => {
  await open(page);
  await expect(page.locator('a[href*="wa.me"], a[href*="whatsapp"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: /whatsapp/i })).toHaveCount(0);
  await expect(page.getByRole("tablist")).toHaveCount(0);
  await expect(page.getByText("News & Insights")).toHaveCount(0);
  await expect(page.getByText("Trusted by Fabricators and Contractors Across the UAE")).toHaveCount(0);
  const gaps = await page.evaluate(() => {
    const boxes = [...document.querySelectorAll("main section")].map((e) => e.getBoundingClientRect());
    return boxes.slice(1).map((b, i) => Math.round(b.top - (boxes[i]?.bottom ?? 0)));
  });
  expect(gaps.length).toBeGreaterThan(10);
  expect(gaps.filter((g) => Math.abs(g) > 1)).toEqual([]);
});
