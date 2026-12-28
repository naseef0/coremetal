import { Script, type GDom } from "streak-forge/components";
import { ADDED_MESSAGE_MS, STORAGE } from "@/constants";

type Options = { storageKey: string; messageTime: number };
type Browser = { siteEnquiry?: AbortController };

/**
 * The enquiry list: product addresses in the visitor's browser. Put it once on each page, in the header.
 * Markup it works with: #enquiry-cart-count, any button with data-add-to-enquiry="/product/…/", and #enquiry-added inside a role="status".
 */
const EnquiryScript = () => (
  <Script id="enquiry-script" options={{ storageKey: STORAGE.enquiry, messageTime: ADDED_MESSAGE_MS }}>
    {(gDom: GDom, options: Options) => {
      const browser = window as unknown as Browser;
      // The development server does not announce that a page goes, so the listeners of the last one stop here as well.
      browser.siteEnquiry?.abort();
      const running = new AbortController(), { signal } = running;
      browser.siteEnquiry = running;
      gDom.addEventListener("sf:pageunload", () => running.abort(), { once: true });

      let unsaved: string[] | null = null; // Counts until the next page if the browser refuses to keep the list
      const read = (): string[] => {
        if (unsaved) return unsaved;
        try {
          const saved: unknown = JSON.parse(localStorage.getItem(options.storageKey) ?? "[]");
          return Array.isArray(saved) ? [...new Set(saved.filter((item): item is string => typeof item === "string" && item !== ""))] : [];
        } catch {
          return []; // Damaged or blocked
        }
      };
      const show = () => {
        const count = gDom.geById("enquiry-cart-count");
        if (count) count.textContent = String(read().length);
      };

      let timer: ReturnType<typeof setTimeout> | undefined;
      const announce = () => {
        const message = gDom.geById("enquiry-added"), banner = gDom.geById("cookie-banner");
        if (!message) return;
        // Above the cookie choice while that is open. 16 pixels of space between them
        if (message.parentElement) message.parentElement.style.bottom = banner && !banner.hidden ? `${banner.offsetHeight + 16}px` : "";
        clearTimeout(timer);
        message.hidden = true;
        // Shown again in the next frame, so a second product is announced too.
        requestAnimationFrame(() => (message.hidden = false));
        timer = setTimeout(() => (message.hidden = true), options.messageTime);
      };

      document.addEventListener("click", (event) => {
        const product = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-add-to-enquiry]")?.dataset.addToEnquiry : "";
        if (!product) return;
        const list = [...new Set([...read(), product])];
        try {
          localStorage.setItem(options.storageKey, JSON.stringify(list));
        } catch {
          unsaved = list;
        }
        show();
        announce();
      }, { signal });
      // Another tab, or a page that the browser kept while the list changed
      window.addEventListener("storage", show, { signal });
      window.addEventListener("pageshow", show, { signal });
      signal.addEventListener("abort", () => clearTimeout(timer));
      show();
    }}
  </Script>
);
export default EnquiryScript;
