export const INSTALL = "curl -fsSL https://raw.githubusercontent.com/SuperNSH/supermotion/master/install.sh | sh";
export const INSTALL_WINDOWS = "irm https://raw.githubusercontent.com/SuperNSH/supermotion/master/install.ps1 | iex";
export const INSTALL_SOURCE = "cargo install --locked --git https://github.com/SuperNSH/supermotion supermotion";
export const HASHES = "supermotion render video.tsx -o out.mp4 --concurrency 8 --frame-hashes frames.txt";
export const START = ["supermotion init demo", "cd demo", "supermotion render video.tsx -o out.mp4"];
export const FILM: { video?: string; poster: string; note: string } = {
  video: "/film/excerpt.mp4",
  poster: "/film/poster.webp",
  note: "Eighteen seconds from the last act, silent. The full film is still being cut.",
};
