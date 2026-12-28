import { WidgetPlaceholder } from "streak-forge/components";

const MainLayout = () => (
  <html lang="en">
    <head>
      <WidgetPlaceholder id="PageHead" type="PageHead" />
    </head>
    <body>
      <main>
        <WidgetPlaceholder id="HomeIntro" type="HomeIntro" />
      </main>
    </body>
  </html>
);
export default MainLayout;
