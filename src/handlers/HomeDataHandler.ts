import type CommonHandler from "@/handlers/CommonHandler";
import { loadPage } from "@/utils/sections";

const HomeDataHandler = async (_metadata?: unknown, { common }: { common?: Awaited<ReturnType<typeof CommonHandler>> } = {}) => {
  if (!common?.site) throw new Error("The home page needs the data of CommonHandler");
  const { head, all, only } = await loadPage("/", common.site), hero = only("hero");
  const texts = all("textWithPicture"), maps = texts.filter((t) => t.look === "map"), [customSizes, stockyards, ...more] = texts.filter((t) => t.look !== "map");
  if (maps.length !== 1 || !customSizes || !stockyards || more.length) throw new Error("The home page must have one textWithPicture section with the supply map and two with a picture");
  const faqList = only("faqList");
  // Structured data, from the same values the footer and the questions show
  const { SiteFooter: footer } = common, home = head.canonicalUrl, organization = `${home}#organization`;
  const sameAs = footer.social.map((item) => item.href).filter((href) => href.startsWith("https://"));
  const jsonLd: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": organization,
      name: footer.name,
      url: home,
      ...(common.SiteHeader.logo ? { logo: new URL(common.SiteHeader.logo.src, home).href } : {}),
      telephone: common.site.phone,
      email: footer.email.href.replace(/^mailto:/, ""),
      address: footer.address,
      ...(sameAs.length ? { sameAs } : {}),
    },
    { "@context": "https://schema.org", "@type": "WebSite", "@id": `${home}#website`, name: footer.name, url: home, publisher: { "@id": organization } },
    ...(faqList.faqs.length
      ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqList.faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) }]
      : []),
  ];
  return {
    // Top bar, header, footer and the other parts of every page
    ...common,
    status: 200,
    PageHead: {
      ...head,
      jsonLd,
      preloads: hero.phonePicture
        ? [{ href: hero.picture.src, media: "(min-width: 768px)" }, { href: hero.phonePicture.src, media: "(max-width: 767.98px)" }]
        : [{ href: hero.picture.src }],
    },
    Hero: hero,
    Figures: only("figures"),
    LogoStrip: only("logoStrip"),
    CategoryList: only("categoryList"),
    ProductTabs: only("productTabs"),
    Exports: { ...maps[0], placement: "exports" },
    Reasons: only("reasons"),
    CertificateList: only("certificateList"),
    IndustryList: only("industryList"),
    CustomSizes: { ...customSizes, placement: "custom-sizes" },
    Stockyards: { ...stockyards, placement: "stockyards" },
    ArticleList: only("articleList"),
    FaqList: faqList,
    QuoteForm: only("quoteForm"),
    TextBlock: only("textBlock"),
  };
};
export default HomeDataHandler;
