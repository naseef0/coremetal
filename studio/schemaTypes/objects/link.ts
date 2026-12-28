import { LinkIcon } from "@sanity/icons/Link";
import { defineField, defineType } from "sanity";
import { LANGUAGES } from "../../languages";
import { allLanguages } from "./locale";

export const link = defineType({
  name: "link",
  title: "Link",
  type: "object",
  icon: LinkIcon,
  fields: [
    defineField({ name: "label", title: "Text", type: "localeString", validation: (rule) => rule.required().custom(allLanguages) }),
    // A reference, so the link still works if the page's address changes
    defineField({ name: "page", title: "Page on this site", type: "reference", to: [{ type: "page" }], hidden: ({ parent }) => Boolean(parent?.href) }),
    defineField({
      name: "href",
      title: "Other address",
      type: "string",
      description: "A full address, one on this site such as /about-us/, or one that starts with #, mailto: or tel:",
      hidden: ({ parent }) => Boolean(parent?.page),
      validation: (rule) => rule.custom((value) => !value || /^(https?:\/\/|\/(?!\/)|#|mailto:|tel:)/.test(value) || "Start with https://, one /, #, mailto: or tel:"),
    }),
  ],
  validation: (rule) => rule.custom((value) => !value || Boolean(value.page) !== Boolean(value.href) || "Choose a page or enter another address"),
  preview: { select: { title: `label.${LANGUAGES[0].id}`, page: `page.title.${LANGUAGES[0].id}`, href: "href" }, prepare: ({ title, page, href }) => ({ title, subtitle: page ?? href }) },
});
