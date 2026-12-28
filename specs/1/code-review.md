# Code review: 1

## Findings
Level is `must fix`, `should fix` or `none`. Write one row with `none` if you found nothing.

| Level | Where | Problem | How to see it | Fix | Caused by |
| --- | --- | --- | --- | --- | --- |
| none | - | - | - | - | - |

## Earlier findings
- must fix, `src/utils/content.ts` (optional picture without a file stops the build): solved at its cause. `optionalPicture` checks the file, and the logo, both share images, phone picture, certificate logo, article picture and `reasons.pictures` all use it. The unit tests cover each of them.
- should fix, `src/widgets/SiteHeader.tsx` (links without `linkTo`): solved in the wide menu, and also in the menu items and the footer's legal links.
- should fix, `studio/schemaTypes/documents/page.ts` (end slash): solved. The home page `/` in the import file still passes the rule.
- should fix, `studio/schemaTypes/blocks/reasons.ts` (icon names): solved. An unknown icon stops the build, and the types tie the drawings to `REASON_ICONS`.

## Not reviewed
- `specs/1/source/`, the screenshots, the design and SEO reports and most of `studio/import/`: source material, reports and content. In the import files, only addresses and icon names were checked.
- `public/fonts/archivo-latin-400-800.woff2`: binary file.
- Nothing was run: this review comes from reading the code. `node_modules` is not installed here, so `addResourceToBody` in `Tracking.tsx` was not checked against Streak.js; the `analytics` skill says that it works.
