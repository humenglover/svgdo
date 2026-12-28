import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/constants/site";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE_NAME} — Online SVG Editor & Vector Suite`,
    short_name: SITE_NAME,
    description:
      "100% client-side vector graphics editor, SVG optimizer, code inspector, and high-res PNG exporter. Works offline directly in your browser.",
    lang: "en",
    dir: "ltr",
    id: "/",
    scope: "/",
    start_url: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#fafbf6",
    theme_color: "#182118",
    categories: ["design", "graphics", "productivity", "utilities"],
    icons: [
      { src: "/favicon.svg?v=bird2", sizes: "any", type: "image/svg+xml" },
      { src: "/icons/pwa-192x192.png?v=bird2", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/pwa-512x512.png?v=bird2", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192x192.png?v=bird2", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512x512.png?v=bird2", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      {
        name: "SVG Editor",
        short_name: "Editor",
        description: "Open the visual SVG canvas & code editor",
        url: "/en",
        icons: [{ src: "/icons/pwa-192x192.png?v=bird2", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "SVG to PNG",
        short_name: "To PNG",
        description: "Convert SVG to transparent 1x–8x PNG locally",
        url: "/en/svg-to-png",
        icons: [{ src: "/icons/pwa-192x192.png?v=bird2", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "SVG Optimizer",
        short_name: "Optimize",
        description: "Minify and compress SVG markup losslessly",
        url: "/en/svg-optimizer",
        icons: [{ src: "/icons/pwa-192x192.png?v=bird2", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "SVG Viewer",
        short_name: "Viewer",
        description: "Inspect SVG markup and preview safely",
        url: "/en/svg-viewer",
        icons: [{ src: "/icons/pwa-192x192.png?v=bird2", sizes: "192x192", type: "image/png" }],
      },
    ],
    file_handlers: [
      {
        action: "/",
        accept: {
          "image/svg+xml": [".svg"],
        },
      },
    ],
  };
}
