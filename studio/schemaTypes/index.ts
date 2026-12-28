import { blocks } from "./blocks";
import { article } from "./documents/article";
import { certificate } from "./documents/certificate";
import { clientLogo } from "./documents/clientLogo";
import { faq } from "./documents/faq";
import { industry } from "./documents/industry";
import { page } from "./documents/page";
import { product } from "./documents/product";
import { productCategory } from "./documents/productCategory";
import { imageWithAlt } from "./objects/imageWithAlt";
import { link } from "./objects/link";
import { localeString, localeText } from "./objects/locale";
import { menuItem } from "./objects/menuItem";
import { seo } from "./objects/seo";
import { siteSettings } from "./singletons/siteSettings";

export const schemaTypes = [
  // Objects: small parts that every page and block shares
  localeString, localeText, imageWithAlt, link, menuItem, seo,
  // Blocks: the sections of a page
  ...blocks,
  // Documents
  page, productCategory, product, industry, faq, certificate, clientLogo, article, siteSettings,
];
