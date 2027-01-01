import { breadcrumbList, softwareApplication, webSite } from "@hmziqrs/brand-core/structured-data";
import { BENCHMARKS } from "#src/lib/facts.ts";
import site, { INSTALL_PS1, INSTALL_SH, REPO } from "#src/site.ts";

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
    downloadUrl: [site.url + INSTALL_SH, site.url + INSTALL_PS1],
    license: REPO + "/blob/master/LICENSE",
    sameAs: [REPO],
  },
];

export const benchmarksPage = () => [
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: BENCHMARKS.title,
    description: BENCHMARKS.description,
    url: site.url + BENCHMARKS.path,
    inLanguage: "en",
    isPartOf: { "@type": "WebSite", name: site.name, url },
    about: { "@type": "SoftwareApplication", name: site.name, url },
  },
  breadcrumbList([
    { name: site.name, url },
    { name: "Benchmarks", url: site.url + BENCHMARKS.path },
  ]),
];
