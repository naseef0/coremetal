import Icon from "@/components/Icon";
import FormScript, { FormTrap } from "@/components/FormScript";
import { linkTo, WhatsAppLink } from "@/components/Links";
import { UPLOAD } from "@/constants";
import type { LinkItem, WhatsApp } from "@/types";

type Labels = { name: string; company: string; phone: string; emirate: string; products: string; quantity: string; file: string };
type Props = {
  data?: {
    heading?: string; text?: string; callText?: string; phone?: LinkItem; whatsapp?: WhatsApp;
    /** The address that receives the form. Without it, sending shows the failure message. */
    action?: string;
    labels?: Partial<Labels>; emirates?: string[]; button?: string;
    messages?: { thanks?: string; required?: string; file?: string; failed?: string };
  };
};

const Field = ({ id, label, error, wide = false, children }: { id: string; label?: string; error?: string; wide?: boolean; children: unknown }) => (
  <div className={wide ? "sm:col-span-2" : ""}>
    <label htmlFor={id} className="mb-1.5 block text-[0.9375rem] font-semibold">{label ?? ""}</label>
    {children as never}
    {error ? (
      <p id={`${id}-error`} hidden className="mt-1.5 flex items-center gap-2 text-small font-semibold">
        <span aria-hidden="true" className="grid size-4.5 shrink-0 place-items-center rounded-full bg-graphite text-xs text-white">!</span>
        {error}
      </p>
    ) : null}
  </div>
);

/** Target of /#quote. The markup and the messages are here; checking and sending come from a script. */
const QuoteForm = (props: Props) => {
  const d = props?.data, l = d?.labels ?? {}, m = d?.messages ?? {};
  const text = (id: string, name: string, more: Record<string, unknown> = {}) => <input id={id} name={name} type="text" className="field" {...more} />;
  const required = (id: string) => ({ required: true, "aria-describedby": `${id}-error` });
  return (
    <section id="quote" tabIndex={-1} className="bg-brand py-12 outline-none md:py-20" data-placement="quote">
      <div className="wrap grid gap-x-14 gap-y-8 lg:grid-cols-12">
        <div className="on-dark text-white lg:col-span-5">
          <h2 className="text-display">{d?.heading ?? ""}</h2>
          <p className="mt-5 max-w-md text-lead">{d?.text ?? ""}</p>
          <p className="mt-3 text-lead">
            {d?.callText ?? ""}{" "}
            {d?.phone ? <a {...linkTo(d.phone)} className="font-bold whitespace-nowrap tabular-nums underline decoration-2 underline-offset-4 hover:no-underline">{d.phone.label}</a> : null}
          </p>
          <WhatsAppLink whatsapp={d?.whatsapp} label={d?.whatsapp?.buttonLabel} className="btn btn-quiet mt-6" />
        </div>
        <div className="bg-white p-5 md:p-8 lg:col-span-7">
          <form id="quote-form" method="post" encType="multipart/form-data" action={d?.action || undefined} noValidate className="relative grid gap-x-5 gap-y-5 sm:grid-cols-2">
            <FormTrap form="quote" />
            <Field id="quote-name" label={l.name} error={m.required}>{text("quote-name", "name", { autocomplete: "name", ...required("quote-name") })}</Field>
            <Field id="quote-company" label={l.company} error={m.required}>{text("quote-company", "company", { autocomplete: "organization", ...required("quote-company") })}</Field>
            <Field id="quote-phone" label={l.phone} error={m.required}>{text("quote-phone", "phone", { type: "tel", autocomplete: "tel", ...required("quote-phone") })}</Field>
            <Field id="quote-emirate" label={l.emirate} error={m.required}>
              <select id="quote-emirate" name="emirate" className="field" autocomplete="address-level1" {...required("quote-emirate")}>
                <option value="" />
                {(d?.emirates ?? []).map((e) => <option value={e}>{e}</option>)}
              </select>
            </Field>
            <Field id="quote-products" label={l.products} wide>
              <textarea id="quote-products" name="products" rows={3} className="field block" />
            </Field>
            <Field id="quote-quantity" label={l.quantity}>{text("quote-quantity", "quantity", { autocomplete: "off" })}</Field>
            <Field id="quote-file" label={l.file} error={m.file}>
              <input id="quote-file" name="file" type="file" accept={UPLOAD.extensions.join()} aria-describedby="quote-file-error" className="field" />
            </Field>
            <div className="sm:col-span-2">
              <button id="quote-send" type="submit" className="btn btn-main w-full sm:w-auto sm:px-10">{d?.button ?? ""}</button>
              <p id="quote-failed" role="alert" hidden className="mt-4 border-s-4 border-graphite bg-mist px-4 py-3 font-semibold">{m.failed ?? ""}</p>
              <p id="quote-thanks" role="status" hidden className="mt-4 flex gap-3 border-s-4 border-brand bg-mist px-4 py-3 font-semibold"><Icon name="tick" className="mt-0.5 size-5 text-brand" />{m.thanks ?? ""}</p>
            </div>
          </form>
          <FormScript form="quote" />
        </div>
      </div>
    </section>
  );
};
export default QuoteForm;
