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
        {
          id: "cli",
          title: "The Super Motion CLI",
          blocks: [
            ["p", "Each launch of the supermotion command sends one ping to ping.supermotion.fyi with the Super Motion version, operating system and its version, architecture, CPU model, logical core count, RAM in GB and GPU models."],
            ["p", "From version 0.2.6 it also has the subcommand without its arguments, the coding agent that ran it if the environment names one, the FFmpeg major version, and whether it is the first ping ever, the first that day or a later one. For the last of these the CLI keeps the date of its last ping in a file in your config folder."],
            ["p", "The ping carries no install id, argument, file path or project content. The service runs on Cloudflare."],
            ["p", "The server uses your IP address for rate limiting and to derive your approximate location (country, region and city). It stores the location and does not store the IP address."],
            ["p", "It is on by default. Turn it off by running supermotion telemetry off, or by setting SUPERMOTION_TELEMETRY=0 or DO_NOT_TRACK=1. Nothing is sent when CI is set."],
          ],
        },
      ],
    },
    pagesMessages,
  );
  if (!doc) throw new Error("standardLegalDocs must return the privacy document");
  const contact = pagesMessages.privacyContactTitle();
  const ask = "If you have a privacy question about " + site.name + ", open an [issue on GitHub](" + REPO + "/issues).";
  const rewrites = new Map<string, (typeof doc.sections)[number]["blocks"]>([
    [pagesMessages.privacyScopeTitle(), [["p", "This policy covers the website at " + site.url + " and the usage ping sent by the Super Motion CLI. It does not cover accounts, sign-in, or passwords, which neither offers."]]],
    [contact, [["p", ask]]],
  ]);
  const notCollected = pagesMessages.privacyNotCollectTitle();
  const sections = doc.sections.map((section) => {
    if (section.title === notCollected) return { ...section, blocks: section.blocks.map((block, index) => (index === 0 ? (["p", "This website is read-only and does not collect:"] as const) : block)) };
    const blocks = rewrites.get(section.title);
    return blocks ? { ...section, blocks } : section;
  });
  return toLegalDocument({ ...doc, sections });
}
