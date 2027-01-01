import { FILM_URL } from "#src/film/url.ts";
import site, { INSTALL_PS1, INSTALL_SH } from "#src/site.ts";

export const INSTALL = `curl -fsSL ${site.url}${INSTALL_SH} | sh`;
export const INSTALL_WINDOWS = `irm ${site.url}${INSTALL_PS1} | iex`;
export const INSTALL_SOURCE = "cargo install --locked --git https://github.com/supermotionfyi/supermotion supermotion";
export const HASHES = "supermotion render video.tsx -o out.mp4 --concurrency 8 --frame-hashes frames.txt";
export const START = ["supermotion init demo", "cd demo", "supermotion render video.tsx -o out.mp4"];
export const FILM = {
  video: FILM_URL,
  poster: "/film/poster.webp",
  width: 1600,
  height: 900,
  play: "Play with sound",
  label: "The Super Motion launch film",
  note: "65 seconds. One Runner, one line of code, and a Cursor that keeps changing it.",
};
export const CPU_ONLY = {
  cpu: "44.8",
  gpu: "208",
  what: "Measured on an M3 Max on 12 December 2026 with one 1920×1080 3D scene, with shadows and 4x MSAA.",
};
export const VERSIONS = {
  path: "/benchmarks/versions/",
  title: "Super Motion speed, version by version",
  description: "How long the same demos take in each version of Super Motion, on the same machine with the same settings, and every earlier benchmark result.",
};
export const PRIVACY = {
  path: "/privacy/",
  title: "Privacy policy, Super Motion",
  description: "What supermotion.fyi collects, what it does not collect, and how analytics data is used.",
  image: { src: "/og-privacy.png", width: 1200, height: 630, alt: "Privacy, in plain words. The Super Motion privacy policy." },
};
export const PHYSICS = {
  path: "/physics/",
  title: "Physics tests: Super Motion on Apple M1 and NVIDIA L4",
  description: "Nine physics scenes rendered by Super Motion on an Apple M1 and on Linux with an NVIDIA L4, with videos and render times.",
};
export const BENCHMARKS = {
  path: "/benchmarks/",
  title: "Benchmarks: Super Motion render times",
  description: "Render times, memory, install time and disk space for Super Motion, Remotion, HyperFrames and FFrames, with how each was measured.",
  image: { src: "/og-benchmarks.png", width: 1200, height: 630, alt: "Render times, measured. The Super Motion benchmarks." },
};
