import { Script, type GDom } from "streak-forge/components";
import { ANALYTICS_DELAY_MS, EVENTS, STORAGE } from "@/constants";

type Props = { data?: { tagManagerId?: string; /** False only if the client confirmed in the requirements that no consent is needed */ consent?: boolean } };
type Options = { id: string; consent: boolean; storageKey: string; formSent: string; delay: number };
/** Exists in Streak.js, but not in its types. */
type Loader = { addResourceToBody(url: string, options: { async: boolean }): void };
type Browser = { dataLayer?: Record<string, unknown>[]; siteTracking?: AbortController; siteTagManager?: boolean };

/**
 * The cookie choice, Google Tag Manager and its events. With consent, nothing loads and nothing is kept before "Accept".
 * Markup it works with:
 * - Banner: id="cookie-banner" hidden tabIndex={-1}, with buttons cookie-accept and cookie-decline. A button cookie-settings anywhere opens it again.
 * - Clicks: data-event="phone_click" on a link or button, data-event-params={JSON.stringify({ product })}, and data-placement="footer" on it or around it.
 * - A form that was sent: FormScript announces it.
 */
const Tracking = (props: Props) => (
  <Script
    id="tracking-script"
    options={{ id: props?.data?.tagManagerId ?? "", consent: props?.data?.consent ?? true, storageKey: STORAGE.consent, formSent: EVENTS.formSent, delay: ANALYTICS_DELAY_MS }}
  >
    {(gDom: GDom, options: Options) => {
      const browser = window as unknown as Browser;
      // The development server does not announce that a page goes, so the listeners of the last one stop here as well.
      browser.siteTracking?.abort();
      const running = new AbortController(), { signal } = running;
      browser.siteTracking = running;
      gDom.addEventListener("sf:pageunload", () => running.abort(), { once: true });

      let choice: string | null = null; // Counts until the next page if the browser refuses to keep it
      const consent = () => {
        try {
          return localStorage.getItem(options.storageKey) ?? choice;
        } catch {
          return choice;
        }
      };
      const keep = (value: string) => {
        choice = value;
        try {
          localStorage.removeItem(options.storageKey);
          localStorage.setItem(options.storageKey, value);
        } catch {
          // Storage is blocked or full: "choice" holds the answer
        }
      };
      const allowed = () => Boolean(options.id) && (!options.consent || consent() === "accepted");

      const load = () => {
        if (!allowed() || browser.siteTagManager) return;
        browser.siteTagManager = true;
        (browser.dataLayer ??= []).push({ "gtm.start": Date.now(), event: "gtm.js" });
        (gDom as unknown as Loader).addResourceToBody(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(options.id)}`, { async: true });
      };
      const send = (event: string, parameters: Record<string, unknown>) => {
        if (allowed()) (browser.dataLayer ??= []).push({ event, page: location.pathname, ...parameters });
      };

      const banner = gDom.geById("cookie-banner"), settings = gDom.geById("cookie-settings");
      let reopened = false;
      const close = () => {
        if (banner) banner.hidden = true;
        if (reopened) settings?.focus();
        reopened = false;
      };
      if (banner) banner.hidden = !options.consent || consent() !== null;
      settings?.addEventListener("click", () => {
        if (!banner) return;
        reopened = true;
        banner.hidden = false;
        banner.focus();
      });
      gDom.geById("cookie-accept")?.addEventListener("click", () => {
        keep("accepted");
        close();
        load();
      });
      gDom.geById("cookie-decline")?.addEventListener("click", () => {
        keep("declined");
        close();
        const parts = location.hostname.split("."), domains = ["", ...parts.map((_, i) => `; domain=.${parts.slice(i).join(".")}`)];
        document.cookie
          .split(";")
          .map((cookie) => (cookie.split("=")[0] ?? "").trim())
          .filter((name) => /^_(ga|gid|gat|gcl)/.test(name))
          .forEach((name) => domains.forEach((domain) => (document.cookie = `${name}=; max-age=0; path=/${domain}`)));
        // A loaded Tag Manager cannot be taken out of the page, only left behind.
        if (browser.siteTagManager) location.reload();
        else delete browser.dataLayer;
      });

      // Before other click listeners, because links to a place on this page stop the click there.
      document.addEventListener(
        "click",
        (event) => {
          const found = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-event]") : null;
          if (!found?.dataset.event) return;
          let parameters = {};
          try {
            parameters = JSON.parse(found.dataset.eventParams ?? "{}");
          } catch {
            // Tracking must never break a link
          }
          send(found.dataset.event, { placement: found.closest<HTMLElement>("[data-placement]")?.dataset.placement ?? "page", ...parameters });
        },
        { capture: true, signal },
      );
      document.addEventListener(options.formSent, (event) => {
        const { event: name, form } = (event as CustomEvent<{ event: string; form: string }>).detail;
        send(name, { form_name: form });
      }, { signal });

      if (!allowed()) return;
      const timer = setTimeout(load, options.delay);
      signal.addEventListener("abort", () => clearTimeout(timer));
      ["scroll", "pointerdown", "keydown"].forEach((type) => window.addEventListener(type, load, { once: true, passive: true, signal }));
    }}
  </Script>
);
export default Tracking;
