import { PackageIcon } from "@sanity/icons/Package";
import { defineField, defineType } from "sanity";
import { addressField, namePreview, pictureField, textField, textList } from "../objects/fields";

export const product = defineType({
  name: "product",
  title: "Product",
  type: "document",
  icon: PackageIcon,
  fields: [
    textField("name", "Name"),
    defineField({ name: "category", title: "Category", type: "reference", to: [{ type: "productCategory" }], validation: (rule) => rule.required() }),
    textList("sizes", "Sizes", { optional: true, description: "For example 127 x 76 to 1016 x 305 mm. Beams are drawn to scale from it." }),
    textField("grades", "Grades", { optional: true }),
    pictureField("picture", "Picture", { description: "At least 800 x 600." }),
    { ...addressField("/product/universal-beams/"), description: "For example /product/universal-beams/. Visitors' enquiry lists hold this address, so do not change it later." },
  ],
  preview: namePreview("name", "picture"),
});
