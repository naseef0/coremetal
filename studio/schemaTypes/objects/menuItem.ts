import { MenuIcon } from "@sanity/icons/Menu";
import { defineArrayMember, defineField, defineType } from "sanity";
import { LANGUAGES } from "../../languages";
import { linkField, textField } from "./fields";

export const menuItem = defineType({
  name: "menuItem",
  title: "Menu item",
  type: "object",
  icon: MenuIcon,
  fields: [
    linkField("link", "Link"),
    defineField({
      name: "groups",
      title: "Submenu",
      type: "array",
      description: "One group without a heading makes a short list. Groups with headings make the wide menu, four in a row.",
      of: [
        defineArrayMember({
          name: "menuGroup",
          title: "Group",
          type: "object",
          fields: [
            linkField("link", "Heading with a link", { optional: true }),
            textField("title", "Heading without a link", { optional: true }),
            defineField({
              name: "lines",
              title: "Lines",
              type: "array",
              of: [
                defineArrayMember({
                  name: "menuLine",
                  title: "Line",
                  type: "object",
                  fields: [
                    defineField({
                      name: "links",
                      title: "Links",
                      type: "array",
                      description: "Usually one. Several links stand on one line, with & between them.",
                      of: [defineArrayMember({ type: "link" })],
                      validation: (rule) => rule.required().min(1).max(3),
                    }),
                  ],
                  preview: { select: { a: `links.0.label.${LANGUAGES[0].id}`, b: `links.1.label.${LANGUAGES[0].id}` }, prepare: ({ a, b }) => ({ title: [a, b].filter(Boolean).join(" & ") }) },
                }),
              ],
              validation: (rule) => rule.required().min(1),
            }),
          ],
          preview: { select: { link: `link.label.${LANGUAGES[0].id}`, title: `title.${LANGUAGES[0].id}` }, prepare: ({ link, title }) => ({ title: link ?? title ?? "Without a heading" }) },
        }),
      ],
      validation: (rule) =>
        rule.custom((groups) => {
          const named = (groups ?? []).map((group) => { const g = group as { link?: unknown; title?: unknown }; return Boolean(g.link) || Boolean(g.title); });
          return !named.some(Boolean) || named.every(Boolean) || "Give every group a heading, or none";
        }),
    }),
    linkField("button", "Link below the submenu", { optional: true }),
    defineField({ name: "productList", title: "Show the product list (PDF) in this submenu", type: "boolean", initialValue: false, description: "Appears once the file is in Company > Product list." }),
  ],
  preview: { select: { title: `link.label.${LANGUAGES[0].id}`, subtitle: "link.href" } },
});
