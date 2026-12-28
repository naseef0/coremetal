# Code review: 3

## Findings
Level is `must fix`, `should fix` or `none`. Write one row with `none` if you found nothing.

| Level | Where | Problem | How to see it | Fix | Caused by |
| --- | --- | --- | --- | --- | --- |
| must fix | `src/widgets/Hero.tsx:17` | The height the header loses on scroll must match in two files but is typed in each: `-top-6` twice in `Hero.tsx` (picture box and shade) and `margin-bottom: 1.5rem` in `src/common/styles/input.css:115`, where nothing mentions the hero. | Make the header row or its scrolled margin differ by more than 24 px in `input.css`: the hero no longer reaches under the low header, and the white line of AC-8 returns without an error. | Define the value once as a CSS variable in `input.css`, and use it for the desktop margin and for both layers in `Hero.tsx`. The look stays the same. | js-developer |
| should fix | `src/handlers/HomeDataHandler.ts:20` | The structured data gets a `logo`, while the requirements say "SEO: No change", and no test covers it. | Compare the `Organization` data with `specs/3.md`, section SEO; the SEO report itself says that this logo is below Google's minimum height. | Remove the line until the client sends a larger logo, or have the requirements ask for it and test it. | seo |

## Earlier findings
First review

## Not reviewed
- Photos: only the logo and `home-hero` were opened, so the other descriptions were compared with the table in `specs/3.md`, not with the pictures.
- Nothing was run: contrast, the white line and the WhatsApp button at the seven widths were judged from the code only.
- `studio/import/3.ndjson` was read for pictures, descriptions and IDs; that its texts equal those of ticket 1 is left to the unit test.
