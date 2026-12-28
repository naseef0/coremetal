---
name: browser-testing
description: How to write Playwright browser tests that do not fail at random. Covers finding elements, waiting, forms, file uploads and phone sizes. Use when writing or fixing tests in tests/e2e.
---
# Browser testing

Read only the file you need:

| Task | File |
| --- | --- |
| Find an element: role and label first, never CSS classes | [references/locators.md](references/locators.md) |
| Expect and wait for something | [references/assertions-waiting.md](references/assertions-waiting.md) |
| Forms: required fields, wrong input, errors, sending | [references/forms-validation.md](references/forms-validation.md) |
| File uploads and downloads: types, size limits | [references/file-upload-download.md](references/file-upload-download.md) |
| Phone sizes, touch and swiping | [references/mobile-testing.md](references/mobile-testing.md) |

These come first, whatever the files say:
- Run tests with `node .agentic/scripts/quality.mjs --ticket <ticket-id>`, not with `npx`.
- Wait for what a visitor sees, with `expect(...)`. Never `networkidle` or a fixed pause.
- Do not change `playwright.config.ts`. Some links in these files lead to parts we left out.
- Answer outside services with `page.route`. Never contact a live one.
- Never retry, skip or set aside a test that fails sometimes. Find out why it does.
- Do not add a test helper or page object for a single test.
