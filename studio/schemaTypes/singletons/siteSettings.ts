import { CogIcon } from "@sanity/icons/Cog";
import { defineArrayMember, defineField, defineType } from "sanity";
import { linkField, namePreview, pictureField, textField } from "../objects/fields";

const PHONE = /^\+[1-9][\d ]{7,}$/;
const PHONE_HINT = "Start with + and the country code, for example +971 6 1234 567";
const links = (name: string, title: string, group: string, description?: string) =>
  defineField({ name, title, type: "array", group, description, of: [defineArrayMember({ type: "link" })] });

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  icon: CogIcon,
  groups: [
    { name: "company", title: "Company", default: true },
    { name: "navigation", title: "Header and menus" },
    { name: "footer", title: "Footer" },
    { name: "cookies", title: "Cookies" },
    { name: "sharing", title: "Sharing" },
  ],
  fields: [
    defineField({ name: "name", title: "Company name", type: "string", group: "company", validation: (rule) => rule.required() }),
    pictureField("logo", "Logo", { optional: true, group: "company", description: "The company name shows while this is empty." }),
    textField("certificateLine", "Certificate line in the top bar", { optional: true, group: "company" }),
    textField("hours", "Working hours in the top bar", { optional: true, group: "company" }),
    defineField({ name: "phone", title: "Phone number", type: "string", group: "company", validation: (rule) => rule.required().regex(PHONE).error(PHONE_HINT) }),
    textField("phoneLabel", "Text before the phone number", { group: "company" }),
    defineField({ name: "email", title: "Email address", type: "string", group: "company", validation: (rule) => rule.required().email() }),
    defineField({
      name: "whatsapp",
      title: "WhatsApp",
      type: "object",
      group: "company",
      fields: [
        defineField({ name: "number", title: "Number", type: "string", description: "Every WhatsApp button is hidden while this is empty.", validation: (rule) => rule.regex(PHONE).error(PHONE_HINT) }),
        textField("message", "Message that is filled in for the visitor", { optional: true, long: true }),
        textField("label", "Text in the top bar", { description: "Also read aloud on the floating button." }),
        textField("buttonLabel", "Text of the button in the phone menu and beside the quote form"),
      ],
    }),
    textField("postalAddress", "Postal address", { group: "company" }),
    links("social", "Social links", "company", "Shown in the footer."),
    defineField({
      name: "productList",
      title: "Product list",
      type: "object",
      group: "company",
      fields: [
        defineField({ name: "file", title: "PDF", type: "file", options: { accept: "application/pdf" }, description: "The links to it show as soon as the file is here." }),
        textField("label", "Text in the top bar and menu"),
        textField("footerLabel", "Text in the footer"),
      ],
    }),
    defineField({ name: "mainMenu", title: "Main menu", type: "array", group: "navigation", of: [defineArrayMember({ type: "menuItem" })], validation: (rule) => rule.required().min(1) }),
    linkField("search", "Search icon", { group: "navigation", description: "The text is read aloud." }),
    linkField("cart", "Enquiry cart icon", { group: "navigation", description: "The text is read aloud." }),
    linkField("headerButton", "Button", { group: "navigation", description: "/#quote leads to the quote form on the home page." }),
    textField("tagline", "Text", { group: "footer" }),
    textField("footerPhoneLabel", "Text before the phone number", { group: "footer" }),
    textField("emailLabel", "Text before the email address", { group: "footer" }),
    defineField({
      name: "columns",
      title: "Columns of links",
      type: "array",
      group: "footer",
      of: [
        defineArrayMember({
          name: "footerColumn",
          title: "Column",
          type: "object",
          fields: [
            textField("title", "Heading"),
            defineField({ name: "links", title: "Links", type: "array", of: [defineArrayMember({ type: "link" })], validation: (rule) => rule.required().min(1) }),
            defineField({ name: "productList", title: "Show the product list (PDF) in this column", type: "boolean", initialValue: false }),
          ],
          preview: namePreview("title"),
        }),
      ],
      validation: (rule) => rule.required().min(1).max(4),
    }),
    textField("copyright", "Copyright line", { group: "footer", description: "© and the year come before it by themselves." }),
    links("legal", "Legal links", "footer"),
    defineField({
      name: "cookies",
      title: "Cookie choice",
      type: "object",
      group: "cookies",
      fields: [textField("text", "Text", { long: true }), textField("accept", "Button to accept"), textField("decline", "Button to decline"), textField("settings", "Button in the footer that opens the choice again")],
      validation: (rule) => rule.required(),
    }),
    defineField({ name: "shareImage", title: "Share image", type: "imageWithAlt", group: "sharing", description: "1200 x 630. Used when a page has none." }),
  ],
  preview: { prepare: () => ({ title: "Site settings" }) },
});
