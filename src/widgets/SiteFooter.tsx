import { linkTo } from "@/components/Links";
import type { LinkItem } from "@/types";

type Props = {
  data?: {
    name?: string; tagline?: string; address?: string; phone?: LinkItem; email?: LinkItem; social?: LinkItem[];
    columns?: { heading: string; links: LinkItem[] }[]; copyright?: string; legal?: LinkItem[]; cookieSettings?: string;
  };
};

const LINK = "inline-flex min-h-8 items-center underline-offset-4 hover:underline";

const SiteFooter = (props: Props) => {
  const d = props?.data;
  return (
    <footer className="on-dark bg-graphite text-white" data-placement="footer">
      <div className="wrap pt-12 pb-6 md:pt-16">
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="max-w-xs text-sub font-semibold text-balance">{d?.tagline ?? ""}</p>
            <address className="mt-5 flex flex-col items-start text-[0.9375rem] text-white/80 not-italic">
              <span className="py-1">{d?.address ?? ""}</span>
              {d?.phone ? <a {...linkTo(d.phone)} className={`${LINK} tabular-nums`}>{d.phone.label}</a> : null}
              {d?.email ? <a {...linkTo(d.email)} className={LINK}>{d.email.label}</a> : null}
            </address>
            {d?.social?.length ? <ul className="mt-3 flex flex-wrap gap-x-5 text-[0.9375rem] text-white/80">{d.social.map((l) => <li><a {...linkTo(l)} className={LINK}>{l.label}</a></li>)}</ul> : null}
          </div>
          <nav aria-label="Footer menu" className="grid grid-cols-2 gap-x-6 gap-y-9 md:grid-cols-4 lg:col-span-8">
            {(d?.columns ?? []).map((c) => (
              <div>
                <p className="font-bold">{c.heading}</p>
                <ul className="mt-2 text-[0.9375rem] text-white/80">{c.links.map((l) => <li><a {...linkTo(l)} className={LINK}>{l.label}</a></li>)}</ul>
              </div>
            ))}
          </nav>
        </div>
        <p aria-hidden="true" className="mt-12 -ms-[0.04em] text-[clamp(3rem,15vw,16rem)] leading-[0.85] font-extrabold tracking-[-0.04em] whitespace-nowrap">{d?.name ?? ""}</p>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-white/25 pt-4 text-small text-white/80">
          <p>{d?.copyright ?? ""}</p>
          <ul className="flex flex-wrap gap-x-6">
            {(d?.legal ?? []).map((l) => <li><a {...linkTo(l)} className={LINK}>{l.label}</a></li>)}
            <li><button id="cookie-settings" type="button" className={LINK}>{d?.cookieSettings ?? ""}</button></li>
          </ul>
        </div>
      </div>
    </footer>
  );
};
export default SiteFooter;
