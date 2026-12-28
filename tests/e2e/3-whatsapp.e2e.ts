import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

// The site has no WhatsApp number, so these tests start a second copy of it with a made-up one.
const NUMBER = "+971 50 000 0000", CHAT = /^https:\/\/wa\.me\/971500000000(\?text=.+)?$/;
type Doc = { _id: string; whatsapp?: object };
let site = "", server: ChildProcess | undefined, folder = "", log = "";

test.beforeAll(async () => {
  test.setTimeout(90_000);
  const docs = new Map(["1", "3"].flatMap((ticket) => fs.readFileSync(`studio/import/${ticket}.ndjson`, "utf8").split("\n").filter(Boolean).map((line) => JSON.parse(line) as Doc)).map((d) => [d._id, d]));
  const settings = docs.get("siteSettings");
  if (!settings) throw new Error("The import files have no Site settings");
  settings.whatsapp = { ...settings.whatsapp, number: NUMBER };
  folder = fs.mkdtempSync(path.join(os.tmpdir(), "whatsapp-"));
  const file = path.join(folder, "content.ndjson");
  fs.writeFileSync(file, [...docs.values()].map((d) => JSON.stringify(d)).join("\n"));
  const port = await new Promise<number>((ok) => { const s = net.createServer().listen(0, () => { const { port } = s.address() as net.AddressInfo; s.close(() => ok(port)); }); });
  site = `http://localhost:${port}/`;
  server = spawn("bunx", ["--no-install", "streak-forge", "dev"], { env: { ...process.env, PORT: String(port), SANITY_CONTENT_FILE: file, GTM_ID: "GTM-TEST000" }, detached: true, stdio: ["pipe", "pipe", "pipe"] });
  for (const s of [server.stdout, server.stderr]) s?.on("data", (d) => (log += d));
  await expect.poll(() => fetch(site).then((r) => r.status, () => 0), { timeout: 60_000, message: `The copy did not start: ${log.slice(-500)}` }).toBe(200);
});
test.afterAll(() => {
  try { if (server?.pid) process.kill(-server.pid, "SIGTERM"); } catch { /* already stopped */ }
  if (folder) fs.rmSync(folder, { recursive: true, force: true });
});

const open = async (page: Page, choice = "declined") => {
  await page.route(/wa\.me|googletagmanager|google-analytics/, (route) => route.fulfill({ contentType: "text/html", body: "" }));
  await page.addInitScript((choice) => localStorage.setItem("site-consent", choice), choice);
  await page.goto(site);
};
const float = (page: Page) => page.locator('[data-placement="floating-button"] a');

test("AC-10: a white edge goes all around the floating button on the blue section", async ({ page }) => {
  await open(page);
  await page.locator("#quote").evaluate((e) => window.scrollTo({ top: e.getBoundingClientRect().bottom + scrollY - innerHeight, behavior: "instant" }));
  await expect(float(page)).toBeVisible();
  const box = await float(page).boundingBox();
  if (!box) throw new Error("The button has no size");
  const pad = 8, clip = { x: box.x - pad, y: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad };
  const shot = (await page.screenshot({ scale: "css", clip })).toString("base64");
  const around = await page.evaluate(async ({ shot, radius }) => {
    const picture = new Image();
    picture.src = `data:image/png;base64,${shot}`;
    await picture.decode();
    const pen = Object.assign(document.createElement("canvas"), { width: picture.width, height: picture.height }).getContext("2d")!;
    pen.drawImage(picture, 0, 0);
    const ring = (r: number) => Array.from({ length: 36 }, (_, i) => { const a = (i * Math.PI) / 18, d = pen.getImageData(Math.floor(picture.width / 2 + r * Math.cos(a)), Math.floor(picture.height / 2 + r * Math.sin(a)), 1, 1).data; return Math.min(d[0] ?? 0, d[1] ?? 0, d[2] ?? 0); });
    return { edge: ring(radius + 1.5), inside: ring(radius - 4), outside: ring(radius + 6) };
  }, { shot, radius: box.width / 2 });
  expect(Math.min(...around.edge)).toBeGreaterThan(200);
  expect(Math.max(...around.inside)).toBeLessThan(60);
  // The white form is wider than the space below it, so its corner may also lie behind the button. The rest is the blue section
  expect(around.outside.filter((v) => v < 60).length).toBeGreaterThan(18);
});

for (const width of [320, 390, 768, 1024, 1280, 1440, 1920]) {
  test(`AC-11, AC-12: the floating button never covers "Ask on WhatsApp", and is whole elsewhere, at ${width} px`, async ({ page }) => {
    // It looks at several hundred places, three frames each
    test.setTimeout(60_000);
    await page.setViewportSize({ width, height: width < 768 ? 700 : 900 });
    await open(page);
    await expect(page.locator('[data-placement="popular-products"] a', { hasText: "Ask on WhatsApp" })).toHaveCount(4);
    const seen = await page.evaluate(async () => {
      const button = document.querySelector<HTMLElement>('[data-placement="floating-button"] a')!, section = document.querySelector<HTMLElement>('[data-placement="popular-products"]')!, strip = section.querySelector("ul")!;
      const links = [...section.querySelectorAll<HTMLElement>('a[href*="wa.me"]')], EDGE = 3;
      const top = section.getBoundingClientRect().top + scrollY, end = top + section.offsetHeight, covered: string[] = [], cut: number[] = [], missing: number[] = [];
      let shown = 0, stops = 0;
      const look = async (y: number, x: number) => {
        window.scrollTo({ top: y, behavior: "instant" });
        strip.scrollLeft = x;
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
        stops++;
        const b = button.getBoundingClientRect(), visible = button.checkVisibility({ visibilityProperty: true });
        const rows = strip.getBoundingClientRect(), beside = rows.top < b.bottom + EDGE && rows.bottom > b.top - EDGE;
        if (!visible) { if (rows.top > innerHeight || rows.bottom < innerHeight * 0.6) missing.push(y); return; }
        shown++;
        if (b.left - EDGE < 0 || b.top - EDGE < 0 || b.right + EDGE > document.documentElement.clientWidth || b.bottom + EDGE > innerHeight) cut.push(y);
        if (beside) links.forEach((l) => { const r = l.getBoundingClientRect(); if (r.left < b.right + EDGE && r.right > b.left - EDGE && r.top < b.bottom + EDGE && r.bottom > b.top - EDGE) covered.push(`${y}/${x}: ${l.textContent?.trim()}`); });
      };
      const wide = strip.scrollWidth - strip.clientWidth;
      for (const x of wide > 0 ? [0, wide / 3, wide / 2, wide] : [0]) for (let y = Math.max(0, top - innerHeight); y < end; y += 25) await look(y, x);
      // The rest of the page
      for (let y = 0; y < document.documentElement.scrollHeight - innerHeight; y += 400) await look(y, 0);
      await look(document.documentElement.scrollHeight, 0);
      return { covered, cut, missing, shown, stops };
    });
    expect(seen.stops).toBeGreaterThan(30);
    expect(seen.shown).toBeGreaterThan(10);
    expect(seen.covered).toEqual([]);
    expect(seen.cut).toEqual([]);
    expect(seen.missing).toEqual([]);
  });
}

test("AC-12: the floating button opens the chat", async ({ page }) => {
  await open(page);
  await expect(float(page)).toHaveAttribute("href", CHAT);
  await expect(float(page)).toHaveAccessibleName("WhatsApp");
  await expect(float(page)).toBeInViewport({ ratio: 1 });
  await float(page).click();
  await expect(page).toHaveURL(CHAT);
});

test("AC-12: without a number no WhatsApp button shows", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('a[href*="wa.me"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: /whatsapp/i })).toHaveCount(0);
});

test("AC-16: phone, WhatsApp and quote links each send their one event after consent", async ({ page }) => {
  await open(page, "accepted");
  // The test looks at the data layer, so no link may leave the page
  await page.evaluate(() => window.addEventListener("click", (e) => { if ((e.target as Element).closest('a[href^="tel:"], a[href*="wa.me"]')) e.preventDefault(); }, true));
  const events = () => page.evaluate(() => ((window as unknown as { dataLayer?: Record<string, unknown>[] }).dataLayer ?? []).filter((e) => typeof e.event === "string" && /_click$/.test(e.event)));
  const expected: Record<string, unknown>[] = [];
  const click = async (selector: string, event: Record<string, unknown>) => {
    await page.locator(selector).first().click();
    expected.push({ page: "/", ...event });
    await expect.poll(events).toEqual(expected);
  };
  await click('[data-placement="hero"] a[href="/#quote"]', { event: "quote_click", placement: "hero", button_text: "Get a Quote" });
  await click('[data-placement="top-bar"] a[href^="tel:"]', { event: "phone_click", placement: "top-bar" });
  await click('[data-placement="popular-products"] a[href*="wa.me"]', { event: "whatsapp_click", placement: "popular-products", product: "Universal Beams" });
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await click('[data-placement="floating-button"] a', { event: "whatsapp_click", placement: "floating-button" });
});
