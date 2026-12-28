import { ImageIcon } from "@sanity/icons/Image";
import { defineField, defineType } from "sanity";

export const imageWithAlt = defineType({
  name: "imageWithAlt",
  title: "Image",
  type: "image",
  icon: ImageIcon,
  options: { hotspot: true },
  fields: [defineField({ name: "alt", title: "Description", type: "localeString", description: "What the image shows, for people who cannot see it. Leave empty if it is only decoration." })],
});
