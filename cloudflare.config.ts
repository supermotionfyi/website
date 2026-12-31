import { defineConfig } from "cf/config";
import site from "./src/site.ts";

export default defineConfig({
  worker: {
    name: "supermotion-website",
    compatibilityDate: "2026-12-31",
    assets: { htmlHandling: "force-trailing-slash", notFoundHandling: "404-page" },
    domains: [new URL(site.url).hostname],
    workersDev: false,
  },
});
