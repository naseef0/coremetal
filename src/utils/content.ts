// Turns Sanity's fields into the small shapes that widgets use. What an editor filled in wrongly stops the build with a clear message.
import { imageFile } from "@/services/sanity";
import type { LinkItem, Picture } from "@/types";
import { standIn } from "@/utils/stand-ins";

/** Use these in every query: `button${LINK}`, `"picture": picture${IMAGE}`. localFile exists only in the import file, before Sanity has the picture. */
export const LINK = `{label, "path": page->path, href}`;
export const IMAGE = `{alt, "asset": asset._ref, crop, hotspot, "localFile": _sanityAsset}`;

export type Localized = Record<string, string | undefined>;
export type RawLink = { label?: Localized | null; path?: string | null; href?: string | null } | null | undefined;
export type RawImage =
  | {
      alt?: Localized | null;
      asset?: string | null;
      crop?: { top: number; bottom: number; left: number; right: number } | null;
      hotspot?: { x: number; y: number } | null;
      localFile?: string | null;
    }
  | null
  | undefined;

export const plain = (value: string | null | undefined, where: string) => {
  const found = value?.trim();
  if (!found) throw new Error(`${where} is empty`);
  return found;
};

/** Every address in the page passes here, so none can start with "javascript:". */
export const address = (value: string | null | undefined, where: string) => {
  const found = value?.trim() ?? "";
  if (!/^(https?:\/\/|\/(?!\/)|#.|mailto:|tel:)/i.test(found)) throw new Error(`${where} has no usable address: "${found}"`);
  return found;
};

/** A list that must have at least one item. */
export const filled = <T>(list: T[] | null | undefined, where: string): T[] => {
  if (!list?.length) throw new Error(`${where} is empty`);
  return list;
};

/** What a reference points to. It is missing if an editor took the document offline. */
export const referred = <T>(document: T | null | undefined, where: string): T => {
  if (!document) throw new Error(`${where} refers to a document that is not published`);
  return document;
};

type Size = { width: number; height: number; /** Keep the whole picture instead of cutting it to this size */ whole?: boolean };

const pictureOf = (raw: RawImage, alt: string, { width, height, whole }: Size, where: string): Picture => {
  if (raw?.localFile) {
    const [, src] = /^image@file:\/\/\.(\/assets\/[\w./-]+)$/.exec(raw.localFile) ?? [];
    if (!src) throw new Error(`${where}: "${raw.localFile}" is not a file in public/assets`);
    const photo = standIn(src);
    return { src: photo?.src ?? src, alt: alt || (photo?.alt ?? ""), width, height };
  }
  const file = imageFile(raw?.asset);
  if (!file) throw new Error(`${where} has no picture`);
  const url = new URL(file.url), { left = 0, right = 0, top = 0, bottom = 0 } = raw?.crop ?? {};
  const used = { width: Math.round(file.width * (1 - left - right)), height: Math.round(file.height * (1 - top - bottom)) };
  if (raw?.crop) url.searchParams.set("rect", [Math.round(file.width * left), Math.round(file.height * top), used.width, used.height].join());
  url.searchParams.set("w", String(width));
  url.searchParams.set("auto", "format");
  if (whole) return { src: url.href, alt, width, height: Math.round((width * used.height) / used.width) };
  url.searchParams.set("h", String(height));
  url.searchParams.set("fit", "crop");
  if (raw?.hotspot) {
    // The point the editor chose, measured inside the part that is left after the crop
    const inside = (point: number, start: number, end: number) => Math.min(1, Math.max(0, (point - start) / (1 - start - end))).toFixed(3);
    url.searchParams.set("crop", "focalpoint");
    url.searchParams.set("fp-x", inside(raw.hotspot.x, left, right));
    url.searchParams.set("fp-y", inside(raw.hotspot.y, top, bottom));
  }
  return { src: url.href, alt, width, height };
};

/** Reads the texts, links and pictures of one language: `const { text, link, picture } = content("en")`. first: the site's default language. */
export const content = (lang: string, first = lang) => {
  const optionalText = (value: Localized | null | undefined) => value?.[lang]?.trim() ?? "";
  /** A missing translation stops the build instead of leaving a hole or showing the wrong language. */
  const text = (value: Localized | null | undefined, where: string) => {
    const found = optionalText(value);
    if (!found) throw new Error(`${where} has no text in "${lang}"`);
    return found;
  };
  /** The address of a page in this language: /about becomes /ar/about. */
  const pagePath = (path: string) => (lang === first ? path : `/${lang}${path === "/" ? "" : path}`);
  const link = (raw: RawLink, where: string): LinkItem => {
    const label = text(raw?.label, `${where}: the link`);
    return { label, href: address(raw?.path ? pagePath(raw.path) : raw?.href, `${where}: the link "${label}"`) };
  };
  const picture = (raw: RawImage, size: Size, where: string) => pictureOf(raw, optionalText(raw?.alt), size, where);
  return {
    optionalText,
    text,
    pagePath,
    link,
    optionalLink: (raw: RawLink, where: string) => (raw ? link(raw, where) : undefined),
    links: (raw: RawLink[] | null | undefined, where: string) => (raw ?? []).map((item) => link(item, where)),
    picture,
    /** Sanity keeps the description after an editor removes the file, so only the file tells whether there is a picture. */
    optionalPicture: (raw: RawImage, size: Size, where: string) => (raw?.asset || raw?.localFile ? picture(raw, size, where) : undefined),
  };
};
