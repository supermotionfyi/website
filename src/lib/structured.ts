import { breadcrumbList, softwareApplication, webSite } from "@hmziqrs/brand-core/structured-data";
import { BENCHMARKS, PHYSICS, VERSIONS } from "#src/lib/facts.ts";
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

const webPage = (page: { path: string; title: string; description: string }, crumbs: { name: string; url: string }[]) => [
  {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: page.title,
    description: page.description,
    url: site.url + page.path,
    inLanguage: "en",
    isPartOf: { "@type": "WebSite", name: site.name, url },
    about: { "@type": "SoftwareApplication", name: site.name, url },
  },
  breadcrumbList([{ name: site.name, url }, ...crumbs]),
];

const BENCHMARKS_CRUMB = { name: "Benchmarks", url: site.url + BENCHMARKS.path };
export const benchmarksPage = () => webPage(BENCHMARKS, [BENCHMARKS_CRUMB]);
export const physicsPage = () => webPage(PHYSICS, [{ name: "Physics tests", url: site.url + PHYSICS.path }]);
export const versionsPage = () => webPage(VERSIONS, [BENCHMARKS_CRUMB, { name: "Version by version", url: site.url + VERSIONS.path }]);
