# QA report: 5

- Commit tested: 35772da
- Sizes tested: phone 390x844, desktop 1440x900, and 320, 390, 768, 1440 and 1920 px for AC-3, AC-4 and the logo
- Tested: this ticket's tests, and the earlier ones that touch the footer or the shared settings: `1-home.e2e.ts`, `1-form-tracking.e2e.ts`, `3-pictures.e2e.ts`

## Results
`sections` is `tests/e2e/5-footer-sections.e2e.ts`.

| Criterion | Result | Test or evidence | Caused by |
| --- | --- | --- | --- |
| AC-1 | PASS | sections, and each shape recognised by eye at 390, 768 and 1440 px | |
| AC-2 | PASS | sections: every line's colour, thickness and contrast | |
| AC-3 | PASS | sections: against the footer of before, rebuilt in the page with the old text and without the logo and its classes; 985 px at 390 and 627 px at 1440 | |
| AC-4 | PASS | sections: five widths, with the real content | |
| AC-5 | PASS | sections: accessibility tree, Tab through the footer, picture before and after hover | |
| AC-6 | PASS | sections: all footer texts and links against `specs/1/content.csv`, and the new logo whole, undistorted and clear of the texts at five widths; 3-pictures AC-15 unchanged; 1-form-tracking | |

## Design
| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| should fix | Whole page, 320 px, only with the test pictures of `screenshots.mjs --filled` | The page scrolls sideways; the design report says it also does so without the footer logo, which was not checked again here | No sideways scrolling with any picture | ui-developer |

## Bugs
### BUG-1: The footer logo is not in the requirements
- Criterion: AC-6
- Severity: minor
- Steps: Open the home page and look at the footer.
- Expected: `specs/5.md` puts any other change to the footer out of scope.
- Actual: The footer now also shows the company logo. The design report says the team asked for it when it sent the design back. It works and breaks no criterion, so only the requirements need the addition (business-analyst).

## Not tested
- The pages that the footer links lead to: only the link addresses were compared.
- The footer of `main` itself was not run beside this one, because the command needed a permission that was not given. AC-3 uses the rebuilt footer and the heights in the requirements instead.
- The footer at 320 and 1920 px was measured but not looked at closely.
