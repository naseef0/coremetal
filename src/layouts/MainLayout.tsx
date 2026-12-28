import { WidgetPlaceholder } from "streak-forge/components";

const MainLayout = () => (
  <html lang="en">
    <head>
      <WidgetPlaceholder id="PageHead" type="PageHead" />
    </head>
    <body>
      <a href="#content" className="fixed start-4 -top-20 z-50 bg-white px-5 py-3 font-semibold text-brand opacity-0 focus:top-4 focus:opacity-100">Skip to content</a>
      <WidgetPlaceholder id="TopBar" type="TopBar" />
      <WidgetPlaceholder id="SiteHeader" type="SiteHeader" />
      <main id="content" tabIndex={-1} className="outline-none">
        <WidgetPlaceholder id="Hero" type="Hero" />
        <WidgetPlaceholder id="Figures" type="Figures" />
        <WidgetPlaceholder id="LogoStrip" type="LogoStrip" />
        <WidgetPlaceholder id="CategoryList" type="CategoryList" />
        <WidgetPlaceholder id="ProductTabs" type="ProductTabs" />
        <WidgetPlaceholder id="Exports" type="TextWithPicture" />
        <WidgetPlaceholder id="Reasons" type="Reasons" />
        <WidgetPlaceholder id="CertificateList" type="CertificateList" />
        <WidgetPlaceholder id="IndustryList" type="IndustryList" />
        <WidgetPlaceholder id="CustomSizes" type="TextWithPicture" />
        <WidgetPlaceholder id="Stockyards" type="TextWithPicture" />
        <WidgetPlaceholder id="ArticleList" type="ArticleList" />
        <WidgetPlaceholder id="FaqList" type="FaqList" />
        <WidgetPlaceholder id="QuoteForm" type="QuoteForm" />
        <WidgetPlaceholder id="TextBlock" type="TextBlock" />
      </main>
      <WidgetPlaceholder id="SiteFooter" type="SiteFooter" />
      <WidgetPlaceholder id="WhatsAppFloat" type="WhatsAppFloat" />
      <WidgetPlaceholder id="CookieChoice" type="CookieChoice" />
      <WidgetPlaceholder id="PageLinks" type="PageLinks" />
      <WidgetPlaceholder id="Tracking" type="Tracking" />
    </body>
  </html>
);
export default MainLayout;
