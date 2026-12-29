# Design report: 5

- Looked at: 320, 390, 768, 1440 and 1920 px measured; 390, 1440 and 1920 px looked at
- What was wrong and why: the footer ended with the company name in very large letters, a decoration that says nothing about the trade. Six steel sections, drawn as on a technical drawing, now stand in its place: white outlines, with the cut steel marked by thin #034ea1 lines.
- New shared part: `src/components/SteelSections.tsx`. `SectionProfile` draws only beams and channels from product sizes, and `TubeShapes` only special tubes with thick lines, so neither fits.

## Design
| Level | Where and size | Problem | Should be | Caused by |
| --- | --- | --- | --- | --- |
| none | | | | |
