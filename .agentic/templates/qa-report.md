# QA report: <ticket id>

- Commit tested: <sha>
- Sizes tested: phone 390x844, desktop 1440x900
- Tested: all browser tests | <this ticket's tests, and the earlier ones that touch the same part>

## Results
Result is PASS, FAIL or BLOCKED. One row per criterion.

| Criterion | Result | Test or evidence | Caused by |
| --- | --- | --- | --- |
| AC-1 | PASS | tests/e2e/12-home.e2e.ts | |

## Functions tested
Scope: whole website | part of the site: <pages, sections or function>. One row for each function in scope, also those without a criterion. Result is PASS, FAIL or BLOCKED.

| Page and part | Function | Result | Test or evidence |
| --- | --- | --- | --- |
| / Header | The menu opens, closes and leads to each page | PASS | tests/e2e/12-home.e2e.ts |

## Same cause, other data
Only for a bug. Remove this section otherwise. Result is PASS, FAIL or N/A with the reason. N/A is only for a page that saves nothing in the browser or a cache.

| Data | Saved value | Correct value today | Result | Test or reason |
| --- | --- | --- | --- | --- |
| Reported |  |  |  |  |
| Missing |  |  |  |  |
| Damaged |  |  |  |  |
| Out of date |  |  |  |  |

## Design
Level is `must fix`, `should fix` or `none`. Write one row with `none` if you found nothing.

| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |

## Sections looked at
One row for each section that `screenshots.mjs --evidence` named as changed or no longer there, with the name it printed, and one for each menu or dialog that opens. Sizes: `all six`, once you have looked at the pictures of all six. For all the others together, one row: `| All other sections | unchanged | none |`. Without that comparison, list every section, from the header to the footer.

| Section | Sizes | Faults |
| --- | --- | --- |

## Measured
One row for every line that `screenshots.mjs --filled --changed` measured. If nothing changed: `| Nothing changed | none | Same as the approved design |`. A `fault` is in the Design table too. For `fine`, say why a client would agree. "It was in the requirements" is no reason.

| Measured | Fault or fine | Why |
| --- | --- | --- |

## Bugs
`None`, or one entry for each bug in the form below. Remove what you do not use. Severity is only `serious` or `minor`: a script reads it.

### BUG-1: <title>
- Criterion: AC-1
- Severity: serious | minor
- Steps:
- Expected:
- Actual:

## Not tested
None
