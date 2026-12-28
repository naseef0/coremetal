import { Preload } from "streak-forge/components";

type Props = {
  data?: {
    title?: string;
    description?: string;
    siteName?: string;
    /** The page's own full address */
    canonicalUrl?: string;
    /** Full address of a 1200x630 image */
    shareImage?: string;
    ogType?: string;
    noindex?: boolean;
    /** Structured data. Use only facts the page shows. */
    jsonLd?: Record<string, unknown>[];
    /** The pictures of the first screen, each for its own screen width */
    preloads?: { href: string; media?: string }[];
  };
};

const PageHead = (props: Props) => {
  const d = props?.data;
  return (
    <>
      <meta charSet="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <title>{d?.title ?? ""}</title>
      <meta name="description" content={d?.description ?? ""} />
      <meta name="robots" content={d?.noindex ? "noindex,nofollow" : "index,follow"} />
      {d?.canonicalUrl ? <link rel="canonical" href={d.canonicalUrl} /> : null}
      <meta property="og:type" content={d?.ogType ?? "website"} />
      <meta property="og:title" content={d?.title ?? ""} />
      <meta property="og:description" content={d?.description ?? ""} />
      {d?.canonicalUrl ? <meta property="og:url" content={d.canonicalUrl} /> : null}
      {d?.siteName ? <meta property="og:site_name" content={d.siteName} /> : null}
      {d?.shareImage ? <meta property="og:image" content={d.shareImage} /> : null}
      <meta name="twitter:card" content="summary_large_image" />
      {(d?.jsonLd ?? []).map((item) => (
        // "<" is escaped, so text in the data cannot close the script tag
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(item).replace(/</g, "\\u003c") }} />
      ))}
      <Preload href="/fonts/archivo-latin-400-800.woff2" as="font" type="font/woff2" crossorigin="anonymous" />
      {(d?.preloads ?? []).map((p) => <Preload href={p.href} as="image" media={p.media} fetchPriority="high" />)}
      <link rel="stylesheet" href="/styles/tailwind.css" />
    </>
  );
};
export default PageHead;
