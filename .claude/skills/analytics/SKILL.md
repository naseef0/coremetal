---
name: analytics
description: How to plan and add analytics (GA4, Google Tag Manager, Meta Pixel) without hurting speed or privacy. Covers events, naming, consent, late loading and testing.
---
# Analytics

## In the requirements
The Analytics section says `None`, or:

```
- Tool: GA4 through Google Tag Manager
- Setting name: `GTM_ID`
- Consent: required before loading | not required, confirmed by the client

| Event | When | Parameters |
| --- | --- | --- |
| generate_lead | The quote form was sent successfully | form_name |
```

Who decides on consent is the client, not us. If it is not stated, it is an open question.

## Usual events
Prefer GA4's own names. Use `snake_case`.

| Site | Events |
| --- | --- |
| Any | `generate_lead` (form sent), `phone_click`, `whatsapp_click`, `email_click`, `file_download` |
| Catalogue | `view_item_list`, `view_item`, `search` |
| Shop | also `add_to_cart`, `begin_checkout`. `purchase` comes from the shop platform, not the website |

Send `generate_lead` when the form **succeeds**, never on the button click.

## Loading
Analytics is the most common way to lose a 95+ score.

For Google Tag Manager on a Streak.js site, copy the ready-made `Tracking.tsx`, see `parts.md` in the `streakjs` skill. It does everything below. The rules are for sites that already have their own.

- One loader widget near the end of the page. It has no content, so it may be `"loadingStrategy": "lazy"`.
- Load the tool a few seconds after the first visit, or at the first scroll, tap or key press. Use `setTimeout`, then `gDom.addResourceToBody(url, { defer: true })`. `gDom.ftr` is a true or false value meaning first load, **not a function**, and may be missing.
- Create the data layer early, so events before loading are kept.
- Load once. Streak.js pages change without a full reload, so check that page views are sent once per page.
- Pass the ID through `options`. No ID: load nothing, and the site still works.
- Never in `<head>` as a normal script.
- Load GA4 directly or through Tag Manager, not both. Both counts every visit twice.

## Sending events
- One helper that pushes to the data layer and catches its own errors. Tracking must never break a form or a cart.
- Use one listener and `data-` attributes for clicks, and remove it on `sf:pageunload`.
- For shop events, push `{ ecommerce: null }` first. Use the SKU as `item_id` everywhere.
- Never send what a visitor typed. Check page addresses too: an email in a query string is personal data.

## Testing
The checks set the setting named in the requirements to `GTM-TEST000`, which belongs to nobody. Browser tests must answer requests to `googletagmanager.com` themselves with `page.route`.

Test the real page, never a copy of the code:
1. No consent: no request to the tool, no event, no cookie.
2. Consent: **exactly one request to the tool**, and no error on the page.
3. Each action: exactly one event with the right parameters. A failed form sends none.
4. No ID: nothing loads and the page works.

`addResourceToBody` works but is missing from the Streak.js types, so describe that one method in a small type. Do not hide type errors with `as any`. A made-up method then fails only in the visitor's browser.
