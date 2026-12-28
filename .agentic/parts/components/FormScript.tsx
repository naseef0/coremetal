import { Script, type GDom } from "streak-forge/components";
import { EVENTS, FORM_TIMEOUT_MS, UPLOAD } from "@/constants";

type Options = { form: string; event: string; trap: string; sent: string; timeout: number; extensions: string[]; maxBytes: number };

/** The hidden field that only automated senders fill in. */
const TRAP = "website";

export const FormTrap = ({ form }: { form: string }) => (
  <div aria-hidden="true" className="absolute size-px overflow-hidden opacity-0">
    <label htmlFor={`${form}-trap`}>Leave this field empty</label>
    <input id={`${form}-trap`} name={TRAP} type="text" tabIndex={-1} autocomplete="off" />
  </div>
);

/**
 * Checks and sends one form without leaving the page. The look stays in the widget. Put it after the form.
 * Markup it works with, for form="quote":
 * - <form id="quote-form" method="post" action={address || undefined} noValidate className="relative …"> with <FormTrap form="quote" /> inside. Without an address, sending always shows the failure.
 * - Each field has its own id. Its error is <p id="<field id>-error" hidden>, checked for required, type="email" and type="file".
 * - <button id="quote-send" type="submit">, <p id="quote-failed" role="alert" hidden>, <p id="quote-thanks" role="status" hidden>.
 * event: the analytics event of a form that was sent. It holds the form's name and nothing the visitor typed.
 */
const FormScript = ({ form, event = "generate_lead" }: { form: string; event?: string }) => (
  <Script id={`${form}-form-script`} options={{ form, event, trap: TRAP, sent: EVENTS.formSent, timeout: FORM_TIMEOUT_MS, ...UPLOAD }}>
    {(gDom: GDom, options: Options) => {
      type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
      const part = (name: string) => gDom.geById(`${options.form}-${name}`);
      const form = part("form") as HTMLFormElement | null, button = part("send"), failed = part("failed"), thanks = part("thanks");
      if (!form || !button || !failed || !thanks) return;
      const fields = [...form.querySelectorAll<Field>("input, select, textarea")].filter((field) => field.name && field.name !== options.trap);

      const isWrong = (field: Field) => {
        if (field instanceof HTMLInputElement && field.type === "file") {
          const files = [...(field.files ?? [])];
          return (field.required && !files.length) || files.some((file) => file.size > options.maxBytes || !options.extensions.some((end) => file.name.toLowerCase().endsWith(end)));
        }
        if (field instanceof HTMLInputElement && ["checkbox", "radio"].includes(field.type)) return !field.validity.valid;
        const value = field.value.trim();
        return (field.required && !value) || (field.type === "email" && Boolean(value) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value));
      };
      const mark = (field: Field, wrong: boolean) => {
        const error = gDom.geById(`${field.id}-error`);
        if (error) error.hidden = !wrong;
        if (wrong) {
          field.setAttribute("aria-invalid", "true");
          if (error) field.setAttribute("aria-describedby", error.id);
        } else {
          field.removeAttribute("aria-invalid");
          if (error) field.removeAttribute("aria-describedby");
        }
        return wrong;
      };
      // While typing, an error only goes away. New ones appear when the form is sent, except for a wrong file.
      fields.forEach((field) =>
        field.type === "file" ? field.addEventListener("change", () => mark(field, isWrong(field))) : field.addEventListener("input", () => isWrong(field) || mark(field, false)),
      );

      let sending = false;
      const lock = (on: boolean) => {
        sending = on;
        // Not "disabled": that would take the focus away from someone who uses the keyboard.
        button.setAttribute("aria-disabled", String(on));
        form.setAttribute("aria-busy", String(on));
      };
      const send = async () => {
        const address = form.getAttribute("action"), data = new FormData(form);
        // Someone real whose browser filled in the hidden field must learn that nothing was sent.
        if (!address || data.get(options.trap)) return false;
        data.delete(options.trap);
        fields.forEach((field) => field instanceof HTMLInputElement && field.type === "file" && !field.files?.length && data.delete(field.name));
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), options.timeout);
        try {
          return (await fetch(address, { method: "POST", body: data, headers: { Accept: "application/json" }, signal: stop.signal })).ok;
        } catch {
          return false; // No connection, refused or too late
        } finally {
          clearTimeout(timer);
        }
      };

      form.addEventListener("submit", async (submit) => {
        submit.preventDefault();
        if (sending) return;
        failed.hidden = thanks.hidden = true;
        const wrong = fields.filter((field) => mark(field, isWrong(field)));
        if (wrong[0]) return wrong[0].focus();
        lock(true);
        const sent = await send();
        lock(false);
        (sent ? thanks : failed).hidden = false;
        if (!sent) return;
        form.reset();
        document.dispatchEvent(new CustomEvent(options.sent, { detail: { event: options.event, form: options.form } }));
      });
    }}
  </Script>
);
export default FormScript;
