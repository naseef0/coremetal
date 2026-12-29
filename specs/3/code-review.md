# Code review: 3

## Findings
Level is `must fix`, `should fix` or `none`. Write one row with `none` if you found nothing.

| Level | Where | Problem | How to see it | Fix | Caused by |
| --- | --- | --- | --- | --- | --- |
| should fix | `src/handlers/HomeDataHandler.ts:20` | Still there from round 1: the structured data gets a `logo`, while the requirements say "SEO: No change", and no test covers it. | Compare the `Organization` data with `specs/3.md`, section SEO; the SEO report itself says that this logo is below Google's minimum height. | Remove the line until the client sends a larger logo, or have the requirements ask for it and test it. | seo |

## Earlier findings
- `src/widgets/Hero.tsx`, header loss typed in two files: solved at its cause. `--header-loss` in `src/common/styles/input.css:51` is calculated from the two header heights, and the desktop margin and both hero layers use it. It still equals 1.5rem, so the look is the same, and no typed copy is left in `src`.

## Not reviewed
- Nothing was run: the new CSS, the white line, contrast and the WhatsApp button at the seven widths were judged from the code only.
- Photos: only the logo and `home-hero` were opened in round 1, so the other descriptions were compared with the table in `specs/3.md`, not with the pictures.
- `studio/import/3.ndjson` was read in round 1 for pictures, descriptions and IDs; that its texts equal those of ticket 1 is left to the unit test.
