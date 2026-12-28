/** The live address, for canonical links. The same as site.url in .agentic/config.json. */
export const SITE_URL = "https://coremetal.net";

/** The client's logo, shown while Site settings have none. */
export const CLIENT_LOGO = { src: "/assets/images/client-logo.jpg", width: 695, height: 123, alt: "Core Metal logo" };

/** The quote form on the home page. */
export const QUOTE_TARGET = "/#quote";

/** What this site keeps in the visitor's browser. enquiry: a JSON list of product addresses, each once. */
export const STORAGE = { consent: "site-consent", enquiry: "site-enquiry" };

/** The drawings in Reasons.tsx. The Studio offers the same names in studio/schemaTypes/blocks/reasons.ts. */
export const REASON_ICONS = ["range", "quality", "delivery", "bulk"] as const;

/** The analytics events of the approved plan. */
export const CLICK_EVENTS = { phone: "phone_click", whatsapp: "whatsapp_click", quote: "quote_click" };

/** After the visitor agreed, analytics loads after this time or at the first scroll, tap or key press. */
export const ANALYTICS_DELAY_MS = 4_000;

/** What a visitor may upload. */
export const UPLOAD = { extensions: [".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"], maxBytes: 10 * 1024 * 1024 };

/** A form waits this long for an answer: a large file on a slow phone needs time. */
export const FORM_TIMEOUT_MS = 60_000;

/** "Added to your enquiry" stays this long. */
export const ADDED_MESSAGE_MS = 4_000;

/** The figures count up in this time. */
export const COUNT_UP_MS = 1_400;

/** Pixels scrolled before the header gets lower, and before it is high again. The space between them prevents flicker. */
export const HEADER_SCROLL = { low: 120, high: 60 };
