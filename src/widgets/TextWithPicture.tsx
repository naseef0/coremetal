import Icon from "@/components/Icon";
import { Button, WhatsAppLink } from "@/components/Links";
import SupplyMap from "@/components/SupplyMap";
import TubeOutline from "@/components/TubeShapes";
import type { LinkItem, Picture, TubeShape, WhatsApp } from "@/types";

type Tag = { text: string; shape?: TubeShape };
type Props = {
  data?: {
    eyebrow?: string; heading?: string; text?: string; points?: string[]; tagsLabel?: string; tags?: Tag[];
    buttons?: LinkItem[]; whatsapp?: WhatsApp; whatsappLabel?: string; picture?: Picture;
    /** map: supply map instead of a picture. shapes: tags as drawings. areas: tags such as "Sharjah: 10,000+ sq ft" as bars to scale. */
    look?: "map" | "shapes" | "areas";
    /** Name of the section in analytics */
    placement?: string;
  };
};

/** The first figure in a text, such as 10000 in "Sharjah: 10,000+ sq ft". */
const figure = (text: string) => Number(text.match(/\d[\d,]*/)?.[0].replace(/,/g, "") ?? 0);

const Areas = ({ tags }: { tags: Tag[] }) => {
  const most = Math.max(...tags.map((t) => figure(t.text)), 1);
  return (
    <ul className="mt-7 space-y-4">
      {tags.map((t) => (
        <li>
          <p className="text-sub font-bold tabular-nums">{t.text}</p>
          {figure(t.text) ? <div aria-hidden="true" className="mt-2 h-3 bg-brand" style={{ width: `${(figure(t.text) / most) * 100}%` }} /> : null}
        </li>
      ))}
    </ul>
  );
};

const Shapes = ({ tags }: { tags: Tag[] }) => (
  <div className="wrap mt-8 sm:mt-12">
    <ul className="grid border-t border-line sm:grid-cols-5">
      {tags.map((t) => (
        <li className="flex items-center gap-5 border-b border-line py-3 font-semibold sm:flex-col sm:items-start sm:gap-4 sm:border-b-0 sm:pt-7 sm:pb-0">
          {t.shape ? <TubeOutline shape={t.shape} className="h-11 w-14 sm:h-20 sm:w-auto" /> : null}
          {t.text}
        </li>
      ))}
    </ul>
  </div>
);

const TextWithPicture = (props: Props) => {
  const d = props?.data, tags = d?.tags ?? [], look = d?.look;
  const text = (
    <>
      <p className="text-small font-semibold text-steel">{d?.eyebrow ?? ""}</p>
      <h2 className={`mt-2 ${look === "areas" ? "text-heading" : "text-title"}`}>{d?.heading ?? ""}</h2>
      <p className="mt-4 text-lead text-steel">{d?.text ?? ""}</p>
      {d?.points?.length ? (
        <ul className="mt-6 space-y-3">
          {d.points.map((p) => <li className="flex gap-3"><Icon name="tick" className="mt-1 size-5 text-brand" />{p}</li>)}
        </ul>
      ) : null}
      {tags.length && look === "map" ? (
        <div className="mt-6 border-t border-line pt-5">
          <p className="font-semibold">{d?.tagsLabel ?? ""}</p>
          <ul className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-lead font-semibold text-brand">{tags.map((t) => <li>{t.text}</li>)}</ul>
        </div>
      ) : null}
      {tags.length && look === "areas" ? <Areas tags={tags} /> : null}
      <div className="mt-7 flex flex-wrap gap-3">
        {(d?.buttons ?? []).map((b, i) => <Button link={b} quiet={i > 0} />)}
        <WhatsAppLink whatsapp={d?.whatsapp} label={d?.whatsappLabel} />
      </div>
    </>
  );
  const picture = (className: string) => d?.picture ? <img src={d.picture.src} width={d.picture.width} height={d.picture.height} alt={d.picture.alt ?? ""} loading="lazy" className={`object-cover ${className}`} /> : null;

  if (look === "map") {
    return (
      <section data-placement={d?.placement} className="overflow-hidden bg-mist py-12 md:py-20">
        <div className="wrap grid items-center gap-x-12 gap-y-10 lg:grid-cols-12">
          <div className="lg:col-span-5">{text}</div>
          <SupplyMap className="h-auto w-full lg:col-span-7 lg:w-[116%] lg:max-w-none" />
        </div>
      </section>
    );
  }
  if (look === "areas") {
    return (
      <section data-placement={d?.placement} className="bg-mist lg:grid lg:grid-cols-[1.15fr_1fr]">
        {picture("aspect-[4/3] size-full max-h-[28rem] lg:aspect-auto lg:max-h-none lg:min-h-[36rem]")}
        <div className="px-5 py-12 md:px-10 lg:max-w-[44rem] lg:self-center lg:ps-14 xl:px-16">{text}</div>
      </section>
    );
  }
  return (
    <section data-placement={d?.placement} className="py-12 md:py-20">
      <div className="wrap grid items-center gap-x-16 gap-y-8 lg:grid-cols-12">
        <div className="lg:col-span-6">{text}</div>
        {picture("aspect-[4/3] w-full lg:col-span-6")}
      </div>
      {tags.length ? <Shapes tags={tags} /> : null}
    </section>
  );
};
export default TextWithPicture;
