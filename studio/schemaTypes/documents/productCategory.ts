import { TagsIcon } from "@sanity/icons/Tags";
import { defineType } from "sanity";
import { addressField, namePreview, pictureField, textField } from "../objects/fields";

export const productCategory = defineType({
  name: "productCategory",
  title: "Product category",
  type: "document",
  icon: TagsIcon,
  fields: [textField("name", "Name"), textField("description", "Description", { long: true }), pictureField("picture", "Picture", { description: "At least 1000 x 750." }), addressField("/product-category/ms-products/")],
  preview: namePreview("name", "picture"),
});
