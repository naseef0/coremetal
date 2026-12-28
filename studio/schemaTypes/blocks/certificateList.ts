import { DocumentPdfIcon } from "@sanity/icons/DocumentPdf";
import { defineType } from "sanity";
import { linkField, referenceList, sectionPreview, textField } from "../objects/fields";

export const certificateList = defineType({
  name: "certificateList",
  title: "Certificates",
  type: "object",
  icon: DocumentPdfIcon,
  fields: [
    textField("heading", "Heading"),
    textField("text", "Text", { long: true, optional: true }),
    referenceList("certificates", "Certificates", "certificate", { optional: true, description: "The section is hidden while this is empty." }),
    textField("linkLabel", "Text of the link to the PDF", { description: "Shows on certificates that have a PDF." }),
    textField("expiryLabel", "Text before the expiry date", { description: "Shows on certificates that have a date." }),
    linkField("button", "Button", { optional: true }),
  ],
  preview: sectionPreview("Certificates"),
});
