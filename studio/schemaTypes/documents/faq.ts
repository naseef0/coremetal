import { HelpCircleIcon } from "@sanity/icons/HelpCircle";
import { defineType } from "sanity";
import { namePreview, textField } from "../objects/fields";

export const faq = defineType({
  name: "faq",
  title: "Question",
  type: "document",
  icon: HelpCircleIcon,
  fields: [textField("question", "Question"), textField("answer", "Answer", { long: true })],
  preview: namePreview("question"),
});
