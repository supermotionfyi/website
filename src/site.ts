import { defineSite } from "@hmziqrs/brand-core/site";

export const REPO = "https://github.com/supermotionfyi/supermotion";
export const REFERENCE = `${REPO}/tree/master/skills/supermotion/reference`;

export const INSTALL_SH = "/install.sh";
export const INSTALL_PS1 = "/install.ps1";

export const HEAD_PALETTE = ":root{--background:#16161a}";
export const SHEET_PALETTE = ":root{--background:#faf8ff} .dark{--background:#16161a}";

export default defineSite({
  id: "supermotion-fyi",
  url: "https://supermotion.fyi",
  trailingSlash: "always",
  name: "Super Motion",
  wordmark: "supermotion",
  maker: false,
  tagline: "Write video in TSX. Render it from one command.",
  description: "Super Motion renders TSX to finished video from the command line, with no browser download, Rust toolchain or compile step. Same input, same frames.",
  nav: [
    { label: "The film", href: "/#film", current: false },
    { label: "Benchmarks", href: "/benchmarks/" },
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
          { label: "Benchmarks", href: "/benchmarks/" },
          { label: "Physics tests", href: "/physics/" },
          { label: "README", href: `${REPO}#readme` },
          { label: "Reference", href: REFERENCE },
          { label: "Changelog", href: `${REPO}/blob/master/CHANGELOG.md` },
          { label: "Privacy", href: "/privacy/" },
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
  firebase: {
    apiKey: "AIzaSyAIorEndnHAyVqyn-v4zolZfpGB273AgSU",
    authDomain: "supermotionfyi.firebaseapp.com",
    projectId: "supermotionfyi",
    storageBucket: "supermotionfyi.firebasestorage.app",
    messagingSenderId: "810595065627",
    appId: "1:810595065627:web:c50634c0acf7a427de3dbe",
    measurementId: "G-GNS24DRK7G",
  },
  og: { image: { src: "/og.png", width: 1200, height: 630, alt: "A violet runner crosses a torn edge from a pencil drawing into a comic. Below, the line of code: Runner look equals comic." } },
  icons: { dir: "./icons" },
});
