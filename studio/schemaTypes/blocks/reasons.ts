import { CheckmarkCircleIcon } from "@sanity/icons/CheckmarkCircle";
import { defineArrayMember, defineField, defineType } from "sanity";
import { linkField, namePreview, sectionPreview, textField } from "../objects/fields";

/** The same names as REASON_ICONS in src/constants.ts. The site's build stops on any other. */
const ICONS = [
  { value: "range", title: "A small and a large beam" },
  { value: "quality", title: "A stamped plate" },
  { value: "delivery", title: "A loaded lorry" },
  { value: "bulk", title: "A stack of beams" },
];

export const reasons = defineType({
  name: "reasons",
  title: "Reasons to buy here",
  type: "object",
  icon: CheckmarkCircleIcon,
  fields: [
    textField("heading", "Heading"),
    textField("text", "Text", { long: true, optional: true }),
    defineField({
      name: "reasons",
      title: "Points",
      type: "array",
      of: [
        defineArrayMember({
          name: "reason",
          title: "Point",
          type: "object",
          fields: [defineField({ name: "icon", title: "Icon", type: "string", options: { list: ICONS }, validation: (rule) => rule.required() }), textField("title", "Heading"), textField("text", "Text", { long: true })],
          preview: namePreview("title"),
        }),
      ],
      validation: (rule) => rule.required().min(1).max(6),
    }),
    defineField({ name: "pictures", title: "Strip of pictures", type: "array", of: [defineArrayMember({ type: "imageWithAlt" })], description: "At least 900 x 600 each." }),
    linkField("button", "Button", { optional: true }),
  ],
  preview: sectionPreview("Reasons to buy here"),
});
