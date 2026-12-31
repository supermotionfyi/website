import { FILM_URL } from "#src/film/url.ts";

export const INSTALL = "curl -fsSL https://raw.githubusercontent.com/SuperNSH/supermotion/master/install.sh | sh";
export const INSTALL_SHORT = "curl -fsSL …/install.sh | sh";
export const INSTALL_WINDOWS = "irm https://raw.githubusercontent.com/SuperNSH/supermotion/master/install.ps1 | iex";
export const INSTALL_SOURCE = "cargo install --locked --git https://github.com/SuperNSH/supermotion supermotion";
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
