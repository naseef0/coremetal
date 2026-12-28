---
name: streakjs
description: Rules and guides for building Streak.js (streak-forge) websites. Use for any work on streak.sitemap.json, src/handlers, src/layouts, src/widgets or Script blocks, for new sites from an architecture sheet, for converting an existing site to Streak.js, for v4 upgrades, and for Sanity content.
---
# Streak.js profile

Streak.js renders every page to static HTML at build time. No framework runs in the browser.

## Read next
| Task | File |
| --- | --- |
| New site or section from a sheet | [references/new-site.md](references/new-site.md) |
| Rebuild an existing live site | [references/conversion.md](references/conversion.md) |
| Project on v3 or earlier | [references/upgrade-v4.md](references/upgrade-v4.md) |
| Figma design | [references/design-from-figma.md](references/design-from-figma.md) |
| Form, cookie choice, tracking, links to a place on the page, connection to Sanity | [references/parts.md](references/parts.md) |
| Speed, Lighthouse 95+ | [references/performance.md](references/performance.md) |
| CMS content, shop data | [references/sanity.md](references/sanity.md) |
| Sanity Studio, content types, languages, import file | [references/sanity-studio.md](references/sanity-studio.md) |

## Version
Use the exact version in `.agentic/config.json` (`streakForge.version`), with no `^`, and commit `bun.lock`. Do not change versions inside a feature ticket.

## How a page fits together
| Piece | Place | Must match |
| --- | --- | --- |
| Page | `streak.sitemap.json`: `url` and `renderConfig` | Unique `renderId` |
| Handler | `src/handlers/<dataHandler>.ts` | `renderConfig.dataHandler` |
| Layout | `src/layouts/<rootLayout>.tsx` | `renderConfig.rootLayout` |
| Widget | `src/widgets/<type>.tsx` | Widget `type` |
| Slot | `<WidgetPlaceholder id type />` in the layout | Widget `id` and `type` |
| Data | Handler return key | Widget `id` |

Every page needs `version`; projects use `"1.0.0"`. Without it `dev` works but `build` fails. All names are case-sensitive. `Middleware.ts` and `CommonHandler.ts` are reserved handler names.

```json
{
  "url": "/about",
  "renderConfig": {
    "renderId": "aboutRenderId",
    "version": "1.0.0",
    "metadata": {},
    "dataHandler": "AboutDataHandler",
    "rootLayout": "MainLayout",
    "widgets": [
      { "id": "PageHead", "type": "PageHead" },
      { "id": "AboutIntro", "type": "AboutIntro" }
    ]
  }
}
```

```ts
// src/handlers/AboutDataHandler.ts
const AboutDataHandler = async () => ({
  status: 200,
  PageHead: { title: "About us | Client", description: "Who we are." },
  AboutIntro: { heading: "About us", years: 20 },
});
export default AboutDataHandler;
```

```tsx
// src/widgets/AboutIntro.tsx
import { Script, type GDom } from "streak-forge/components";

type Props = { data?: { heading?: string; years?: number } };

const AboutIntro = (props: Props) => (
  <section>
    <h1>{props?.data?.heading ?? ""}</h1>
    <span id="about-years">{props?.data?.years ?? 0}</span>
    <Script id="about-years-script" options={{ years: props?.data?.years ?? 0 }}>
      {(gDom: GDom, options: { years: number }) => {
        const el = gDom.geById("about-years");
        if (el) el.textContent = String(options.years);
      }}
    </Script>
  </section>
);
export default AboutIntro;
```

## Rules
- **`"loadingStrategy": "lazy"` leaves an empty placeholder** until scripts run. Never use it for a section with content. See the `seo-geo` skill.
- **Titles and descriptions** come from the handler, under the head widget's id (often `PageHead` or `AppHead`). Follow the project's existing head widget.
- **Handlers** return `status: 200`. One that throws stops its page from rendering. Use a tested fallback, or fail on purpose with a clear message.
- **No React.** Do not import it. No hooks: widgets render once, at build time.
- **Guard data:** `props?.data?.x ?? fallback`.
- **Script blocks are isolated.** They cannot use outside variables or imports. Pass values through `options`. Everything in them is public.
- **IDs are unique per page.** Prefix them with the widget name.
- **Clean up.** Scripts run again after navigation. Remove listeners on `document` or `window`, and clear timers, on `sf:pageunload`. Do not bind twice.
- **Links to a place on the same page, such as `#contact`.** On the development server, a click on one loads the page body again and empties a half-filled form. Built pages do not. The ready-made `PageLinks.tsx` prevents that, see `references/parts.md`. The target needs `tabindex="-1"`.
- **Browser libraries** are committed under `public/assets/js/` and loaded with `gDom.loadPackage`. No remote scripts, unless the requirements list one, such as analytics.
- **Page data mapping** stays in the page's handler. `src/utils/` is for shared helpers, and `src/constants.ts` for values that several files share.
- **Imports** use the project's alias (`@/…`) where it has one. **Icons** follow the project's existing icon components.
- Follow the project's own `CLAUDE.md` and `AGENTS.md` for style. Where older code conflicts with v4, follow v4.

## Commands
| Command | Use |
| --- | --- |
| `node .agentic/scripts/with-site.mjs <script>` | Starts the site, runs your script while it is up, and stops it. The script reads the address from `process.env.SITE_URL`. Use this for screenshots. A site started with `bun run dev` in one command cannot be reached from the next |
| `bunx streak-forge validate` | Finds `Script` blocks that use outside variables. Nothing else |
| `node .agentic/scripts/check-structure.mjs` | Checks the names in the table above |
| `bunx streak-forge build` | Renders every page and fails on broken ones. Does not start the site |
| `bun test` | Unit tests |
| `node .agentic/scripts/quality.mjs --ticket <id>` | All checks, as CI runs them |

**Never run `streak-forge dev-build`.** It sends pages to a remote build service.

`bun test` picks up `*.test.ts` and `*.spec.ts`, so name browser tests `*.e2e.ts`.
