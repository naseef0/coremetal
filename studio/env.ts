// From studio/.env (copy .env.example). Neither value is secret, but never default to a live dataset.
export const projectId = process.env.SANITY_STUDIO_API_PROJECT_ID ?? "";
export const dataset = process.env.SANITY_STUDIO_API_DATASET ?? "";
if (!projectId || !dataset) throw new Error("Set SANITY_STUDIO_API_PROJECT_ID and SANITY_STUDIO_API_DATASET in studio/.env");
