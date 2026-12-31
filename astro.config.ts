import { defineConfig } from "astro/config";
import brand from "@hmziqrs/brand-astro/integration";

export default defineConfig({
  site: "https://supermotion.fyi",
  output: "static",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  integrations: [brand({ site: "./src/site.ts", css: "all", check: "error" })],
  vite: {
    build: {
      assetsInlineLimit: (filePath) => (/\.(woff2?|webp)$/.test(filePath) ? false : undefined),
    },
  },
});
