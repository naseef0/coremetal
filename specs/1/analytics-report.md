# Analytics report: 1

- Tool: Google Tag Manager
- Setting names, no values: `GTM_ID`, a build setting. Without it nothing loads
- Consent: required. The answer is kept in the browser as `site-consent`
- Loads when: at once after "Accept". On later visits after 4 seconds, or at the first scroll, tap or key press

## Events
| Event | Sent from | Parameters | How to test |
| --- | --- | --- | --- |
| phone_click | Every phone link: top bar, phone menu, quote section, footer | page, placement | Accept, click the number, look at `dataLayer` |
| whatsapp_click | Every WhatsApp button: top bar, phone menu, product cards, custom sizes, quote section, floating button | page, placement, and product on product cards only | Needs a number in Site settings |
| quote_click | Every "Get a Quote" link to `/#quote`: header, phone menu, opening, stockyards | page, placement, button_text | Accept, click the button |

`placement` is one of `top-bar`, `header`, `phone-menu`, `hero`, `popular-products`, `exports`, `custom-sizes`, `stockyards`, `quote`, `footer`, `floating-button`.

## Proof
Run in Chromium on the running site, with Tag Manager requests answered locally:

| Test | Result |
| --- | --- |
| No choice, and "Decline" | No request, no event, no analytics cookie |
| "Accept" | One request, with GTM-TEST000; one more on the next visit |
| Six phone and quote clicks, six WhatsApp clicks | One event each, with exactly these parameters. A form that was sent, or not sent, gives none |
| No ID | Nothing loads and the page works |

## For a person to do
- Set `GTM_ID` for the live build.
- In the container, create the tags for the three events and a data layer variable for each parameter.
- Check the tags in the container: the website cannot control what they collect.
