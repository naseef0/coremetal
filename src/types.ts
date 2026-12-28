/** Shapes of the content that widgets share. */
export type LinkItem = { label: string; href: string; /** For files and other websites */ newTab?: boolean };
/** Several links that stand on one line, joined with "&". */
export type LinkLine = LinkItem[];
export type MenuGroup = { label: string; href?: string; lines: LinkLine[] };
export type MenuItem = LinkItem & { links?: LinkItem[]; groups?: MenuGroup[]; button?: LinkItem };
export type Picture = { src: string; width: number; height: number; alt?: string };
/** Without a number, every WhatsApp button stays hidden. */
export type WhatsApp = { number?: string; message?: string; /** Top bar and floating button */ label?: string; /** Phone menu and quote section */ buttonLabel?: string };
/** Cross-sections that SectionProfile can draw. */
export type ProfileShape = "i-beam" | "h-beam" | "channel";
export type TubeShape = "conical" | "half" | "elliptical" | "oval" | "hexagonal";
export type Product = LinkItem & { sizes: string[]; grades?: string; shape?: ProfileShape; picture: Picture };
