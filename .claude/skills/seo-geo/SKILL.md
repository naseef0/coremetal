---
name: seo-geo
description: SEO and GEO (visibility in AI answers) rules for websites. Covers page heads, structured data, robots.txt, sitemaps, content that AI crawlers can read, and writing that can be quoted. Use when planning, writing, building or checking pages.
---
# SEO and GEO

GEO rests on good SEO. AI answers mostly draw on pages that are indexed, readable and clear. There is no secret file or tag.

## 1. Content must be in the HTML
Google runs JavaScript. The crawlers of ChatGPT, Claude and Perplexity most likely do not. What they cannot see in the page source, they cannot quote.

In Streak.js, `"loadingStrategy": "lazy"` leaves an **empty placeholder** in the page until scripts run. So:

- **Never use it for a section with text, headings, links or product names.**
- Use it only for things with no content of their own, such as a map, a chat button or an analytics loader.
- Keep the page fast with `loading="lazy"` on images below the first screen, and `gDom.onVisible` to start heavy scripts.
- Hidden answers in an accordion are fine, if they are in the HTML. Use `<details>`.
- `quality.mjs` compares the page source with the page in a browser, and fails on missing text.

## 2. Page head
| Item | Rule |
| --- | --- |
| `<html lang>` | The page's language. Two languages: `hreflang` links both ways |
| Title | The approved one. Unique, up to about 60 characters |
| Description | The approved one. Unique, up to about 160 characters |
| Canonical | The page's own full address, on `site.url` |
| Robots | No `noindex`, except cart, thank-you, search and 404 pages |
| `og:title`, `og:description`, `og:url`, `og:type`, `og:site_name` | `og:site_name` is exactly `site.name` |
| `og:image` | A full address to a real image, 1200×630. Never an icon. If the client sent none, leave the tag out, list it for a person and carry on: only the final check fails |
| `twitter:card` | `summary_large_image` |

Head files copied from another project often keep the old client's name. Check `og:site_name`, `application-name`, `apple-mobile-web-app-title`, image alt text, default titles and `site.webmanifest`.

Build addresses from the site address setting the project already uses, often `SITE_BASE_URL`. The checks set it to `site.url`.

## 3. Structured data (JSON-LD)
Build it in the handler, from the same data the page shows. Escape `<` as `\u003c`. If editors can add their own in the CMS, merge it and skip duplicates of the same type.

| Page | Types |
| --- | --- |
| Home | `Organization`, or a closer type such as `LocalBusiness`, and `WebSite` |
| Any other page | `BreadcrumbList` |
| Product | `Product`, with `offers` only if a price is shown |
| Service | `Service` |
| Article | `Article` or `BlogPosting`, with author and dates |
| Questions shown on the page | `FAQPage` |
| Job | `JobPosting` |

- **The development server drops these tags.** Do not debug that. Check them in `out/<url>/<version>/raw-content.json` after a build, as `quality.mjs` does. A person confirms them on the live site with Google's Rich Results Test.
- Give the organisation an `@id`, such as `https://client.com/#organization`, and refer to it from other pages.
- `sameAs` lists only official profiles the site links to.
- Google stopped showing special results for `FAQPage` in May 2026. It is still valid and does no harm. Add it because it is accurate, and never promise a client a result from it.
- Google says AI answers need no special markup. Structured data helps machines avoid mistakes about the company.

## 4. Robots, sitemap, llms.txt
Some projects publish robots.txt and sitemaps from a Cloudflare worker (`.github/scripts/batch-sitemap-generator-cf-worker.js`). There, set `seo.files` to `worker`: never add copies to `public/`. Otherwise use `static`, and `seo-files.mjs` writes the files to `public/`.

- **Do not block AI search:** `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot`.
- **Training bots**, such as `GPTBot`, `ClaudeBot` and `Google-Extended`, are the client's choice. Allowed unless they say no.
- The sitemap lists every indexable page, and nothing else.
- `llms.txt` is a short list of pages. Google ignores it, and there is little proof others use it. It is generated because it is free. Do not present it as a benefit.

## 5. Writing that can be quoted
For whoever drafts the copy. The SEO agent only suggests such changes.

1. Say who the company is, what it does, for whom and where, in one plain sentence near the top.
2. Use the words customers use, and questions they ask, as headings.
3. Answer in the first one or two sentences under the heading. Then explain.
4. Each section must make sense on its own. Name the thing instead of "it" or "we".
5. Give exact facts with units: "Minimum order: 100 boxes per size".
6. Use lists for steps, and real `<table>` elements for comparisons and specifications.
7. Show who wrote an article and when it was updated.
8. Write the company name, address and phone the same way everywhere.
9. Text inside an image does not count. Put it on the page.

## 6. Off the site
These matter too, but a person must do them. List the ones that apply in the report: Google Search Console, Bing Webmaster Tools, Google Business Profile, matching details in directories, reviews and press.
