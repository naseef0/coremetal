# Design report: 3

- Looked at: 320 to 1920 px, with the stand-in photos, and with a sample WhatsApp number that is removed again.

## Direction
- Business, visitors, and `find`, `trust` or `feel`: unchanged from ticket 1: structural steel stockist and exporter; `find`, then `trust`.
- The look, type, colours and compositions of `specs/1/design-report.md` stay. This ticket only fills its empty places.
- Logo: 144 px wide on the smallest phones, 160 on phones and in the phone menu, 192 from 768 px. The header keeps its height.
- Opening: the photo is edge to edge. The dark side is wider than before at 320 to 380 px and from 768 px, because the text was too weak on the photo there (1.4:1 at worst). Now the lowest measured contrast is 7.2:1.
- White line under the header: from 40 to about 60 px of scrolling, the low header had stopped sticking to the top, and the space it gave back showed white. The photo now starts 24 px higher, under the header, so it shows there instead. The section keeps its size.
- Floating WhatsApp button: 3 px white edge. It hides while product rows are in the lowest 30% of the screen, at all widths, because the margin is too narrow for it below about 1570 px and each row has its own WhatsApp link. A small script does this.
- Map: Iran is grey, cut out along its borders. All other outlines are the same.
- New shared parts: none. `Logo` is a small part inside `SiteHeader`, used twice.

## Design

| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| must fix before launch | All photos | Stand-ins that do not show Core Metal | The client's own photos | Client question 3 |
| should fix | Import file in `studio/` | It still names the grey boxes and has no logo, and the UI Developer may not change it. `src/utils/stand-ins.ts` swaps in the photos and descriptions, and `CLIENT_LOGO` the logo. Pictures from Sanity do not pass there, so a live site filled from today's import file would show grey boxes | JS Developer: put photos, descriptions and logo in the import file, then remove `stand-ins.ts` and the unused grey SVG files. Keep the one for Engineering | Division of work |
| should fix | Logo | Small JPG on white, with a little white around it, so it stands about 3 px right of the text below | The original SVG | Client question 2 |
| should fix | Pipelines, phone | The square crop shows the pipe, but only part of the welder | A hotspot in Sanity, or the client's photo | Photo |
| should fix | Engineering | Grey box, as decided | A photo | Client question 4 |
| should fix | All other pages | Links to pages that do not exist yet fail the `rendered pages` check, as before this ticket | The next tickets | Scope |
