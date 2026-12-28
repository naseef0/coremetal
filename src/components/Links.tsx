import Icon from "@/components/Icon";
import type { LinkItem, WhatsApp } from "@/types";

/** A link with an arrow after the text. "about" tells screen readers what a repeated text such as "View Products" is about. */
export const ArrowLink = ({ link, about, className = "" }: { link?: LinkItem; about?: string; className?: string }) =>
  link ? (
    <a href={link.href} aria-label={about ? `${link.label}: ${about}` : undefined} className={`arrow-link ${className}`}>
      {link.label}
      <Icon name="arrow" className="size-4" />
    </a>
  ) : null;

export const Button = ({ link, quiet = false, className = "" }: { link?: LinkItem; quiet?: boolean; className?: string }) =>
  link ? (
    <a href={link.href} className={`btn ${quiet ? "btn-quiet" : "btn-main"} ${className}`}>
      {link.label}
    </a>
  ) : null;

/** Shows nothing while Site settings have no number. */
export const WhatsAppLink = ({ whatsapp, label, product, className = "btn btn-quiet" }: { whatsapp?: WhatsApp; label?: string; product?: string; className?: string }) => {
  const number = (whatsapp?.number ?? "").replace(/\D/g, "");
  if (!number || !label) return null;
  const text = whatsapp?.message ? `?text=${encodeURIComponent(whatsapp.message)}` : "";
  return (
    <a href={`https://wa.me/${number}${text}`} data-whatsapp data-product={product} className={className}>
      <Icon name="chat" />
      {label}
    </a>
  );
};
