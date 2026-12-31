export type Shot = { x: number; feet: number; z: number; eye: number };
export type SceneName = "look" | "frame" | "gravity" | "size" | "agent" | "ledge" | "finale";
type Pair = { wide: Shot; tall: Shot };

export const SHOTS: Record<SceneName, Pair> = {
  look: { wide: { x: 0.735, feet: 0.8, z: 0.7, eye: 170 }, tall: { x: 0.53, feet: 0.79, z: 0.62, eye: 170 } },
  frame: { wide: { x: 0.68, feet: 0.8, z: 0.6, eye: 190 }, tall: { x: 0.52, feet: 0.79, z: 0.58, eye: 190 } },
  gravity: { wide: { x: 0.72, feet: 0.8, z: 0.68, eye: 170 }, tall: { x: 0.53, feet: 0.79, z: 0.6, eye: 170 } },
  size: { wide: { x: 0.7, feet: 0.68, z: 0.44, eye: 170 }, tall: { x: 0.5, feet: 0.66, z: 0.42, eye: 170 } },
  agent: { wide: { x: 0.74, feet: 0.8, z: 0.7, eye: 160 }, tall: { x: 0.53, feet: 0.8, z: 0.55, eye: 170 } },
  ledge: { wide: { x: 0.7, feet: 0.4, z: 0.42, eye: 200 }, tall: { x: 0.6, feet: 0.4, z: 0.36, eye: 200 } },
  finale: { wide: { x: 0.56, feet: 0.6, z: 0.62, eye: 190 }, tall: { x: 0.52, feet: 0.6, z: 0.58, eye: 190 } },
};

export const isTall = (width: number, height: number) => width / height < 0.8;
export const virtual = (width: number, height: number) => {
  const unit = isTall(width, height) ? width / 900 : height / 1080;
  return { unit, w: width / unit, h: height / unit };
};
export type Lens = { cam: [number, number, number, number]; foot: [number, number]; fit: number };
export function lens(shot: Shot, w: number, h: number, dist: number): Lens {
  const feet = shot.feet * h, horizon = feet - shot.eye * shot.z;
  return { cam: [dist, shot.eye, horizon, shot.z], foot: [shot.x * w, feet], fit: Math.min(1, 860 / Math.max(1, horizon)) };
}

export const SIZES = { "16:9": [16, 9], "9:16": [9, 16], "1:1": [1, 1] } as const;
export type Size = keyof typeof SIZES;
export const isSize = (value: string): value is Size => value in SIZES;
export function hole(size: Size, w: number, h: number): [number, number, number, number] {
  const tall = isTall(w, h);
  const area = tall ? { x: 0.5, y: 0.55, w: 0.88, h: 0.42 } : { x: 0.69, y: 0.45, w: 0.54, h: 0.62 };
  const [a, b] = SIZES[size], k = Math.min((area.w * w) / a, (area.h * h) / b);
  return [area.x * w, area.y * h, (a * k) / 2, (b * k) / 2];
}
