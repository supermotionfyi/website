import { toLegalDocument, type LegalDocument } from "@hmziqrs/brand-core/legal-page";
import { pagesMessages, standardLegalDocs } from "#brand/pages.ts";
import site, { REPO } from "#src/site.ts";

export function privacy(): LegalDocument {
  const [doc] = standardLegalDocs(
    {
      siteName: site.name,
      siteUrl: site.url,
      updated: "2027-01-02",
      githubUrl: REPO,
      privacyExtra: [
        {
          id: "cloudflare",
          title: "Cloudflare Web Analytics",
          blocks: [["p", "This site also uses Cloudflare Web Analytics to count visits and measure page speed. Cloudflare runs it. See [Cloudflare's privacy policy](https://www.cloudflare.com/privacypolicy/)."]],
        },
      ],
    },
    pagesMessages,
  );
  if (!doc) throw new Error("standardLegalDocs must return the privacy document");
  const contact = pagesMessages.privacyContactTitle();
  const ask = "If you have a privacy question about " + site.name + ", open an [issue on GitHub](" + REPO + "/issues).";
  return toLegalDocument({ ...doc, sections: doc.sections.map((section) => (section.title === contact ? { ...section, blocks: [["p", ask]] } : section)) });
}
