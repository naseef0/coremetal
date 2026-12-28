---
name: design-review
description: How to find and report design faults on a finished page. Use it after building screens and when testing them.
---
# Design review

Matching the approved screenshots proves nothing if the fault is in them too. Judge the page as a careful designer who sees it for the first time.

**For QA:** the Design Reviewer has done all of this before the approval. Follow it only for the sections that `screenshots.mjs --evidence` names as changed, and for everything that opens. Use `--filled --changed` instead of `--filled`, and skip the first impression. If no comparison could be made, look at everything.

## 1. Show what stand-ins hide
Grey boxes and missing pictures hide faults. A real logo is wide, a photo has its own shape, and both push other things around.
Run `node .agentic/scripts/screenshots.mjs <ticket-id> --filled`, **also before there is a Studio**. It puts test pictures of other shapes in the empty places and saves six sizes to `.agentic-run/design/`. Without a Studio, that works for stand-ins named `placeholder-…`. If it says content is missing, run `check-studio.mjs <ticket-id>` first.

Both kinds of page must look right: with pictures, and without.

## 2. Let the script find what it can
`screenshots.mjs --filled` also measures the page at nine widths from 320 to 1920. So does `quality.mjs`, without test pictures. They find squashed pictures, sideways scrolling, short buttons on two lines, cut-off button text, controls that stick out of the screen, and uneven gaps between icon buttons or dots.

It also prints what it **measured in every section**: text sizes, gaps, heights, unfinished rows, lonely words, movement on hover, and signs of a dated look. These are not all faults. Give **every line** a row under `## Measured`, with your judgement. "It was in the requirements" is no reason to leave one out: say so in the row.

## 3. First impression
Before you measure anything, open each whole-page picture and look for a few seconds, as a client who knows no code and no requirements. Write down what looks off, crowded, lopsided or unfinished, then find out why. Numbers that match do not make a design good: a logo with equal gaps on both sides can still hang between the left edge and the middle.
- **Weight:** is one side of a bar or section full and the other empty?
- **Clear place:** is each thing plainly at the start, in the middle or at the end? "Almost" looks like a mistake.
- **Too much:** does each item in a bar earn its place at this size? A button that is also in the menu may go.
- **Compare:** would a good site of this kind do it this way? If not, say what it would do.

**Right for the trade:** read `Business` and `Visitors come to` in the requirements, and section 1 of the `modern-design` skill. Hide the headline: would a visitor of this trade know what is offered, feel in the right place, and be able to start without scrolling? If not, write one row, `First screen`, as `must fix` and say what this visitor misses. Skip it if the look was given or already approved.

**Dated look:** the UI Developer settles this before building, with the `modern-design` skill. Here you only confirm it. Open the "Signs of a dated page" at the end of that skill and count them on the desktop picture. This is not taste: each sign can be pointed at. With three or more, write one `should fix` row, `Whole page, desktop`, that names each sign and its section, and what the section should be instead. With fewer, write nothing. Judge listing, product, search, checkout and account pages by the guide that `modern-design/references/domains.md` names for the site, not by those signs: a missing state or filter there counts more than the look. Skip this if the look was given by a design file or an old site, or if the design lead has already approved it.

If something looks off and you are not sure, report it as `should fix`. A person decides. Do not talk yourself out of it because it was planned or passes a check.

## 4. Look at every section
The header, every section, the footer, and everything that opens: menus, dialogs, tabs, error messages. The pictures come in full-size parts for phone, tablet and desktop. Open all of them, and the whole-page pictures of the other sizes. For each section, go through the whole table below. List every section in `## Sections looked at`, even one without faults.

| Look at | Faults |
| --- | --- |
| Spacing | Gaps that should be equal but are not. Things too close to an edge or to each other |
| Alignment | Edges that nearly line up. Icons not centred on their text. Cards in a row with buttons at different heights. A last row with empty places that looks unfinished |
| Header and other bars | Measure, do not guess: the logo's place (at the start or in the exact middle of the screen, not somewhere between), the middle line of the logo's letters against the text beside it (a mark such as ® can push the letters down), and one text size for items of the same kind |
| Pictures | Wrong shape, the subject cut off, a white box around a logo on a dark background, the same photo twice side by side |
| Text | One word alone on the last line of a heading, lines over about 80 characters, text over a busy picture |
| Consistency | Buttons, links, headings or corners that differ without a reason |
| States | Point at one of each kind of card, link and button and take a picture with its neighbours: does it move out of line, cover something, or change too much? Also focus, open menu, error, empty, and one item where there are usually several |
| Responsive | Phone, large phone, tablet, small laptop, desktop and wide, one by one. Columns too narrow to read, a phone layout stretched over a tablet, a full menu squeezed on a small laptop, text or pictures that grow without end on a wide screen, things only reachable by hover |
| Content | Long words, long names, and very short ones |

## 5. Report
Use the `## Design` table, one row per fault. Do not stop after the first few, or list only the worst. Write `none` only if you found nothing in any section.
- `must fix`: a visitor would think the page is broken, or cannot read or use something.
- `should fix`: it looks careless, but works.
- Say where, at which size, what you see, and what it should be, with numbers where you can: "20, 28 and 28 px, should be equal".
- Report a fault in the approved design too, and say that it was approved. Do not report taste.
- If only the client can solve it, such as a logo without a white background, say what to ask for.
