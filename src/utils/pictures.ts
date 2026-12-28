import type { Picture } from "@/types";

/** A stand-in from public/assets/images, until the client's own picture arrives. It shows nothing, so it has no description. */
export const standIn = (name: string, width: number, height: number): Picture => ({ src: `/assets/images/placeholder-${name}.svg`, width, height, alt: "" });
