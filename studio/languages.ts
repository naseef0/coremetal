/** The site's languages, default first. Keep the same as "languages" in .agentic/config.json. */
export const LANGUAGES = [{ id: "en", title: "English", dir: "ltr" }] as const satisfies readonly Language[];
type Language = { id: string; title: string; dir: "ltr" | "rtl" };
