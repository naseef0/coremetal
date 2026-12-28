# New site from an architecture sheet

The sheet decides copy, SEO, links and behaviour. A design file decides the look. Conflicts go to gate 1.

## Business Analyst
1. Never edit the original in `intake/`. The next step saves a copy in `specs/<id>/source/`.
2. Convert it: `python3 .agentic/scripts/sheet_to_rows.py <file> --out specs/<id>/source/raw`. This writes one CSV per tab, with original row numbers. Google Sheets must be exported to `.xlsx` or `.csv` first.
3. Map the raw rows to `specs/<id>/content.csv` with these columns:
   `page,section,field,content,link,behaviour,source_row`
4. Compare the row counts. Every raw row with content is mapped, or listed under "Unplaced items".

| In the sheet | Becomes |
| --- | --- |
| Page URL | Sitemap `url` with a unique `renderId` |
| Meta title, description, keywords | Head widget fields, returned by the handler |
| Section between breaks | One widget, in page order |
| Labels such as H1, Description, Button | Named handler fields |
| Side-by-side columns | A list rendered by one widget |
| Notes such as "count-up on scroll" | A `Script` block and a browser test |
| Banner sizes | Image sizes checked by QA |
| Top bar, header, footer | Shared widgets, with copy from `CommonHandler.ts` |

Look for: `[to confirm]`, `[x]`, TBC, blank cells beside a label, figures that disagree, counts that do not match the slots given, buttons without a target, and forms without a destination.

## UI Developer
Add the page to the sitemap, then the layout, widgets and handler. Use the exact copy from `content.csv`.
