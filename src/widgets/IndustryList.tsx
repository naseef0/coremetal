import { ArrowLink } from "@/components/Links";
import type { LinkItem, Picture } from "@/types";

type Industry = { title: string; text: string; link: LinkItem; picture: Picture };
type Props = { data?: { heading?: string; text?: string; viewAll?: LinkItem; industries?: Industry[] } };

/** Widths of the tiles in two rows of twelve columns. */
const SPANS = ["lg:col-span-5", "lg:col-span-4", "lg:col-span-3", "lg:col-span-3", "lg:col-span-4", "lg:col-span-5"];

const IndustryList = (props: Props) => {
  const d = props?.data, industries = d?.industries ?? [];
  if (!industries.length) return <></>;
  return (
    <section className="on-dark bg-graphite py-12 text-white md:py-20">
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <h2 className="text-title">{d?.heading ?? ""}</h2>
          <ArrowLink link={d?.viewAll} />
        </div>
        <p className="mt-3 max-w-2xl text-lead text-white/80">{d?.text ?? ""}</p>
        <ul className="mt-7 grid gap-x-5 md:mt-9 md:grid-cols-2 md:gap-y-9 lg:grid-cols-12">
          {industries.map((item, i) => (
            <li className={`tile flex flex-row-reverse items-center gap-4 border-t border-white/25 py-4 md:flex-col md:items-stretch md:border-0 md:py-0 ${SPANS[i % SPANS.length]}`}>
              <img src={item.picture.src} width={item.picture.width} height={item.picture.height} alt={item.picture.alt ?? ""} loading="lazy" className="h-28 w-28 shrink-0 object-cover md:h-60 md:w-full" />
              <div className="grow">
                <h3 className="text-sub">{item.title}</h3>
                <p className="mt-1 text-[0.9375rem] leading-snug text-white/80">{item.text}</p>
                <ArrowLink link={item.link} about={item.title} className="mt-1.5" />
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};
export default IndustryList;
