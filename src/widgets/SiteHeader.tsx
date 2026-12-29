import Icon, { Plus } from "@/components/Icon";
import { Script, type GDom } from "streak-forge/components";
import EnquiryScript from "@/components/EnquiryScript";
import { ArrowLink, Button, linkTo, WhatsAppLink } from "@/components/Links";
import { HEADER_SCROLL } from "@/constants";
import type { LinkItem, MenuItem, Picture, WhatsApp } from "@/types";

type Props = {
  data?: { name?: string; /** The name as text stands in without it */ logo?: Picture; menu?: MenuItem[]; search?: LinkItem; cart?: LinkItem; quote?: LinkItem; phone?: LinkItem; whatsapp?: WhatsApp };
};

const LINK = "block py-1.5 underline-offset-4 hover:text-brand hover:underline";

const Logo = ({ d, className }: { d: Props["data"]; className: string }) => {
  const logo = d?.logo;
  if (!logo) return <span className="text-[1.375rem] font-extrabold tracking-[-0.03em] md:text-2xl">{d?.name ?? ""}</span>;
  return <img src={logo.src} width={logo.width} height={logo.height} alt={logo.alt || d?.name} className={`h-auto max-h-12 object-contain object-left ${className}`} />;
};

const MegaMenu = ({ item }: { item: MenuItem }) => (
  <div className="menu-panel absolute inset-x-0 top-full border-t border-line bg-white shadow-xl">
    <div className="wrap max-h-[calc(100dvh-5rem)] overflow-y-auto py-8">
      <ul className="grid grid-cols-4 gap-x-8 gap-y-7">
        {(item.groups ?? []).map((group) => (
          <li>
            {group.href ? <a {...linkTo({ label: group.label, href: group.href })} className="block py-1 font-bold hover:text-brand">{group.label}</a> : <p className="py-1 font-bold">{group.label}</p>}
            <ul className="mt-1.5 border-t border-line pt-1.5 text-[0.9375rem] text-steel">
              {group.lines.map((line) => (
                <li className="flex flex-wrap gap-x-1.5">
                  {line.map((l, i) => (
                    <>
                      {i ? <span className="py-1.5">&amp;</span> : null}
                      <a {...linkTo(l)} className={LINK}>{l.label}</a>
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
    <ul>{(item.links ?? []).map((l) => <li><a {...linkTo(l)} className={LINK}>{l.label}</a></li>)}</ul>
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
      <Logo d={d} className="w-40" />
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
                  {phoneLinks(item).map((l) => <li><a {...linkTo(l)} className="flex min-h-11 items-center text-steel">{l.label}</a></li>)}
                  {item.button ? <li><ArrowLink link={item.button} className="min-h-11" /></li> : null}
                </ul>
              </details>
            ) : (
              <a {...linkTo(item)} className="flex min-h-13 items-center text-lg font-semibold">{item.label}</a>
            )}
          </li>
        ))}
      </ul>
    </nav>
    <div className="shrink-0 space-y-2 border-t border-line p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
      <Button link={d?.quote} className="w-full" />
      <WhatsAppLink whatsapp={d?.whatsapp} label={d?.whatsapp?.buttonLabel} className="btn btn-quiet w-full" />
      {d?.phone ? (
        <a {...linkTo(d.phone)} className="flex min-h-11 items-center justify-center gap-2 font-semibold tabular-nums">
          <Icon name="phone" className="size-4" />
          {d.phone.label}
        </a>
      ) : null}
    </div>
  </div>
);

/**
 * The menus open on hover and focus without it. This adds Escape, the down arrow, touch and aria-expanded, and makes the header lower on scroll.
 * data-open holds a menu open after a touch, data-closed keeps it shut until the visitor leaves it.
 */
const HeaderScript = () => (
  <Script id="site-header-script" options={HEADER_SCROLL}>
    {(gDom: GDom, options: { low: number; high: number }) => {
      const header = gDom.geById("site-header"), browser = window as unknown as { siteHeader?: AbortController };
      if (!header) return;
      // The development server does not announce that a page goes, so the listeners of the last one stop here as well.
      browser.siteHeader?.abort();
      const running = new AbortController(), { signal } = running;
      browser.siteHeader = running;
      gDom.addEventListener("sf:pageunload", () => running.abort(), { once: true });

      const setHeight = () => {
        if (window.scrollY > options.low) header.dataset.scrolled = "";
        else if (window.scrollY < options.high) delete header.dataset.scrolled;
      };
      window.addEventListener("scroll", setHeight, { passive: true, signal });
      setHeight();

      const items = [...header.querySelectorAll<HTMLElement>(".menu-item")].filter((item) => item.querySelector(".menu-panel"));
      const linkOf = (item: HTMLElement) => item.querySelector("a");
      const isOpen = (item: HTMLElement) => item.matches(":is(:hover, :focus-within, [data-open]):not([data-closed])");
      // In the next frame, because :hover and :focus-within change after the event
      const update = () => requestAnimationFrame(() => items.forEach((item) => linkOf(item)?.setAttribute("aria-expanded", String(isOpen(item)))));
      const close = (item: HTMLElement) => {
        delete item.dataset.open;
        item.dataset.closed = "";
      };
      const leave = (item: HTMLElement) => {
        delete item.dataset.open;
        delete item.dataset.closed;
      };

      items.forEach((item) => {
        const link = linkOf(item);
        let touched = false;
        const enter = () => {
          items.filter((other) => other !== item && isOpen(other)).forEach(close);
          delete item.dataset.closed;
          update();
        };
        item.addEventListener("pointerenter", enter);
        item.addEventListener("pointerleave", (event) => {
          if (event.pointerType !== "touch") leave(item);
          update();
        });
        item.addEventListener("focusin", (event) => {
          if (!item.contains(event.relatedTarget as Node | null)) enter();
        });
        item.addEventListener("focusout", (event) => {
          if (!item.contains(event.relatedTarget as Node | null)) leave(item);
          update();
        });
        link?.addEventListener("pointerdown", (event) => (touched = event.pointerType === "touch"));
        // A finger cannot hover: the first touch opens the menu, the second one the page.
        // On the window and before other listeners, because Streak.js changes the page from a click listener of its own.
        window.addEventListener("click", (event) => {
          if (!link?.contains(event.target as Node)) return;
          const opens = touched && !("open" in item.dataset);
          touched = false;
          if (!opens) return;
          event.preventDefault();
          event.stopPropagation();
          enter();
          item.dataset.open = "";
        }, { capture: true, signal });
        link?.addEventListener("keydown", (event) => {
          if (event.key !== "ArrowDown") return;
          event.preventDefault();
          enter();
        });
      });
      document.addEventListener("pointerdown", (event) => {
        items.filter((item) => "open" in item.dataset && !item.contains(event.target as Node)).forEach(leave);
        update();
      }, { signal });
      document.addEventListener("keydown", (event) => {
        const item = event.key === "Escape" ? items.find(isOpen) : undefined;
        if (!item) return;
        const inside = item.querySelector(".menu-panel")?.contains(document.activeElement);
        close(item);
        if (inside) linkOf(item)?.focus();
        update();
      }, { signal });
      update();
    }}
  </Script>
);

const SiteHeader = (props: Props) => {
  const d = props?.data;
  return (
    <header id="site-header" className="sticky top-0 z-40 border-b border-line bg-white" data-placement="header">
      <div className="wrap header-row flex items-center gap-2">
        <a href="/" className="me-auto flex min-h-11 shrink-0 items-center"><Logo d={d} className="w-36 min-[22rem]:w-40 md:w-48" /></a>
        <nav aria-label="Main menu" className="hidden self-stretch nav:block">
          <ul className="flex h-full">
            {(d?.menu ?? []).map((item) => (
              <li className={`menu-item flex ${item.groups ? "" : "relative"}`}>
                <a {...linkTo(item)} className="relative flex items-center px-3 text-[0.9375rem] font-semibold hover:text-brand">{item.label}</a>
                {item.groups ? <MegaMenu item={item} /> : item.links ? <Dropdown item={item} /> : null}
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center nav:ms-3">
          {d?.search ? <a href={d.search.href} aria-label={d.search.label} className="grid size-11 place-items-center hover:text-brand"><Icon name="search" /></a> : null}
          {d?.cart ? (
            <a href={d.cart.href} id="enquiry-cart-link" aria-label={d.cart.label} aria-describedby="enquiry-cart-count" className="relative grid size-11 place-items-center hover:text-brand">
              <Icon name="cart" />
              <span id="enquiry-cart-count" className="absolute end-0.5 top-0.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[0.6875rem] leading-none font-bold text-white tabular-nums">0</span>
            </a>
          ) : null}
          <button type="button" popovertarget="phone-menu" aria-label="Menu" className="-me-2.5 grid size-11 place-items-center nav:hidden"><Icon name="menu" className="size-6" /></button>
        </div>
        <Button link={d?.quote} className="ms-3 hidden! sm:inline-flex! nav:min-h-11" />
      </div>
      <PhoneMenu d={d} />
      <HeaderScript />
      <EnquiryScript />
    </header>
  );
};
export default SiteHeader;
