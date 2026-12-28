import { blocks } from "./blocks";
import { page } from "./documents/page";
import { imageWithAlt } from "./objects/imageWithAlt";
import { link } from "./objects/link";
import { localeString, localeText } from "./objects/locale";
import { seo } from "./objects/seo";
import { siteSettings } from "./singletons/siteSettings";

export const schemaTypes = [
  // Objects: small parts that every page and block shares
  localeString, localeText, imageWithAlt, link, seo,
  // Blocks: the sections of a page
  ...blocks,
  // Documents
  page, siteSettings,
];
