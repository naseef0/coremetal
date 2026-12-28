import Icon, { Plus } from "@/components/Icon";
import { ArrowLink, Button, WhatsAppLink } from "@/components/Links";
import type { LinkItem, MenuItem, WhatsApp } from "@/types";

type Props = {
  data?: { name?: string; menu?: MenuItem[]; search?: LinkItem; cart?: LinkItem; quote?: LinkItem; phone?: LinkItem; whatsapp?: WhatsApp };
};

const LINK = "block py-1.5 underline-offset-4 hover:text-brand hover:underline";

const MegaMenu = ({ item }: { item: MenuItem }) => (
  <div className="menu-panel absolute inset-x-0 top-full border-t border-line bg-white shadow-xl">
    <div className="wrap max-h-[calc(100dvh-5rem)] overflow-y-auto py-8">
      <ul className="grid grid-cols-4 gap-x-8 gap-y-7">
        {(item.groups ?? []).map((group) => (
          <li>
            {group.href ? <a href={group.href} className="block py-1 font-bold hover:text-brand">{group.label}</a> : <p className="py-1 font-bold">{group.label}</p>}
            <ul className="mt-1.5 border-t border-line pt-1.5 text-[0.9375rem] text-steel">
              {group.lines.map((line) => (
                <li className="flex flex-wrap gap-x-1.5">
                  {line.map((l, i) => (
                    <>
                      {i ? <span className="py-1.5">&amp;</span> : null}
                      <a href={l.href} className={LINK}>{l.label}</a>
                    </>
                  ))}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
      <ArrowLink link={item.button} className="mt-6" />
    </div>
  </div>
);

const Dropdown = ({ item }: { item: MenuItem }) => (
  <div className="menu-panel absolute start-0 top-full min-w-64 border-t border-line bg-white px-5 py-4 text-[0.9375rem] shadow-xl">
    <ul>{(item.links ?? []).map((l) => <li><a href={l.href} className={LINK}>{l.label}</a></li>)}</ul>
    <ArrowLink link={item.button} className="mt-2 text-[0.9375rem]!" />
  </div>
);

/** On phones, Products shows its categories only. A group without a page of its own shows the categories in it. */
const phoneLinks = (item: MenuItem): LinkItem[] => [
  ...(item.links ?? []),
  ...(item.groups ?? []).flatMap((g) => (g.href ? [{ label: g.label, href: g.href }] : g.lines.flat())),
];

const PhoneMenu = ({ d }: { d: Props["data"] }) => (
  <div id="phone-menu" popover="auto" className="phone-menu" role="dialog" aria-label="Menu" data-placement="phone-menu">
    <div className="flex h-16 shrink-0 items-center justify-between border-b border-line ps-5 pe-2">
      <p className="text-xl font-extrabold tracking-tight">{d?.name ?? ""}</p>
      <button type="button" popovertarget="phone-menu" popovertargetaction="hide" aria-label="Close" className="grid size-12 place-items-center">
        <Icon name="close" />
      </button>
    </div>
    <nav aria-label="Phone menu" className="grow overflow-y-auto overscroll-contain px-5">
      <ul>
        {(d?.menu ?? []).map((item) => (
          <li className="border-b border-line">
            {phoneLinks(item).length ? (
              <details>
                <summary className="flex min-h-13 items-center justify-between text-lg font-semibold">
                  {item.label}
                  <Plus className="me-1 size-4" />
                </summary>
                <ul className="pb-3">
                  {phoneLinks(item).map((l) => <li><a href={l.href} className="flex min-h-11 items-center text-steel">{l.label}</a></li>)}
                  {item.button ? <li><ArrowLink link={item.button} className="min-h-11" /></li> : null}
                </ul>
              </details>
            ) : (
              <a href={item.href} className="flex min-h-13 items-center text-lg font-semibold">{item.label}</a>
            )}
          </li>
        ))}
      </ul>
    </nav>
    <div className="shrink-0 space-y-2 border-t border-line p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <Button link={d?.quote} className="w-full" />
      <WhatsAppLink whatsapp={d?.whatsapp} label="WhatsApp Us" className="btn btn-quiet w-full" />
      {d?.phone ? (
        <a href={d.phone.href} className="flex min-h-11 items-center justify-center gap-2 font-semibold tabular-nums">
          <Icon name="phone" className="size-4" />
          {d.phone.label}
        </a>
      ) : null}
    </div>
  </div>
);

const SiteHeader = (props: Props) => {
  const d = props?.data;
  return (
    <header id="site-header" className="sticky top-0 z-40 border-b border-line bg-white" data-placement="header">
      <div className="wrap header-row flex items-center gap-2">
        <a href="/" className="me-auto text-[1.375rem] font-extrabold tracking-[-0.03em] md:text-2xl">{d?.name ?? ""}</a>
        <nav aria-label="Main menu" className="hidden self-stretch nav:block">
          <ul className="flex h-full">
            {(d?.menu ?? []).map((item) => (
              <li className={`menu-item flex ${item.groups ? "" : "relative"}`}>
                <a href={item.href} className="relative flex items-center px-3 text-[0.9375rem] font-semibold hover:text-brand">{item.label}</a>
                {item.groups ? <MegaMenu item={item} /> : item.links ? <Dropdown item={item} /> : null}
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center nav:ms-3">
          {d?.search ? <a href={d.search.href} aria-label={d.search.label} className="grid size-11 place-items-center hover:text-brand"><Icon name="search" /></a> : null}
          {d?.cart ? (
            <a href={d.cart.href} id="enquiry-cart-link" aria-label={d.cart.label} className="relative grid size-11 place-items-center hover:text-brand">
              <Icon name="cart" />
              <span id="enquiry-cart-count" className="absolute end-0.5 top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[0.6875rem] leading-none font-bold text-white tabular-nums">0</span>
            </a>
          ) : null}
          <button type="button" popovertarget="phone-menu" aria-label="Menu" className="-me-2.5 grid size-11 place-items-center nav:hidden"><Icon name="menu" className="size-6" /></button>
        </div>
        <Button link={d?.quote} className="ms-3 hidden! sm:inline-flex! nav:min-h-11" />
      </div>
      <PhoneMenu d={d} />
    </header>
  );
};
export default SiteHeader;
