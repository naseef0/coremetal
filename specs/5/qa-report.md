# QA report: 5

- Commit tested: 4ad421f
- Sizes tested: phone 390x844, desktop 1440x900, and 320, 390, 768, 1440 and 1920 px for AC-3 and AC-4
- Tested: this ticket's tests, and the earlier ones that touch the footer: `1-home.e2e.ts`, `1-form-tracking.e2e.ts`, `3-pictures.e2e.ts`

## Results
`sections` is `tests/e2e/5-footer-sections.e2e.ts`.

| Criterion | Result | Test or evidence | Caused by |
| --- | --- | --- | --- |
| AC-1 | PASS | sections, and each shape recognised by eye at all five widths | |
| AC-2 | PASS | sections: every line's colour, thickness and contrast | |
| AC-3 | PASS | sections: against the text of before, put back in the same place with its old measures | |
| AC-4 | PASS | sections: five widths | |
| AC-5 | PASS | sections: accessibility tree, Tab through the footer, picture before and after hover | |
| AC-6 | PASS | sections: all footer texts and links against `specs/1/content.csv`; 3-pictures AC-15 unchanged; 1-form-tracking AC-19 and AC-20 | |

## Design
| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| none | | | | |

## Bugs
None

## Not tested
- The pages that the footer links lead to: only the link addresses were compared.
