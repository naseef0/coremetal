# QA report: 7

- Commit tested: 5157153
- Sizes tested: phone 390x844, desktop 1440x900; the section also at 320, 768 and 1920 px
- Tested: this ticket's tests, and the earlier ones that touch the same part: 1-home.e2e.ts, 3-pictures.e2e.ts

## Results

| Criterion | Result | Test or evidence | Caused by |
| --- | --- | --- | --- |
| AC-1 | PASS | tests/e2e/7-certificate-band.e2e.ts, colours read from the picture at all five widths | |
| AC-2 | PASS | tests/e2e/7-certificate-band.e2e.ts; tests/e2e/7-certificate-filled.e2e.ts for the optional date and PDF link | |
| AC-3 | PASS | tests/e2e/7-certificate-band.e2e.ts, at rest, under the mouse and with the Tab key | |
| AC-4 | PASS | tests/e2e/7-certificate-band.e2e.ts: 358, 358, 358, 221 and 221 px at 320, 390, 768, 1440 and 1920 px. "Before" is the old spacing and lines from the diff, put back in the browser | |
| AC-5 | PASS | tests/e2e/7-certificate-band.e2e.ts | |
| AC-6 | PASS | tests/e2e/3-pictures.e2e.ts AC-15, unchanged; tests/e2e/7-certificate-band.e2e.ts for the sections above and below; only CertificateList.tsx changed in the product code | |

## Design

| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| none | | | | |

## Bugs
None

## Not tested
The old version of the site was not started beside the new one: the command for it needed an approval. AC-4 and AC-6 say what was compared instead.
