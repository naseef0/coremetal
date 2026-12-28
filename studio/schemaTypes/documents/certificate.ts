import { DocumentPdfIcon } from "@sanity/icons/DocumentPdf";
import { defineField, defineType } from "sanity";
import { namePreview, pictureField, textField } from "../objects/fields";

export const certificate = defineType({
  name: "certificate",
  title: "Certificate",
  type: "document",
  icon: DocumentPdfIcon,
  fields: [
    textField("name", "Name"),
    textField("detail", "Detail", { optional: true }),
    defineField({ name: "expiryDate", title: "Valid until", type: "date" }),
    defineField({ name: "pdf", title: "Certificate (PDF)", type: "file", options: { accept: "application/pdf" }, description: "The link to it shows as soon as the file is here." }),
    pictureField("logo", "Logo", { optional: true }),
  ],
  preview: namePreview("name", "logo"),
});
