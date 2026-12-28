import { Script, type GDom } from "streak-forge/components";
import { ArrowLink, WhatsAppLink } from "@/components/Links";
import SectionProfile from "@/components/SectionProfile";
import type { LinkItem, Product, WhatsApp } from "@/types";

type Tab = { name: string; products: Product[] };
type Props = { data?: { heading?: string; text?: string; viewAll?: LinkItem; tabs?: Tab[]; addLabel?: string; addedMessage?: string; whatsapp?: WhatsApp; whatsappLabel?: string } };

const Row = ({ product: p, tab, d }: { product: Product; tab: string; d: NonNullable<Props["data"]> }) => (
  <li className="flex w-[min(19.5rem,82vw)] flex-col border border-line bg-white lg:grid lg:w-auto lg:grid-cols-[13rem_minmax(0,1.15fr)_9rem_minmax(0,1.2fr)_auto] lg:items-center lg:gap-x-8 lg:border-0 lg:border-b lg:py-4">
    <div className="relative">
      <img src={p.picture.src} width={p.picture.width} height={p.picture.height} alt={p.picture.alt ?? ""} loading="lazy" className="aspect-[4/3] w-full object-cover lg:aspect-[3/2]" />
      <p className="absolute start-0 bottom-0 bg-graphite px-2.5 py-1 text-[0.8125rem] font-semibold text-white">{tab}</p>
    </div>
    <h3 className="px-4 pt-4 text-sub lg:p-0"><a href={p.href} className="underline-offset-4 hover:text-brand hover:underline">{p.label}</a></h3>
    <div className="order-last mt-auto grid h-28 place-items-end justify-start px-4 pt-2 lg:order-none lg:mt-0 lg:h-32 lg:p-0">
      <SectionProfile shape={p.shape} sizes={p.sizes} className="h-full w-auto" />
    </div>
    <div className="px-4 pt-2 tabular-nums lg:p-0">
      {p.sizes.map((s) => <p className="font-semibold">{s}</p>)}
      {p.grades ? <p className="text-steel">{p.grades}</p> : null}
    </div>
    <div className="order-last flex flex-col gap-2 p-4 lg:order-none lg:p-0">
      <button type="button" className="btn btn-quiet" data-add-to-enquiry={p.href} aria-label={`${d.addLabel ?? ""}: ${p.label}`}>{d.addLabel ?? ""}</button>
      <WhatsAppLink whatsapp={d.whatsapp} label={d.whatsappLabel} product={p.label} className="inline-flex min-h-11 items-center justify-center gap-2 font-semibold text-brand hover:underline" />
    </div>
  </li>
);

/** One filled tab shows as a plain list. The row of tabs comes with the second one. */
const ProductTabs = (props: Props) => {
  const d = props?.data ?? {}, tabs = (d.tabs ?? []).filter((t) => t.products.length);
  if (!tabs.length) return <></>;
  const many = tabs.length > 1;
  return (
    <section className="py-10 md:py-14" data-placement="popular-products">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <h2 className="text-title">{d.heading ?? ""}</h2>
          <ArrowLink link={d.viewAll} />
        </div>
        <p className="mt-3 max-w-2xl text-lead text-steel">{d.text ?? ""}</p>
        {many ? (
          <div id="product-tabs" role="tablist" aria-label={d.heading} className="strip mt-6 border-b border-line">
            {tabs.map((t, i) => (
              <button type="button" role="tab" id={`product-tab-${i}`} aria-controls={`product-panel-${i}`} aria-selected={i ? "false" : "true"} tabIndex={i ? -1 : 0} className="-mb-px min-h-12 border-b-4 border-transparent px-4 font-semibold whitespace-nowrap text-steel first:ps-0 aria-selected:border-brand aria-selected:text-graphite">
                {t.name}
              </button>
            ))}
          </div>
        ) : null}
      </div>
      {tabs.map((t, i) => (
        <div id={`product-panel-${i}`} data-hides-whatsapp-float role={many ? "tabpanel" : undefined} aria-labelledby={many ? `product-tab-${i}` : undefined} hidden={i > 0}>
          <ul className="strip scroll-px-5 gap-3 px-5 pt-6 pb-4 md:scroll-px-10 md:px-10 lg:mx-auto lg:grid lg:max-w-[95rem] lg:gap-0 lg:overflow-visible lg:pt-4 lg:pb-0 xl:px-16">
            {t.products.slice(0, 8).map((p) => <Row product={p} tab={t.name} d={d} />)}
          </ul>
        </div>
      ))}
      <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center">
        <p id="enquiry-added" hidden className="bg-graphite px-5 py-3 font-semibold text-white shadow-xl">{d.addedMessage ?? ""}</p>
      </div>
      {many ? (
        <Script id="product-tabs-script">
          {(gDom: GDom) => {
            const tabs = [...(gDom.geById("product-tabs")?.querySelectorAll<HTMLElement>('[role="tab"]') ?? [])];
            const choose = (chosen: HTMLElement | undefined) => {
              if (!chosen) return;
              tabs.forEach((tab) => {
                const panel = gDom.geById(tab.getAttribute("aria-controls") ?? "");
                tab.setAttribute("aria-selected", String(tab === chosen));
                tab.tabIndex = tab === chosen ? 0 : -1;
                if (panel) panel.hidden = tab !== chosen;
              });
              chosen.focus();
            };
            tabs.forEach((tab, i) => {
              tab.addEventListener("click", () => choose(tab));
              tab.addEventListener("keydown", (event) => {
                const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: -1 }[event.key];
                if (next === undefined) return;
                event.preventDefault();
                choose(tabs.at(next % tabs.length));
              });
            });
          }}
        </Script>
      ) : null}
    </section>
  );
};
export default ProductTabs;
