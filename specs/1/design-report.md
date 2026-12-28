# Design report: 1

- Looked at: phone, large phone, tablet, small laptop, desktop and wide, with and without a picture in every empty place
- Also in `screenshots/`: `state-…` pictures of the menus, the cookie choice and the form messages. WhatsApp buttons, client logos, news and a second product tab were looked at with test entries, which are removed again.

## Direction
- Business, visitors, and `find`, `trust` or `feel`: structural steel stockist and exporter; buyers at fabricators, contractors and energy companies; `find`, then `trust`.
- Three things good sites of this trade have, and where they are here: product groups at once (directly below the opening and in the four-column menu); sizes and grades as data (product rows); phone and quote always in reach (top bar, sticky header, foot of the phone menu).
- Idea, and what a visitor remembers: what has a measurement is drawn to scale. A 1016 mm beam stands beside a 127 mm one, and the two yards are bars of 10,000 and 100,000 sq ft.
- Type: Archivo from Google Fonts, saved in `public/fonts`. No client font was given. Display 34 to 68 px, large headings 34 to 52, headings 28 to 38, small headings 20 to 24, lead 18 to 20, body 17, small 14.
- Colour: #034ea1 for actions, supply regions and the quote section; its darker tone #023c7d only when pointed at; graphite #1e252b, steel #56626d, line #cfd6dc, mist #edf0f2, white. Form errors use graphite and a sign, because red is not allowed.
- Composition of each section, in one line each:
  - Opening: picture edge to edge, text on its darkened left side; on phones at the bottom.
  - Figures: graphite band, large numbers with labels beside them.
  - Categories: mild steel as one large picture, the other five as a list.
  - Popular products: specification rows with drawings; a carousel on phones and tablets.
  - Exports: text, and a world map cut into flat bars that runs off the right edge.
  - Reasons: heading in a narrow column, four ruled points, a picture strip edge to edge.
  - Certificates: one ruled line with the standard in large type.
  - Industries: graphite, pictures of unequal width in two rows.
  - Custom sizes: text and picture, then the five shapes as drawings.
  - Stockyards: picture off the left edge, yard areas as bars to scale.
  - Questions: heading stays in a narrow column beside the list.
  - Quote: blue, display type, white form.
  - Company text: two text columns. Footer: graphite, with the name in very large type.
- Changed after the first look: a lower opening, so that categories show on the first desktop screen; wider word spaces, because Archivo's are narrow; a one-line top bar on phones.
- New shared parts, as the starter had none: `Links` (buttons, arrow links, WhatsApp), `Icon`, `SectionProfile` (beams to scale), `TubeShapes`, `SupplyMap`. `TextWithPicture` serves exports, custom sizes and stockyards.

## Design

| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| must fix | All pictures, all sizes | None of the 24 stand-in photos was saved, so plain grey areas show. Without its picture the opening does not show steel | Run the photo step again, or get the client's photos. Judge the opening again with its picture | Photo step |
| should fix | Header and footer | The company name is plain text | The client's logo file | Missing file |
| should fix | Product rows | Flange and web thickness are only typical; the outer sizes are true. The channel is an outline without scale, as its size is hidden | Client confirms the channel size | Client question 9 |
| should fix | Exports map | The outlines are simplified. Which countries count as Middle East, Europe and Far East Asia is our reading: Turkey, Iran, Iraq, Yemen; no Russia; China, Japan, Korea and South-East Asia | Client confirms the countries, for example whether Iran may be shown | Client question 11 |
| should fix | Phone menu | "Heavy & Special Pipes" has no page, so its two categories show instead. "+" items have no link of their own, but every target is inside | Confirm | Requirements |
| should fix | Texts for screen readers and keyboard | Not in the approved copy: "Skip to content", "Menu", "Close", "Main menu", "Phone menu", "Footer menu" | Approve them | Requirements |
| should fix | Company text on phones | No approved label for expanding it, so a small arrow beside the heading is ready. The whole text shows until the script exists | Approve the arrow, or give a label | Requirements |
| should fix | Emirate field | The first choice is empty, and buyers abroad have no choice | Answer from the client | Client question 3 |

### For the JS Developer
- Escape and touch for the desktop menus: `data-open` and `data-closed` on `.menu-item`, and `aria-expanded`. The phone menu is a native popover and already works.
- `data-scrolled` on `#site-header` makes it lower. `[data-figure]` counts up. `#enquiry-cart-count`, `[data-add-to-enquiry]` and `#enquiry-added` are ready.
- Tabs have their roles but no switching. `#text-block-toggle` is hidden until a script shows it.
- The form and the cookie choice have the ids that `FormScript` and `Tracking` need; `FormTrap` is not added yet.
