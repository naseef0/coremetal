import { TextIcon } from "@sanity/icons/Text";
import { defineType } from "sanity";
import { sectionPreview, textField, textList } from "../objects/fields";

export const textBlock = defineType({
  name: "textBlock",
  title: "Text",
  type: "object",
  icon: TextIcon,
  fields: [textField("heading", "Heading"), textList("paragraphs", "Paragraphs", { long: true, description: "Phones show the first one, and the others after a tap." })],
  preview: sectionPreview("Text"),
});
