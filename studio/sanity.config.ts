import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { SINGLETONS } from "./constants";
import { dataset, projectId } from "./env";
import { schemaTypes } from "./schemaTypes";
import { structure } from "./structure";

const HIDDEN_ACTIONS = ["duplicate", "delete", "unpublish"];

export default defineConfig({
  name: "default",
  title: "Website content",
  projectId,
  dataset,
  plugins: [structureTool({ structure }), visionTool()],
  schema: { types: schemaTypes },
  document: {
    // There is one of each singleton: it cannot be copied, deleted or created again
    actions: (actions, { schemaType }) => (SINGLETONS.includes(schemaType) ? actions.filter(({ action }) => !action || !HIDDEN_ACTIONS.includes(action)) : actions),
    newDocumentOptions: (options) => options.filter(({ templateId }) => !SINGLETONS.includes(templateId)),
  },
});
