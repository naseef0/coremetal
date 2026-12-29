# Design report: 5

- Looked at: 320, 390, 768, 1440 and 1920 px measured; 390, 768 and 1440 px looked at closely
- What was wrong and why: the footer ended with the company name in very large letters, a decoration that says nothing about the trade. Six steel sections, drawn as on a technical drawing, now stand in its place: white outlines, with the cut steel marked by thin #034ea1 lines.
- Sent back with "just add coremetal logo on footer where its suitable": the footer showed no logo. The client's own logo is now there: above the tagline from 1024 px, right of the tagline from 640 px, and right of "Cookie settings" on phones. The footer keeps its approved height at 390 and 1440 px.
- The logo comes from the same Sanity field as the header logo. The file is blue on a white background, and that blue has only about 1.9:1 on the dark footer, so CSS shows it in white. A white or transparent SVG from the client would be sharper.
- To decide: the comment does not say whether the steel sections should go. They stay, because AC-1 to AC-4 ask for them. If the logo should replace them, the requirements must change first.
- New shared part: `src/components/SteelSections.tsx`. `SectionProfile` draws only beams and channels from product sizes, and `TubeShapes` only special tubes with thick lines, so neither fits.

## Design
| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| Low | Whole page, 320 px, with test pictures only | The page scrolls sideways; it also does so without the footer logo, and not with the real content | No sideways scrolling with any picture | Not this ticket; cause not looked for |
