---
name: site-testing
description: How to find bugs that no ticket mentions, and how to test tracking, cookies and consent on a finished website. Use when testing a site as the site tester. Not for writing or fixing a site.
---
# Site testing

Read only the file you need:

| Task | File |
| --- | --- |
| Ideas for odd input, interrupted steps and "what if" cases | [references/exploring.md](references/exploring.md) |
| Which events really leave the browser for Google Analytics | [references/ga4-interception.md](references/ga4-interception.md) |
| The same for Meta, TikTok and LinkedIn | [references/pixels-and-dedup.md](references/pixels-and-dedup.md) |
| What is tracked before a choice, and after yes, no or a changed mind | [references/consent-tests.md](references/consent-tests.md) |
| Google's consent signals | [references/consent-mode.md](references/consent-mode.md) |
| Keyboard, names, contrast and screen readers | the skill `accessibility` |

These come first, whatever the files say:
- You test and report. Never fix the site, and never add tests, settings or cookie lists to it. Copy what you need into your own script in the run folder.
- Names, buttons, addresses and events in the examples are made up. Use what the site and its ticket have. Skip files and steps that belong to skills we do not have.
- Never `networkidle`. Wait for what a visitor sees, or for the request itself with `waitForRequest`.

## Explore
After the planned checks, choose the three parts where a fault would cost the visitor most, such as a form or a filter. For each one, write a single line, "Explore <part> with <data or condition> to find <what>", and then follow what looks odd. To judge it, compare with: what the site promises, how its other pages behave, what a visitor expects, and how it was before. List the lines and what they found in the report.

## Tracking
- **Never add to the client's real numbers.** Before you open a page, answer the sending requests yourself with `context.route` and status 204, and write each one down: `/g/collect` at Google Analytics, `facebook.com/tr`, and the others the site uses. The tool's own script may load.
- **On this machine** the site has a stand-in ID, so answer `googletagmanager.com` yourself. You can test that the tool is asked for once, and what is put into `dataLayer`. What the real tool sends is `BLOCKED`, not `PASS`.
- **If the tool's website cannot be reached**, for example because it is not on the list, tracking is `BLOCKED`.
- Check each event: sent once, at the right moment, with the right values. `generate_lead` only after a form succeeded. No name, email or phone number in any request or page address.
- Without a list of wanted events, report what is sent. A missing event is then a question, not a bug.

## Cookies and consent
- Use a fresh browser context for each case: no choice, yes, no, and yes followed by a changed mind. Note the cookies, stored data and tracking requests of each.
- If the site gives no sign that its consent work is done, watch for 10 seconds with a scroll and a click, and say so in the report.
- **You are not a lawyer.** Whether a notice is needed, and what may run before a choice, is for the client. If the ticket does not say, write a question with the facts.
- It is a bug if the site breaks its own promise: a visitor says no and is tracked anyway, the choice is forgotten, or the notice cannot be used with the keyboard.
- The parts about TCF and Global Privacy Control only matter if the site uses them or the ticket asks for them.
