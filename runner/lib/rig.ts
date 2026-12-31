export type P = [number, number];
export type Limb = { a: [number, number, number]; s?: [number, number, number, number]; l?: [number, number] };
export type Pose = {
  torso: number; head: number; torsoS?: [number, number];
  near: Limb; far: Limb; nearLeg: Limb; farLeg: Limb;
  blade?: number; bladeW?: number; bladeS?: number; bladeHand?: "near" | "far"; bladeFlip?: boolean;
  tails: { a: number; bend: number; len: number; w?: number; dirs?: number[]; lens?: number[] }[];
  crest?: number; face?: number; flips?: { n?: number; f?: number; nFoot?: number; fFoot?: number }; open?: (part: string) => number;
};
export type Facet = { pts: P[]; n: [number, number, number]; part: string; mat: "body" | "blade" | "dark" | "eye"; far: boolean; piece: number; h: number[] };
export type Piece = { id: number; part: string; outline: P[]; facets: Facet[]; mat: Facet["mat"]; far: boolean; apex: P; };

const rad = (d: number) => (d * Math.PI) / 180;
const LIGHT = norm3([-0.46, -0.72, 0.52]);
function norm3(v: number[]): [number, number, number] {
  const m = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / m, v[1] / m, v[2] / m];
}
export const shade = (f: Facet, light = LIGHT) => Math.max(0, Math.min(1, 0.5 + 0.62 * (f.n[0] * light[0] + f.n[1] * light[1] + (f.n[2] - 0.62) * light[2])));

type Shape = { o: P[]; m: P[]; h: number; f?: number[][] };
const SHAPES: Record<string, Shape> = {
  thigh: { o: [[-0.12, -6], [0.16, -60], [0.62, -46], [1.06, -20], [1.03, 20], [0.36, 50], [0.0, 36]], m: [[0.34, -10]], h: 40 },
  shin: { o: [[-0.13, -14], [0.1, -36], [0.98, -13], [1.03, 12], [0.34, 58], [0.02, 24]], m: [[0.3, 6]], h: 36 },
  foot: { o: [[-0.42, 20], [-0.18, -20], [0.2, -30], [1.28, 16], [1.18, 27], [-0.36, 32]], m: [[0.2, 0]], h: 26 },
  upper: { o: [[-0.12, 0], [0.18, -38], [1.02, -18], [1.04, 14], [0.34, 34]], m: [[0.32, -4]], h: 26 },
  fore: { o: [[-0.34, 20], [0.1, -30], [0.44, -36], [1.03, -15], [1.03, 14], [0.4, 28]], m: [[0.3, -4]], h: 26 },
  hand: { o: [[-0.12, -15], [0.45, -30], [1.5, -10], [1.62, 4], [0.9, 26], [0.05, 19]], m: [[0.6, -2]], h: 18 },
};

let pieces: Piece[] = [];
let OPEN: (part: string) => number = () => 1;
function add(part: string, outline: P[], tris: P[][], hs: number[][], mat: Facet["mat"], far: boolean, apex: P) {
  const id = pieces.length;
  const facets = tris.map((pts, i) => {
    const h = hs[i];
    const u = [pts[1][0] - pts[0][0], pts[1][1] - pts[0][1], h[1] - h[0]];
    const v = [pts[2][0] - pts[0][0], pts[2][1] - pts[0][1], h[2] - h[0]];
    let n = norm3([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
    if (n[2] < 0) n = [-n[0], -n[1], -n[2]];
    return { pts, n, part, mat, far, piece: id, h };
  });
  pieces.push({ id, part, outline, facets, mat, far, apex });
}
function fan(part: string, o: P[], m: P, h: number, mat: Facet["mat"], far: boolean) {
  const tris: P[][] = [], hs: number[][] = [];
  o.forEach((p, i) => { tris.push([p, o[(i + 1) % o.length], m]); hs.push([0, 0, h]); });
  add(part, o, tris, hs, mat, far, m);
}
function seg(name: keyof typeof SHAPES, part: string, a: P, ang: number, len: number, s0: number, s1: number, flip: number, far: boolean, mat: Facet["mat"] = "body", lk = 1): P {
  const op = OPEN(part), L = (len * lk * (s0 + s1)) / 2, c = Math.cos(rad(ang)), s = Math.sin(rad(ang));
  const map = ([x, y]: P): P => { const k = s0 + (s1 - s0) * Math.max(0, Math.min(1.2, x)); const yy = y * k * flip * op; return [a[0] + c * x * L - s * yy, a[1] + s * x * L + c * yy]; };
  const sh = SHAPES[name];
  fan(part, sh.o.map(map), map(sh.m[0]), sh.h * op * (s0 + s1) / 2, mat, far);
  return [a[0] + c * L, a[1] + s * L];
}
export const LEN = { thigh: 232, shin: 246, foot: 84, upper: 146, fore: 146, hand: 46 };

function leg(l: Limb, hip: P, far: boolean, t: string, fl: number, ff: number) {
  const s = l.s ?? [1, 1, 1, 1], k = l.l ?? [1, 1];
  const knee: P = [hip[0] + Math.cos(rad(l.a[0])) * LEN.thigh * k[0] * (s[0] + s[1]) / 2, hip[1] + Math.sin(rad(l.a[0])) * LEN.thigh * k[0] * (s[0] + s[1]) / 2];
  const ank: P = [knee[0] + Math.cos(rad(l.a[1])) * LEN.shin * k[1] * (s[1] + s[2]) / 2, knee[1] + Math.sin(rad(l.a[1])) * LEN.shin * k[1] * (s[1] + s[2]) / 2];
  seg("foot", t + "foot", ank, l.a[2], LEN.foot, s[2], s[3], ff, far);
  seg("thigh", t + "thigh", hip, l.a[0], LEN.thigh, s[0], s[1], fl, far, "body", k[0]);
  seg("shin", t + "shin", knee, l.a[1], LEN.shin, s[1], s[2], fl, far, "body", k[1]);
  const fs = s[2] + (s[3] - s[2]) * 0.8, fL = LEN.foot * (s[2] + s[3]) / 2, ca = Math.cos(rad(l.a[2])), sa = Math.sin(rad(l.a[2])), yb = 28 * fs * ff;
  const ball: P = [ank[0] + ca * 0.8 * fL - sa * yb, ank[1] + sa * 0.8 * fL + ca * yb];
  return { knee, ank, ball };
}
function arm(l: Limb, sh: P, far: boolean, t: string, blade?: () => void) {
  const s = l.s ?? [1, 1, 1, 1], k = l.l ?? [1, 1];
  const el = seg("upper", t + "upper", sh, l.a[0], LEN.upper, s[0], s[1], 1, far, "body", k[0]);
  const wr: P = [el[0] + Math.cos(rad(l.a[1])) * LEN.fore * k[1] * (s[1] + s[2]) / 2, el[1] + Math.sin(rad(l.a[1])) * LEN.fore * k[1] * (s[1] + s[2]) / 2];
  grip = [wr[0] + Math.cos(rad(l.a[2])) * 26 * s[2], wr[1] + Math.sin(rad(l.a[2])) * 26 * s[2]];
  blade?.();
  seg("hand", t + "hand", wr, l.a[2], LEN.hand, s[2], s[3], 1, far);
  seg("fore", t + "fore", el, l.a[1], LEN.fore, s[1], s[2], 1, far, "body", k[1]);
  return wr;
}
let grip: P = [0, 0];

export const LOGO_VIOLET: P[][] = [
  [[608, 192], [340, 536], [218, 584]], [[608, 192], [398, 522], [340, 536]], [[398, 522], [524, 522], [462, 556], [340, 536]],
  [[218, 584], [340, 536], [462, 556], [416, 584]], [[416, 584], [462, 556], [377, 812]], [[524, 522], [377, 812], [462, 556]]];
export const LOGO_WHITE: P[][] = [
  [[623, 188], [538, 444], [476, 478]], [[623, 188], [584, 416], [538, 444]], [[584, 416], [782, 416], [660, 464], [538, 444]],
  [[476, 478], [538, 444], [660, 464], [602, 478]], [[602, 478], [660, 464], [392, 808]], [[782, 416], [392, 808], [660, 464]]];
export const WHITE_OUT: P[] = [[623, 188], [584, 416], [782, 416], [392, 808], [602, 478], [476, 478]];
const WH: Record<string, number> = { "538,444": 42, "660,464": 42 };

function bladePiece(at: P, ang: number, k: number, flip: boolean, far: boolean, bw = 1) {
  const g: P = [600, 452], base = Math.atan2(808 - 452, 392 - 600);
  const t = rad(ang) - (flip ? Math.PI - base : base), c = Math.cos(t), s = Math.sin(t);
  const map = ([x, y]: P): P => { const X = (x - g[0]) * k * (flip ? -1 : 1), Y = (y - g[1]) * k; const A = rad(ang), U = [at[0] + c * X - s * Y, at[1] + s * X + c * Y], dx = U[0] - at[0], dy = U[1] - at[1], al = dx * Math.cos(A) + dy * Math.sin(A), pe = (-dx * Math.sin(A) + dy * Math.cos(A)) * bw; return [at[0] + Math.cos(A) * al - Math.sin(A) * pe, at[1] + Math.sin(A) * al + Math.cos(A) * pe]; };
  add("blade", WHITE_OUT.map(map), LOGO_WHITE.map((f) => f.map(map)), LOGO_WHITE.map((f) => f.map((p) => (WH[p.join(",")] ?? 0) * k * bw)), "blade", far, map([600, 455]));
}

function tail(at: P, t: Pose["tails"][number]) {
  const N = 5, w0 = t.w ?? 92;
  let p = at, a = t.a;
  const cen: P[] = [], dir: number[] = [];
  for (let i = 0; i <= N; i++) {
    cen.push(p); dir.push(a);
    if (t.dirs) { a = t.dirs[Math.min(i, t.dirs.length - 1)]; dir[i] = a; }
    const L = (t.len / N) * (1 + 0.25 * (i % 2 ? 1 : -1));
    const z = a + (i % 2 ? 20 : -17);
    p = [p[0] + Math.cos(rad(z)) * L, p[1] + Math.sin(rad(z)) * L];
    a += t.bend / N;
  }
  const top: P[] = [], bot: P[] = [];
  cen.forEach((c, i) => {
    const w = w0 * OPEN("tail") * (1 - i / N) * (i === 0 ? 0.45 : 1.15) , n = rad(dir[i] + 90);
    top.push([c[0] + Math.cos(n) * w * 0.5, c[1] + Math.sin(n) * w * 0.5]);
    bot.push([c[0] - Math.cos(n) * w * 0.5, c[1] - Math.sin(n) * w * 0.5]);
  });
  const tris: P[][] = [], hs: number[][] = [];
  for (let i = 0; i < N; i++) {
    const h0 = i % 2 ? 34 : 0, h1 = i % 2 ? 0 : 34;
    if (i === N - 1) { tris.push([top[i], cen[N], bot[i]]); hs.push([h0, h1, h0]); }
    else { tris.push([top[i], top[i + 1], bot[i + 1], bot[i]]); hs.push([h0, h1, h1, h0]); }
  }
  add("tail", [...top.slice(0, N), cen[N], ...bot.slice(0, N).reverse()], tris, hs, "body", true, cen[2]);
}

export type Figure = { pieces: Piece[]; joints: Record<string, P> };
export function build(p: Pose, at: P = [0, 0], scale = 1, mirror = false): Figure {
  OPEN = p.open ?? (() => 1);
  const face = p.face ?? 1, fv = Math.abs(face) < 0.42 ? 0.42 * (face < 0 ? -1 : 1) : face, fl = p.flips ?? {}, cr = rad(p.crest ?? 0);
  pieces = [];
  const hip: P = [0, 0], T = p.torsoS ?? [1, 1], TL = 236 * (T[0] + T[1]) / 2;
  const c = Math.cos(rad(p.torso)), s = Math.sin(rad(p.torso));
  const to = OPEN("torso"), tor = ([x, y0]: P): P => { const y = y0 * to, k = T[0] + (T[1] - T[0]) * x; return [c * x * TL - s * y * k, s * x * TL + c * y * k]; };
  const neck = tor([1.05, 0]), shN = tor([0.86, 26 * face]), shF = tor([0.88, -34 * face]);
  p.tails.forEach((t) => tail(tor([0.98, -18]), t));
  const withBlade = p.blade === undefined ? undefined : () => bladePiece(grip, p.blade!, p.bladeS ?? 1.05, !!p.bladeFlip, p.bladeHand === "far", p.bladeW ?? 1);
  const wf = arm(p.far, shF, true, "f", p.bladeHand === "far" ? withBlade : undefined);
  const hN = tor([0.0, -6 * face]), hF = tor([-0.02, 14 * face]);
  const lf = leg(p.farLeg, tor([-0.02, 14 * face]), true, "f", fl.f ?? 1, fl.fFoot ?? fl.f ?? 1);
  {
    const o = ([[-0.16, 4], [-0.02, -50], [0.3, -42], [0.72, -84], [0.98, -62], [1.12, -10], [1.0, 48], [0.7, 74], [0.32, 40], [0.0, 48]] as P[]).map(tor);
    const m1 = tor([0.74, -10]), m2 = tor([0.3, -2]), m3 = tor([0.04, 0]);
    const H = 46;
    const F: [P[], number[]][] = [
      [[o[3], o[4], m1], [0, 0, H]], [[o[4], o[5], m1], [0, 0, H]], [[o[5], o[6], m1], [0, 0, H]], [[o[6], o[7], m1], [0, 0, H]],
      [[o[2], o[3], m1, m2], [0, 0, H, 22]], [[o[7], o[8], m2, m1], [0, 0, 22, H]],
      [[o[1], o[2], m2, m3], [0, 0, 22, 30]], [[o[8], o[9], m3, m2], [0, 0, 30, 22]], [[o[0], o[1], m3], [0, 0, 30]], [[o[9], o[0], m3], [0, 0, 30]]];
    add("torso", o, F.map((f) => f[0]), F.map((f) => f[1]), "body", false, m1);
  }
  const ln = leg(p.nearLeg, tor([0.0, -6 * face]), false, "n", fl.n ?? 1, fl.nFoot ?? fl.n ?? 1);
  {
    const hs = T[1] * 1.14, hc = Math.cos(rad(p.head)), hss = Math.sin(rad(p.head)), o0: P = [neck[0] + c * 40 * hs, neck[1] + s * 40 * hs];
    const ho = OPEN("head"), h = ([x0, y0]: P): P => { const x = x0 * fv * (x0 > 0 ? ho : 0.3 + 0.7 * ho), y = y0 * ho; return [o0[0] + (hc * x - hss * y) * hs, o0[1] + (hss * x + hc * y) * hs]; };
    const flex = (q: P, about: P, m: number): P => { const c = Math.cos(cr * m), s = Math.sin(cr * m), X = q[0] - about[0], Y = q[1] - about[1]; return [about[0] + c * X - s * Y, about[1] + s * X + c * Y]; };
    const no: P[] = [tor([0.96, -24]), h([26, 24]), h([-26, 26]), tor([0.96, 24])];
    fan("neck", no, h([0, 34]), 10, "dark", false);
    const o = ([[40, 60], [66, 8], [60, -32], [18, -64], [-40, -74], flex([-176, -168], [-66, -66], 1), [-96, -62], [-112, -56], flex([-232, -44], [-90, -26], 0.8), [-74, 8], [-24, 44]] as P[]).map(h);
    const m = h([-4, -24]), r = h([-66, -66]), q = h([-84, -26]);
    const F: [P[], number[]][] = [
      [[o[2], o[3], m], [0, 0, 42]], [[o[3], o[4], m], [0, 0, 42]], [[o[4], o[5], r], [0, 0, 26]], [[o[5], o[6], r], [0, 0, 26]], [[o[4], r, m], [0, 26, 42]],
      [[r, o[6], o[7], q, m], [26, 0, 0, 26, 42]], [[o[7], o[8], q], [0, 0, 26]], [[o[8], o[9], q], [0, 0, 26]], [[o[9], q, m], [0, 26, 42]],
      [[o[9], o[10], m], [0, 0, 42]], [[o[10], o[0], m], [0, 0, 42]], [[o[0], o[1], m], [0, 0, 42]], [[o[1], o[2], m], [0, 0, 42]]];
    add("head", o, F.map((f) => f[0]), F.map((f) => f[1]), "body", false, m);
    fan("visor", ([[64, 2], [59, -27], [2, -20], [22, -4]] as P[]).map(h), h([40, -14]), 2, "dark", false);
    fan("eye", ([[61, -8], [59, -22], [18, -15]] as P[]).map(h), h([48, -15]), 1, "eye", false);
  }
  const wn = arm(p.near, shN, false, "n", p.bladeHand !== "far" ? withBlade : undefined);
  {
    const a = rad(p.near.a[0]), sh = shN, k = p.near.s?.[0] ?? 1;
    const po = OPEN("pauldron"), q = ([x0, y0]: P): P => { const x = x0 * po, y = y0 * po; return [sh[0] + (Math.cos(a) * x - Math.sin(a) * y) * k, sh[1] + (Math.sin(a) * x + Math.cos(a) * y) * k]; };
    fan("pauldron", ([[-46, -8], [-22, -56], [84, -30], [48, 30], [-20, 40]] as P[]).map(q), q([6, -10]), 30, "body", false);
  }
  const f = ([x, y]: P): P => [at[0] + x * scale * (mirror ? -1 : 1), at[1] + y * scale];
  const out = pieces.map((pc) => ({ ...pc, outline: pc.outline.map(f), apex: f(pc.apex), facets: pc.facets.map((fc) => ({ ...fc, pts: fc.pts.map(f), n: [mirror ? -fc.n[0] : fc.n[0], fc.n[1], fc.n[2]] as [number, number, number] })) }));
  return { pieces: out, joints: { hipN: f(hN), hipF: f(hF), hip: f(hip), neck: f(neck), shN: f(shN), wn: f(wn), wf: f(wf), kneeN: f(ln.knee), ankN: f(ln.ank), ballN: f(ln.ball), ballF: f(lf.ball), kneeF: f(lf.knee), ankF: f(lf.ank), grip: f(grip) } };
}
