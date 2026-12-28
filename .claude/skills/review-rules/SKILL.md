---
name: review-rules
description: What to look for when reviewing code changes in a Streak.js website, with Sanity, forms, tracking and shop data. Use when reviewing a ticket's changes.
---
# Review rules

In order of cost to the client. Stop looking in a group once the diff has nothing that belongs to it.

## 1. Security and privacy
Before you report one of these, follow the value back to where it comes from. It is a finding only if a visitor or attacker can control it and nothing on the way makes it safe. Unsure whether a pattern is safe? Look it up in [references/javascript.md](references/javascript.md) or [references/xss.md](references/xss.md), from Sentry. Search those two instead of reading them whole.
- Text from a CMS, address bar, form, storage or another service reaches the page as HTML: `innerHTML`, `insertAdjacentHTML`, `document.write`, `dangerouslySetInnerHTML`, or a link that could start with `javascript:`.
- An SVG with a script, an `on…` attribute, `foreignObject` or an outside address.
- JSON put inside a `<script>` without escaping `<`.
- A key, token or private address in a `Script` block, its `options`, `public/` or a message. Everything there is public.
- A GROQ or GraphQL query built by joining text instead of using parameters.
- Tracking, maps or video that load before consent, if consent is required. Personal details in an event, address or log.
- A form that sends to an unexpected address, or trusts only checks in the browser.
- `target="_blank"` to other sites without `rel="noopener"`.
- A new dependency: needed, spelled right, exact version, no install script without a reason.

## 2. Wrong behaviour
- Missing, empty, zero, negative, very long and out-of-date values. `||` where `0` or `""` is valid.
- An outside call without a time limit, a check of the answer, or something to show when it fails.
- Two answers arriving in the wrong order, a double click that sends twice, or a button left disabled after an error.
- An error that is caught and hidden, so nobody learns of it.
- A saved value in `localStorage` that is damaged, from an old version, or refused by the browser.
- Dates, prices and numbers without a fixed language and time zone.
- The same bug in similar code nearby.

## 3. Streak.js
- Outside variables or imports used inside a `Script` block. It has only its `options`.
- Listeners, timers, observers or requests not stopped on `sf:pageunload`.
- `"loadingStrategy": "lazy"` on a section with text or links.
- Final values missing from the static HTML.
- React hooks or client components. A `renderId`, slot, handler or widget name that does not match.
- An `id` that can appear twice on a page.

## 4. Sanity
- A reference followed without expecting a missing document. A link that reads only `href` and not the page.
- Drafts or a token that could reach the public site.
- A field renamed or removed while saved documents still use it.
- An editor's empty field that breaks the build or leaves an empty box, unless the requirements ask for a build error.

## 5. Requirements and tests
- A criterion with no code behind it, or code nobody asked for.
- A unit test that would still pass if the code were wrong, or that copies the code it tests.
- Stand-in data or a test ID that would go live without anyone noticing.

## 6. Easy to change later
- As `must fix`: a part that repeats an existing one, or a value that must match in several places but is typed in each.
- Only as `should fix`: a few repeated lines, a number or name whose meaning is unclear, a file that does several jobs, a name that misleads, dead code, or an unexplained workaround.
