import { EnvelopeIcon } from "@sanity/icons/Envelope";
import { defineField, defineType } from "sanity";
import { sectionPreview, textField, textList } from "../objects/fields";

export const quoteForm = defineType({
  name: "quoteForm",
  title: "Quote form",
  type: "object",
  icon: EnvelopeIcon,
  description: "Which fields are required, the accepted files and where the form is sent are set by a developer.",
  fields: [
    textField("heading", "Heading"),
    textField("text", "Text", { long: true, optional: true }),
    textField("callText", "Text before the phone number", { optional: true }),
    textField("callLabel", "Word in the phone link", { description: "The number from Site settings follows it." }),
    defineField({
      name: "labels",
      title: "Names of the fields",
      type: "object",
      options: { collapsible: true, collapsed: true },
      fields: [
        textField("name", "Name", { description: "Required. Keep the *" }),
        textField("company", "Company", { description: "Required. Keep the *" }),
        textField("phone", "Phone", { description: "Required. Keep the *" }),
        textField("emirate", "Emirate", { description: "Required. Keep the *" }),
        textField("products", "Products"),
        textField("quantity", "Quantity"),
        textField("file", "File"),
      ],
      validation: (rule) => rule.required(),
    }),
    textList("emirates", "Choices for the emirate"),
    textField("sendLabel", "Button"),
    defineField({
      name: "messages",
      title: "Messages",
      type: "object",
      options: { collapsible: true, collapsed: true },
      fields: [
        textField("thanks", "After sending"),
        textField("required", "Under an empty required field"),
        textField("file", "Under a wrong file", { description: "PDF, Word, JPG and PNG up to 10 MB are accepted." }),
        textField("failed", "When sending failed"),
      ],
      validation: (rule) => rule.required(),
    }),
  ],
  preview: sectionPreview("Quote form"),
});
