import { ArrowLink } from "@/components/Links";
import type { LinkItem, Picture } from "@/types";

type Article = { title: string; category?: string; /** For people */ date?: string; /** 2026-01-31 */ isoDate?: string; picture?: Picture; href: string };
type Props = { data?: { heading?: string; viewAll?: LinkItem; linkLabel?: string; articles?: Article[] } };

/** Leaves nothing behind while there are no articles. The handler sorts them, newest first. */
const ArticleList = (props: Props) => {
  const d = props?.data, articles = (d?.articles ?? []).slice(0, 3);
  if (!articles.length) return <></>;
  return (
    <section className="wrap pt-12 md:pt-20">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <h2 className="text-heading">{d?.heading ?? ""}</h2>
        <ArrowLink link={d?.viewAll} />
      </div>
      <ul className="mt-6 border-t border-line">
        {articles.map((a) => (
          <li className="tile grid grid-cols-[6.5rem_1fr] items-center gap-x-5 border-b border-line py-4 md:grid-cols-[14rem_1fr_auto] md:gap-x-10">
            {a.picture ? <img src={a.picture.src} width={a.picture.width} height={a.picture.height} alt={a.picture.alt ?? ""} loading="lazy" className="aspect-[3/2] w-full object-cover" /> : <span />}
            <div>
              <p className="flex flex-wrap gap-x-4 text-small text-steel">{a.category ? <span>{a.category}</span> : null}{a.date ? <time dateTime={a.isoDate}>{a.date}</time> : null}</p>
              <h3 className="mt-1 max-w-3xl text-sub">{a.title}</h3>
            </div>
            <ArrowLink link={{ label: d?.linkLabel ?? "", href: a.href }} about={a.title} className="col-start-2 justify-self-start md:col-start-3" />
          </li>
        ))}
      </ul>
    </section>
  );
};
export default ArticleList;
