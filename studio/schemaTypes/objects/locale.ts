import { defineField, defineType } from "sanity";
import { LANGUAGES } from "../../languages";

/** One field per language, side by side. Every text a visitor reads uses one of these. */
const localeType = (name: string, title: string, type: "string" | "text") =>
  defineType({
    name,
    title,
    type: "object",
    options: { columns: LANGUAGES.length > 1 ? 2 : 1 },
    fields: LANGUAGES.map((language) => defineField({ name: language.id, title: language.title, type, ...(type === "text" ? { rows: 3 } : {}) })),
    preview: { select: { title: LANGUAGES[0].id } },
  });

export const localeString = localeType("localeString", "Text", "string");
export const localeText = localeType("localeText", "Longer text", "text");

/** Use as validation on a required text: every language must be filled in. */
export const allLanguages = (value: unknown) => {
  const missing = LANGUAGES.filter(({ id }) => !(value as Record<string, string> | undefined)?.[id]?.trim());
  return missing.length ? `Fill in: ${missing.map(({ title }) => title).join(", ")}` : true;
};
