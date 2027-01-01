const files = import.meta.glob<string>("#root/src/assets/demos/*.avif", { eager: true, query: "?url", import: "default" });

const ALT: Record<string, string> = {
  "anamorphic-video": "A white circle inside a red one, on a dark grid.",
  arm: "A robot arm placing letters on a workshop floor.",
  "audio-announce": "An illustration of the demo: caption lines over purple and orange sound waves.",
  beta: "A code window beside an orange cartoon crab.",
  captions: "The line One track, four ways to read, with one word circled.",
  "conference-splash-screen": "The title FUN OCaml on deep blue.",
  "fframes-intro": "Lines of code beside a preview that reads Every frame.",
  "hello-world": "The words Hello Renderer above a blue square.",
  lottie: "Nine emoji under the title Any Lottie file.",
  "low-poly-art": "An owl built from small triangles, beside the title Eagle owl.",
  "made-of-motion": "Pixel art icons turning in a ring: a record, a film strip, a heart and more.",
  marketing: "A row of coloured bars shaped like a sound wave.",
  "neon-triangle": "A glowing pink triangle beside the title Neon triangle.",
  "pixel-memory": "An illustration of the demo: three photo prints with pixel art pictures.",
  podcast: "An illustration of the demo: two microphones on yellow and white.",
  ripple: "Two koi fish crossing a dark green pond.",
  "shader-mode": "A black liquid metal shape beside the words Open source.",
  shaders: "A shiny rainbow ring over blue smoke, beside the title GPU shaders.",
  "signal-lab": "A product slide that reads Signal, with a dark release card.",
  "svg-in-3d": "A 3D computer screen showing a blue cube.",
  "teej-podcast": "An illustration of the demo: a microphone, a sound wave and a chapter list.",
  tiktok: "An illustration of the demo: a phone with a sound wave and captions.",
};

export const PICTURE = { width: 1280, height: 800, small: 640 };

export function picture(id: string) {
  const url = (width: number) => Object.entries(files).find(([path]) => path.endsWith("/" + id + "-" + width + ".avif"))?.[1];
  const src = url(PICTURE.width), small = url(PICTURE.small), alt = ALT[id];
  if (!src || !small || !alt) throw new Error("src/assets/demos: " + id + " needs two pictures, and a description in src/lib/pictures.ts");
  return { src: small, srcset: small + " " + PICTURE.small + "w, " + src + " " + PICTURE.width + "w", alt };
}
