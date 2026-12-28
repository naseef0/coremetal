import { Plus } from "@/components/Icon";
import { ArrowLink } from "@/components/Links";
import type { LinkItem } from "@/types";

type Props = { data?: { heading?: string; viewAll?: LinkItem; faqs?: { question: string; answer: string }[] } };

const FaqList = (props: Props) => {
  const d = props?.data, faqs = d?.faqs ?? [];
  if (!faqs.length) return <></>;
  return (
    <section className="wrap grid gap-x-12 gap-y-6 py-12 md:py-20 lg:grid-cols-12">
      <div className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
        <h2 className="text-heading">{d?.heading ?? ""}</h2>
        <ArrowLink link={d?.viewAll} className="mt-3" />
      </div>
      <div className="border-t border-line lg:col-span-8">
        {faqs.map((f, i) => (
          <details open={i === 0} className="border-b border-line">
            <summary className="flex min-h-15 items-center justify-between gap-6 py-4 text-sub font-semibold hover:text-brand">
              {f.question}
              <Plus className="size-5 text-brand" />
            </summary>
            <p className="max-w-[65ch] pb-6 text-steel">{f.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
};
export default FaqList;
