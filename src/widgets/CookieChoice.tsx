type Props = { data?: { text?: string; accept?: string; decline?: string } };

/** Hidden until a script finds that the visitor has not chosen yet. Both answers have the same weight. */
const CookieChoice = (props: Props) => {
  const d = props?.data;
  return (
    <div id="cookie-banner" hidden tabIndex={-1} role="region" aria-label={d?.text} className="fixed inset-x-0 bottom-0 z-50 border-t-4 border-brand bg-white shadow-[0_-8px_30px_rgb(30_37_43/0.2)] outline-none">
      <div className="wrap flex flex-col gap-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:flex-row md:items-center md:justify-between">
        <p className="max-w-2xl text-[0.9375rem]">{d?.text ?? ""}</p>
        <div className="flex gap-3">
          <button id="cookie-decline" type="button" className="btn btn-quiet grow">{d?.decline ?? ""}</button>
          <button id="cookie-accept" type="button" className="btn btn-quiet grow">{d?.accept ?? ""}</button>
        </div>
      </div>
    </div>
  );
};
export default CookieChoice;
