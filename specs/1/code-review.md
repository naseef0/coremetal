# Code review: 1

## Findings
Level is `must fix`, `should fix` or `none`. Write one row with `none` if you found nothing.

| Level | Where | Problem | How to see it | Fix | Caused by |
| --- | --- | --- | --- | --- | --- |
| must fix | src/utils/content.ts:56 | An optional picture that holds a description but no file stops the whole build with "has no picture". The Studio accepts and publishes it, because optional `pictureField`, `seo.image`, `shareImage` and the items of `reasons.pictures` have no check. The callers in `settings.ts` and `sections.ts` test only whether the object exists (`raw.logo`, `s.phonePicture`, `c.logo`, `a.picture`, `raw.seo.image`, `raw.shareImage`). | In Site settings, fill in the logo's Description without a file, or remove the file and keep its Description, then publish: `raw.logo` is `{alt, asset: null}`, `picture()` throws, and no later edit reaches the site. The field itself promises "The company name shows while this is empty". | Add one `optionalPicture` helper beside `optionalLink` that returns undefined without `asset` and `localFile`, and use it for every optional picture. Skip or refuse in the Studio an item of `reasons.pictures` without a file. Add a unit test with only `alt`. | js-developer |
| should fix | src/widgets/SiteHeader.tsx:20 | `MegaMenu` writes `href={group.href}` and `href={l.href}` by hand instead of `linkTo`, so `newTab` and the quote and phone events are lost in the wide menu. | Turn on "Show the product list (PDF) in this submenu" for Products and upload the file: the PDF opens in the same tab, while the same link in a short menu and on phones opens a new one. | Use `{...linkTo(l)}` in `MegaMenu`, as `Dropdown` does, and in the legal links of `SiteFooter.tsx`. | js-developer |
| should fix | studio/schemaTypes/documents/page.ts:26 | The page address refuses a slash at the end, but every approved address and `addressField` in `objects/fields.ts` require one. `loadPage` compares the path exactly and builds the canonical link from it. | Enter `/about-us/` as the address of a new page: the Studio refuses it. With `/about-us`, `loadPage("/about-us/")` finds nothing, and links chosen as a page differ from the typed `/about-us/`. | Require the end slash here too (`/` or `/about-us/`) and change the example in the description. | js-developer |
| should fix | studio/schemaTypes/blocks/reasons.ts:6 | The icon names are typed here and again in `ICONS` in `src/widgets/Reasons.tsx`, and `ICONS[...] ?? null` hides a difference. | Add or rename an icon in the Studio list only: the point shows an empty space and no check fails. | Stop the build in `sections.ts` on an unknown icon name, or add a unit test that compares both lists. | js-developer |

## Earlier findings
First review

## Not reviewed
- `specs/1/source/`, the screenshots, the design and SEO reports and `studio/import/1-sample.ndjson`: source material, reports and sample data.
- `public/fonts/archivo-latin-400-800.woff2`: binary file.
- Nothing was run: findings come from reading the code. `node_modules` is not installed here, so `addResourceToBody` in `Tracking.tsx` was not checked against Streak.js.
