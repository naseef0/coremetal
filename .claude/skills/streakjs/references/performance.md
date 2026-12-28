# Lighthouse 95+

Every page must score at least 95 on phone and desktop for performance, accessibility, best practices and SEO. `quality.mjs` measures it.

| Area | Rule |
| --- | --- |
| First screen | The largest image or heading must not wait for a script, slider or fade-in |
| Hero image | `<Preload href as="image" fetchPriority="high" />` from `streak-forge/components`, `fetchPriority="high"` on the image, and never `loading="lazy"` |
| Phone image | A separate, smaller file. Preload each with `media`, so a phone fetches only one |
| Other images | WebP or AVIF at about the displayed size, `width` and `height`, `loading="lazy"` |
| Sanity images | Ask the CDN for the size: `?w=800&auto=format` |
| Hero video | A poster image first. Load the video after the page, and not on phones |
| Fonts | Two families at most. Self-hosted `woff2` in `public/fonts`, only the needed letters, `font-display: swap`, and preload the ones on the first screen |
| Layout shift | Reserve the space of images, banners, sliders and embeds |
| Animation | Only `transform` and `opacity`. Respect `prefers-reduced-motion` |
| Scripts | Small `Script` blocks. Start sliders and counters with `gDom.onVisible` |
| Maps, video embeds, chat | An image or button first. Load on click or when visible |
| Analytics | See the `analytics` skill |
| Sections | Do not make content sections `lazy` to gain speed. See the `seo-geo` skill |

Measure before changing anything, and fix the largest item in the report first. Never remove approved content to raise a score.

The check runs against the local development server. The live score depends on hosting, real images and tracking, so measure again after deployment.
