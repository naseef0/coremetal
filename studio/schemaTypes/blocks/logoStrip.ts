import { ImagesIcon } from "@sanity/icons/Images";
import { defineType } from "sanity";
import { referenceList, sectionPreview, textField } from "../objects/fields";

export const logoStrip = defineType({
  name: "logoStrip",
  title: "Client logos",
  type: "object",
  icon: ImagesIcon,
  fields: [textField("heading", "Heading"), referenceList("logos", "Logos", "clientLogo", { optional: true, description: "The section is hidden while this is empty." })],
  preview: sectionPreview("Client logos"),
});
