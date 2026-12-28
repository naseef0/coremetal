import { BlockElementIcon } from "@sanity/icons/BlockElement";
import { defineField, defineType } from "sanity";
import { LANGUAGES } from "../../languages";
import { allLanguages } from "../objects/locale";

/** An example. A block has the name of the widget that shows it: homeIntro is src/widgets/HomeIntro.tsx. */
export const homeIntro = defineType({
  name: "homeIntro",
  title: "Introduction",
  type: "object",
  icon: BlockElementIcon,
  fields: [defineField({ name: "heading", title: "Heading", type: "localeString", validation: (rule) => rule.required().custom(allLanguages) })],
  preview: { select: { title: `heading.${LANGUAGES[0].id}` }, prepare: ({ title }) => ({ title: title ?? "No heading", subtitle: "Introduction" }) },
});
