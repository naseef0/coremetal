import type { LinkItem, MenuItem, WhatsApp } from "@/types";

const link = (label: string, href: string): LinkItem => ({ label, href });
const PHONE = "tel:+97165013111";

/** Empty until the client gives the number. Then every WhatsApp button appears. */
const whatsapp: WhatsApp = { number: "", message: "" };

const quote = link("Get a Quote", "/#quote");
const phone = link("Call: +971 6 5013 111", PHONE);

const industries = [
  link("Fabrication", "/industries/#fabrication"),
  link("General Contracting", "/industries/#contracting"),
  link("Oil & Gas", "/industries/#oil-gas"),
  link("Petrochemical", "/industries/#petrochemical"),
  link("Pipelines", "/industries/#pipelines"),
];

const menu: MenuItem[] = [
  {
    ...link("About Us", "/about-us/"),
    links: [link("Company Overview", "/about-us/"), link("Stockyards & Supply", "/stockyards/"), link("Quality & Certifications", "/quality-certifications/")],
  },
  {
    ...link("Products", "/shop/"),
    groups: [
      {
        ...link("MS: Beams & Columns", "/product-category/ms-products/"),
        lines: [
          [link("Universal Beams", "/product/universal-beams/")],
          [link("Universal Columns", "/product/universal-columns/")],
          [link("H Beam: HEA and HEB", "/product/h-beam-hea-and-heb/")],
          [link("I Beams", "/product/i-beams/"), link("JIS Beams", "/product/jis-beams/")],
        ],
      },
      {
        ...link("MS: Channels, Angles & Bars", "/product-category/ms-products/"),
        lines: [
          [link("Parallel Flange Channel", "/product/parallel-flange-channel/")],
          [link("U Channel / UPN", "/product/u-channel-upn/")],
          [link("Mild Steel Angles", "/product/mild-steel-angles/")],
          [link("Flat Bar", "/product/mild-steel-flat-bar/"), link("Round Bar", "/product/ms-round-bar/")],
        ],
      },
      {
        ...link("MS: Plates, Sheets & Coils", "/product-category/ms-products/"),
        lines: [
          [link("Mild Steel Plate", "/product/mild-steel-plate/")],
          [link("Mild Steel Sheets", "/product/mild-steel-sheets/")],
          [link("Mild Steel Coils", "/product/ms-coils/")],
        ],
      },
      {
        ...link("MS: Sections & Pipes", "/product-category/ms-products/"),
        lines: [
          [link("Hollow Sections", "/product/hollow-sections/")],
          [link("Seamless Pipes", "/product/seamless-pipes/")],
          [link("MS ERW/SAW/LSAW Pipes", "/product/ms-erw-saw-lsaw-pipes/")],
        ],
      },
      {
        ...link("GI Products", "/product-category/gi-products/"),
        lines: [
          [link("Hot Dipped GI Pipe", "/product/hot-dipped-gi-pipe/")],
          [link("Hot Dipped GI Sheet", "/product/hot-dipped-gi-sheet/")],
          [link("Hot Dipped GI Coils", "/product/hot-dipped-gi-coils/")],
          [link("GI Gratings", "/product/gi-gratings/")],
        ],
      },
      {
        ...link("Stainless Steel", "/product-category/stainless-steel/"),
        lines: [[link("Stainless Steel Pipe", "/product/stainless-steel-pipe/")], [link("Stainless Steel Sheet", "/product/stainless-steel-sheet/")]],
      },
      {
        ...link("Aluminium Products", "/product-category/aluminium-products/"),
        lines: [[link("Aluminium Sheets", "/product/aluminium-sheets/")], [link("Aluminium Coil", "/product/aluminium-coil/")]],
      },
      {
        label: "Heavy & Special Pipes",
        lines: [[link("Heavy Thickness Pipes", "/product-category/heavy-thickness-pipes/")], [link("Special Shape Products", "/product-category/special-shape-products/")]],
      },
    ],
    button: link("View All Products", "/shop/"),
  },
  {
    ...link("Industries", "/industries/"),
    links: [...industries, link("Engineering", "/industries/#engineering")],
    button: link("View All Industries", "/industries/"),
  },
  link("Services", "/services/"),
  { ...link("Resources", "/news/"), links: [link("News & Blog", "/news/"), link("FAQs", "/faqs/")] },
  link("Contact Us", "/contact-us/"),
];

/** Sample data with the approved copy. Site settings in Sanity replace it. */
const CommonHandler = async () => ({
  whatsapp,
  TopBar: { certificate: "ISO 9001:2015 Certified Company", phone, whatsapp },
  SiteHeader: {
    name: "Core Metal",
    menu,
    search: link("Search", "/shop/"),
    cart: link("Enquiry Cart", "/enquiry-cart/"),
    quote,
    phone,
    whatsapp,
  },
  SiteFooter: {
    name: "Core Metal",
    tagline: "Importers, Exporters and Stockists of Structural Steel",
    address: "P.O. Box 95801, Sharjah, UAE",
    phone: link("Phone: +971 6 5013 111", PHONE),
    email: link("Email: mail@coremetal.net", "mailto:mail@coremetal.net"),
    columns: [
      {
        heading: "Products",
        links: [
          link("MS Products", "/product-category/ms-products/"),
          link("GI Products", "/product-category/gi-products/"),
          link("Stainless Steel", "/product-category/stainless-steel/"),
          link("Aluminium Products", "/product-category/aluminium-products/"),
          link("Heavy Thickness Pipes", "/product-category/heavy-thickness-pipes/"),
          link("Special Shape Products", "/product-category/special-shape-products/"),
        ],
      },
      { heading: "Industries", links: [...industries, link("View All Industries", "/industries/")] },
      {
        heading: "Company",
        links: [
          link("About Us", "/about-us/"),
          link("Stockyards & Supply", "/stockyards/"),
          link("Quality & Certifications", "/quality-certifications/"),
          link("Services", "/services/"),
          link("Contact Us", "/contact-us/"),
        ],
      },
      { heading: "Resources", links: [link("News & Blog", "/news/"), link("FAQs", "/faqs/")] },
    ],
    copyright: `© ${new Date().getFullYear()} Core Metal L.L.C. All Rights Reserved.`,
    legal: [link("Privacy Policy", "/privacy-policy/"), link("Terms & Conditions", "/terms-and-conditions/")],
    cookieSettings: "Cookie settings",
  },
  CookieChoice: {
    text: "We would like to use analytics cookies to see how visitors use this website. They load only if you accept.",
    accept: "Accept",
    decline: "Decline",
  },
  WhatsAppFloat: { whatsapp, label: "WhatsApp" },
});
export default CommonHandler;
