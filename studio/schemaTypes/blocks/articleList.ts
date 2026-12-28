import { ComposeIcon } from "@sanity/icons/Compose";
import { defineType } from "sanity";
import { linkField, sectionPreview, textField } from "../objects/fields";

export const articleList = defineType({
  name: "articleList",
  title: "Latest articles",
  description: "Shows the 3 newest articles by itself, and is hidden while there are none.",
  type: "object",
  icon: ComposeIcon,
  fields: [textField("heading", "Heading"), linkField("viewAll", "Link to all articles", { optional: true }), textField("linkLabel", "Text of the link on each article")],
  preview: sectionPreview("Latest articles"),
});
