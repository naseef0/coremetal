import { Script, type GDom } from "streak-forge/components";

type Props = { data?: { heading?: string; count?: number } };

const HomeIntro = (props: Props) => (
  <section className="p-6">
    <h1 className="text-3xl font-bold">{props?.data?.heading ?? ""}</h1>
    <p>
      Clicked <span id="home-intro-count">{props?.data?.count ?? 0}</span> times
    </p>
    <button id="home-intro-button" type="button" className="border px-4 py-2">Count</button>
    <Script id="home-intro-script" options={{ start: props?.data?.count ?? 0 }}>
      {(gDom: GDom, options: { start: number }) => {
        let count = options.start;
        const output = gDom.geById("home-intro-count");
        gDom.geById("home-intro-button")?.addEventListener("click", () => {
          count += 1;
          if (output) output.textContent = String(count);
        });
      }}
    </Script>
  </section>
);
export default HomeIntro;
