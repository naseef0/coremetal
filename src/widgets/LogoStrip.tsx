import type { Picture } from "@/types";

type Props = { data?: { heading?: string; logos?: { name: string; logo: Picture }[] } };

/** Leaves nothing behind while there are no logos. */
const LogoStrip = (props: Props) => {
  const logos = props?.data?.logos ?? [];
  if (!logos.length) return <></>;
  const row = (copy: boolean) => (
    <ul aria-hidden={copy ? "true" : undefined} className="flex shrink-0 items-center">
      {logos.map(({ name, logo }) => (
        <li className="px-8 md:px-12"><img src={logo.src} width={logo.width} height={logo.height} alt={copy ? "" : name} loading="lazy" className="h-10 w-auto max-w-40 object-contain md:h-12" /></li>
      ))}
    </ul>
  );
  return (
    <section className="border-b border-line py-8">
      <p className="wrap font-semibold">{props?.data?.heading ?? ""}</p>
      <div className="logo-strip mt-5 overflow-hidden" tabIndex={0} role="group" aria-label={props?.data?.heading}>
        <div className="logo-track">{row(false)}{row(true)}</div>
      </div>
    </section>
  );
};
export default LogoStrip;
