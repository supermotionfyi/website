import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
  scopes: [
    {
      name: "ui",
      paths: ["src"],
      html: "dist",
      stylesheet: "src/styles/app.css",
      profile: "hmziq",
      exempt: {
        colors: ["src/styles/looks.css"],
        scale: ["src/styles/shot.css"],
        motion: ["src/styles/shot.css"],
      },
    },
    { name: "repo", paths: ["."], rules: ["suppressions"], enable: ["comments"] },
  ],
});
