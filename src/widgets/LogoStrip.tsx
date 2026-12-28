import type { Picture } from "@/types";

type Props = { data?: { heading?: string; logos?: { name: string; logo: Picture }[] } };

/** So many logos fill one row on a very wide screen. Fewer are repeated, or the moving strip would show a gap. */
const FULL_ROW = 14;
const SECONDS_FOR_EACH = 4;

/** Leaves nothing behind while there are no logos. */
const LogoStrip = (props: Props) => {
  const logos = props?.data?.logos ?? [];
  if (!logos.length) return <></>;
  const half = Math.ceil(FULL_ROW / logos.length);
  const row = (copy: boolean) => (
    <ul aria-hidden={copy ? "true" : undefined} className={`flex shrink-0 items-center ${copy ? "logo-copy motion-reduce:hidden" : ""}`}>
      {logos.map(({ name, logo }) => (
        <li className="px-8 md:px-12"><img src={logo.src} width={logo.width} height={logo.height} alt={copy ? "" : name} loading="lazy" className="h-10 w-auto max-w-40 object-contain md:h-12" /></li>
      ))}
    </ul>
  );
  return (
    <section className="border-b border-line py-8">
      <p className="wrap font-semibold">{props?.data?.heading ?? ""}</p>
      <div className="logo-strip mt-5 overflow-hidden motion-reduce:overflow-x-auto" tabIndex={0} role="group" aria-label={props?.data?.heading}>
        <div className="logo-track" style={{ animationDuration: `${half * logos.length * SECONDS_FOR_EACH}s` }}>{Array.from({ length: half * 2 }, (_, i) => row(i > 0))}</div>
      </div>
    </section>
  );
};
export default LogoStrip;
