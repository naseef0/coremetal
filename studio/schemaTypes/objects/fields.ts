import { defineArrayMember, defineField, type ImageValue } from "sanity";
import { LANGUAGES } from "../../languages";
import { allLanguages } from "./locale";

// Fields that several types share. One definition each, so they look and check the same everywhere.
type More = { group?: string; description?: string; optional?: boolean };

/** A text that visitors read. long: several lines. */
export const textField = (name: string, title: string, { optional, long, ...more }: More & { long?: boolean } = {}) =>
  defineField({
    name,
    title,
    type: long ? "localeText" : "localeString",
    ...more,
    validation: (rule) => (optional ? rule : rule.required().custom(allLanguages)),
  });

/** A list of texts. */
export const textList = (name: string, title: string, { optional, long, ...more }: More & { long?: boolean } = {}) =>
  defineField({
    name,
    title,
    type: "array",
    ...more,
    of: [defineArrayMember({ type: long ? "localeText" : "localeString", validation: (rule) => rule.custom(allLanguages) })],
    validation: (rule) => (optional ? rule : rule.required().min(1)),
  });

export const pictureField = (name: string, title: string, { optional, ...more }: More = {}) =>
  defineField({
    name,
    title,
    type: "imageWithAlt",
    ...more,
    validation: (rule) => (optional ? rule : rule.required().custom((value) => Boolean((value as ImageValue | undefined)?.asset) || "Choose a picture")),
  });

export const linkField = (name: string, title: string, { optional, ...more }: More = {}) =>
  defineField({ name, title, type: "link", ...more, validation: (rule) => (optional ? rule : rule.required()) });

/** One or two buttons. The first is the main one. */
export const buttonsField = () =>
  defineField({ name: "buttons", title: "Buttons", type: "array", of: [defineArrayMember({ type: "link" })], description: "The first one stands out.", validation: (rule) => rule.max(2) });

/** The address of something that has its own page or place on this site. */
export const addressField = (example: string) =>
  defineField({
    name: "path",
    title: "Address",
    type: "string",
    description: `For example ${example}. A developer must add new pages to the site too.`,
    validation: (rule) => rule.required().custom((value) => !value || /^\/([a-z0-9-]+\/)+(#[a-z0-9-]+)?$/.test(value) || "Start and end with /, and use lowercase letters, numbers and -"),
  });

/** Documents to show, in the order the editor chooses. */
export const referenceList = (name: string, title: string, to: string, { optional, max = 20, ...more }: More & { max?: number } = {}) =>
  defineField({
    name,
    title,
    type: "array",
    ...more,
    of: [defineArrayMember({ type: "reference", to: [{ type: to }] })],
    validation: (rule) => (optional ? rule.unique().max(max) : rule.required().min(1).unique().max(max)),
  });

/** In a list of sections: its heading, and below it what kind of section it is. */
export const sectionPreview = (kind: string) => ({
  select: { title: `heading.${LANGUAGES[0].id}` },
  prepare: ({ title }: { title?: string }) => ({ title: title ?? kind, subtitle: kind }),
});

/** For a document or list item with a translated name. */
export const namePreview = (field: string, media?: string) => ({ select: { title: `${field}.${LANGUAGES[0].id}`, ...(media ? { media } : {}) } });
