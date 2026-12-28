import { Button } from "@/components/Links";
import type { REASON_ICONS } from "@/constants";
import type { LinkItem, Picture } from "@/types";

type ReasonIcon = (typeof REASON_ICONS)[number];

/** Drawn from the goods: a small and a large beam, a stamped plate, a loaded lorry, a stack of beams. */
const ICONS = {
  range: <path d="M4 6h22M4 42h22M15 6v36M33 30h11M33 42h11M38.500 30v12" />,
  quality: <><path d="M5 9h38v30H5z" /><path d="m15 24 6.500 6.500L34 17" /></>,
  delivery: <><path d="M3 12h27v22H3zM30 20h8l7 7v7H30z" /><circle cx="12" cy="37" r="4" className="fill-mist" /><circle cx="37" cy="37" r="4" className="fill-mist" /></>,
  bulk: <path d="M16 6h16M16 22h16M24 6v16M5 26h16M5 42h16M13 26v16M27 26h16M27 42h16M35 26v16" />,
} satisfies Record<ReasonIcon, unknown>;
type Reason = { icon: ReasonIcon; title: string; text: string };
type Props = { data?: { heading?: string; text?: string; reasons?: Reason[]; pictures?: Picture[]; button?: LinkItem } };

const Reasons = (props: Props) => {
  const d = props?.data;
  return (
    <section className="bg-mist pt-4 pb-12 md:pb-16">
      <div className="wrap grid gap-x-12 gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 className="text-heading">{d?.heading ?? ""}</h2>
          <p className="mt-3 text-lead text-steel">{d?.text ?? ""}</p>
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:col-span-8">
          {(d?.reasons ?? []).map((r) => (
            <li className="flex gap-5 border-t border-graphite/25 py-5">
              <svg aria-hidden="true" viewBox="0 0 48 48" className="size-11 shrink-0 text-brand" fill="none" stroke="currentColor" stroke-width="4">{ICONS[r.icon]}</svg>
              <div>
                <h3 className="text-sub">{r.title}</h3>
                <p className="mt-1 text-steel">{r.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
      {d?.pictures?.length ? (
        <ul className="strip mt-8 gap-2 md:mt-10" tabIndex={0} role="group" aria-label={d.heading}>
          {d.pictures.map((p) => <li><img src={p.src} width={p.width} height={p.height} alt={p.alt ?? ""} loading="lazy" className="aspect-[3/2] h-52 w-auto object-cover md:h-80 xl:h-96" /></li>)}
        </ul>
      ) : null}
      <div className="wrap mt-7"><Button link={d?.button} quiet /></div>
    </section>
  );
};
export default Reasons;
