import { defineSite } from "@hmziqrs/brand-core/site";

export const REPO = "https://github.com/SuperNSH/supermotion";
export const REFERENCE = `${REPO}/tree/master/skills/supermotion/reference`;

export default defineSite({
  id: "supermotion-fyi",
  url: "https://supermotion.fyi",
  trailingSlash: "always",
  name: "Super Motion",
  wordmark: "supermotion",
  maker: false,
  tagline: "Write video in TSX. Render it from one command.",
  description: "Super Motion turns TSX into finished video from the command line, with no browser and no Chromium. The same input gives the same frames.",
  nav: [
    { label: "The film", href: "/#film", current: false },
    { label: "Install", href: "/#take", current: false },
    { label: "Reference", href: REFERENCE },
  ],
  github: REPO,
  footer: {
    variant: "columns",
    columns: [
      {
        title: "Use it",
        links: [
          { label: "Install", href: "/#take" },
          { label: "README", href: `${REPO}#readme` },
          { label: "Reference", href: REFERENCE },
          { label: "Changelog", href: `${REPO}/blob/master/CHANGELOG.md` },
        ],
      },
      {
        title: "Source",
        links: [
          { label: "Super Motion", href: REPO },
          { label: "This website", href: "https://github.com/supermotionfyi/website" },
          { label: "Issues", href: `${REPO}/issues` },
        ],
      },
    ],
  },
  signature: false,
  og: { image: { src: "/og.png", width: 1200, height: 630, alt: "The Runner sprints past the line of TSX that draws them." } },
  icons: { dir: "./icons" },
});
