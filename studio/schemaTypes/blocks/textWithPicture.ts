import { SplitVerticalIcon } from "@sanity/icons/SplitVertical";
import { defineField, defineType } from "sanity";
import { buttonsField, pictureField, sectionPreview, textField, textList } from "../objects/fields";

const isMap = ({ parent }: { parent?: { media?: string } }) => parent?.media === "map";

export const textWithPicture = defineType({
  name: "textWithPicture",
  title: "Text with a picture",
  type: "object",
  icon: SplitVerticalIcon,
  fields: [
    textField("eyebrow", "Small text above the heading", { optional: true }),
    textField("heading", "Heading"),
    textField("text", "Text", { long: true, optional: true }),
    textList("points", "Points", { optional: true, description: "Each gets a tick." }),
    textField("tagsLabel", "Text before the tags", { optional: true }),
    textList("tags", "Tags", { optional: true, description: "With the picture on the left, a tag with a figure, such as an area, gets a bar to scale." }),
    buttonsField(),
    textField("whatsappLabel", "WhatsApp button", { optional: true, description: "Shows once Site settings have a WhatsApp number." }),
    defineField({
      name: "media",
      title: "Beside the text",
      type: "string",
      options: { list: [{ value: "picture", title: "Picture" }, { value: "map", title: "Map of the supply regions" }], layout: "radio" },
      initialValue: "picture",
      validation: (rule) => rule.required(),
    }),
    defineField({ ...pictureField("picture", "Picture", { optional: true, description: "At least 1200 x 900." }), hidden: isMap }),
    defineField({
      name: "pictureSide",
      title: "Side of the picture",
      type: "string",
      options: { list: [{ value: "left", title: "Left" }, { value: "right", title: "Right" }], layout: "radio" },
      initialValue: "right",
      hidden: isMap,
    }),
  ],
  validation: (rule) => rule.custom((value) => !value || value.media === "map" || Boolean((value.picture as { asset?: unknown } | undefined)?.asset) || "Choose a picture"),
  preview: sectionPreview("Text with a picture"),
});
