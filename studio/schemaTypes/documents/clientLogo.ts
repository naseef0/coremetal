import { UsersIcon } from "@sanity/icons/Users";
import { defineField, defineType } from "sanity";
import { pictureField } from "../objects/fields";

export const clientLogo = defineType({
  name: "clientLogo",
  title: "Client logo",
  type: "document",
  icon: UsersIcon,
  fields: [
    defineField({ name: "name", title: "Company name", type: "string", description: "Read aloud to people who cannot see the logo.", validation: (rule) => rule.required() }),
    pictureField("logo", "Logo", { description: "On a white or transparent background. Only with the client's permission." }),
  ],
  preview: { select: { title: "name", media: "logo" } },
});
