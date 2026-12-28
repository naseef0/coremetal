import { expect, test, type Page } from "@playwright/test";

type Frame = { y: number; low: boolean; header: number; gap: boolean; content: number };

const open = async (page: Page) => {
  await page.addInitScript(() => localStorage.setItem("site-consent", "declined"));
  await page.goto("/");
  await expect(page.locator("#site-header")).toBeVisible();
};

/** Scrolls through these places, one for each frame, and notes what every frame shows until the header has settled. */
const scrollThrough = (page: Page, places: number[]) =>
  page.evaluate(async (places) => {
    const header = document.getElementById("site-header")!, heading = document.querySelector("h1")!, hero = document.querySelector("main section")!;
    const frames: { y: number; low: boolean; header: number; gap: boolean; content: number }[] = [];
    for (const y of [...places, ...Array<null>(30).fill(null)]) {
      if (y !== null) window.scrollTo({ top: y, behavior: "instant" });
      await new Promise(requestAnimationFrame);
      const bottom = header.getBoundingClientRect().bottom;
      // What a visitor sees right below the header must belong to the opening, as long as that reaches so far
      const below = [5, innerWidth / 2, innerWidth - 5].map((x) => document.elementFromPoint(x, bottom + 1));
      frames.push({ y: window.scrollY, low: "scrolled" in header.dataset, header: header.offsetHeight, gap: hero.getBoundingClientRect().bottom > bottom + 2 && below.some((e) => !e || !hero.contains(e)), content: heading.getBoundingClientRect().top + window.scrollY });
    }
    return frames;
  }, places) as Promise<Frame[]>;
const down = (from: number, to: number, step: number) => Array.from({ length: Math.floor((from - to) / step) + 1 }, (_, i) => from - i * step);

for (const [speed, places] of [["slowly", down(300, 0, 2)], ["quickly", down(3000, 0, 250)], ["at once", [3000, 0]]] as const) {
  test(`AC-8: nothing white shows below the header when scrolling back up ${speed}`, async ({ page }) => {
    await open(page);
    const start = await scrollThrough(page, [0, 300, 600]);
    expect(start.at(-1)?.low).toBe(true);
    const frames = await scrollThrough(page, [...places]);
    expect(frames.at(-1)).toMatchObject({ y: 0, low: false });
    expect(frames.filter((f) => f.gap)).toEqual([]);
  });
}

test("AC-8: the picture itself has no white line at any stop on the way up", async ({ page }) => {
  await open(page);
  for (const y of [118, 100, 80, 62, 61, 60, 59, 50, 45, 41, 30, 10, 0]) {
    await scrollThrough(page, [300, y]);
    const width = page.viewportSize()?.width ?? 0, bottom = await page.locator("#site-header").evaluate((e) => Math.round(e.getBoundingClientRect().bottom));
    const shot = (await page.screenshot({ scale: "css", clip: { x: 0, y: bottom, width, height: 26 } })).toString("base64");
    const lightest = await page.evaluate(async (shot) => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${shot}`;
      await picture.decode();
      const pen = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height }).getContext("2d")!;
      pen.drawImage(picture, 0, 0);
      return Math.max(...Array.from({ length: picture.height }, (_, row) => { const d = pen.getImageData(0, row, picture.width, 1).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += ((d[i] ?? 0) + (d[i + 1] ?? 0) + (d[i + 2] ?? 0)) / 3; return sum / picture.width; }));
    }, shot);
    expect(lightest, `average brightness of the lightest row at ${y} px`).toBeLessThan(170);
  }
});

test("AC-9: low at 61 px, high below 60, one change each way, and the content stays in place", async ({ page }) => {
  await open(page);
  const high = (await scrollThrough(page, [0])).at(-1)!;
  expect(high.low).toBe(false);
  expect((await scrollThrough(page, [120])).at(-1)?.low).toBe(false);
  const low = (await scrollThrough(page, [121])).at(-1)!;
  expect(low.low).toBe(true);
  expect(low.header).toBeLessThan(high.header);
  expect((await scrollThrough(page, [61])).at(-1)).toMatchObject({ y: 61, low: true, header: low.header });
  expect((await scrollThrough(page, [59])).at(-1)).toMatchObject({ y: 59, low: false, header: high.header });
  // Trembling around the limit changes nothing
  expect((await scrollThrough(page, [61, 59, 61, 60, 59, 62])).filter((f) => f.low)).toEqual([]);
  const frames = await scrollThrough(page, [...down(200, 0, 3).reverse(), ...down(200, 0, 3)]);
  expect(frames.filter((f, i) => i && f.low !== frames[i - 1]?.low)).toHaveLength(2);
  expect(frames.filter((f) => Math.abs(f.content - high.content) > 1.5)).toEqual([]);
});
