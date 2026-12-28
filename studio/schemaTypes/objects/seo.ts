import { defineField, defineType } from "sanity";
import { allLanguages } from "./locale";

export const seo = defineType({
  name: "seo",
  title: "Search and sharing",
  type: "object",
  fields: [
    defineField({ name: "title", title: "Search title", type: "localeString", description: "Shown in search results and the browser tab. About 60 characters.", validation: (rule) => rule.required().custom(allLanguages) }),
    defineField({ name: "description", title: "Search description", type: "localeText", description: "About 155 characters.", validation: (rule) => rule.required().custom(allLanguages) }),
    defineField({ name: "image", title: "Share image", type: "imageWithAlt", description: "1200 x 630. The one in Site settings is used if this is empty." }),
    defineField({ name: "hidden", title: "Hide from search engines", type: "boolean", initialValue: false }),
  ],
});
