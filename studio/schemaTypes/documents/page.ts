import { DocumentIcon } from "@sanity/icons/Document";
import { EditIcon } from "@sanity/icons/Edit";
import { SearchIcon } from "@sanity/icons/Search";
import { defineArrayMember, defineField, defineType } from "sanity";
import { LANGUAGES } from "../../languages";
import { blocks } from "../blocks";
import { allLanguages } from "../objects/locale";

export const page = defineType({
  name: "page",
  title: "Page",
  type: "document",
  icon: DocumentIcon,
  groups: [
    { name: "content", title: "Content", icon: EditIcon, default: true },
    { name: "seo", title: "Search and sharing", icon: SearchIcon },
  ],
  fields: [
    defineField({ name: "title", title: "Name", type: "localeString", group: "content", validation: (rule) => rule.required().custom(allLanguages) }),
    defineField({
      name: "path",
      title: "Address",
      type: "string",
      group: "content",
      description: "For example /about-us/. The home page is /. A developer must add new addresses to the site too.",
      validation: (rule) => rule.required().custom((value) => !value || /^\/([a-z0-9-]+\/)*$/.test(value) || "Start and end with /, and use lowercase letters, numbers and -"),
    }),
    defineField({
      name: "sections",
      title: "Sections",
      type: "array",
      group: "content",
      description: "Change the content of each section here. Which sections a page has, and their order, is set by a developer: if one is removed or added, the site is not updated. Of the texts with a picture, the first is about custom sizes and the second about the stockyards.",
      of: blocks.map((block) => defineArrayMember({ type: block.name })),
      options: { insertMenu: { views: [{ name: "list" }] } },
    }),
    defineField({ name: "seo", title: "Search and sharing", type: "seo", group: "seo", validation: (rule) => rule.required() }),
  ],
  orderings: [{ title: "Address", name: "path", by: [{ field: "path", direction: "asc" }] }],
  preview: { select: { title: `title.${LANGUAGES[0].id}`, subtitle: "path" } },
});
