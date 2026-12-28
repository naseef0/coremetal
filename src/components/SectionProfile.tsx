import type { ProfileShape } from "@/types";

/** Millimetres that fill the height of the drawing, for every product, so all of them can be compared. */
const FULL_HEIGHT = 1020;
const GAP = 70;

/** The outer sizes are true. Flange and web thickness are only typical, because the texts do not give them. */
const outline = (shape: ProfileShape, h: number, w: number, flange = Math.max(h * (shape === "h-beam" ? 0.036 : 0.03), 9)) => {
  const web = Math.max(flange * 0.6, 7), side = shape === "channel" ? 0 : (w - web) / 2;
  return side
    ? `M0 0H${w}V${flange}H${side + web}V${h - flange}H${w}V${h}H0V${h - flange}H${side}V${flange}H0Z`
    : `M0 0H${w}V${flange}H${web}V${h - flange}H${w}V${h}H0Z`;
};

/** Reads "127 x 76 to 1016 x 305 mm" as the smallest and the largest section. */
export const sectionSizes = (text: string) => [...text.matchAll(/(\d+)\s*x\s*(\d+)/g)].map(([, h, w]) => [Number(h), Number(w)] as const);

/** Draws the largest and the smallest size of each range side by side, at one scale. Without a size, only the outline of the kind. */
const SectionProfile = ({ shape, sizes, className = "" }: { shape?: ProfileShape; sizes: string[]; className?: string }) => {
  if (!shape) return null;
  const known = sizes.flatMap((s) => sectionSizes(s).reverse()).filter(([h, w]) => h && w && h <= FULL_HEIGHT);
  let x = 0;
  const parts = known.map(([h, w]) => { const at = x; x += w + GAP; return { h, w, at }; });
  if (!parts.length) {
    return (
      <svg aria-hidden="true" viewBox="-10 0 320 1020" className={`text-steel ${className}`} fill="none" stroke="currentColor" stroke-width="16">
        <path transform="translate(0 410)" d={outline(shape, 600, 210, 64)} />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox={`0 0 ${x - GAP} ${FULL_HEIGHT}`} className={className} fill="currentColor">
      {parts.map((p) => <path transform={`translate(${p.at} ${FULL_HEIGHT - p.h})`} d={outline(shape, p.h, p.w)} />)}
    </svg>
  );
};
export default SectionProfile;
