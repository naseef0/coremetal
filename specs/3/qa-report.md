# QA report: 3

- Commit tested: 19450d3
- Sizes tested: phone 390x844, desktop 1440x900, and the widths that the criteria name

## Results
`pictures` is `tests/e2e/3-pictures.e2e.ts`, `scroll` is `tests/e2e/3-header-scroll.e2e.ts`, `whatsapp` is `tests/e2e/3-whatsapp.e2e.ts`, which starts a second copy of the site with a made-up number.

| Criterion | Result | Test or evidence | Caused by |
| --- | --- | --- | --- |
| AC-1 | PASS | pictures: 320, 390, 768, 1024, 1440 and 1920 px | |
| AC-2 | PASS | pictures: 320 and 390 px | |
| AC-3 | PASS | pictures | |
| AC-4 | PASS | pictures: all 24 places against the approved table | |
| AC-5 | PASS | pictures: 320, 767, 768 and 1440 px | |
| AC-6 | PASS | pictures: lightest pixel behind each line of text | |
| AC-7 | PASS | pictures, and all 23 photos compared with their descriptions by eye | |
| AC-8 | PASS | scroll: every frame, slowly, quickly and at once, and 13 stops | |
| AC-9 | PASS | scroll | |
| AC-10 | PASS | whatsapp: 36 points around the button | |
| AC-11 | PASS | whatsapp: all seven widths, also with the product row moved sideways | |
| AC-12 | PASS | whatsapp: all seven widths, the chat address, and no number | |
| AC-13 | PASS | pictures: 13 places. Compared with the old map, only bars in Iran changed | |
| AC-14 | PASS | `tests/e2e/1-home.e2e.ts` AC-1, and pictures for texts that are not approved | |
| AC-15 | PASS | pictures, and 1-home AC-24 for the colour. All sections match commit ff5e2b8 at six widths | |
| AC-16 | PASS | whatsapp, and `tests/e2e/1-form-tracking.e2e.ts` AC-18 to AC-22 | |

## Design
| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| should fix | Header, 1440 px | The ® pushes the logo's letters down: their middle is about 3 px below that of the menu text and icons. Approved so | Letters on the middle line of the menu text | ui-developer |
| should fix | Floating WhatsApp button, 1440 px, once a number is given | It covers the arrow of "View Products" in the category rows as they pass under it. The criteria name only the product rows. Approved so | Hidden beside the category rows too, or further into the margin | ui-developer |

## Sections looked at
| Section | Sizes | Faults |
| --- | --- | --- |
| All other sections | unchanged | none |
| Phone menu | phone | none |
| Products menu | desktop | none |
| Low header at 61 px | desktop | none beyond the logo's letters, see Design |
| Floating button, with a made-up number | phone, desktop | arrow of "View Products", see Design |

## Measured
| Measured | Fault or fine | Why |
| --- | --- | --- |
| Nothing changed | none | Same as the approved design |

## Bugs
None

## Not tested
- A real Sanity project: none is set up. In a dataset that already has the documents of ticket 1, the import with `--missing` skips the new pictures and logo, as the technical plan says.
- The client's own photos and logo file, which must replace the stand-ins before launch.
- The tags inside Tag Manager and a real WhatsApp chat: the tests answer these requests.
