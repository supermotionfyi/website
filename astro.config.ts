import { defineConfig } from "astro/config";
import brand from "@hmziqrs/brand-astro/integration";
import site from "./src/site.ts";

export default defineConfig({
  site: site.url,
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  integrations: [brand({ site: "./src/site.ts", css: "all", check: "error" })],
  vite: {
    build: {
      assetsInlineLimit: (filePath) => (/\.(woff2?|webp|avif)$/.test(filePath) ? false : undefined),
    },
  },
});
