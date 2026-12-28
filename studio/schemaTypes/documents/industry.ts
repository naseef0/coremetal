import { CaseIcon } from "@sanity/icons/Case";
import { defineType } from "sanity";
import { addressField, namePreview, pictureField, textField } from "../objects/fields";

export const industry = defineType({
  name: "industry",
  title: "Industry",
  type: "document",
  icon: CaseIcon,
  fields: [textField("name", "Name"), textField("description", "Description", { long: true }), pictureField("picture", "Picture", { description: "At least 1000 x 750." }), addressField("/industries/#fabrication")],
  preview: namePreview("name", "picture"),
});
