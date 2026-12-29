/** Steel sections seen from the end, all 100 units high. The flat bar lies on the same ground line as the others. */
const SECTIONS = [
  { id: "i-beam", w: 64, d: "M0 0H64V12H43A6 6 0 0 0 37 18V82A6 6 0 0 0 43 88H64V100H0V88H21A6 6 0 0 0 27 82V18A6 6 0 0 0 21 12H0Z" },
  { id: "channel", w: 46, d: "M0 0H46V12H16A6 6 0 0 0 10 18V82A6 6 0 0 0 16 88H46V100H0Z" },
  { id: "angle", w: 78, d: "M0 0H11V83A6 6 0 0 0 17 89H78V100H0Z" },
  { id: "round-pipe", w: 100, d: "M50 0A50 50 0 1 1 50 100A50 50 0 1 1 50 0ZM50 10A40 40 0 1 1 50 90A40 40 0 1 1 50 10Z" },
  { id: "square-hollow", w: 100, d: "M14 0H86A14 14 0 0 1 100 14V86A14 14 0 0 1 86 100H14A14 14 0 0 1 0 86V14A14 14 0 0 1 14 0ZM15 10H85A5 5 0 0 1 90 15V85A5 5 0 0 1 85 90H15A5 5 0 0 1 10 85V15A5 5 0 0 1 15 10Z" },
  { id: "flat-bar", w: 104, d: "M0 84H104V100H0Z" },
];

/** The slanted lines that mark cut steel on a technical drawing. */
const hatch = (w: number) => Array.from({ length: Math.ceil((w + 100) / 12) }, (_, i) => `M${i * 12 - 94} 100l100-100`).join("");

/** A decorative row over the full width. The class name sets its height. */
const SteelSections = ({ className = "" }: { className?: string }) => (
  <div aria-hidden="true" className={`flex justify-between ${className}`}>
    {SECTIONS.map(({ id, w, d }) => (
      <svg data-section={id} viewBox={`-0.5 -0.5 ${w + 1} 101`} className="h-full w-auto shrink-0 overflow-visible stroke-[1.25px] md:stroke-2" fill="none">
        <clipPath id={`steel-${id}`}><path d={d} clip-rule="evenodd" /></clipPath>
        <g clip-path={`url(#steel-${id})`}><path d={hatch(w)} className="stroke-brand" vector-effect="non-scaling-stroke" /></g>
        <path d={d} stroke="#fff" vector-effect="non-scaling-stroke" />
      </svg>
    ))}
  </div>
);
export default SteelSections;
