# From a Figma design

Agents cannot open Figma links in GitHub Actions. Put exported frames in `intake/design/`: each page at phone and desktop size, open menus, hover, error and empty states. Export images and icons separately. SVG for icons and logos.

## Order of work
1. **Tokens first.** Put colours, fonts, sizes, spacing, corners and shadows in `@theme` in `src/common/styles/input.css`, with names by purpose, such as `--color-primary`. Never repeat raw values in widgets.
2. **Shared parts next.** Buttons, inputs, tabs, accordions and cards go in `src/common/ui/` and `src/common/components/`. Variants are props, not new files.
3. **Then sections.** One widget per section. It arranges shared parts and holds no copy.
4. **Compare** at the frame's exact width, then at 360, 768, 1024 and 1440.

## Rules
- Build class names as complete strings. Tailwind cannot find `bg-${color}-500`.
- Classes or states that only a script adds must also appear in the markup, or their CSS is removed. Our sites use a hidden `RuntimeSafelist` widget.
- Show nothing for an empty optional field, not a fallback text.
- A widget that can appear twice on a page needs an `idSuffix` on every id.
- Use `start` and `end` instead of `left` and `right` if Arabic may follow.
- Design text is sample text. The approved copy wins. Report where they differ.
- If the design breaks contrast rules or needs a slow effect, say so before building it.

## If editors manage the content
Define each widget's fields once in `src/content/widgets/`, and create both the props type and the Sanity schema from it. Keep the same content in code as a fallback. The project's own docs come first.
