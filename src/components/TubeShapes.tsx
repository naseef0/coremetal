import type { TubeShape } from "@/types";

/** Cross-sections of the tubes. A conical pipe only shows its kind from the side. */
const SHAPES = {
  conical: <><path d="M28 16 8 66M72 16l20 50" /><ellipse cx="50" cy="16" rx="22" ry="7" /><path d="M8 66c0 6 19 10 42 10s42-4 42-10" /></>,
  half: <path d="M8 62a42 42 0 0 1 84 0H80a30 30 0 0 0-60 0Z" fill="currentColor" stroke-width="2" />,
  elliptical: <ellipse cx="50" cy="42" rx="42" ry="22" />,
  oval: <rect x="8" y="22" width="84" height="40" rx="20" />,
  hexagonal: <path d="M31 8h38l19 33-19 33H31L12 41Z" />,
} satisfies Record<TubeShape, unknown>;

const TubeOutline = ({ shape, className = "" }: { shape: TubeShape; className?: string }) => (
  <svg aria-hidden="true" viewBox="0 0 100 82" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" stroke-width="8">
    {SHAPES[shape]}
  </svg>
);
export default TubeOutline;
