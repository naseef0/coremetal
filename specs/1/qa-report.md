# QA report: 1

- Commit tested: d34105b
- Sizes tested: phone 390x844, desktop 1440x900. AC-4 also at 360, 768 and 1440

## Results
`home` is `tests/e2e/1-home.e2e.ts`, `form` is `tests/e2e/1-form-tracking.e2e.ts`. `variant` is `tests/variant/1-other-content.mjs`: the site with a changed copy of the import file. Its first lines say how to run it.

| Criterion | Result | Test or evidence | Caused by |
| --- | --- | --- | --- |
| AC-1 | PASS | home: every approved row and link of `content.csv`, and no hidden item visible | |
| AC-2 | PASS | home | |
| AC-3 | PASS | home: every visible button, and the phone menu | |
| AC-4 | PASS | home: 360, 768 and 1440 px | |
| AC-5 | PASS | home: all four menus | |
| AC-6 | PASS | home | |
| AC-7 | PASS | home | |
| AC-8 | PASS | home: browser with scripts off | |
| AC-9 | PASS | home: also with a damaged saved list | |
| AC-10 | PASS | home: click, Enter and Space on all six | |
| AC-11 | PASS | form: all together, and each field alone | |
| AC-12 | PASS | form: exactly 10 MB is accepted, one byte more is not | |
| AC-13 | PASS | form, and variant with the address from `QUOTE_FORM_URL` | |
| AC-14 | PASS | form: error 500, no connection, no address | |
| AC-15 | PASS | home without a number; variant with one, all six places | |
| AC-16 | PASS | home without entries; variant with logos, articles and a second tab | |
| AC-17 | PASS | variant: edited heading, link, picture and product show | |
| AC-18 | PASS | form: also after a reload, a scroll and 10 seconds | |
| AC-19 | PASS | form: also on the next visit | |
| AC-20 | PASS | form: top bar, quote section, footer, phone menu | |
| AC-21 | PASS | variant: all six places, with the product on product cards only | |
| AC-22 | PASS | form: header, opening, stockyards, phone menu | |
| AC-23 | PASS | form: also none for failed and sent forms | |
| AC-24 | PASS | home: computed colours of every element | |
| AC-25 | PASS | home, and variant for the logo strip | |

## Design

| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| should fix | All 24 pictures, all sizes | Plain grey stand-ins, also in the opening. The design report calls this `must fix`; the design was approved with them, and no code change solves it | The client's photos, or the photo step run again with its key, before release | Photo step, client question 23 |
| should fix | Header, 320 px, once a wide logo is given | A logo 176 px wide pushes the menu button to 336 px: its icon is cut and the page scrolls 16 px sideways. The name as text fits | Logo at most about 150 px wide at this size | ui-developer |
| should fix | Header, desktop, scrolling back up to between 41 and 58 px | A white line of up to 18 px stays between the header and the opening picture (15 px at 45 px) | No space: make the header high again at 60 px, not 40 (`HEADER_SCROLL`) | js-developer |
| should fix | Floating WhatsApp button, all sizes, once a number is given | #034ea1 on the #034ea1 quote section: its round shape disappears and only the icon shows | A white edge around the button | ui-developer |
| should fix | Floating WhatsApp button, 1440 px, once a number is given | It covers the end of "Ask on WhatsApp" as product rows pass under it | Move it further into the margin, or hide it beside the product rows | ui-developer |

## Sections looked at

| Section | Sizes | Faults |
| --- | --- | --- |
| Section "Customers 100+ Sq Ft Stockyard" | all six | none: the figures now count, and nothing beside them moves |
| Section "Shop by Category" | all six | none: only the cookie choice lies over it |
| Section "Structural Steel Stockist in t" | all six | none: on phones the first paragraph and an arrow that opens the rest |
| Footer | all six | none |
| All other sections | unchanged | none |
| Phone menu | phone | none |
| Products menu | desktop | none |
| Industries menu | desktop | none |
| Cookie choice | phone, desktop | none |
| Form errors and thanks | phone, desktop | none |
| "Added to your enquiry" | phone, desktop | none |
| Second product tab, client logos, news (test entries) | phone, desktop | none |

## Measured

| Measured | Fault or fine | Why |
| --- | --- | --- |
| Company text: about 101 characters a line at 1440 px | fine | The text stands in two columns, so the script counted two lines as one: each has about 50 |
| Company text: about 107 characters a line at 1920 px | fine | The same: two columns of about 55 characters each |

## Bugs

### BUG-1: White line below the header after scrolling back up
- Criterion: AC-7
- Severity: minor
- Steps: At 1440 px, scroll down 300 px, then back up to 45 px and stop.
- Expected: The header touches the opening picture.
- Actual: 15 px of white stay between them until the page is above 40 px.

### BUG-2: Menu button partly outside a 320 px screen with a wide logo
- Criterion: AC-4
- Severity: minor
- Steps: Put a logo of 834 x 125 px in Site settings and open the page at 320 px.
- Expected: The whole button shows and nothing scrolls sideways.
- Actual: The button ends at 336 px. At 360 px, the smallest size of AC-4, it fits.

## Not tested
- A real Sanity project: none is set up. AC-17 was tested with the import file, on the development server.
- The live form address and the tags inside Tag Manager: all requests were answered in the tests.
- The 42 links to pages that are not built yet.
- Desktop menus opened by touch on a large tablet.
