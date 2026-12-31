export const LOOKS = ["pencil", "riso", "paper", "comic", "blueprint", "pixel", "cel", "oil", "line", "3d"] as const;
export type Look = (typeof LOOKS)[number];
export type Medium = Look | "bare";

const ORDER: Medium[] = ["pencil", "blueprint", "riso", "pixel", "oil", "paper", "comic", "cel", "line", "3d", "bare"];
export const shaderId = (look: Medium) => ORDER.indexOf(look);
export const isLook = (value: string): value is Look => (LOOKS as readonly string[]).includes(value);

type RGB = [number, number, number];
export const GHOST: Record<Medium, RGB> = {
  pencil: [0.96, 0.95, 1],
  riso: [0.96, 0.92, 0.84],
  paper: [0.24, 0.1, 0.36],
  comic: [0.07, 0.04, 0.12],
  blueprint: [1, 1, 1],
  pixel: [0.72, 1, 0.86],
  cel: [0.62, 0.66, 1],
  oil: [1, 0.95, 0.82],
  line: [0.79, 0.7, 1],
  "3d": [0.2, 0.08, 0.3],
  bare: [0.545, 0.361, 0.965],
};

export const SKY_DRIFT: Partial<Record<Medium, number>> = { oil: 0.018 };
export const REPEATS: readonly Medium[] = ["pencil", "blueprint", "riso", "paper", "comic"];
export const plateLook = (look: Medium): Look => (look === "bare" ? "line" : look);
