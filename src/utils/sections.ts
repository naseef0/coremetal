// Reads one page and turns each of its sections into the data of the widget with the same name.
import { REASON_ICONS, SITE_URL } from "@/constants";
import { query } from "@/services/sanity";
import type { ProfileShape, TubeShape } from "@/types";
import { address, content, filled, IMAGE, LINK, type Localized, plain, type RawImage, type RawLink, referred } from "@/utils/content";
import { phoneLink, quoteFormUrl, SHARE_IMAGE, type Site } from "@/utils/settings";

const { text, optionalText, link, optionalLink, links, picture, optionalPicture } = content("en");

type Text = Localized | null | undefined;
type Tile = { name?: Text; description?: Text; path?: string | null; picture?: RawImage };
type RawProduct = Tile & { sizes?: Text[] | null; grades?: Text };
type RawCertificate = { name?: Text; detail?: Text; expiryDate?: string | null; pdf?: string | null; logo?: RawImage };
type RawArticle = { title?: Text; category?: Text; date?: string | null; path?: string | null; picture?: RawImage };
/** The fields of all blocks together. Each mapping reads those of its own block. */
type RawSection = {
  _type: string;
  eyebrow?: Text; heading?: Text; text?: Text; buttons?: RawLink[] | null; button?: RawLink; viewAll?: RawLink; linkLabel?: Text;
  picture?: RawImage; phonePicture?: RawImage; pictures?: RawImage[] | null;
  figures?: { value?: string | null; label?: Text }[] | null;
  logos?: ({ name?: string | null; logo?: RawImage } | null)[] | null;
  categories?: (Tile | null)[] | null; industries?: (Tile | null)[] | null;
  tabs?: { name?: Text; products?: (RawProduct | null)[] | null }[] | null;
  addLabel?: Text; addedMessage?: Text; whatsappLabel?: Text;
  points?: Text[] | null; tagsLabel?: Text; tags?: (Localized & { _key?: string })[] | null; media?: string | null; pictureSide?: string | null;
  reasons?: { icon?: string | null; title?: Text; text?: Text }[] | null;
  certificates?: (RawCertificate | null)[] | null; expiryLabel?: Text;
  questions?: ({ question?: Text; answer?: Text } | null)[] | null;
  callText?: Text; callLabel?: Text; labels?: Record<string, Text> | null; emirates?: Text[] | null; sendLabel?: Text; messages?: Record<string, Text> | null;
  paragraphs?: Text[] | null;
};
export type RawPage = {
  path: string;
  seo?: { title?: Text; description?: Text; image?: RawImage; hidden?: boolean | null } | null;
  sections?: RawSection[] | null;
  articles?: RawArticle[] | null;
};

const TILE = `{name, description, path, "picture": picture${IMAGE}}`;
const QUERY = `*[_type == "page" && path == $path][0]{
  path, "seo": seo{title, description, "image": image${IMAGE}, hidden},
  "sections": sections[]{
    _type, eyebrow, heading, text, linkLabel, whatsappLabel, figures, points, tagsLabel, tags, media, pictureSide, reasons, addLabel, addedMessage, expiryLabel,
    callText, callLabel, labels, emirates, sendLabel, messages, paragraphs,
    "buttons": buttons[]${LINK}, "button": button${LINK}, "viewAll": viewAll${LINK},
    "picture": picture${IMAGE}, "phonePicture": phonePicture${IMAGE}, "pictures": pictures[]${IMAGE},
    "logos": logos[]->{name, "logo": logo${IMAGE}},
    "categories": categories[]->${TILE},
    "industries": industries[]->${TILE},
    "tabs": tabs[]{name, "products": products[]->{name, path, sizes, grades, "picture": picture${IMAGE}}},
    "certificates": certificates[]->{name, detail, expiryDate, "pdf": pdf.asset->url, "logo": logo${IMAGE}},
    "questions": questions[]->{question, answer}
  },
  "articles": *[_type == "article"] | order(date desc)[0...3]{title, category, date, path, "picture": picture${IMAGE}}
}`;

/** The content model has no field for drawings, so new products and tags have none. By product address, and by the tag's _key. */
const PROFILES: Partial<Record<string, ProfileShape>> = {
  "/product/universal-beams/": "i-beam",
  "/product/h-beam-hea-and-heb/": "h-beam",
  "/product/i-beams/": "i-beam",
  "/product/parallel-flange-channel/": "channel",
};
const TUBES: Partial<Record<string, TubeShape>> = { conical: "conical", half: "half", elliptical: "elliptical", oval: "oval", hexagonal: "hexagonal" };

const DATE = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
/** 2026-01-31 becomes 31 January 2026. */
export const readableDate = (value: string, where: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`${where} has a wrong date: "${value}"`);
  return DATE.format(date);
};

const TILE_SIZE = { width: 1000, height: 750 };
const tiles = (list: (Tile | null)[] | null | undefined, linkLabel: Text, where: string) =>
  filled(list, where).map((item, i) => {
    const tile = referred(item, `${where}, item ${i + 1},`), title = text(tile.name, `${where}, item ${i + 1}: the name`), at = `${where}, "${title}"`;
    return {
      title,
      text: text(tile.description, `${at}: the description`),
      link: { label: text(linkLabel, `${where}: the text of the links`), href: address(tile.path, at) },
      picture: picture(tile.picture, TILE_SIZE, at),
    };
  });

/** An icon that only the Studio knows would leave an empty space. */
const reasonIcon = (value: string | null | undefined, where: string) => {
  const found = REASON_ICONS.find((name) => name === value);
  if (!found) throw new Error(`${where} has an unknown icon: "${value ?? ""}"`);
  return found;
};

const heading = (s: RawSection, at: string) => text(s.heading, `${at}: the heading`);

const MAPPINGS = {
  hero: (s: RawSection, at: string) => ({
    eyebrow: optionalText(s.eyebrow),
    heading: heading(s, at),
    text: optionalText(s.text),
    buttons: links(s.buttons, at),
    picture: picture(s.picture, { width: 2000, height: 1100 }, at),
    phonePicture: optionalPicture(s.phonePicture, { width: 900, height: 1200 }, `${at}: for phones`),
  }),
  figures: (s: RawSection, at: string) => ({
    figures: (s.figures ?? []).map((f, i) => ({ value: plain(f.value, `${at}: figure ${i + 1}`), label: text(f.label, `${at}: the label of figure ${i + 1}`) })),
  }),
  logoStrip: (s: RawSection, at: string) => ({
    heading: heading(s, at),
    logos: (s.logos ?? []).map((item, i) => {
      const { name, logo } = referred(item, `${at}, logo ${i + 1},`), client = plain(name, `${at}: the company name of logo ${i + 1}`);
      return { name: client, logo: picture(logo, { width: 320, height: 160, whole: true }, `${at}, "${client}"`) };
    }),
  }),
  categoryList: (s: RawSection, at: string) => ({
    heading: heading(s, at),
    text: optionalText(s.text),
    categories: tiles(s.categories, s.linkLabel, at),
    button: optionalLink(s.button, at),
  }),
  productTabs: (s: RawSection, at: string, site: Site) => ({
    heading: heading(s, at),
    text: optionalText(s.text),
    viewAll: optionalLink(s.viewAll, at),
    tabs: (s.tabs ?? []).map((tab, i) => {
      const name = text(tab.name, `${at}: the name of tab ${i + 1}`);
      return {
        name,
        products: (tab.products ?? []).map((item, n) => {
          const product = referred(item, `${at}, "${name}", product ${n + 1},`), label = text(product.name, `${at}, "${name}": the name of product ${n + 1}`), href = address(product.path, `${at}, "${label}"`);
          return {
            label,
            href,
            sizes: (product.sizes ?? []).map((size) => text(size, `${at}, "${label}": a size`)),
            grades: optionalText(product.grades),
            shape: PROFILES[href],
            picture: picture(product.picture, { width: 800, height: 600 }, `${at}, "${label}"`),
          };
        }),
      };
    }),
    addLabel: text(s.addLabel, `${at}: the button on each product`),
    addedMessage: text(s.addedMessage, `${at}: the message after adding`),
    whatsapp: site.whatsapp,
    whatsappLabel: optionalText(s.whatsappLabel),
  }),
  textWithPicture: (s: RawSection, at: string, site: Site) => {
    const isMap = s.media === "map";
    return {
      eyebrow: optionalText(s.eyebrow),
      heading: heading(s, at),
      text: optionalText(s.text),
      points: (s.points ?? []).map((point) => text(point, `${at}: a point`)),
      tagsLabel: optionalText(s.tagsLabel),
      tags: (s.tags ?? []).map((tag) => ({ text: text(tag, `${at}: a tag`), shape: TUBES[tag._key ?? ""] })),
      buttons: links(s.buttons, at),
      whatsapp: site.whatsapp,
      whatsappLabel: optionalText(s.whatsappLabel),
      picture: isMap ? undefined : picture(s.picture, { width: 1200, height: 900 }, at),
      // The approved design has one look with the picture on the left, and one with it on the right.
      look: isMap ? ("map" as const) : s.pictureSide === "left" ? ("areas" as const) : ("shapes" as const),
    };
  },
  reasons: (s: RawSection, at: string) => ({
    heading: heading(s, at),
    text: optionalText(s.text),
    reasons: filled(s.reasons, at).map((r, i) => ({ icon: reasonIcon(r.icon, `${at}: point ${i + 1}`), title: text(r.title, `${at}: the heading of point ${i + 1}`), text: text(r.text, `${at}: the text of point ${i + 1}`) })),
    pictures: (s.pictures ?? []).flatMap((p, i) => optionalPicture(p, { width: 900, height: 600 }, `${at}, picture ${i + 1},`) ?? []),
    button: optionalLink(s.button, at),
  }),
  certificateList: (s: RawSection, at: string) => ({
    heading: heading(s, at),
    text: optionalText(s.text),
    certificates: (s.certificates ?? []).map((item, i) => {
      const c = referred(item, `${at}, certificate ${i + 1},`), name = text(c.name, `${at}: the name of certificate ${i + 1}`), where = `${at}, "${name}"`;
      return {
        name,
        detail: optionalText(c.detail),
        valid: c.expiryDate ? `${text(s.expiryLabel, `${at}: the text before the expiry date`)} ${readableDate(c.expiryDate, where)}` : undefined,
        link: c.pdf ? { label: text(s.linkLabel, `${at}: the text of the links`), href: address(c.pdf, where), newTab: true } : undefined,
        logo: optionalPicture(c.logo, { width: 256, height: 160, whole: true }, where),
      };
    }),
    button: optionalLink(s.button, at),
  }),
  industryList: (s: RawSection, at: string) => ({
    heading: heading(s, at),
    text: optionalText(s.text),
    viewAll: optionalLink(s.viewAll, at),
    industries: tiles(s.industries, s.linkLabel, at),
  }),
  articleList: (s: RawSection, at: string, _site: Site, articles: RawArticle[]) => ({
    heading: heading(s, at),
    viewAll: optionalLink(s.viewAll, at),
    linkLabel: text(s.linkLabel, `${at}: the text of the links`),
    articles: articles.map((a, i) => {
      const title = text(a.title, `Article ${i + 1}: the title`), where = `The article "${title}"`, isoDate = plain(a.date, `${where}: the date`);
      return {
        title,
        category: optionalText(a.category),
        date: readableDate(isoDate, where),
        isoDate,
        href: address(a.path, where),
        picture: optionalPicture(a.picture, { width: 900, height: 600 }, where),
      };
    }),
  }),
  faqList: (s: RawSection, at: string) => ({
    heading: heading(s, at),
    viewAll: optionalLink(s.viewAll, at),
    faqs: (s.questions ?? []).map((item, i) => {
      const q = referred(item, `${at}, question ${i + 1},`);
      return { question: text(q.question, `${at}: question ${i + 1}`), answer: text(q.answer, `${at}: answer ${i + 1}`) };
    }),
  }),
  quoteForm: (s: RawSection, at: string, site: Site) => {
    const some = <K extends string>(fields: Record<string, Text> | null | undefined, names: readonly K[], what: string) =>
      Object.fromEntries(names.map((name) => [name, text(fields?.[name], `${at}: the ${what} "${name}"`)])) as Record<K, string>;
    const { href, label } = phoneLink(text(s.callLabel, `${at}: the word before the phone number`), site.phone);
    return {
      heading: heading(s, at),
      text: optionalText(s.text),
      callText: optionalText(s.callText),
      phone: { href, label: `${label}.` },
      whatsapp: site.whatsapp,
      action: quoteFormUrl(),
      labels: some(s.labels, ["name", "company", "phone", "emirate", "products", "quantity", "file"], "field"),
      emirates: filled(s.emirates, `${at}: the emirates`).map((e) => text(e, `${at}: an emirate`)),
      button: text(s.sendLabel, `${at}: the button`),
      messages: some(s.messages, ["thanks", "required", "file", "failed"], "message"),
    };
  },
  textBlock: (s: RawSection, at: string) => ({
    heading: heading(s, at),
    paragraphs: filled(s.paragraphs, at).map((p, i) => text(p, `${at}: paragraph ${i + 1}`)),
  }),
};
type Mappings = typeof MAPPINGS;
type Block = keyof Mappings;

/** The head of a page, and its sections by the name of their block. */
export const pageData = (raw: RawPage | null, path: string, site: Site) => {
  if (!raw) throw new Error(`The page ${path} is not published`);
  const at = `The page ${path}`, title = text(raw.seo?.title, `${at}: the search title`), share = optionalPicture(raw.seo?.image, SHARE_IMAGE, `${at}: the share image`) ?? site.shareImage;
  /** Every section of one kind, in the editor's order. */
  const all = <T extends Block>(type: T) =>
    (raw.sections ?? []).filter((s) => s._type === type).map((s, i) => MAPPINGS[type](s, `${at}, section ${type}${i ? ` ${i + 1}` : ""}`, site, raw.articles ?? []) as ReturnType<Mappings[T]>);
  /** This site's pages have a fixed set of sections, so one that is gone or there twice is a mistake. */
  const only = <T extends Block>(type: T) => {
    const [found, ...others] = all(type);
    if (!found || others.length) throw new Error(`${at} must have the section ${type} exactly once`);
    return found;
  };
  return {
    head: {
      title,
      description: text(raw.seo?.description, `${at}: the search description`),
      siteName: site.name,
      canonicalUrl: `${SITE_URL}${path}`,
      // A picture from the site's own folder needs its full address here
      shareImage: share ? new URL(share.src, SITE_URL).href : undefined,
      noindex: Boolean(raw.seo?.hidden),
    },
    all,
    only,
  };
};

export const loadPage = async (path: string, site: Site) => pageData(await query<RawPage | null>(QUERY, { path }), path, site);
