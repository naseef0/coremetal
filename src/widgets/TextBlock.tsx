import { Script, type GDom } from "streak-forge/components";
import Icon from "@/components/Icon";

type Props = { data?: { heading?: string; paragraphs?: string[] } };

/** The whole text shows without a script. On phones the script leaves only the first paragraph and shows the button for the others. */
const TextBlock = (props: Props) => (
  <section className="wrap grid gap-x-12 gap-y-4 py-12 md:py-16 lg:grid-cols-12">
    <div className="flex items-start justify-between gap-4 lg:col-span-4">
      <h2 id="text-block-heading" className="text-heading">{props?.data?.heading ?? ""}</h2>
      <button id="text-block-toggle" type="button" hidden aria-expanded="true" aria-controls="text-block-text" aria-labelledby="text-block-heading" className="group grid size-11 shrink-0 place-items-center text-brand md:hidden">
        <Icon name="chevron" className="size-6 transition-transform group-aria-expanded:rotate-180" />
      </button>
    </div>
    <div id="text-block-text" className="gap-12 space-y-4 text-steel max-md:data-short:[&>p+p]:hidden md:columns-2 lg:col-span-8">
      {(props?.data?.paragraphs ?? []).map((p) => <p>{p}</p>)}
    </div>
    <Script id="text-block-script">
      {(gDom: GDom) => {
        const text = gDom.geById("text-block-text"), button = gDom.geById("text-block-toggle");
        if (!text || !button || text.children.length < 2) return;
        const show = (all: boolean) => {
          text.toggleAttribute("data-short", !all);
          button.setAttribute("aria-expanded", String(all));
        };
        show(false);
        button.hidden = false;
        button.addEventListener("click", () => show(text.hasAttribute("data-short")));
      }}
    </Script>
  </section>
);
export default TextBlock;
