# Ready-made parts

Read this before you write a form, a cookie choice, tracking, links to a place on the page, or the connection to Sanity. These parts are tested in a real browser. Copy what the requirements need, then change only what this site needs differently. Do not copy a part the site has no use for, and keep a part the project already has.

```
node .agentic/scripts/part.mjs form tracking links sanity
```

| Name | Copies into `src/` | Does |
| --- | --- | --- |
| `form` | `components/FormScript.tsx` | Checks a form, sends it, shows failure or thanks, keeps the text after a failure, stops automatic senders |
| `tracking` | `widgets/Tracking.tsx` | Cookie choice, late loading of Google Tag Manager, one event for each action |
| `links` | `widgets/PageLinks.tsx` | Links such as `/#contact` without losing typed text |
| `sanity` | `services/sanity.ts`, `utils/content.ts` and its test | The only file that asks Sanity, also from the import file during checks. Texts, links, pictures and translations, with a clear error for anything missing |

- The command never replaces a file. If `src/constants.ts` is there, it prints the values to add. Remove values that no copied part uses.
- The approved look stays. `FormScript` and `Tracking` name the ids and `data-` attributes they need at the top of the file: add those to the approved markup.
- `Tracking` and `PageLinks` have no content: put each once in the sitemap and near the end of the layout. The handler gives `Tracking` its ID and says if consent is needed.
- Events and their parameters come from the Analytics section only.
- You still test the behaviour in this site, and read a part you changed once more.
