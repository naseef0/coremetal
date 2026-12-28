import { expect, test } from "bun:test";
import { menuItem, phoneLink, quoteFormUrl, type RawSettings, settingsData, tagManagerId, whatsappOf } from "./settings";

const en = (text: string) => ({ en: text });
const to = (label: string, href: string) => ({ label: en(label), href });
const list = to("List", "https://cdn.sanity.io/files/a/b/c.pdf");
const SETTINGS: RawSettings = {
  name: "Test Steel", phone: "+971 6 1234 567", phoneLabel: en("Call:"), footerPhoneLabel: en("Phone:"), email: "a@example.com", emailLabel: en("Email:"),
  postalAddress: en("Box 1"), mainMenu: [{ link: to("News", "/news/"), productList: true }], search: to("Search", "/shop/"), cart: to("Cart", "/cart/"), headerButton: to("Quote", "/#quote"),
  tagline: en("Steel"), columns: [{ title: en("More"), links: [to("News", "/news/")], productList: true }], copyright: en("Test."), legal: [],
  cookies: { text: en("Cookies?"), accept: en("Yes"), decline: en("No"), settings: en("Settings") }, productList: { label: en("List (PDF)"), footerLabel: en("List") },
};

test("a logo or share image with a description but no file counts as empty", () => {
  const empty = { alt: en("Logo"), asset: null }, data = settingsData({ ...SETTINGS, logo: empty, shareImage: empty });
  expect([data.SiteHeader.logo, data.site.shareImage]).toEqual([undefined, undefined]);
});

test("one phone number gives both links", () => {
  expect(phoneLink("Call:", "+971 6 1234 567")).toEqual({ label: "Call: +971 6 1234 567", href: "tel:+97161234567" });
  const data = settingsData(SETTINGS, 2030);
  expect(data.TopBar.phone.label).toBe("Call: +971 6 1234 567");
  expect(data.SiteFooter.phone.label).toBe("Phone: +971 6 1234 567");
  expect(data.SiteFooter.copyright).toBe("© 2030 Test.");
});

test("the WhatsApp number may be empty, but not without a country code", () => {
  expect(whatsappOf(null).number).toBe("");
  expect(whatsappOf({ number: " +971 50 123 4567 " }).number).toBe("+971 50 123 4567");
  expect(() => whatsappOf({ number: "050 123 4567" })).toThrow("country code");
});

test("a submenu without headings is a short list, and one with headings a wide menu", () => {
  const lines = [{ links: [to("A", "/a/"), to("B", "/b/")] }, { links: [to("C", "/c/")] }];
  expect(menuItem({ link: to("M", "/m/") }, "Menu")).toEqual({ label: "M", href: "/m/" });
  expect(menuItem({ link: to("M", "/m/"), groups: [{ lines }] }, "Menu").links?.map((l) => l.label)).toEqual(["A", "B", "C"]);
  const wide = menuItem({ link: to("M", "/m/"), groups: [{ title: en("G"), lines }, { link: to("H", "/h/"), lines }] }, "Menu");
  expect(wide.links).toBeUndefined();
  expect(wide.groups?.map((g) => [g.label, g.href, g.lines.length])).toEqual([["G", undefined, 2], ["H", "/h/", 2]]);
  expect(() => menuItem({ link: to("M", "/m/"), groups: [{ title: en("G"), lines }, { lines }] }, "Menu")).toThrow("the heading of group 2");
});

test("the product list shows in all its places once there is a file", () => {
  const without = settingsData(SETTINGS), file = settingsData({ ...SETTINGS, productList: { ...SETTINGS.productList, file: list.href } });
  expect([without.TopBar.productList, without.SiteHeader.menu[0]?.links, without.SiteFooter.columns[0]?.links.length]).toEqual([undefined, undefined, 1]);
  expect(file.TopBar.productList).toEqual({ label: "List (PDF)", href: list.href, newTab: true });
  expect(file.SiteHeader.menu[0]?.links?.[0]?.label).toBe("List (PDF)");
  expect(file.SiteFooter.columns[0]?.links[1]?.label).toBe("List");
});

test("missing settings and dangerous links stop the build with the place", () => {
  expect(() => settingsData(null)).toThrow("not published");
  expect(() => settingsData({ ...SETTINGS, phone: " " })).toThrow("the phone number is empty");
  expect(() => settingsData({ ...SETTINGS, cookies: null })).toThrow("the cookie settings button");
  expect(() => settingsData({ ...SETTINGS, legal: [to("Bad", "javascript:alert(1)")] })).toThrow("the legal links");
});

test("build settings are optional, but a wrong one stops the build", () => {
  expect([tagManagerId(""), quoteFormUrl("")]).toEqual([undefined, undefined]);
  expect(tagManagerId("GTM-TEST000")).toBe("GTM-TEST000");
  expect(() => tagManagerId("G-123")).toThrow("GTM_ID");
  expect(() => quoteFormUrl("http://example.com/form")).toThrow("https://");
});
