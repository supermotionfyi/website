import { planted, tracks, trailing, type Plant } from "./move";
import { POSES } from "./poses";
import { build, type Limb, type P, type Pose } from "./rig";

type Row = [number, ...number[]];
const LOOP = 40;
const STEP = 20;
const BEAT = 38.71;
const STRIDE = 600;
const HIP_BACK = -130;
const AT = 80;
const STANCE = 0.55;
export const SPEED = STRIDE / STEP;
export const GROUND_HIP = -414;

const cycle = (rows: Row[], shift: number): Row[] => {
  const out: Row[] = [];
  for (let b = -3; b < 7; b++)
    for (const [u, ...v] of rows) out.push([((b + shift) * BEAT + u) * (LOOP / BEAT), ...v]);
  return out;
};
const LEG: Row[] = [[0, 32, 58, -4], [6, 50, 90, 4], [11, 98, 122, 40], [15, 124, 144, 74], [21, 142, 198, 144], [28, 80, 194, 118], [33.5, 8, 98, 10]];
const T = tracks({
  torso: cycle([[0, -53], [5, -58], [13, -49], [19.35, -53], [24.4, -58], [32.4, -49]], 0),
  head: cycle([[0, 0], [10, 4], [19.35, 0], [29, 4]], 0),
  nl: cycle(LEG, 0),
  fl: cycle(LEG, 0.5),
  na: cycle([[0, 166, 150, 146], [10, 158, 138, 134], [19.35, 124, 100, 94], [29, 142, 122, 116]], 0),
  fa: cycle([[0, 26, -56, -54], [8, 52, -28, -32], [19.35, 128, 58, 48], [29, 78, 2, -6]], 0),
  blade: cycle([[0, 192], [10, 188], [19.35, 176], [29, 182]], 0),
});
const three = (key: string, f: number) => T(key, f) as [number, number, number];
const one = (key: string, f: number) => T(key, f)[0] ?? 0;
const bare = (f: number): Pose => ({
  torso: one("torso", f), head: one("head", f),
  near: { a: three("na", f) }, far: { a: three("fa", f) },
  nearLeg: { a: three("nl", f) }, farLeg: { a: three("fl", f) },
  blade: one("blade", f), bladeS: 0.95, tails: [],
});

const contacts = Array.from({ length: 18 }, (_, i) => ({ k: i - 5, f: (i - 5) * STEP, x: (i - 5) * STRIDE }));
const HIP = tracks({
  x: contacts.map((c): Row => [c.f, c.x + HIP_BACK]),
  y: contacts.flatMap((c): Row[] => [[c.f, GROUND_HIP], [c.f + 5, GROUND_HIP + 26], [c.f + 15, GROUND_HIP - 32]]),
});
const root = (f: number): P => [HIP("x", f)[0] ?? 0, HIP("y", f)[0] ?? 0];
const plants = contacts.map((c): Plant => ({ leg: c.k % 2 ? "f" : "n", from: c.f, to: c.f + 11, at: [c.x, 0] }));
const rig = planted({ bare, hip: root, scale: 1, plants });
const trail = trailing(root, bare, { wind: [-6, 0] });

const mod = (v: number, n: number) => ((v % n) + n) % n;
const memo = new Map<number, { pose: Pose; y: number }>();
function runAt(phase: number) {
  const q = Math.round(mod(phase, 2) * STEP * 4) / 4;
  const kept = memo.get(q);
  if (kept) return kept;
  const f = AT + q;
  const made = { pose: { ...rig.pose(f), ...trail(f) }, y: root(f)[1] };
  memo.set(q, made);
  return made;
}

export type Step = { frames: number; hang: number };
export function stepFor(gravity: number): Step {
  const hang = Math.min(4.5, 9.8 / Math.max(0.6, Math.abs(gravity)));
  return { frames: STEP * (STANCE + (1 - STANCE) * Math.max(0.6, hang)), hang };
}

export type ActionKind = "slide" | "jump" | "slash" | "flinch";
export type Action = { kind: ActionKind; t: number };
type ActionSpec = { pose: Pose; frames: number; in: number; out: number; lift: number; ground: boolean; most: number };
const ACTIONS: Record<ActionKind, ActionSpec> = {
  slide: { pose: POSES.slide, frames: 54, in: 9, out: 15, lift: 0, ground: true, most: 1 },
  jump: { pose: POSES.leap, frames: 46, in: 12, out: 16, lift: 330, ground: false, most: 1 },
  slash: { pose: POSES.slash, frames: 34, in: 8, out: 14, lift: 0, ground: true, most: 1 },
  flinch: { pose: POSES.windup, frames: 20, in: 5, out: 12, lift: 26, ground: false, most: 0.42 },
};
export const actionFrames = (kind: ActionKind) => ACTIONS[kind].frames;

const smooth = (t: number) => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const turn = (a: number, b: number, t: number) => a + (mod(b - a + 180, 360) - 180) * t;
const ONES: [number, number, number, number] = [1, 1, 1, 1];
const limb = (a: Limb, b: Limb, t: number): Limb => {
  const s = a.s ?? ONES, z = b.s ?? ONES;
  return {
    a: [turn(a.a[0], b.a[0], t), turn(a.a[1], b.a[1], t), turn(a.a[2], b.a[2], t)],
    s: [mix(s[0], z[0], t), mix(s[1], z[1], t), mix(s[2], z[2], t), mix(s[3], z[3], t)],
  };
};
const blend = (a: Pose, b: Pose, t: number): Pose => ({
  ...a,
  torso: turn(a.torso, b.torso, t), head: turn(a.head, b.head, t),
  near: limb(a.near, b.near, t), far: limb(a.far, b.far, t),
  nearLeg: limb(a.nearLeg, b.nearLeg, t), farLeg: limb(a.farLeg, b.farLeg, t),
  blade: turn(a.blade ?? 0, b.blade ?? 0, t), bladeS: mix(a.bladeS ?? 1, b.bladeS ?? 1, t),
});
const lowest = (pose: Pose) => {
  let y = 0;
  for (const p of build({ ...pose, tails: [], blade: undefined }).pieces) for (const q of p.outline) y = Math.max(y, q[1]);
  return y;
};

export type RunState = { phase: number; hang: number; action?: Action | undefined; gaze?: number; open?: number };
export type Body = { pose: Pose; y: number };
export function runner(state: RunState): Body {
  const step = Math.floor(state.phase), q = state.phase - step;
  const air = (1 - STANCE) * Math.max(0.6, state.hang), stance = STANCE / (STANCE + air);
  const u = q < stance ? (q / stance) * STANCE : STANCE + ((q - stance) / (1 - stance)) * (1 - STANCE);
  const flight = q < stance ? 0 : Math.sin(((q - stance) / (1 - stance)) * Math.PI);
  const base = runAt(step + u);
  let { pose, y } = base;
  y -= flight * Math.max(0, state.hang - 1) * 74;
  const { action } = state;
  if (action) {
    const spec = ACTIONS[action.kind];
    const w = spec.most * smooth(action.t / spec.in) * smooth((spec.frames - action.t) / spec.out);
    pose = blend(pose, spec.pose, w);
    y = spec.ground ? mix(y, -lowest(pose), w) : y - spec.lift * Math.sin(Math.PI * Math.max(0, Math.min(1, action.t / spec.frames)));
  }
  if (state.gaze) pose = { ...pose, head: pose.head + state.gaze };
  const { open } = state;
  if (open !== undefined && open < 1) pose = { ...pose, open: () => Math.max(0.001, open) };
  return { pose, y };
}

export function spine(pose: Pose, at: P, scale: number): P[] {
  const j = build({ ...pose, open: undefined }, at, scale).joints;
  const h = (pose.head * Math.PI) / 180, c = Math.cos(h), s = Math.sin(h);
  const need = (name: string): P => j[name] ?? at;
  const neck = need("neck"), hip = need("hip");
  const pt = (x: number, y: number): P => [neck[0] + (c * x - s * y) * scale, neck[1] + (s * x + c * y) * scale];
  return [pt(-150, -190), pt(-40, -96), neck, [(neck[0] + hip[0]) / 2 + 14 * scale, (neck[1] + hip[1]) / 2], hip, need("kneeN"), need("ankN"), need("ballN")];
}

export const at = (frame: number, gravity: number) => ({ phase: frame / stepFor(gravity).frames, dist: frame * SPEED });
