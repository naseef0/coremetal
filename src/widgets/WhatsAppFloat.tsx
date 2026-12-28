import { WhatsAppLink } from "@/components/Links";
import type { WhatsApp } from "@/types";

type Props = { data?: { whatsapp?: WhatsApp; label?: string } };

/** Round, because it floats over the page. Its text is for screen readers only. */
const WhatsAppFloat = (props: Props) => (
  <div data-placement="floating-button" className="fixed end-4 bottom-4 z-30 md:end-6 md:bottom-6 [&_svg]:size-7 [&_svg]:mx-3.5">
    <WhatsAppLink whatsapp={props?.data?.whatsapp} label={props?.data?.label} className="flex h-14 w-14 items-center rounded-full bg-brand text-[0] text-white shadow-lg hover:bg-brand-deep" />
  </div>
);
export default WhatsAppFloat;
