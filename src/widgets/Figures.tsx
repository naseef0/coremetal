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
    </section>
  );
};
export default Figures;
