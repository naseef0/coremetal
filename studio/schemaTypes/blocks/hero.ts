import { StarIcon } from "@sanity/icons/Star";
import { defineType } from "sanity";
import { buttonsField, pictureField, sectionPreview, textField } from "../objects/fields";

export const hero = defineType({
  name: "hero",
  title: "Opening picture",
  type: "object",
  icon: StarIcon,
  fields: [
    textField("eyebrow", "Small text above the heading", { optional: true }),
    textField("heading", "Heading", { description: "The main heading of the page." }),
    textField("text", "Text", { long: true, optional: true }),
    buttonsField(),
    pictureField("picture", "Picture", { description: "At least 2000 x 1100. The text stands on its left side, so keep that side calm." }),
    pictureField("phonePicture", "Picture for phones", { optional: true, description: "At least 900 x 1200. The text stands on its lower half." }),
  ],
  preview: sectionPreview("Opening picture"),
});
