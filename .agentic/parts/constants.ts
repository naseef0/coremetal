// Take the values that the parts you copied need, and put them in the project's src/constants.ts.

/** What this site keeps in the visitor's browser. */
export const STORAGE = { consent: "site-consent" };

/** Browser events between widgets. */
export const EVENTS = { formSent: "site:form-sent" };

/** After the visitor agreed, analytics loads after this time or at the first scroll, tap or key press. */
export const ANALYTICS_DELAY_MS = 4_000;

/** What a visitor may upload. */
export const UPLOAD = { extensions: [".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"], maxBytes: 10 * 1024 * 1024 };

/** A form waits this long for an answer: a large file on a slow phone needs time. */
export const FORM_TIMEOUT_MS = 60_000;
