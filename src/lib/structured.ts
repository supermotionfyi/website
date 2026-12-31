import { softwareApplication, webSite } from "@hmziqrs/brand-core/structured-data";
import site, { REPO } from "#src/site.ts";

const url = site.url + "/";

export const HOME = [
  webSite({ name: site.name, url, description: site.description, inLanguage: "en" }),
  {
    ...softwareApplication({
      name: site.name,
      url,
      description: site.description,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "macOS, Linux, Windows",
      offers: { price: 0, priceCurrency: "USD" },
    }),
    license: REPO + "/blob/master/LICENSE",
    sameAs: [REPO],
  },
];
