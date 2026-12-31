import type { Medium } from "./looks";
import { shade, type Figure, type P } from "./rig";

export type Ink = { rim: number; crease: number; facet: number; jitter: number; under: boolean };
export const INKS: Record<Medium, Ink> = {
  pencil: { rim: 3.6, crease: 0, facet: 1.1, jitter: 3, under: false },
  blueprint: { rim: 3.4, crease: 0, facet: 1.2, jitter: 0, under: false },
  riso: { rim: 9, crease: 0, facet: 0, jitter: 0, under: true },
  pixel: { rim: 13, crease: 0, facet: 0, jitter: 0, under: true },
  oil: { rim: 2, crease: 0, facet: 0, jitter: 0, under: false },
  paper: { rim: 1.8, crease: 1.2, facet: 0, jitter: 0, under: false },
  comic: { rim: 13, crease: 2.4, facet: 0, jitter: 0, under: true },
  cel: { rim: 5, crease: 0, facet: 0, jitter: 0, under: true },
  line: { rim: 5, crease: 0, facet: 0, jitter: 0, under: false },
  "3d": { rim: 0, crease: 0, facet: 0, jitter: 0, under: false },
  bare: { rim: 4, crease: 0, facet: 0, jitter: 0, under: false },
};
const PLAIN = ["torso", "head", "tail"];
const FAR = 0.22;
export const GROUP = { blade: 0, body: 64, dark: 128, ghost: 224 } as const;
type Paint = { tone: number; group: number; ink: number };

export interface Pen {
  fill: (points: P[], paint: Paint) => void;
  stroke: (points: P[], width: number, paint: Paint, closed?: boolean) => void;
}
const shake = (p: P, i: number, id: number, by: number): P => [p[0] + Math.sin(i * 7.7 + id * 3.1) * by, p[1] + Math.cos(i * 5.3 + id * 9.7) * by];
const clamp = (v: number) => Math.max(0, Math.min(1, v));

export function drawFigure(pen: Pen, fig: Figure, look: Medium, k: number, light?: [number, number, number]) {
  const ink = INKS[look];
  for (const p of fig.pieces) {
    const group = p.mat === "dark" ? GROUP.dark : p.mat === "body" ? GROUP.body : GROUP.blade;
    const line = { tone: 0.5, group, ink: 1 };
    if (ink.rim && ink.under) {
      pen.fill(p.outline, line);
      pen.stroke(p.outline, ink.rim * k, line);
    }
    for (const f of p.facets) {
      const lit = clamp(shade(f, light) - (p.far && p.mat === "body" ? FAR : 0));
      const tone = p.mat === "eye" ? 1 : p.mat === "dark" ? 0 : lit;
      pen.fill(f.pts, { tone, group, ink: 0 });
      if (ink.facet && p.mat !== "dark") pen.stroke(f.pts, ink.facet * k, { tone, group, ink: 0.5 });
      if (ink.crease && p.mat !== "dark" && p.mat !== "eye" && !PLAIN.includes(p.part) && f.pts[0]) pen.stroke([p.apex, f.pts[0]], ink.crease * k, line, false);
    }
    if (ink.rim && !ink.under) {
      pen.stroke(p.outline, ink.rim * k * (p.far ? 0.75 : 1), line);
      if (ink.jitter) pen.stroke(p.outline.map((q, i) => shake(q, i, p.id, ink.jitter * k)), 1.5 * k, { tone: 0.5, group, ink: 0.7 });
    }
  }
}

export function drawGhost(pen: Pen, fig: Figure, width: number, strength: number) {
  const solid = fig.pieces.filter((p) => p.mat !== "dark" && p.mat !== "eye");
  for (const p of solid) pen.stroke(p.outline, width, { tone: strength, group: GROUP.ghost, ink: 0 });
  for (const p of solid) pen.fill(p.outline, { tone: strength * 0.3, group: GROUP.ghost, ink: 0 });
}

export function drawSpine(pen: Pen, pts: P[], width: number) {
  const smooth: P[] = [];
  const pick = (i: number): P => pts[Math.max(0, Math.min(pts.length - 1, i))] ?? [0, 0];
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pick(i - 1), b = pick(i), c = pick(i + 1), d = pick(i + 2);
    for (let n = 0; n < 10; n++) {
      const t = n / 10, u = t * t, v = u * t;
      const mix = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * v);
      smooth.push([mix(0), mix(1)]);
    }
  }
  smooth.push(pick(pts.length - 1));
  const ribbon = (w: number, paint: Paint, off: number) => {
    const last = smooth.length - 1;
    for (let i = 0; i < last; i++) {
      const p = smooth[i] ?? [0, 0], q = smooth[i + 1] ?? p;
      const thick = w * Math.max(0.12, Math.sin((Math.PI * (i + 0.5)) / last) ** 0.55);
      pen.stroke([[p[0] - off, p[1] - off], [q[0] - off, q[1] - off]], thick, paint, false);
    }
  };
  ribbon(width, { tone: 1, group: GROUP.ghost, ink: 0 }, 0);
  ribbon(width * 0.3, { tone: 1, group: GROUP.blade, ink: 0 }, width * 0.1);
}

const byte = (v: number) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0");
const code = (p: Paint) => "#" + byte(p.tone * 255) + byte(p.group) + byte(p.ink * 255);
const list = (pts: P[]) => pts.map((p) => p[0].toFixed(1) + "," + p[1].toFixed(1)).join(" ");

export function svgPen(): Pen & { art: () => string } {
  let out = "";
  return {
    fill: (pts, paint) => { out += '<polygon points="' + list(pts) + '" fill="' + code(paint) + '"/>'; },
    stroke: (pts, width, paint, closed = true) => {
      out += "<" + (closed ? "polygon" : "polyline") + ' points="' + list(pts) + '" fill="none" stroke="' + code(paint) + '" stroke-width="' + width.toFixed(1) + '" stroke-linejoin="round" stroke-linecap="round"/>';
    },
    art: () => out,
  };
}
