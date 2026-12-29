import { ArrowLink, Button } from "@/components/Links";
import type { LinkItem, Picture } from "@/types";

type Certificate = { name: string; detail?: string; /** "Valid until 31 January 2028" */ valid?: string; link?: LinkItem; logo?: Picture };
type Props = { data?: { heading?: string; text?: string; certificates?: Certificate[]; button?: LinkItem } };

/** One solid blue band. More certificates stand below each other in the middle column. */
const CertificateList = (props: Props) => {
  const d = props?.data, certificates = d?.certificates ?? [];
  if (!certificates.length) return <></>;
  return (
    <section className="on-dark bg-brand py-13.5 text-white md:py-15.5 lg:py-17.5">
      <div className="wrap">
        <div className="grid items-center gap-x-12 gap-y-6 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-heading">{d?.heading ?? ""}</h2>
            <p className="mt-2">{d?.text ?? ""}</p>
          </div>
          <ul className="space-y-4 lg:col-span-5">
            {certificates.map((c) => (
              <li className="flex items-center gap-6">
                {c.logo ? <img src={c.logo.src} width={c.logo.width} height={c.logo.height} alt={c.logo.alt ?? ""} loading="lazy" className="h-20 w-auto max-w-32 object-contain" /> : null}
                <div>
                  <h3 className="text-title">{c.name}</h3>
                  {c.detail ? <p className="font-semibold">{c.detail}</p> : null}
                  {c.valid ? <p>{c.valid}</p> : null}
                  <ArrowLink link={c.link} about={c.name} />
                </div>
              </li>
            ))}
          </ul>
          <div className="lg:col-span-3 lg:justify-self-end"><Button link={d?.button} quiet /></div>
        </div>
      </div>
    </section>
  );
};
export default CertificateList;
