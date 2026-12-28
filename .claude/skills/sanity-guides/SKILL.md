---
name: sanity-guides
description: Sanity's own guides for GROQ queries, content types, section lists, images and the Studio's structure. Use when building or changing a Studio or its queries.
---
# Sanity guides

Read only the file you need:

| Task | File |
| --- | --- |
| Write or speed up a query | [references/groq.md](references/groq.md) |
| Fields, checks, icons, renaming a field | [references/schema.md](references/schema.md) |
| A page made of sections | [references/page-builder.md](references/page-builder.md) |
| Pictures, cropping and sizes | [references/image.md](references/image.md) |
| How the Studio's menu is ordered | [references/studio-structure.md](references/studio-structure.md) |

`sanity-studio.md` in the profile skill comes first. Where they differ, follow that one:
- **Fixed IDs in the import file are right here.** Sanity's guide says to let Sanity make them, but ours let the same import run twice without doubles.
- Languages work as `sanity-studio.md` says.
- Streak.js is not Next.js. Skip `next-sanity`, `next/image`, `usePresentationQuery`, `stegaClean` and TypeGen, unless the project already uses them.
- Never run a migration, a deploy, or a command that makes tokens or changes a dataset. Add no plugin that the requirements do not need.
