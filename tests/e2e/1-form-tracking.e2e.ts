import { expect, test, type Page, type Request } from "@playwright/test";

const TARGET = "https://forms.example.test/quote";
const TYPED = { "Full Name *": "Zaynab Typedname", "Company Name *": "Typedcompany LLC", "Mobile / WhatsApp Number *": "+971 50 987 6543", "Products Needed": "Typedproduct HEA 200", "Quantity (pieces / metres / tonnes)": "77 typedtonnes" };
const PDF = { name: "boq.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 test") };
const FILE_ERROR = "Please choose a PDF, Word, JPG or PNG file of up to 10 MB.";
const FAILED = "Your request was not sent. Please try again or call us.";
const THANKS = "Thanks, we've got your message. Our team will reply.";

const openForm = async (page: Page, answer: number | "abort" | "no address") => {
  const sent: Request[] = [];
  await page.route("**/forms.example.test/**", (route) => {
    sent.push(route.request());
    return answer === "abort" ? route.abort() : route.fulfill({ status: Number(answer), headers: { "access-control-allow-origin": "*" }, json: {} });
  });
  await page.addInitScript(() => { if (!localStorage.getItem("site-consent")) localStorage.setItem("site-consent", "declined"); });
  await page.goto("/");
  // The address is a build setting. The checks run without it, so the test gives one.
  if (answer !== "no address") await page.locator("#quote-form").evaluate((form, url) => form.setAttribute("action", url), TARGET);
  return sent;
};
const fill = async (page: Page) => {
  for (const [label, value] of Object.entries(TYPED)) await page.getByLabel(label, { exact: true }).fill(value);
  await page.getByLabel("Emirate *").selectOption("Dubai");
};
const send = (page: Page) => page.getByRole("button", { name: "Request a Quote" }).click();

test("AC-11: empty required fields show the error, and the first wrong one has the focus", async ({ page }) => {
  const sent = await openForm(page, 200), required = ["Full Name *", "Company Name *", "Mobile / WhatsApp Number *", "Emirate *"];
  await send(page);
  await expect(page.getByLabel("Full Name *")).toBeFocused();
  for (const label of required) await expect(page.getByLabel(label)).toHaveAccessibleDescription(/Please fill in this field\./);
  await expect(page.locator("#quote-form p:visible", { hasText: "Please fill in this field." })).toHaveCount(4);
  await fill(page);
  await expect(page.locator("#quote-form p:visible", { hasText: "Please fill in this field." })).toHaveCount(0);
  for (const label of required.slice(0, 3)) {
    await page.getByLabel(label).fill("   ");
    await send(page);
    await expect(page.getByLabel(label)).toBeFocused();
    await expect(page.locator("#quote-form p:visible", { hasText: "Please fill in this field." })).toHaveCount(1);
    await page.getByLabel(label).fill("Filled");
  }
  await page.getByLabel("Emirate *").selectOption("");
  await send(page);
  await expect(page.getByLabel("Emirate *")).toBeFocused();
  expect(sent).toHaveLength(0);
});

test("AC-12: a wrong or too large file shows the error and cannot be sent", async ({ page }) => {
  const sent = await openForm(page, 200), file = page.getByLabel("Upload BOQ / Drawing (optional)"), error = page.getByText(FILE_ERROR);
  await fill(page);
  await expect(error).toBeHidden();
  await file.setInputFiles({ name: "run.exe", mimeType: "application/octet-stream", buffer: Buffer.from("x") });
  await expect(error).toBeVisible();
  await send(page);
  await expect(file).toBeFocused();
  await file.setInputFiles({ ...PDF, buffer: Buffer.alloc(10 * 1024 * 1024) });
  await expect(error).toBeHidden();
  await file.setInputFiles({ ...PDF, buffer: Buffer.alloc(10 * 1024 * 1024 + 1) });
  await expect(error).toBeVisible();
  await send(page);
  await expect(file).toBeFocused();
  expect(sent).toHaveLength(0);
});

test("AC-13: a correct form sends every field and the file, thanks and empties", async ({ page }) => {
  const sent = await openForm(page, 200);
  await fill(page);
  await page.getByLabel("Upload BOQ / Drawing (optional)").setInputFiles(PDF);
  await send(page);
  await expect(page.getByRole("status").filter({ hasText: THANKS })).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(sent[0]?.method()).toBe("POST");
  const body = sent[0]?.postDataBuffer()?.toString() ?? "";
  for (const [name, value] of [["name", TYPED["Full Name *"]], ["company", TYPED["Company Name *"]], ["phone", TYPED["Mobile / WhatsApp Number *"]], ["emirate", "Dubai"], ["products", TYPED["Products Needed"]], ["quantity", TYPED["Quantity (pieces / metres / tonnes)"]]]) expect(body).toContain(`name="${name}"\r\n\r\n${value}\r\n`);
  expect(body).toContain('name="file"; filename="boq.pdf"');
  for (const label of [...Object.keys(TYPED), "Emirate *", "Upload BOQ / Drawing (optional)"]) await expect(page.getByLabel(label, { exact: true })).toHaveValue("");
  await expect(page.getByText(FAILED)).toBeHidden();
});

for (const answer of [500, "abort", "no address"] as const) {
  test(`AC-14: failure (${answer}) shows the message and keeps the text`, async ({ page }) => {
    const sent = await openForm(page, answer);
    await fill(page);
    await send(page);
    await expect(page.getByRole("alert").filter({ hasText: FAILED })).toBeVisible();
    await expect(page.getByText(THANKS)).toBeHidden();
    for (const [label, value] of Object.entries(TYPED)) await expect(page.getByLabel(label, { exact: true })).toHaveValue(value);
    await expect(page.getByLabel("Emirate *")).toHaveValue("Dubai");
    expect(sent).toHaveLength(answer === "no address" ? 0 : 1);
  });
}

type Sent = Record<string, unknown>;
const events = (page: Page) => page.evaluate(() => ((window as unknown as { dataLayer?: Record<string, unknown>[] }).dataLayer ?? []).filter((e) => e.event !== "gtm.js")) as Promise<Sent[]>;

/** Answers Tag Manager here, and lets no phone link leave the page. */
const openTracked = async (page: Page) => {
  const requests: string[] = [];
  await page.route(/googletagmanager|google-analytics/, (route) => {
    requests.push(route.request().url());
    return route.fulfill({ contentType: "text/javascript", body: "" });
  });
  await page.addInitScript(() => window.addEventListener("click", (e) => { if ((e.target as Element).closest?.('a[href^="tel:"]')) e.preventDefault(); }, true));
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Accept" })).toBeVisible();
  return requests;
};
const GTM = "https://www.googletagmanager.com/gtm.js?id=GTM-TEST000";

for (const declines of [false, true]) {
  test(`AC-18: nothing loads ${declines ? "after Decline" : "without a choice"}`, async ({ page, context }) => {
    await page.clock.install();
    const requests = await openTracked(page);
    if (declines) {
      await page.getByRole("button", { name: "Decline" }).click();
      await expect(page.locator("#cookie-banner")).toBeHidden();
      await page.reload();
      await expect(page.locator("#cookie-banner")).toBeHidden();
    }
    await page.locator('[data-placement="top-bar"] a[href^="tel:"]').click();
    await page.evaluate(() => window.scrollTo(0, 2000));
    await page.clock.runFor(10_000);
    expect(requests).toEqual([]);
    expect(await events(page)).toEqual([]);
    expect((await context.cookies()).filter((c) => /^_g/.test(c.name))).toEqual([]);
  });
}

test("AC-19: after Accept Tag Manager loads once, and Cookie settings opens the choice again", async ({ page }) => {
  await page.clock.install();
  const requests = await openTracked(page);
  await page.getByRole("button", { name: "Accept" }).click();
  await expect.poll(() => requests).toEqual([GTM]);
  await expect(page.locator("#cookie-banner")).toBeHidden();
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await expect(page.locator("#cookie-banner")).toBeVisible();
  await page.getByRole("button", { name: "Accept" }).click();
  await page.evaluate(() => window.scrollTo(0, 2000));
  await page.clock.runFor(10_000);
  expect(requests).toEqual([GTM]);
  await page.reload();
  await page.clock.runFor(10_000);
  await expect.poll(() => requests).toEqual([GTM, GTM]);
  await expect(page.locator("#cookie-banner")).toBeHidden();
  await page.getByRole("button", { name: "Cookie settings" }).click();
  await page.getByRole("button", { name: "Decline" }).click();
  await expect(page.locator("#cookie-banner")).toBeHidden();
  await page.clock.runFor(10_000);
  expect(requests).toHaveLength(2);
});

const phoneMenu = async (page: Page) => {
  const button = page.getByRole("button", { name: "Menu", exact: true });
  if (!(await button.isVisible())) return false;
  await button.click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  return true;
};

test("AC-20: each phone number sends exactly one phone_click", async ({ page }) => {
  await openTracked(page);
  await page.getByRole("button", { name: "Accept" }).click();
  const expected: Sent[] = [];
  for (const placement of ["top-bar", "quote", "footer"]) {
    await page.locator(`[data-placement="${placement}"] a[href="tel:+97165013111"]`).click();
    expected.push({ event: "phone_click", page: "/", placement });
    expect(await events(page)).toEqual(expected);
  }
  if (await phoneMenu(page)) {
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Call: +971 6 5013 111" }).click();
    expect(await events(page)).toEqual([...expected, { event: "phone_click", page: "/", placement: "phone-menu" }]);
  }
});

test("AC-22: each Get a Quote button sends exactly one quote_click", async ({ page }) => {
  await openTracked(page);
  await page.getByRole("button", { name: "Accept" }).click();
  const expected: Sent[] = [];
  for (const placement of ["header", "hero", "stockyards"]) {
    const link = page.locator(`[data-placement="${placement}"] a[href="/#quote"]:visible`);
    if (placement === "header" && !(await link.count())) continue;
    await link.first().click();
    expected.push({ event: "quote_click", page: "/", placement, button_text: "Get a Quote" });
    expect(await events(page)).toEqual(expected);
  }
  if (await phoneMenu(page)) {
    await page.getByRole("dialog", { name: "Menu" }).getByRole("link", { name: "Get a Quote" }).click();
    expect(await events(page)).toEqual([...expected, { event: "quote_click", page: "/", placement: "phone-menu", button_text: "Get a Quote" }]);
  }
});

test("AC-23: events hold nothing typed, and the form sends none", async ({ page }) => {
  await openTracked(page);
  await page.getByRole("button", { name: "Accept" }).click();
  let status = 500;
  await page.route("**/forms.example.test/**", (route) => route.fulfill({ status, headers: { "access-control-allow-origin": "*" }, json: {} }));
  await page.locator("#quote-form").evaluate((form, url) => form.setAttribute("action", url), TARGET);
  await send(page);
  await fill(page);
  await send(page);
  await expect(page.getByText(FAILED)).toBeVisible();
  expect(await events(page)).toEqual([]);
  await page.locator('[data-placement="hero"] a[href="/#quote"]').click();
  await page.locator('[data-placement="quote"] a[href^="tel:"]').click();
  status = 200;
  await send(page);
  await expect(page.getByText(THANKS)).toBeVisible();
  const layer = await page.evaluate(() => JSON.stringify((window as unknown as { dataLayer: unknown }).dataLayer));
  for (const value of [...Object.values(TYPED), "Dubai"]) expect(layer).not.toContain(value);
  expect((await events(page)).map((e) => e.event)).toEqual(["quote_click", "phone_click"]);
});
