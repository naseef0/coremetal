import { Button } from "@/components/Links";
import type { LinkItem, Picture } from "@/types";

type Props = { data?: { eyebrow?: string; heading?: string; text?: string; buttons?: LinkItem[]; picture?: Picture; phonePicture?: Picture } };

const Hero = (props: Props) => {
  const d = props?.data;
  return (
    <section className="on-dark relative isolate flex min-h-[33rem] items-end bg-graphite text-white md:min-h-[clamp(26rem,48svh,36rem)] md:items-center" data-placement="hero">
      {/* Starts under the header by the height it loses on scroll, so nothing white shows while it is low near the top. */}
      <div className="absolute inset-x-0 -top-(--header-loss) bottom-0 -z-20 bg-graphite">
        {d?.picture ? (
          <picture>
            <source media="(min-width: 768px)" srcset={d.picture.src} width={d.picture.width} height={d.picture.height} />
            <img src={(d.phonePicture ?? d.picture).src} width={(d.phonePicture ?? d.picture).width} height={(d.phonePicture ?? d.picture).height} alt={d.picture.alt ?? ""} fetchpriority="high" className="size-full object-cover" />
          </picture>
        ) : null}
      </div>
      <div aria-hidden="true" className="absolute inset-x-0 -top-(--header-loss) bottom-0 -z-10 bg-linear-to-t from-graphite from-45% via-graphite/80 via-70% to-transparent max-[23.75rem]:from-60% max-[23.75rem]:via-88% md:bg-linear-to-r md:from-graphite/95 md:from-25% md:via-graphite/80 md:via-85% md:to-graphite/40 lg:via-graphite/75 lg:via-60% lg:to-transparent lg:to-85%" />
      <div className="wrap py-9 md:py-10">
        <p className="max-w-xs text-small font-semibold md:max-w-none">{d?.eyebrow ?? ""}</p>
        <h1 className="mt-3 max-w-[11.5em] text-display">{d?.heading ?? ""}</h1>
        <p className="mt-4 max-w-[34em] text-lead md:mt-5">{d?.text ?? ""}</p>
        <div className="mt-6 flex flex-wrap gap-3 md:mt-8">
          {(d?.buttons ?? []).map((b, i) => <Button link={b} quiet={i > 0} className="grow sm:grow-0" />)}
        </div>
      </div>
    </section>
  );
};
export default Hero;
