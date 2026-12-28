import { HelpCircleIcon } from "@sanity/icons/HelpCircle";
import { defineType } from "sanity";
import { linkField, referenceList, sectionPreview, textField } from "../objects/fields";

export const faqList = defineType({
  name: "faqList",
  title: "Questions",
  type: "object",
  icon: HelpCircleIcon,
  fields: [
    textField("heading", "Heading"),
    linkField("viewAll", "Link to all questions", { optional: true }),
    referenceList("questions", "Questions", "faq", { description: "The first one is open when the page opens." }),
  ],
  preview: sectionPreview("Questions"),
});
