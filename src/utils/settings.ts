// Reads "Site settings" once and gives each part of every page its share.
import { query } from "@/services/sanity";
import type { LinkItem, MenuItem, Picture, WhatsApp } from "@/types";
import { address, content, filled, IMAGE, LINK, type Localized, plain, type RawImage, type RawLink } from "@/utils/content";

const { text, optionalText, link, links, picture } = content("en");

type RawLine = { links?: RawLink[] | null };
type RawGroup = { title?: Localized | null; link?: RawLink; lines?: RawLine[] | null };
export type RawMenuItem = { link?: RawLink; groups?: RawGroup[] | null; button?: RawLink; productList?: boolean | null };
export type RawSettings = {
  name?: string | null;
  logo?: RawImage;
  certificateLine?: Localized | null;
  hours?: Localized | null;
  phone?: string | null;
  phoneLabel?: Localized | null;
  footerPhoneLabel?: Localized | null;
  email?: string | null;
  emailLabel?: Localized | null;
  postalAddress?: Localized | null;
  whatsapp?: { number?: string | null; message?: Localized | null; label?: Localized | null; buttonLabel?: Localized | null } | null;
  social?: RawLink[] | null;
  productList?: { file?: string | null; label?: Localized | null; footerLabel?: Localized | null } | null;
  mainMenu?: RawMenuItem[] | null;
  search?: RawLink;
  cart?: RawLink;
  headerButton?: RawLink;
  tagline?: Localized | null;
  columns?: { title?: Localized | null; links?: RawLink[] | null; productList?: boolean | null }[] | null;
  copyright?: Localized | null;
  legal?: RawLink[] | null;
  cookies?: { text?: Localized | null; accept?: Localized | null; decline?: Localized | null; settings?: Localized | null } | null;
  shareImage?: RawImage;
};

const QUERY = `*[_id == "siteSettings"][0]{
  name, "logo": logo${IMAGE}, certificateLine, hours, phone, phoneLabel, footerPhoneLabel, email, emailLabel, postalAddress, whatsapp,
  "social": social[]${LINK}, "productList": productList{"file": file.asset->url, label, footerLabel},
  "mainMenu": mainMenu[]{"link": link${LINK}, "groups": groups[]{title, "link": link${LINK}, "lines": lines[]{"links": links[]${LINK}}}, "button": button${LINK}, productList},
  "search": search${LINK}, "cart": cart${LINK}, "headerButton": headerButton${LINK},
  tagline, "columns": columns[]{title, "links": links[]${LINK}, productList}, copyright, "legal": legal[]${LINK}, cookies, "shareImage": shareImage${IMAGE}
}`;

export const SHARE_IMAGE = { width: 1200, height: 630 };

/** "Call:" and "+971 6 5013 111" become one link. */
export const phoneLink = (label: string, number: string): LinkItem => ({ label: `${label} ${number}`, href: `tel:${number.replace(/[^\d+]/g, "")}` });

/** Empty hides every WhatsApp button. A number without its country code would open a chat with nobody. */
export const whatsappOf = (raw: RawSettings["whatsapp"]): WhatsApp => {
  const number = raw?.number?.trim() ?? "";
  if (number && !/^\+[1-9][\d ]{7,}$/.test(number)) throw new Error(`Site settings: the WhatsApp number "${number}" must start with + and the country code`);
  return { number, message: optionalText(raw?.message), label: optionalText(raw?.label), buttonLabel: optionalText(raw?.buttonLabel) };
};

/** Groups with a heading make the wide menu, and one without a heading a short list. */
export const menuItem = (raw: RawMenuItem, where: string, productList?: LinkItem): MenuItem => {
  const main = link(raw.link, where), at = `${where}, "${main.label}"`, groups = raw.groups ?? [];
  const linesOf = (group: RawGroup) => (group.lines ?? []).map((line) => links(line.links, at));
  const isWide = groups.some((group) => group.link || optionalText(group.title));
  const file = raw.productList && productList ? [productList] : [];
  const flat = isWide ? [] : [...groups.flatMap(linesOf).flat(), ...file];
  return {
    ...main,
    ...(isWide
      ? { groups: groups.map((group, i) => ({ ...(group.link ? link(group.link, at) : { label: text(group.title, `${at}: the heading of group ${i + 1}`) }), lines: [...linesOf(group), ...(i === groups.length - 1 && file.length ? [file] : [])] })) }
      : {}),
    ...(flat.length ? { links: flat } : {}),
    ...(raw.button ? { button: link(raw.button, at) } : {}),
  };
};

/** What the sections of a page need from the settings. */
export type Site = { name: string; phone: string; whatsapp: WhatsApp; shareImage?: Picture };

export const settingsData = (raw: RawSettings | null, year = new Date().getFullYear()) => {
  if (!raw) throw new Error("Site settings are not published");
  const at = "Site settings", name = plain(raw.name, `${at}: the company name`), number = plain(raw.phone, `${at}: the phone number`), email = plain(raw.email, `${at}: the email address`);
  const whatsapp = whatsappOf(raw.whatsapp), quote = link(raw.headerButton, `${at}: the header button`), phone = phoneLink(text(raw.phoneLabel, `${at}: the text before the phone number`), number);
  const pdf = (label: Localized | null | undefined): LinkItem | undefined => {
    const file = raw.productList?.file;
    return file ? { label: text(label, `${at}: the text of the product list`), href: address(file, `${at}: the product list`), newTab: true } : undefined;
  };
  const productList = pdf(raw.productList?.label), footerList = pdf(raw.productList?.footerLabel);
  const site: Site = { name, phone: number, whatsapp, shareImage: raw.shareImage ? picture(raw.shareImage, SHARE_IMAGE, `${at}: the share image`) : undefined };
  return {
    site,
    TopBar: { certificate: optionalText(raw.certificateLine), hours: optionalText(raw.hours), productList, phone, whatsapp },
    SiteHeader: {
      name,
      logo: raw.logo ? picture(raw.logo, { width: 352, height: 72, whole: true }, `${at}: the logo`) : undefined,
      menu: filled(raw.mainMenu, `${at}: the main menu`).map((item, i) => menuItem(item, `${at}: menu item ${i + 1}`, productList)),
      search: link(raw.search, `${at}: the search icon`),
      cart: link(raw.cart, `${at}: the enquiry cart`),
      quote,
      phone,
      whatsapp,
    },
    SiteFooter: {
      name,
      tagline: text(raw.tagline, `${at}: the footer text`),
      address: text(raw.postalAddress, `${at}: the postal address`),
      phone: phoneLink(text(raw.footerPhoneLabel, `${at}: the footer text before the phone number`), number),
      email: { label: `${text(raw.emailLabel, `${at}: the text before the email address`)} ${email}`, href: `mailto:${email}` },
      social: links(raw.social, `${at}: social links`).map((item) => ({ ...item, newTab: true })),
      columns: filled(raw.columns, `${at}: the footer columns`).map((column, i) => ({
        heading: text(column.title, `${at}: the heading of footer column ${i + 1}`),
        links: [...links(column.links, `${at}: footer column ${i + 1}`), ...(column.productList && footerList ? [footerList] : [])],
      })),
      copyright: `© ${year} ${text(raw.copyright, `${at}: the copyright line`)}`,
      legal: links(raw.legal, `${at}: the legal links`),
      cookieSettings: text(raw.cookies?.settings, `${at}: the cookie settings button`),
    },
    CookieChoice: {
      text: text(raw.cookies?.text, `${at}: the cookie text`),
      accept: text(raw.cookies?.accept, `${at}: the button that accepts cookies`),
      decline: text(raw.cookies?.decline, `${at}: the button that declines cookies`),
    },
    WhatsAppFloat: { whatsapp },
  };
};

export const loadSettings = async () => settingsData(await query<RawSettings | null>(QUERY));

/** A build setting. Empty: nothing loads. */
export const tagManagerId = (value = process.env.GTM_ID?.trim()) => {
  if (value && !/^GTM-[A-Z0-9]+$/.test(value)) throw new Error("GTM_ID must be a Google Tag Manager ID, which starts with GTM-");
  return value || undefined;
};

/** A build setting that everyone can read in the page, so never one with a secret in it. Empty: the form shows its failure message. */
export const quoteFormUrl = (value = process.env.QUOTE_FORM_URL?.trim()) => {
  if (value && !/^(https:\/\/|http:\/\/localhost[:/])/.test(value)) throw new Error("QUOTE_FORM_URL must start with https://");
  return value || undefined;
};
