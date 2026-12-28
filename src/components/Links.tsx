import Icon from "@/components/Icon";
import { CLICK_EVENTS, QUOTE_TARGET } from "@/constants";
import type { LinkItem, WhatsApp } from "@/types";

/** Address, new tab and analytics event of a link: <a {...linkTo(link)}>. Use it for every link whose address comes from the CMS. */
export const linkTo = (link: LinkItem) => ({
  href: link.href,
  ...(link.newTab ? { target: "_blank", rel: "noopener" } : {}),
  ...(link.href.startsWith("tel:") ? { "data-event": CLICK_EVENTS.phone } : {}),
  ...(link.href === QUOTE_TARGET ? { "data-event": CLICK_EVENTS.quote, "data-event-params": JSON.stringify({ button_text: link.label }) } : {}),
});

/** A link with an arrow after the text. "about" tells screen readers what a repeated text such as "View Products" is about. */
export const ArrowLink = ({ link, about, className = "" }: { link?: LinkItem; about?: string; className?: string }) =>
  link ? (
    <a {...linkTo(link)} aria-label={about ? `${link.label}: ${about}` : undefined} className={`arrow-link ${className}`}>
      {link.label}
      <Icon name="arrow" className="size-4" />
    </a>
  ) : null;

export const Button = ({ link, quiet = false, className = "" }: { link?: LinkItem; quiet?: boolean; className?: string }) =>
  link ? (
    <a {...linkTo(link)} className={`btn ${quiet ? "btn-quiet" : "btn-main"} ${className}`}>
      {link.label}
    </a>
  ) : null;

/** Shows nothing while Site settings have no number. */
export const WhatsAppLink = ({ whatsapp, label, product, className = "btn btn-quiet" }: { whatsapp?: WhatsApp; label?: string; product?: string; className?: string }) => {
  const number = (whatsapp?.number ?? "").replace(/\D/g, "");
  if (!number || !label) return null;
  const text = whatsapp?.message ? `?text=${encodeURIComponent(whatsapp.message)}` : "";
  return (
    <a href={`https://wa.me/${number}${text}`} data-event={CLICK_EVENTS.whatsapp} data-event-params={product ? JSON.stringify({ product }) : undefined} className={className}>
      <Icon name="chat" />
      {label}
    </a>
  );
};
