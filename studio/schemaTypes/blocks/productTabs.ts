import { PackageIcon } from "@sanity/icons/Package";
import { defineArrayMember, defineField, defineType } from "sanity";
import { linkField, namePreview, referenceList, sectionPreview, textField } from "../objects/fields";

export const productTabs = defineType({
  name: "productTabs",
  title: "Popular products",
  type: "object",
  icon: PackageIcon,
  fields: [
    textField("heading", "Heading"),
    textField("text", "Text", { long: true, optional: true }),
    linkField("viewAll", "Link to all products", { optional: true }),
    defineField({
      name: "tabs",
      title: "Tabs",
      type: "array",
      description: "A tab without products is hidden. The row of tabs shows as soon as two tabs have products.",
      of: [
        defineArrayMember({
          name: "productTab",
          title: "Tab",
          type: "object",
          fields: [textField("name", "Name"), referenceList("products", "Products", "product", { optional: true, max: 8 })],
          preview: namePreview("name"),
        }),
      ],
    }),
    textField("addLabel", "Button on each product"),
    textField("addedMessage", "Message after adding a product"),
    textField("whatsappLabel", "WhatsApp link on each product", { optional: true, description: "Shows once Site settings have a WhatsApp number." }),
  ],
  preview: sectionPreview("Popular products"),
});
