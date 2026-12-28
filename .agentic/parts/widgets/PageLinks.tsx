import { Script, type GDom } from "streak-forge/components";

/** Links to a place on this page, such as /#contact, scroll there without loading the page again, so typed text stays. */
const PageLinks = () => (
  <Script id="page-links-script">
    {(_gDom: GDom) => {
      document.querySelectorAll<HTMLAnchorElement>('a[href*="#"]').forEach((link) =>
        link.addEventListener("click", (event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
          const url = new URL(link.href);
          const target = url.origin === location.origin && url.pathname === location.pathname && url.hash ? document.getElementById(url.hash.slice(1)) : null;
          if (!target) return;
          event.preventDefault();
          event.stopPropagation();
          // The phone menu must close first: it gives the focus back to its button.
          const panel = link.closest<HTMLElement>("[popover]");
          if (panel?.matches(":popover-open")) panel.hidePopover();
          history.replaceState(history.state, "", url.hash);
          target.scrollIntoView();
          target.focus({ preventScroll: true });
        }),
      );
    }}
  </Script>
);
export default PageLinks;
