---
name: site-planning
description: How to draft a website architecture sheet in the team's layout. Covers page and section planning, row labels, statuses and the plan.json format.
---
# Architecture sheet

One tab per page, plus an overview and a list of questions. `site_plan.py build` makes the Excel file from `plan.json`, so never write the Excel file yourself.

## Layout
| Column | Holds |
| --- | --- |
| A | Row label |
| B, D, F, H | One value, or up to four items side by side: tiles, slides, steps |
| E | "Section Break" between sections |
| J | A link for the whole section, such as "View All → (/products)" |
| K | Behaviour and build notes, separated by " \| " |
| L | Status |
| M | Source file |

For more than four items, repeat the group of rows.

**Usual labels:** Top Bar, Header, Hero, Background, Eyebrow, H1, Subtext, Controls, Slide, Banner IMG, Heading, Text, Impact, Caption, Small heading, Client Logos, H2, IMG, Icon, Title, Description, Link, Button, Tabs, Step, Tags, Category, Date, Q, A, Field, SEO Text, Body, Footer.

## Status
| Status | Use | Stops the build? |
| --- | --- | --- |
| `Client` | Wording or facts from the client's material. Needs a source | No |
| `Draft` | Copy you wrote | Yes, until a person approves it |
| `To confirm` | A missing or conflicting fact, written as `[to confirm]` | Yes, until answered |
| `Layout` | No copy: IMG, Icon, Background, Controls, Banner IMG, Client Logos | No |

A person changes `Draft` and `To confirm` to `Approved`. You never use `Approved`.

A row takes the status of its weakest item. If one tile of three is a draft, the row is `Draft`.

## plan.json
```json
{
  "client": "Acme Boxes",
  "sources": ["intake/brief.md"],
  "pages": [
    {
      "name": "Home",
      "url": "/",
      "purpose": "Explain what Acme makes and get quote requests",
      "seo": {
        "title": "Custom Boxes in Dubai | Acme Boxes",
        "description": "…",
        "primaryKeyword": "custom boxes dubai",
        "secondaryKeywords": ["packaging supplier dubai"]
      },
      "sections": [
        {
          "name": "What we make",
          "rows": [
            { "label": "H2", "cells": ["What we make"], "status": "Draft", "note": "Count up once when scrolled into view" },
            { "label": "Title", "cells": ["Shipping boxes", "Food packaging"], "status": "Client", "source": "intake/brief.md" },
            { "label": "Link", "cells": ["View boxes → (/boxes)"], "status": "Draft" }
          ]
        }
      ]
    }
  ],
  "questions": [
    { "where": "Home, Contact", "found": "No phone number", "need": "Phone or WhatsApp number", "blocks": "Start" }
  ]
}
```
`cells` has one to four values. `source` lists files separated by ", ". The ticket itself is `ticket`. `blocks` is `Start` or `Launch`.

## Planning a page
1. Start from what a visitor needs to decide, and the one action the client wants.
2. Homepage order that usually works: top bar, header, hero, proof, what they offer, why them, how it works, questions, contact, footer. Drop any section with nothing true to put in it.
3. One H1 per page, that says what the business does. One main button per section.
4. Every button, link and navigation item names its target in brackets, in the cell itself, such as "Get a quote (#contact)": a page in this plan, `#section`, `tel:`, `mailto:`, or `[to confirm]`.
5. Forms: one `Field` row per field, `*` for required, and a question about where the form sends its data.
6. Write behaviour in notes so it can be tested: "Count up once when scrolled into view", not "nice animation".
   Say what a section holds and does, not how it looks: no "four cards in a row". The UI Developer designs that. A slider at the top of a page (`Hero Slider`, `Slide`) only if the client asks for one or sent several messages for it.
7. Give banner sizes in notes, such as "Banner size: 1920×700 desktop, 768×900 mobile".
8. The header and footer go on the homepage. On other pages, use one row: "Same as homepage", status `Layout`, label `Header` or `Footer`.
9. Title: up to 60 characters. Description: up to 160.
10. Keywords are suggestions. Never give search volumes: you cannot know them.

## Writing
Short, plain and specific. Say what the client does, for whom and where. Leave out empty praise such as "leading", "best" or "world-class". Use the client's own words where they are good.
