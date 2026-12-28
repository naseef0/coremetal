import { ComposeIcon } from "@sanity/icons/Compose";
import { defineField, defineType } from "sanity";
import { LANGUAGES } from "../../languages";
import { addressField, pictureField, textField } from "../objects/fields";

export const article = defineType({
  name: "article",
  title: "Article",
  type: "document",
  icon: ComposeIcon,
  fields: [
    textField("title", "Title"),
    textField("category", "Category", { optional: true }),
    defineField({ name: "date", title: "Date", type: "date", description: "The newest three articles show on the home page.", validation: (rule) => rule.required() }),
    pictureField("picture", "Picture", { optional: true, description: "At least 900 x 600." }),
    addressField("/news/steel-prices/"),
  ],
  orderings: [{ title: "Newest first", name: "dateDesc", by: [{ field: "date", direction: "desc" }] }],
  preview: { select: { title: `title.${LANGUAGES[0].id}`, subtitle: "date", media: "picture" } },
});
