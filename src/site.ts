import { defineSite } from "@hmziqrs/brand-core/site";

export const REPO = "https://github.com/SuperNSH/supermotion";
export const REFERENCE = `${REPO}/tree/master/skills/supermotion/reference`;

export const HEAD_PALETTE = ":root{--background:#16161a}";

export default defineSite({
  id: "supermotion-fyi",
  url: "https://supermotion.fyi",
  trailingSlash: "always",
  name: "Super Motion",
  wordmark: "supermotion",
  maker: false,
  tagline: "Write video in TSX. Render it from one command.",
  description: "Super Motion renders TSX to finished video from the command line, without a browser or Chromium. The same input gives the same frames.",
  nav: [
    { label: "The film", href: "/#film", current: false },
    { label: "Benchmarks", href: "/#benchmarks", current: false },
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
  og: { image: { src: "/og.png", width: 1200, height: 630, alt: "A violet runner crosses a torn edge from a pencil drawing into a comic. Below, the line of code: Runner look equals comic." } },
  icons: { dir: "./icons" },
});
