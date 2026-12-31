import { build, LEN, type P, type Pose } from "./rig";

export type Key = { f: number } & Partial<Record<string, number | number[]>>;
export type Track = { at: number[]; v: number[] };
const cubic = (t: Track, f: number) => {
  const { at, v } = t, n = at.length;
  if (f <= at[0]) return v[0];
  if (f >= at[n - 1]) return v[n - 1];
  let i = 0; while (f > at[i + 1]) i++;
  const d = (k: number) => (v[k + 1] - v[k]) / (at[k + 1] - at[k]);
  const m = (k: number) => { if (k === 0 || k === n - 1) return 0; const a = d(k - 1), b = d(k); if (a * b <= 0) return 0; const h0 = at[k] - at[k - 1], h1 = at[k + 1] - at[k], w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); };
  const h = at[i + 1] - at[i], u = (f - at[i]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v[i] + (u3 - 2 * u2 + u) * h * m(i) + (3 * u2 - 2 * u3) * v[i + 1] + (u3 - u2) * h * m(i + 1);
};
export function tracks(keys: Record<string, [number, ...number[]][]>) {
  const T: Record<string, Track[]> = {};
  for (const k in keys) { const rows = keys[k], w = rows[0].length - 1; T[k] = Array.from({ length: w }, (_, c) => ({ at: rows.map((q) => q[0]), v: rows.map((q) => q[c + 1]) })); }
  return (k: string, f: number, d: number[] = []) => (T[k] ? T[k].map((t) => cubic(t, f)) : d);
}
export type Plant = { leg: "n" | "f"; from: number; to: number; at: P; knee?: 1 | -1 };
export type Move = { bare: (f: number) => Pose; hip: (f: number) => P; plants: Plant[]; scale: number; soft?: number };
const near = (a: number, b: number) => { while (a - b > 180) a -= 360; while (a - b < -180) a += 360; return a; };
export function planted(m: Move) {
  const solve = (p: Plant, f: number): [number, number, number, number] => {
    const q = m.bare(f), L = p.leg === "n" ? q.nearLeg : q.farLeg, s = L.s ?? [1, 1, 1, 1], l = L.l ?? [1, 1], j = build({ ...q, tails: [], blade: undefined }, [0, 0], m.scale).joints;
    const ank = p.leg === "n" ? j.ankN : j.ankF, ball = p.leg === "n" ? j.ballN : j.ballF, o = p.leg === "n" ? j.hipN : j.hipF, h = m.hip(f);
    const T: P = [p.at[0] - (ball[0] - ank[0]) - h[0] - o[0], p.at[1] - (ball[1] - ank[1]) - h[1] - o[1]], d0 = Math.hypot(T[0], T[1]);
    const a = LEN.thigh * l[0] * (s[0] + s[1]) / 2 * m.scale, b = LEN.shin * l[1] * (s[1] + s[2]) / 2 * m.scale, d = Math.min(d0, (a + b) * 0.9995);
    const dir = Math.atan2(T[1], T[0]), A = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), B = Math.acos(Math.max(-1, Math.min(1, (b * b + d * d - a * a) / (2 * b * d)))), k = p.knee ?? 1;
    return [near(((dir - A * k) * 180) / Math.PI, L.a[0]), near(((dir + B * k) * 180) / Math.PI, L.a[1]), L.a[2], d0 / (a + b)];
  };
  const S = m.soft ?? 8, memo = new Map<number, Pose>();
  const pose = (f: number): Pose => {
    const hit = memo.get(f); if (hit) return hit;
    const q = m.bare(f), fix = (leg: "n" | "f", L: Pose["nearLeg"]) => {
      let a = [...L.a] as [number, number, number];
      for (const p of m.plants) { if (p.leg !== leg) continue; if (f >= p.from && f <= p.to) { const v = solve(p, f); a = [v[0], v[1], a[2]]; } else { const e = f < p.from ? p.from : p.to, u = Math.abs(f - e) / S; if (u < 1) { const v = solve(p, e), K = p.leg === "n" ? m.bare(e).nearLeg.a : m.bare(e).farLeg.a, w = 1 - u * u * (3 - 2 * u); a = [a[0] + (v[0] - K[0]) * w, a[1] + (v[1] - K[1]) * w, a[2]]; } } }
      return { ...L, a };
    };
    const out = { ...q, nearLeg: fix("n", q.nearLeg), farLeg: fix("f", q.farLeg) }; memo.set(f, out); return out;
  };
  return { pose };
}
export function trailing(root: (f: number) => P, pose: (f: number) => Pose, o: { wind?: P; len?: number } = {}) {
  const wind = o.wind ?? [0, 0], len = o.len ?? 1, memo = new Map<number, P>();
  const at = (f: number): P => { const h = memo.get(f); if (h) return h; const j = build({ ...pose(f), tails: [] }, [0, 0], 1).joints.neck, r = root(f), p: P = [r[0] + j[0], r[1] + j[1]]; memo.set(f, p); return p; };
  const neck = (f: number): P => { const i = Math.floor(f), u = f - i, a = at(i), b = u ? at(i + 1) : a; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
  const soft = (f: number): P => { const w = [1, 2, 3, 2, 1]; let x = 0, y = 0; w.forEach((k, i) => { const p = neck(f + (i - 2) * 1.5); x += p[0] * k; y += p[1] * k; }); return [x / 9, y / 9]; };
  const chain = (f: number, step: number, sag: number, flap: number, phase: number) => {
    const nodes: P[] = []; for (let i = 0; i <= 5; i++) { const d = i * step, p = soft(f - d); nodes.push([p[0] + wind[0] * d, p[1] * 1 + wind[1] * d + sag * i]); }
    let last = 0; const dirs = nodes.slice(0, 5).map((p, i) => { const q = nodes[i + 1]; let a = (Math.atan2((q[1] - p[1]) * 0.75, q[0] - p[0]) * 180) / Math.PI + Math.sin(f * 0.36 - i * 0.9 + phase) * flap * (0.3 + i * 0.25); if (i) { while (a - last > 180) a -= 360; while (a - last < -180) a += 360; a = last + Math.max(-42, Math.min(42, a - last)); } last = a; return a; });
    return [...dirs, dirs[4]];
  };
  return (f: number): Pick<Pose, "tails" | "crest"> => {
    const v = (soft(f - 1)[1] - soft(f - 4)[1]) / 3, crest = Math.max(-15, Math.min(15, -v * 0.7));
    return { crest, tails: [{ a: 0, bend: 0, len: 590 * len, w: 100, dirs: chain(f, 2.6, 5, 9, 0) }, { a: 0, bend: 0, len: 400 * len, w: 64, dirs: chain(f, 1.9, 16, 11, 1.7) }] };
  };
}
