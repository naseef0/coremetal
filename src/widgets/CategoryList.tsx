import { ArrowLink, Button } from "@/components/Links";
import type { LinkItem, Picture } from "@/types";

type Category = { title: string; text: string; link: LinkItem; picture: Picture };
type Props = { data?: { heading?: string; text?: string; categories?: Category[]; button?: LinkItem } };

/** The first category is the widest range, so it gets the large picture. The others are a list. */
const CategoryList = (props: Props) => {
  const d = props?.data, [first, ...others] = d?.categories ?? [];
  if (!first) return <></>;
  return (
    <section className="wrap py-10 md:py-14">
      <div className="flex flex-col gap-x-10 gap-y-2 xl:flex-row xl:items-baseline">
        <h2 className="shrink-0 text-title">{d?.heading ?? ""}</h2>
        <p className="text-lead text-steel xl:text-body">{d?.text ?? ""}</p>
      </div>
      <div className="mt-6 grid gap-x-12 md:mt-8 lg:grid-cols-[2fr_3fr] xl:grid-cols-2">
        <article className="tile on-dark isolate flex min-h-80 flex-col justify-end overflow-hidden bg-graphite text-white md:min-h-[26rem]">
          <img src={first.picture.src} width={first.picture.width} height={first.picture.height} alt={first.picture.alt ?? ""} loading="lazy" className="absolute inset-0 -z-20 size-full object-cover" />
          <div className="bg-linear-to-t from-graphite from-55% via-graphite/80 via-75% to-transparent p-5 pt-20 md:p-8 md:pt-24">
            <h3 className="text-heading">{first.title}</h3>
            <p className="mt-2 max-w-md">{first.text}</p>
            <ArrowLink link={first.link} about={first.title} className="mt-3" />
          </div>
        </article>
        <ul className="flex flex-col">
          {others.map((c) => (
            <li className="tile grid grow grid-cols-[6.5rem_1fr] items-center gap-x-4 border-b border-line py-3 sm:grid-cols-[9rem_1fr_auto] sm:gap-x-6 lg:first:pt-0">
              <img src={c.picture.src} width={c.picture.width} height={c.picture.height} alt={c.picture.alt ?? ""} loading="lazy" className="row-span-2 h-24 w-full object-cover sm:row-span-1" />
              <div>
                <h3 className="text-sub">{c.title}</h3>
                <p className="mt-1 text-[0.9375rem] leading-snug text-steel">{c.text}</p>
              </div>
              <ArrowLink link={c.link} about={c.title} className="col-start-2 justify-self-start sm:col-start-3" />
            </li>
          ))}
        </ul>
      </div>
      <Button link={d?.button} quiet className="mt-8" />
    </section>
  );
};
export default CategoryList;
