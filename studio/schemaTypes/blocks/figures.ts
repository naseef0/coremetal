import { BarChartIcon } from "@sanity/icons/BarChart";
import { defineArrayMember, defineField, defineType } from "sanity";
import { LANGUAGES } from "../../languages";
import { textField } from "../objects/fields";

export const figures = defineType({
  name: "figures",
  title: "Figures",
  type: "object",
  icon: BarChartIcon,
  fields: [
    defineField({
      name: "figures",
      title: "Figures",
      type: "array",
      of: [
        defineArrayMember({
          name: "figure",
          title: "Figure",
          type: "object",
          fields: [
            defineField({ name: "value", title: "Figure", type: "string", description: "For example 100,000+", validation: (rule) => rule.required().max(12) }),
            textField("label", "Label"),
          ],
          preview: { select: { title: "value", subtitle: `label.${LANGUAGES[0].id}` } },
        }),
      ],
      validation: (rule) => rule.max(4),
    }),
  ],
  preview: { prepare: () => ({ title: "Figures" }) },
});
