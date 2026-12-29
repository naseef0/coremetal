# Technical plan: 3

- Size: small
- Risk: low

## Approach
The screens are ready, but the photos and the logo are swapped in by temporary code. They move to the place where editors change them: the Studio's import file. No new types, fields, dependencies or services.

- `studio/import/3.ndjson` holds the documents of ticket 1 whose pictures change, complete and with the same IDs, so they replace the earlier ones. Only pictures and their descriptions differ. The logo is added to Site settings.
- `stand-ins.ts` and `CLIENT_LOGO` go. Without a logo in Site settings the name shows as text, as the Studio tells editors.
- The header's scroll distances and the WhatsApp button are built already, and are only tested here.

## Files
| File | Why |
| --- | --- |
| `studio/import/3.ndjson` | Logo, 23 photo files and their descriptions |
| `src/utils/stand-ins.ts` | Removed |
| `src/utils/content.ts`, `src/constants.ts` | No longer use the temporary parts |
| `src/widgets/SiteHeader.tsx` | Logo from Site settings, else the name as text |
| `src/utils/settings.ts` | Logo size in the shape of the client's logo, sharp on phones |
| `src/handlers/HomeDataHandler.test.ts` | Tests the site with both import files |

The grey SVG boxes stay in `public/`: the import file of ticket 1 names them, and its check fails without them.

## Risks
- **Saved data:** nothing here writes to Sanity. In a dataset that already has ticket 1, `--missing` skips these documents. A person must then replace them, which also overwrites what editors changed in them.
- **Until the import:** a site built from Sanity shows the pictures and logo that are there.
- **Speed:** photos are heavier than grey boxes. Lighthouse must stay at 95 or more.

## Tests
- **Unit:** every place has its photo and description, only Engineering is grey, the logo is there, and all texts equal those of ticket 1.
- **Browser script in `.agentic-run/`:** logo and photos undistorted, header low at 61 px and high below 60, no gap under it, and the WhatsApp button at seven widths with a sample number.
- **Checks:** the full `quality.mjs`.
