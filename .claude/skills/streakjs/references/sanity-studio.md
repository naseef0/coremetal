# Sanity Studio

Read this when `studioDir` is set in `.agentic/config.json`. The JS Developer builds the Studio. Extend an existing one in its own style; the rules below are for new parts and new Studios.

## Order of work
1. Read the "Content model" table in the requirements. It is approved. Do not add types that are not in it.
2. Add the types, then their place in the sidebar.
3. Connect the site: one query per page, mapped to widget data in the handler.
4. Make the import file from the approved copy with a recipe, and a sample file for lists that have none yet.
5. Run `node .agentic/scripts/check-studio.mjs <ticket-id>`, then the quality checks.

## Structure
| Folder | Holds |
| --- | --- |
| `schemaTypes/objects/` | Small parts shared everywhere: `localeString`, `localeText`, `link`, `imageWithAlt`, `seo` |
| `schemaTypes/blocks/` | Sections of a page. One block for one widget, with the same name: `faqList` is `src/widgets/FaqList.tsx` |
| `schemaTypes/documents/` | Things there are many of: pages, questions, services |
| `schemaTypes/singletons/` | Things there is one of: site settings. List them in `constants.ts` |
| `structure/` | The sidebar |

## Reuse
- Look in `objects/` before defining a field. A link, image, translated text or SEO part is never defined twice.
- A block describes content, not one page. Name it `faqList`, not `homeFaq`, and use it on every page that needs it.
- Two blocks that differ only in look are one block with a `layout` choice.
- Never build a block without a widget that shows it.
- Remove the example block `homeIntro` and its widget once the page has real blocks.
- One page in several languages has one query and one mapping, in `src/utils/`, that takes the language. Each language's handler only calls it.

## References or a copy?
| Content | Use |
| --- | --- |
| Shown in more than one place, or has its own page: services, team, questions, categories | A document, and a `reference` to it |
| Belongs to one section only: its heading, its button | Fields in the block |
| Links to pages on the site | The `link` object, which refers to the page |

- Limit each reference with `to`. Add a `filter` if only some documents fit.
- In queries, follow references with `->` and ask only for the fields you need. Expect a missing document: editors can unpublish one.
- Products and prices stay in the shop system, not in Sanity, unless `shopLevel` is `catalogue`.

## Languages
- `languages` in the config, `languages.ts` in the Studio and the site must match. The first one is the default.
- Every text a visitor reads is a `localeString` or `localeText`, even with one language, so adding a second needs no migration. Names, addresses, codes and IDs are plain strings.
- Required texts use `allLanguages` as validation.
- Never translate copy yourself. If a language is missing, stop and say so.
- URLs: the default language has no prefix, `/about`. Others do, `/ar/about`. Each is its own page in `streak.sitemap.json`, with `metadata: { "lang": "ar" }`.
- `<html lang dir>` comes from the metadata. Arabic, Hebrew, Persian and Urdu are `rtl`. Use logical classes, `ms-4` and `text-start`, not `ml-4` and `text-left`.
- Every page lists every language in its head with `hreflang`, and `x-default` for the default one.

## Good for editors
- Each type has a title in plain words, an icon, and a preview that shows its real heading.
- More than six fields: use `groups`, content first, SEO last.
- Add a description where an editor could go wrong: size of an image, length of a title.
- Validate what would break the page. Use `warning()` for advice.
- Sidebar: pages first, shared content next, settings last, with dividers. No type is listed twice.
- `string` with `options.list` for choices. Never ask editors for class names, colours in hex or HTML.

## Connecting the site
Run `node .agentic/scripts/part.mjs sanity`, see `parts.md`. Then write only the query and the mapping:
```ts
import { query } from "@/services/sanity";
import { content, IMAGE, LINK, type RawImage, type RawLink } from "@/utils/content";
const { text, link, picture } = content("en"); // content("ar", "en") for Arabic on a site whose default is English
const QUERY = `*[_type == "page" && path == $path][0]{ sections[]{ _type, heading, "button": button${LINK}, "picture": picture${IMAGE} } }`;
```
- A `link` holds either a page or an address, so a query always reads both. `LINK` and `link()` do that, and add the language to a page's path.
- Fail the build if a link or section an editor filled in cannot be shown. Never drop it silently.
- Handlers turn a page's `sections` into widget data. Widgets never see Sanity's field names or the token.
- With a fixed list of widgets in `streak.sitemap.json`, editors can change text but not add sections. Say so in your summary if the requirements expect more.
- Images: `picture()` gives the address, the size and the editor's crop.

## The import file
`<studioDir>/import/<ticket-id>.ndjson`: one JSON document on each line.
- Never type approved texts again. Write a short recipe in `.agentic-run/import.mjs` and run it with `bun .agentic-run/import.mjs`: it takes them from `content.csv`, adds each `_key`, and saves the file.
```js
import { image, importFile, ref, words } from "../.agentic/scripts/import-lib.mjs";
const { page, save } = importFile("12"), home = page("/");
const faqs = home.list("FAQs", /^question/).map((q, i) => ({ _id: `faq-${q.id}`, _type: "faq", question: q.string(), answer: home.text("FAQs", `answer ${i + 1}`) }));
save([
  { _id: "page-home", _type: "page", title: words("localeString", { en: "Home" }), path: "/", seo: { _type: "seo", title: home.string("Page SEO", "meta title"), description: home.text("Page SEO", "meta description") },
    sections: [{ _type: "hero", heading: home.string("Hero", "h1"), button: home.link("Hero", "button"), picture: image("images/hero.webp", words("localeString", { en: "A steel yard" })) },
      { _type: "faqList", questions: faqs.map((f) => ref(f._id)) }] },
  ...faqs,
]);
```
- `string` and `text` give a `localeString` and a `localeText` in every language, `link` also the address, and `list` every matching row with `field`, `content`, `address` and `id`. A third argument takes out a part: `home.string("Top Bar", "phone", (s) => s.split(" ")[0])`. The names of page, section and field are those in `content.csv`, also `page("/ (hidden)")`.
- Use loops for things that repeat. A missing row stops the recipe. At the end it lists approved texts that no document uses: look at each one.
- `words` is only for a text that is not in `content.csv`, such as an image description. Name these in your summary.
- `link` gives the typed address. For a page that has its own document, write `{ _type: "link", label: home.string(…), page: ref("page-about") }`.
- In a fix round, correct single texts in the saved file.
- Give documents fixed IDs, such as `page-about` and `faq-minimum-order`, so an import can be repeated. A singleton's ID is its type name.
- `image` takes a file in the site's `public/assets/`. While `SANITY_CONTENT_FILE` is set there is no asset ID yet, so the site shows that file.
- Never import it yourself. After the checks pass, a fixed step fills the test dataset from this file and the sample file. A person fills the live one.

## The sample file
`<studioDir>/import/<ticket-id>-sample.ndjson`: made-up documents, so a person can try sections that are hidden while they have no content, such as news.
- Only for document types with no approved content. Three of each is enough. No file if every type has content.
- Every `_id` starts with `sample-`, and a text visitors see says "Sample", such as "Sample article 1 (test only)".
- Never invent something that looks true: no client or person names, reviews, ratings, figures, prices, certificates, phone numbers or tracking IDs.
- Do not refer to a sample from an approved document. Samples are only in the test dataset: the checks and the live site never use them.

## Not allowed
`sanity deploy`, `dataset`, `documents create`, `exec`, `cors`, `hook`, `login`, or any request that writes to Sanity.
