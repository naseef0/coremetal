---
name: modern-design
description: How to give a page a current, designed look before building it. Direction, type, layout, pictures, colour and motion, with sizes. Use it before writing any screen that has no given design.
---
# Modern design

A page can pass every check and still look ten years old. That happens when nobody decides how it should look, so every section becomes a heading, a line of text and a row of cards. Decide the look first, prove it on the first screens, and only then build the rest.

This works for every kind of business. Read [references/domains.md](references/domains.md) once. It names the guide for this kind of site, such as shops, trading companies or search portals. Read that guide too. For its page types, the guide wins over this file.

Load `frontend-design` too. It helps you make choices that belong to this client. Where the two differ, this file wins.

**Fixed by the requirements:** the copy, its order, the headings, the links, brand colours and logo. **Yours:** everything about how it looks. "Services: heading, text, six items" says what is in the section. It does not ask for six cards.

If approved pages of this site exist, their look is the direction. The words for it are in the Direction section of an earlier `specs/<number>/design-report.md`: read the first one that has it, and copy what still holds into yours. Use this file to design new sections in that language. Never restyle an approved page unless the ticket asks for it.

## 1. Decide the domain, then write the direction
A beautiful page for the wrong trade is a failed page. A steel buyer who meets the calm of a fashion brand thinks that he is in the wrong place, and so does a patient who meets the noise of a discount store. `Business` and `Visitors come to` in the requirements are approved: they decide this table. If they are missing, take them from `domains.md` and say so in your summary.

| Visitors come to | First screen | Type and space | Pictures | Pages like this |
| --- | --- | --- | --- | --- |
| **find**: compare, order, look up | What is offered, and the way in: a visible search field if there is a search, product groups, courses or tasks. Part of the real offer shows without scrolling | H1 40 to 76 px, other headings 24 to 44, body 16, 48 to 96 px between sections. Compact, much on one screen | The real goods, stock, places or people at work, at full scale | Suppliers, big stores, portals, courses, public services |
| **trust**: decide whether to rely on somebody | Who helps, with what and where, and one clear step: call, book, ask | H1 44 to 88 px, readable text, 72 to 128 px between sections | Real people, rooms, projects, proof | Clinics, lawyers, banks, builders, software |
| **feel**: want it, enjoy it, belong | One strong impression, few words | H1 72 to 144 px, 120 to 200 px between sections | Large, individual, unexpected crops | Fashion, brands, hotels, restaurants, events, studios |

- With two answers, such as `find, trust`, the first decides the first screen and the density. The second shapes the sections below.
- These sizes win over the ones in sections 2 and 3.
- **For `find` and `trust`, the picture stays whole.** Never cut it into an artistic shape, and never cover more than a third of it with a panel. Text on a darkened side of a full-width picture is right here.
- If `intake/similar/` has pictures of other sites of this trade, open them first. List three things their visitors rely on. Keep those three, and do the rest better. Never copy a site.

Before any code, write `.agentic-run/direction.md`, at most one page:
0. **Domain:** the business, who the visitor is, what they want in the first ten seconds, `find`, `trust` or `feel`, and three things that every good site of this trade has.
1. **Subject:** what this business really handles, makes or changes, such as beams and mill marks, bread and ovens, or contracts and people. Name two or three visual ideas that come from it. A competitor in another trade could not use them.
2. **Idea:** one sentence, and the one thing a visitor will remember.
3. **Type:** the families, and the sizes for display, heading, lead text, body and small, on phone and desktop.
4. **Colour:** 4 to 6 values, with the job of each.
5. **Layout:** one line for every section: its composition, its background and what leads it (type, picture, data or list).
6. **Motion:** the one moment that moves, or none.

Then read the layout lines in order. This is for pages that present something: home, about, campaign, category entry. Listing, product, search, checkout and account pages follow their guide: there, equal rows and small headings are right. Change the plan if two neighbours have the same composition, if more than two sections on the page are rows of equal cards, or if the plan would suit any other company after changing the logo.

## 2. Type leads
The size difference between text levels is the clearest sign of a current page. Dated pages use 48 px for the H1, 36 px for every H2 and 16 px for the rest.

These are the sizes for `feel`. The table in section 1 has the others.

| Level | Desktop, 1440 px | Phone | Line height | Letter spacing |
| --- | --- | --- | --- | --- |
| Display (home H1) | 72 to 144 px | 40 to 56 px | 0.9 to 1.05 | -0.02 to -0.04em |
| H1 of presenting pages, large H2 | 48 to 76 px | 32 to 44 px | 1.0 to 1.1 | -0.02em |
| Lead text | 22 to 32 px | 19 to 22 px | 1.2 to 1.4 | -0.01em |
| Body | 17 to 18 px | 16 to 17 px | 1.5 to 1.6 | 0 |
| Small | 14 px | 14 px | 1.4 | 0 |

- Set sizes with `clamp()`, as tokens in `@theme`. A long H1 needs the lower end: it should fill two or three lines, not five.
- Not every H2 is equal. One or two sections carry the page and get large type. Supporting sections get less.
- A large headline does not have to be bold. Regular or medium weight at 72 px and more often looks more confident.
- **A system font is not a choice.** Arial, Helvetica or `system-ui` on headings makes any page look unfinished. See "The font" below.
- `text-wrap: balance` on headings, `text-wrap: pretty` on text. Figures in tables and specifications get `tabular-nums`.
- Arabic and other scripts need a font that has them, normal letter spacing and more line height.

### The font
1. **The client's font, if there is one.** Look at `Font` in the requirements, the design files, and the fonts that approved pages already use. Use it even if you would choose another.
   - With files: copy them to `public/fonts/`.
   - Without files: try its name with the command below.
   - Not on Google Fonts either: use the closest Google font for now, and say so first in your summary and in the design report. Never present it as the client's font.
2. **Otherwise, the best Google font for this client.** Think of three candidates that fit the subject and the direction, and write one line on each. Choose by the shapes: narrow and strong for heavy industry, open and round for care, sharp for precision. Check that it has the weights, figures and languages you need. Do not take Inter, Roboto, Open Sans, Poppins or Montserrat out of habit, nor the font of your last site.
3. One family is often enough. Two at most: one for headings, one for text.

`node .agentic/scripts/font.mjs "Hanken Grotesk" 400..800` saves the files in `public/fonts/` and prints the rules for `input.css`. If a font has no adjustable weight, give fixed ones: `"Bebas Neue" 400`. For Arabic, add the letters: `"Cairo" 400..800 latin,arabic`. Never link to Google Fonts from a page. Preload the font of the first screen, as `performance.md` says.

If Google Fonts cannot be reached, say so first in your summary, and name the font you wanted.

## 3. Layout with rhythm
- Use the width. A 12-column grid up to about 1440 to 1600 px, with 20 px at the sides on phones and 40 to 80 px on desktops. Text keeps its own narrow width inside it. At least one picture or colour area goes from edge to edge.
- Work with unequal parts: 7 and 5, 8 and 4, a heading in a narrow column with the content beside it.
- Vary the space, within the range of section 1. On phones 48 to 96 px around a section that matters, and less between sections that belong together. The same 80 px everywhere looks like a template.
- Vary the density: after a full section comes a quiet one.
- Group with space and alignment first, a thin line second, a box last.

Instead of another row of cards:

| Content | Compositions |
| --- | --- |
| Categories, services | A large list of names, one per line, with the picture beside it. One large tile with smaller ones. Tall pictures in a strip that scrolls |
| Products with sizes or grades | A specification table or rows with real columns. Buyers compare, so data is the design |
| Reasons, benefits | One statement in large type with short points beside it. Never three icons in a row |
| Industries, projects | One wide picture with its text, then two smaller ones that do not line up as a grid |
| Certificates, proof | One line with a clear mark, not a section with one lonely card |
| Locations | A map drawing or a full-width picture with the addresses on a plain area |
| Questions | Heading in a narrow column that stays in place, questions in the wide one |
| Closing call to action | One sentence at display size and one button |

Cards are right for things a visitor compares or picks from, such as products in a shop. Then make them good: a large picture, little text, one action, no border and shadow together.

## 4. Pictures
- The first screen shows the client's real subject, large. Either a picture over the full width with a calm area for the text, or strong type with the picture below or beside it.
- **No slider in the first screen**, unless the approved requirements ask for one, as shops often do. Then design the first slide as a complete screen by itself, with quiet controls.
- Few and large beats many and small. Use different shapes on purpose: 21:9, 4:5, 1:1.
- Show the real thing. For `feel`, close-ups of material, food or fabric. For `find` and `trust`, the whole: the full stock, the machine, the room, the people. A close-up there hides how much the company has.
- Give photos from different sources one treatment, such as the same crop, warmth or a single tone.
- For readable text over a photo, choose a calm part or darken only the side with the text. No grey layer over everything.

## 5. Colour and surface
- One main neutral, one dark, one accent. The accent marks actions and at most one large area.
- Brand colours stay, but their share is yours. A brand yellow can fill one whole section and leave the buttons black.
- White, pale grey, white, navy in turn is the old pattern. Hold one background over several sections, then change it once with full force.
- Pick one corner size and one line style for the site. Shadows only on things that float, such as menus and dialogs.
- Icons only where they help to recognise something. No icon in a circle or square above a heading.

## 6. Details that show care
- Header: few items, clear type, one action. For `find`, a site with a search shows the field itself on desktops, not only an icon. Over a full-width picture it can be transparent and turn solid on scrolling.
- Buttons: one main style and one quiet style. At least 48 px high in the first screen.
- Pointing at something changes one thing: the line, the colour, or the picture inside its frame. Not the card's position.
- Footer: a designed end of the page, with the name or main action in large type.
- Phone: design it, do not stack it. Shorter picture shapes, strips that scroll sideways with the next item visible, the main action within reach.

## 7. Motion
One planned moment, not a fade on every section. The largest heading and picture of the first screen never wait for motion. Use only `transform` and `opacity`, and respect `prefers-reduced-motion`.
Scroll-driven animation in CSS and view transitions work without a script, but older browsers lack them. Put them inside `@supports`, and make sure that the page is complete without them.

## 8. Prove it on the first screens
1. Build the tokens, the header, the first screen and the next two sections of the first page. Nothing else yet.
2. Run `node .agentic/scripts/screenshots.mjs <ticket-id> --first`. It saves phone and desktop pictures to `.agentic-run/first-look/` and names signs of a dated look.
3. Open both pictures and answer honestly. **If the first answer is no, stop and start again at the domain**, however good the page looks:
   - Hide the headline. Does a buyer of this trade still know within three seconds what is sold here, and feel in the right place?
   - Can they start on what they came for without scrolling?
   - Without the logo, could this be a theme for any company? 
   - Which one thing do you remember after three seconds?
   - Is the type large enough for this kind of site, and different enough? Are there clearly more than two levels?
   - Do the three sections have three compositions?
   - Does it match your direction?
4. If an answer is weak, change the direction or the composition, not only a colour or a gap. Do this at most three times.
5. Then build the rest in the same language, and look at the whole page again. The second half of a page is where the rows of cards come back.

## Signs of a dated page
For presenting pages. A shop may have campaign banners and product rows. Any one can be right for a reason. Three together mean that you start again at the direction.
- A first screen with a slider, arrows and dots, a dark layer over the whole of a stock photo that says nothing, small text at the left
- Every section starts with the same heading, one grey line and a link at the right
- Row after row of equal cards with picture, title, text and link
- Three icons with three titles and three lines
- Everything in one centred column of about 1200 px, with the same space above and below
- White and pale grey sections in turn, with a navy band
- A system font, or all headings at nearly one size
- Outlined boxes around everything
- A block of small search-engine text above the footer. The copy must stay, so give it a real layout

Do not swap these for the other templates: a cream page with a serif, black with one neon colour, a "bento" of rounded tiles, purple gradients, glass panels, small capitals above each heading.
