import Icon from "@/components/Icon";

type Props = { data?: { heading?: string; paragraphs?: string[] } };

/** The whole text shows without a script. On phones a script may show text-block-toggle and close the text. */
const TextBlock = (props: Props) => (
  <section className="wrap grid gap-x-12 gap-y-4 py-12 md:py-16 lg:grid-cols-12">
    <div className="flex items-start justify-between gap-4 lg:col-span-4">
      <h2 id="text-block-heading" className="text-heading">{props?.data?.heading ?? ""}</h2>
      <button id="text-block-toggle" type="button" hidden aria-expanded="true" aria-controls="text-block-text" aria-labelledby="text-block-heading" className="grid size-11 shrink-0 place-items-center text-brand md:hidden">
        <Icon name="chevron" className="size-6" />
      </button>
    </div>
    <div id="text-block-text" className="gap-12 space-y-4 text-steel md:columns-2 lg:col-span-8">
      {(props?.data?.paragraphs ?? []).map((p) => <p>{p}</p>)}
    </div>
  </section>
);
export default TextBlock;
