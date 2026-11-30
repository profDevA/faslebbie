import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { visionTool } from "@sanity/vision";
import { colorInput } from "@sanity/color-input";

import { schemaTypes } from "./sanity/schemaTypes";
import { analyticsTool } from "./sanity/components/AnalyticsTool";
import { structure } from "./src/sanity/structure";
import { apiVersion, dataset, projectId } from "./src/sanity/env";

// Embedded Studio mounted at /studio (see src/app/studio/[[...tool]]).
export default defineConfig({
  name: "default",
  title: "Fas Lebbie Portfolio",
  basePath: "/studio",
  projectId,
  dataset,
  schema: { types: schemaTypes },
  plugins: [
    structureTool({ structure }),
    visionTool({ defaultApiVersion: apiVersion }),
    colorInput(),
  ],
  // After the plugin tools (Structure, Vision). Report URL: Site Settings → Analytics.
  tools: (prev) => [...prev, analyticsTool],
});
