import { Script, type GDom } from "streak-forge/components";
import { WhatsAppLink } from "@/components/Links";
import type { WhatsApp } from "@/types";

type Props = { data?: { whatsapp?: WhatsApp } };

/** Round, because it floats over the page. Its text is for screen readers only. It hides beside rows that have WhatsApp links of their own. */
const WhatsAppFloat = (props: Props) => (
  <div id="whatsapp-float" data-placement="floating-button" className="fixed end-4 bottom-4 z-30 data-beside-rows:invisible md:end-6 md:bottom-6 [&_svg]:size-7 [&_svg]:mx-3.5">
    <WhatsAppLink whatsapp={props?.data?.whatsapp} label={props?.data?.whatsapp?.label} className="flex h-14 w-14 items-center rounded-full bg-brand text-[0px] text-white shadow-lg ring-3 ring-white hover:bg-brand-deep" />
    {props?.data?.whatsapp?.number ? (
      <Script id="whatsapp-float-script">
        {(gDom: GDom) => {
          const float = gDom.geById("whatsapp-float"), beside = new Set<Element>();
          if (!float) return;
          // Only the lowest part of the screen counts: the button, and some room so that it is gone before a row reaches it
          const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => (entry.isIntersecting ? beside.add(entry.target) : beside.delete(entry.target)));
            float.toggleAttribute("data-beside-rows", beside.size > 0);
          }, { rootMargin: "-70% 0px 0px 0px" });
          document.querySelectorAll("[data-hides-whatsapp-float]").forEach((rows) => observer.observe(rows));
          gDom.addEventListener("sf:pageunload", () => observer.disconnect(), { once: true });
        }}
      </Script>
    ) : null}
  </div>
);
export default WhatsAppFloat;
