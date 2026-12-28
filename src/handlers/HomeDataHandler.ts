import { loadPage } from "@/utils/sections";
import type { Site } from "@/utils/settings";

const HomeDataHandler = async (_metadata?: unknown, { common }: { common?: { site: Site } } = {}) => {
  if (!common?.site) throw new Error("The home page needs the data of CommonHandler");
  const { head, all, only } = await loadPage("/", common.site), hero = only("hero");
  const texts = all("textWithPicture"), maps = texts.filter((t) => t.look === "map"), [customSizes, stockyards, ...more] = texts.filter((t) => t.look !== "map");
  if (maps.length !== 1 || !customSizes || !stockyards || more.length) throw new Error("The home page must have one textWithPicture section with the supply map and two with a picture");
  return {
    // Top bar, header, footer and the other parts of every page
    ...common,
    status: 200,
    PageHead: {
      ...head,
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
    FaqList: only("faqList"),
    QuoteForm: only("quoteForm"),
    TextBlock: only("textBlock"),
  };
};
export default HomeDataHandler;
