# Sanity content and shop data

Check `contentSource` and `shopLevel` in `.agentic/config.json`. Both are approved at gate 1.

## Content
- Handlers fetch from Sanity at build time. Queries live in one place, normally `src/services/sanity/`.
- Pin `apiVersion`. Read project, dataset and token from environment variables.
- Never default to the `production` dataset. If the dataset variable is missing, stop with a clear error.
- Agents use the test dataset only, with a read-only token, and never write content.
- Decide per query what happens on failure: tested fallback content, or a clear build error. Log when a fallback is used, so old content does not ship unnoticed.
- Ask for only the fields you need, and guard every field.
- Never pass a token through `options` or into a `Script` block.

## Shop
| Level | Build |
| --- | --- |
| `none` | No shop work |
| `catalogue` | Product and category pages from the CMS, with enquiry buttons. No cart |
| `full` | Cart and checkout through the shop system named in the requirements |

- Cart, stock and changing prices load in the browser from a public or proxied endpoint. Never render them into the page.
- Sanity does not do checkout. If a full shop has no named shop system, that is an open question.
- Use a test shop. Never place a real order.
