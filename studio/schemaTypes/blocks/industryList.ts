import { CaseIcon } from "@sanity/icons/Case";
import { defineType } from "sanity";
import { linkField, referenceList, sectionPreview, textField } from "../objects/fields";

export const industryList = defineType({
  name: "industryList",
  title: "Industries",
  type: "object",
  icon: CaseIcon,
  fields: [
    textField("heading", "Heading"),
    textField("text", "Text", { long: true, optional: true }),
    linkField("viewAll", "Link to all industries", { optional: true }),
    referenceList("industries", "Industries", "industry"),
    textField("linkLabel", "Text of the link on each industry"),
  ],
  preview: sectionPreview("Industries"),
});
