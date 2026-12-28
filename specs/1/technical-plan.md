# Technical plan: 1

- Size: large
- Risk: high

## Approach
The approved widgets keep their look and props. Handlers stop holding sample copy: they read Sanity once at build time and map it to those props. Behaviour is added in small `Script` blocks, on ids and `data-` attributes that are mostly there already.

- **Reused:** the ready-made parts `form`, `tracking`, `links` and `sanity`. `QuoteForm` and `CookieChoice` already have the markup they need.
- **Changed in the parts:** no event when the form is sent, because the Analytics section forbids it.
- **Native parts stay native:** the phone menu (popover) and the questions (`details`).
- **Enquiry list:** product addresses in `localStorage`, without duplicates. Damaged or blocked storage counts as empty and never breaks the page. The future cart page can use the same shared key.
- **Page order is fixed.** Editors change content, not the order of sections. The export block is the one with the supply map; the other two `textWithPicture` blocks follow their order.
- **Links to unbuilt pages** are typed addresses. The Studio's `link` type refuses `/about-us/` today, so its validation will accept addresses that start with one `/`.

**For the tech lead to decide**
1. The content model has no field for the drawings of beams and tubes. Default: the code picks them by product address and by the tag's fixed key, so new products and tags get no drawing. Alternative: approve one "Drawing" choice on each.
2. The form address is a new build setting, `QUOTE_FORM_URL`. It ends up in the public page, so it must not contain a secret. Add it and `GTM_ID` to `publicSettings` if agents and checks should see real values.
3. `sanityTest.projectId` is empty, so the test dataset cannot be filled. A live build needs `SANITY_PROJECT_ID` and `SANITY_DATASET`.

## Files
| File | Why |
| --- | --- |
| `package.json`, `bun.lock` | `groq-js` 2.0.4, development only: checks read the import file with it |
| `src/constants.ts` | Storage keys, event names, upload limits, waiting times, quote target |
| `src/services/sanity.ts`, `src/utils/content.ts` and its test | Copied part; links return `label`, as the widgets expect |
| `src/utils/settings.ts`, `src/utils/sections.ts`, with tests | Queries and mapping for site settings and page sections |
| `src/handlers/CommonHandler.ts`, `HomeDataHandler.ts` and its test | Call the mapping; sample copy goes |
| `src/components/FormScript.tsx`, `src/widgets/Tracking.tsx`, `PageLinks.tsx` | Copied parts |
| `MainLayout.tsx`, `streak.sitemap.json` | Place `Tracking` and `PageLinks` |
| `SiteHeader.tsx` | Escape, touch and `aria-expanded` for menus, lower header on scroll, cart number |
| `ProductTabs.tsx` | Add to enquiry, announcement, switching tabs by click and arrow keys |
| `Figures.tsx`, `LogoStrip.tsx`, `TextBlock.tsx` | Count once, slow strip with pause, expand on phones |
| `QuoteForm.tsx` | Form address, trap field, script |
| `Links.tsx`, and widgets with phone or quote links | `data-event` and `data-placement` for the three events |
| `TopBar.tsx`, `SiteHeader.tsx`, `SiteFooter.tsx`, `CertificateList.tsx` | Where missing: logo, hours, PDF and social links, hidden while empty |
| `studio/schemaTypes/`, `studio/structure/` | Types from the Content model; example `homeIntro` removed |
| `studio/import/1.ndjson`, `1-sample.ndjson` | Approved copy by recipe; samples for logos and articles only |
| `specs/1/analytics-report.md` | Proof of the tracking tests |

## Risks
- **Personal data:** the form sends name, phone and a file to an outside service the client has not named. Nothing is stored or logged by the site. Browser checks of type and size can be bypassed, so that service must check again. It must also accept `multipart/form-data` and requests from this domain.
- **Form fails, times out or has no address:** the failure message shows and the typed text stays.
- **Sanity unreachable or a required text missing:** the build stops with the field's name, and the live site stays as it was. Empty optional parts leave no gap.
- **Tracking:** nothing loads before "Accept" or without `GTM_ID`. An error in it cannot stop a link or the form. Tags inside the client's container are outside our control.
- **Header:** getting lower on scroll must not make the page jump or flicker near the top.
- **Speed:** all scripts are small and local; Tag Manager loads late. Lighthouse must stay at 95 or more.
- **Other pages:** none exist yet. Their links lead to 404 until they are built.

## Tests
- **Unit:** mapping of settings and sections, including missing references, empty lists, hidden items and wrong links; both handlers against the import file.
- **Browser scripts in `.agentic-run/`, on the running site:**
  - Menus by mouse, touch and keyboard; tabs; questions; reduced motion; 360, 768 and 1440 px.
  - Enquiry: new, repeated, after reload, with damaged and with blocked storage.
  - Form: empty, wrong file, over 10 MB, accepted, refused, no address. A local fake receiver checks every field and the file.
  - "Get a Quote" keeps typed text.
  - Tracking: the four tests of the `analytics` skill, with Tag Manager requests answered locally.
  - Changed copies of the import file: WhatsApp number, logos, articles, second tab, edited text (AC-15 to AC-17).
- **Page source:** final figures, all answers, whole company text, and every approved text compared with `content.csv`.
- **Checks:** `check-studio.mjs`, then the full `quality.mjs`.
