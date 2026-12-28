import { WhatsAppLink } from "@/components/Links";
import type { LinkItem, WhatsApp } from "@/types";

type Props = { data?: { certificate?: string; phone?: LinkItem; whatsapp?: WhatsApp } };

const TopBar = (props: Props) => {
  const d = props?.data;
  return (
    <div className="on-dark bg-graphite text-[clamp(0.75rem,3.3vw,0.8125rem)] tracking-tight text-white md:text-small md:tracking-normal" data-placement="top-bar">
      <div className="wrap flex min-h-9 flex-wrap items-center justify-between gap-x-2">
        <p className="py-1">{d?.certificate ?? ""}</p>
        <div className="flex items-center gap-5">
          <WhatsAppLink whatsapp={d?.whatsapp} label="WhatsApp" className="inline-flex min-h-9 items-center gap-2 font-semibold hover:underline" />
          {d?.phone ? <a href={d.phone.href} className="inline-flex min-h-9 items-center font-semibold tabular-nums underline-offset-4 hover:underline">{d.phone.label}</a> : null}
        </div>
      </div>
    </div>
  );
};
export default TopBar;
