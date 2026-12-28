import { CogIcon } from "@sanity/icons/Cog";
import { defineArrayMember, defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  icon: CogIcon,
  groups: [
    { name: "company", title: "Company", default: true },
    { name: "navigation", title: "Menus" },
    { name: "sharing", title: "Sharing" },
  ],
  fields: [
    defineField({ name: "name", title: "Company name", type: "string", group: "company", validation: (rule) => rule.required() }),
    defineField({ name: "logo", title: "Logo", type: "imageWithAlt", group: "company" }),
    defineField({ name: "mainMenu", title: "Main menu", type: "array", group: "navigation", of: [defineArrayMember({ type: "link" })] }),
    defineField({ name: "shareImage", title: "Share image", type: "imageWithAlt", group: "sharing", description: "1200 x 630. Used when a page has none." }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
