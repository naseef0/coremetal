import { CogIcon } from "@sanity/icons/Cog";
import { DocumentsIcon } from "@sanity/icons/Documents";
import type { StructureResolver } from "sanity/structure";
import { SINGLETONS } from "../constants";

/** Types that have their own place below. Add a type here when you give it a group. */
const PLACED = [...SINGLETONS, "page"];

export const structure: StructureResolver = (S) => {
  const others = S.documentTypeListItems().filter((item) => !PLACED.includes(item.getId() ?? ""));
  return S.list()
    .title("Content")
    .items([
      S.listItem().id("page").title("Pages").icon(DocumentsIcon).child(S.documentTypeList("page").title("Pages")),
      // Shared content, such as questions or team members, that pages refer to
      ...(others.length ? [S.divider().title("Shared content"), ...others] : []),
      S.divider().title("Settings"),
      S.listItem().id("siteSettings").title("Site settings").icon(CogIcon).child(S.document().schemaType("siteSettings").documentId("siteSettings").title("Site settings")),
    ]);
};
