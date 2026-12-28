import { ThLargeIcon } from "@sanity/icons/ThLarge";
import { defineType } from "sanity";
import { linkField, referenceList, sectionPreview, textField } from "../objects/fields";

export const categoryList = defineType({
  name: "categoryList",
  title: "Product categories",
  type: "object",
  icon: ThLargeIcon,
  fields: [
    textField("heading", "Heading"),
    textField("text", "Text", { long: true, optional: true }),
    referenceList("categories", "Categories", "productCategory", { description: "The first one gets the large picture." }),
    textField("linkLabel", "Text of the link on each category"),
    linkField("button", "Button", { optional: true }),
  ],
  preview: sectionPreview("Product categories"),
});
