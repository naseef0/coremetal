import { Script, type GDom } from "streak-forge/components";
import { COUNT_UP_MS } from "@/constants";

type Props = { data?: { figures?: { value: string; label: string }[] } };

/** One to four figures. The final values are in the page, so it is complete without the count. */
const Figures = (props: Props) => {
  const figures = (props?.data?.figures ?? []).slice(0, 4);
  if (!figures.length) return <></>;
  return (
    <section id="figures" className="bg-graphite text-white">
      <dl className={`wrap grid grid-cols-2 ${figures.length > 2 ? "lg:flex" : "md:flex"}`}>
        {figures.map((f) => (
          <div className="flex grow basis-0 flex-col-reverse justify-end gap-x-5 border-t border-white/25 py-5 pe-4 md:flex-row-reverse md:items-center md:border-0">
            <dt className="max-w-[9em] text-body leading-tight md:text-sub">{f.label}</dt>
            <dd className="text-[clamp(2rem,1.2rem_+_3vw,3.75rem)] leading-none font-bold tracking-tight tabular-nums" data-figure>{f.value}</dd>
          </div>
        ))}
      </dl>
      <Script id="figures-script" options={{ time: COUNT_UP_MS }}>
        {(gDom: GDom, options: { time: number }) => {
          const section = gDom.geById("figures");
          if (!section || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          let frame = 0;
          const count = () => {
            const figures = [...section.querySelectorAll<HTMLElement>("[data-figure]")].flatMap((element) => {
              const final = element.textContent ?? "", number = /\d[\d,]*(?:\.\d+)?/.exec(final)?.[0];
              if (!number) return [];
              // The width of the final value, so nothing beside it moves
              element.style.minWidth = `${element.offsetWidth}px`;
              const digits = number.split(".")[1]?.length ?? 0;
              const format = new Intl.NumberFormat("en-US", { useGrouping: number.includes(","), minimumFractionDigits: digits, maximumFractionDigits: digits });
              return [{ element, final, number, value: Number(number.replace(/,/g, "")), format }];
            });
            const start = performance.now();
            const step = (now: number) => {
              const part = Math.min(1, Math.max(0, (now - start) / options.time)), eased = 1 - (1 - part) ** 3;
              figures.forEach((f) => (f.element.textContent = part < 1 ? f.final.replace(f.number, f.format.format(f.value * eased)) : f.final));
              if (part < 1) frame = requestAnimationFrame(step);
            };
            step(start);
          };
          const watcher = new IntersectionObserver((entries) => {
            if (!entries.some((entry) => entry.isIntersecting)) return;
            watcher.disconnect();
            count();
          }, { threshold: 0.4 });
          watcher.observe(section);
          gDom.addEventListener("sf:pageunload", () => {
            watcher.disconnect();
            cancelAnimationFrame(frame);
          }, { once: true });
        }}
      </Script>
    </section>
  );
};
export default Figures;
