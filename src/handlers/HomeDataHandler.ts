import type { LinkItem, Product, WhatsApp } from "@/types";
import { standIn } from "@/utils/pictures";

const link = (label: string, href: string): LinkItem => ({ label, href });
const quote = link("Get a Quote", "/#quote");

const category = (title: string, text: string, slug: string, picture: string) => ({ title, text, link: link("View Products", `/product-category/${slug}/`), picture: standIn(`category-${picture}`, 1000, 750) });
const industry = (title: string, text: string, place: string, picture = place) => ({ title, text, link: link("View Steel", `/industries/#${place}`), picture: standIn(`industry-${picture}`, 1000, 750) });

const beams: Product[] = [
  { ...link("Universal Beams", "/product/universal-beams/"), sizes: ["127 x 76 to 1016 x 305 mm"], grades: "S275, S355", shape: "i-beam", picture: standIn("product-universal-beams", 800, 600) },
  { ...link("H Beam: HEA and HEB", "/product/h-beam-hea-and-heb/"), sizes: ["HEA 96 x 100 to 990 x 300 mm", "HEB 100 x 100 to 1000 x 300 mm"], shape: "h-beam", picture: standIn("product-h-beam", 800, 600) },
  { ...link("I Beams", "/product/i-beams/"), sizes: ["100 x 50 to 750 x 210 mm"], grades: "S235 to S355, SS400", shape: "i-beam", picture: standIn("product-i-beams", 800, 600) },
  { ...link("Parallel Flange Channel", "/product/parallel-flange-channel/"), sizes: [], grades: "S235 to S355, SS400", shape: "channel", picture: standIn("product-channel", 800, 600) },
];

/** Sample data with the approved copy of specs/1/content.csv. Sanity replaces it. */
const HomeDataHandler = async (_metadata?: unknown, { common }: { common?: { whatsapp?: WhatsApp } } = {}) => {
  const whatsapp = common?.whatsapp;
  return {
    // Top bar, header, footer and the other parts of every page
    ...common,
    status: 200,
    PageHead: {
      title: "Structural Steel Supplier in the UAE | Core Metal",
      description: "Structural steel stockist in Sharjah and Jebel Ali. Beams, hollow sections, plates, pipes, GI, stainless steel and aluminium for UAE projects. Get a quote.",
      siteName: "Core Metal",
      canonicalUrl: "https://coremetal.net/",
      preloads: [
        { href: standIn("hero", 2000, 1100).src, media: "(min-width: 768px)" },
        { href: standIn("hero-phone", 900, 1200).src, media: "(max-width: 767.98px)" },
      ],
    },
    Hero: {
      eyebrow: "IMPORTERS, EXPORTERS AND STOCKISTS OF STRUCTURAL STEEL",
      heading: "Structural Steel Supplier in the UAE",
      text: "Beams, hollow sections, plates, pipes and sheets for fabricators, contractors and energy projects. Held in our own stockyards and supplied across the UAE and GCC.",
      buttons: [link("Browse Products", "/shop/"), quote],
      picture: standIn("hero", 2000, 1100),
      phonePicture: standIn("hero-phone", 900, 1200),
    },
    Figures: { figures: [{ value: "100+", label: "Customers" }, { value: "100,000+", label: "Sq Ft Stockyard in Jebel Ali" }] },
    LogoStrip: { heading: "Trusted by Fabricators and Contractors Across the UAE", logos: [] },
    CategoryList: {
      heading: "Shop by Category",
      text: "Mild steel, GI, stainless steel and aluminium, plus heavy-wall pipes and special shapes.",
      categories: [
        category("MS Products", "Beams, columns, channels, angles, plates, coils, hollow sections and pipes.", "ms-products", "ms"),
        category("GI Products", "Hot dipped GI pipes, sheets, coils and gratings.", "gi-products", "gi"),
        category("Stainless Steel", "Pipes and sheets in grades 304, 304L, 316 and 316L.", "stainless-steel", "stainless"),
        category("Aluminium Products", "Coils in AA 1100 to 6000 series and sheets in AA 1100 H14.", "aluminium-products", "aluminium"),
        category("Heavy Thickness Pipes", "Conical, half, small-diameter and heavy-wall pipes.", "heavy-thickness-pipes", "heavy-pipes"),
        category("Special Shape Products", "Elliptical, oval, hexagonal and other custom tube shapes.", "special-shape-products", "special-shapes"),
      ],
      button: link("View All Categories", "/shop/"),
    },
    ProductTabs: {
      heading: "Popular Products",
      text: "Beams, sections and plate our customers ask for. Add them to your enquiry in one click.",
      viewAll: link("View All", "/shop/"),
      tabs: [
        { name: "Beams & Channels", products: beams },
        { name: "Hollow Sections & Pipes", products: [] },
        { name: "Plates & Sheets", products: [] },
      ],
      addLabel: "Add to Enquiry",
      addedMessage: "Added to your enquiry",
      whatsapp,
      whatsappLabel: "Ask on WhatsApp",
    },
    Exports: {
      eyebrow: "EXPORTS",
      heading: "Steel Supply Across the GCC and Beyond",
      text: "We import, stock and export structural steel, so buyers outside the UAE can order from the same stockyards as our local customers.",
      points: [
        "Stock and Import: supplied from our yards or sourced through our manufacturer partners.",
        "Bulk Quantities: regular supply to large projects as well as day-to-day orders.",
      ],
      tagsLabel: "We supply:",
      tags: [{ text: "UAE" }, { text: "GCC" }, { text: "Middle East" }, { text: "Europe" }, { text: "North America" }, { text: "Far East Asia" }],
      buttons: [link("Talk to Our Export Team", "/contact-us/")],
      look: "map",
    },
    Reasons: {
      heading: "Why Buyers Work With Core Metal",
      text: "A wide size range, quality material and quick delivery from our own yards.",
      reasons: [
        { icon: "range", title: "Wide Size Range", text: "From 25 x 25 mm hollow sections to beams more than 1,000 mm deep." },
        { icon: "quality", title: "Quality Material", text: "Steel to recognised grades, including S275, S355, SS400 and A36." },
        { icon: "delivery", title: "Immediate Delivery", text: "Stock held in Sharjah and Jebel Ali, ready to load." },
        { icon: "bulk", title: "Bulk Supply", text: "Large quantities for major projects, plus everyday orders for regular customers." },
      ],
      pictures: [1, 2, 3, 4].map((n) => standIn(`yard-${n}`, 900, 600)),
      button: link("See Our Stockyards", "/stockyards/"),
    },
    CertificateList: {
      heading: "Certified Quality",
      text: "Our quality system is certified to ISO 9001:2015.",
      certificates: [{ name: "ISO 9001:2015", detail: "Quality management" }],
      button: link("View All Certifications", "/quality-certifications/"),
    },
    IndustryList: {
      heading: "Steel for Your Industry",
      text: "A fabrication workshop and a pipeline contractor need very different steel. Find what fits your work.",
      viewAll: link("View All Industries", "/industries/"),
      industries: [
        industry("Fabrication", "Beams, plates, angles and flat bar for workshops.", "fabrication"),
        industry("General Contracting", "Structural sections, hollow sections and sheets for building projects.", "contracting"),
        industry("Oil & Gas", "Seamless and welded pipes to API and ASTM standards.", "oil-gas"),
        industry("Petrochemical", "Pipes, plates and stainless steel for plant work.", "petrochemical"),
        industry("Pipelines", "ERW, SAW, LSAW and seamless pipes from 1/2\" to 60\".", "pipelines"),
        industry("Engineering", "Round bar, plate and heavy-wall pipe for engineering work.", "engineering"),
      ],
    },
    CustomSizes: {
      eyebrow: "CUSTOM SIZES & SPECIAL SHAPES",
      heading: "Sizes and Shapes Beyond the Standard List",
      text: "Several of our products can be supplied in customised sizes or lengths. For less common jobs, we also offer conical, half, elliptical, oval and hexagonal pipes and tubes. Send us your drawing and we'll quote.",
      tags: [
        { text: "Conical pipes", shape: "conical" },
        { text: "Half pipes", shape: "half" },
        { text: "Elliptical tube", shape: "elliptical" },
        { text: "Oval tube", shape: "oval" },
        { text: "Hexagonal tube", shape: "hexagonal" },
      ],
      buttons: [link("Ask About Custom Sizes", "/services/")],
      whatsapp,
      whatsappLabel: "Send Drawing on WhatsApp",
      picture: standIn("custom-sizes", 1200, 900),
      look: "shapes",
    },
    Stockyards: {
      eyebrow: "OUR STOCKYARDS",
      heading: "Stock in Sharjah and Jebel Ali",
      text: "We keep a full range of mild steel products in our own yards, so you can order for a large project or pick up what you need for this week's work.",
      tags: [{ text: "Sharjah: 10,000+ sq ft" }, { text: "Jebel Ali: 100,000+ sq ft" }],
      buttons: [link("See Our Stockyards", "/stockyards/"), quote],
      picture: standIn("stockyards", 1200, 900),
      look: "areas",
    },
    ArticleList: { heading: "News & Insights", viewAll: link("View All Articles", "/news/"), linkLabel: "Read More", articles: [] },
    FaqList: {
      heading: "Frequently Asked Questions",
      viewAll: link("View All FAQs", "/faqs/"),
      faqs: [
        { question: "Do you deliver across the UAE?", answer: "Yes. We supply customers across the UAE from our stockyards in Sharjah and Jebel Ali. Delivery timing depends on the material and quantity." },
        { question: "Is there a minimum order quantity?", answer: "It depends on the product and size. Tell us what you need and we'll confirm." },
        { question: "Can you supply non-standard sizes?", answer: "Yes, on several products, including angles, sheets, round bar and pipes. Send us your drawing or cutting list and our team will confirm what's possible." },
        { question: "Which steel grades do you stock?", answer: "Our mild steel range covers S235, S275, S355, SS400 and A36, depending on the product. Stainless steel comes in 304, 304L, 316 and 316L. The grades are listed on each product page." },
        { question: "Do you provide mill test certificates?", answer: "Ask for them when you send your enquiry and we'll tell you what's available for your material." },
        { question: "How do I get a price quote?", answer: "Add the products you need to your enquiry or send us your bill of quantities. Our sales team replies with prices and delivery details." },
      ],
    },
    QuoteForm: {
      heading: "Tell Us What You Need",
      text: "Send us your product list, sizes and quantities, and our team will reply.",
      callText: "For a quick chat,",
      phone: link("call +971 6 5013 111.", "tel:+97165013111"),
      whatsapp,
      whatsappLabel: "WhatsApp Us",
      labels: {
        name: "Full Name *",
        company: "Company Name *",
        phone: "Mobile / WhatsApp Number *",
        emirate: "Emirate *",
        products: "Products Needed",
        quantity: "Quantity (pieces / metres / tonnes)",
        file: "Upload BOQ / Drawing (optional)",
      },
      emirates: ["Abu Dhabi", "Dubai", "Sharjah", "Ajman", "Umm Al Quwain", "Ras Al Khaimah", "Fujairah"],
      button: "Request a Quote",
      messages: {
        thanks: "Thanks, we've got your message. Our team will reply.",
        required: "Please fill in this field.",
        file: "Please choose a PDF, Word, JPG or PNG file of up to 10 MB.",
        failed: "Your request was not sent. Please try again or call us.",
      },
    },
    TextBlock: {
      heading: "Structural Steel Stockist in the UAE",
      paragraphs: [
        "Core Metal L.L.C is a structural steel stockist, importer and exporter in the UAE. We started as the mild steel importing and trading arm of Greenland Group and now supply fabricators, contractors and companies in oil and gas, petrochemicals and pipelines.",
        "Our mild steel range covers universal beams and columns, HEA and HEB sections, I beams, JIS beams, channels, angles, flat and round bar, plates, sheets, coils, hollow sections and pipes. We also supply hot dipped GI pipes, sheets, coils and gratings, stainless steel pipes and sheets, and aluminium coils and sheets. For less common jobs, there are heavy-wall, conical and half pipes, plus elliptical, oval and hexagonal tubes.",
        "We hold stock in Sharjah and Jebel Ali, so we can support large projects as well as the regular orders our customers place week to week. Browse the range online, add what you need to your enquiry or send us your bill of quantities, and our sales team will reply with prices and delivery details.",
      ],
    },
  };
};
export default HomeDataHandler;
