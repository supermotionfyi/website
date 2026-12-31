import { hole, isTall, lens, SHOTS, virtual, type SceneName, type Shot, type Size } from "#runner/lib/camera.ts";
import { drawFigure, drawGhost } from "#runner/lib/ink.ts";
import type { Look } from "#runner/lib/looks.ts";
import { build, type P } from "#runner/lib/rig.ts";
import { actionFrames, at, runner, SPEED, stepFor, type ActionKind } from "#runner/lib/run.ts";
import { Painter } from "./gl.ts";

export const FRAMES = 240;
const TEAR = 0.62;
const OUTLINES = [-27, 27, -18, 18, -9, 9];
const approach = (a: number, b: number, rate: number, dt: number) => a + (b - a) * (1 - Math.exp(-rate * dt));

type Tear = { from: Look; to: Look; t: number };
export type StageHooks = {
  onTear: (x: number, to: Look) => void;
  onReady: () => void;
  onLost: () => void;
};

export class Stage {
  look: Look;
  gravity = 9.8;
  size: Size = "16:9";
  frame = 0;
  playing = true;
  scrubbing = false;
  scene: SceneName = "look";
  ledge: number | undefined;
  dusk: [number, number] = [0, 0];
  calm: [number, number, number, number] | undefined;
  pointer: P | undefined;
  readonly still: boolean;
  private readonly painter: Painter;
  private shot: Shot;
  private tear: Tear | undefined;
  private queue: Look | undefined;
  private action: { kind: ActionKind; t: number } | undefined;
  private readonly panels = new Map<Look, number[]>();
  private quiet = { box: [0, 0, 0, 0], hush: 0 };
  private offset = 0;
  private shift = 0;
  private goal: number | undefined;
  private rest = 0;
  private roll = 0;
  private framed = 0;
  private box: [number, number, number, number] = [0, 0, 1, 1];
  private bow = { x: 0, v: 0 };
  private gaze = 0;
  private width = 1;
  private height = 1;
  private quality = 1;
  private slow = 0;
  private last = 0;
  private raf = 0;
  private visible = true;
  private started = false;

  constructor(private readonly canvas: HTMLCanvasElement, look: Look, still: boolean, private readonly hooks: StageHooks) {
    this.painter = new Painter(canvas);
    this.look = look;
    this.still = still;
    this.shot = { ...SHOTS.look[isTall(innerWidth, innerHeight) ? "tall" : "wide"] };
    this.measure();
    canvas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      cancelAnimationFrame(this.raf);
      this.started = false;
      this.hooks.onLost();
    });
  }

  async start() {
    await this.painter.load(this.look);
    this.started = true;
    this.draw(0);
    this.hooks.onReady();
    this.wake();
  }

  pull(gravity: number) {
    const before = at(this.frame, this.gravity).phase, after = at(this.frame, gravity).phase;
    this.gravity = gravity;
    this.shift += before - after;
    this.wake();
    this.refresh();
  }

  scrub(frame: number | undefined) {
    if (frame === undefined) {
      this.goal = undefined;
      this.scrubbing = false;
      this.wake();
      return;
    }
    if (!this.scrubbing) {
      this.offset += (this.frame - frame) * SPEED;
      this.frame = frame;
    }
    this.scrubbing = true;
    this.goal = frame;
    if (this.still || !this.playing) this.frame = frame;
    this.refresh();
  }

  fingerprint(frame: number) {
    const { phase } = at(frame, this.gravity), body = runner({ phase, hang: stepFor(this.gravity).hang });
    let hash = 2166136261;
    for (const piece of build(body.pose).pieces)
      for (const point of piece.outline)
        for (const value of point) hash = Math.imul(hash ^ Math.round(value * 100), 16777619);
    return (hash >>> 0).toString(16).padStart(8, "0");
  }

  measure() {
    this.width = this.canvas.clientWidth || innerWidth;
    this.height = this.canvas.clientHeight || innerHeight;
    const cap = Math.sqrt(2_000_000 / (this.width * this.height));
    this.painter.resize(this.width, this.height, Math.min(devicePixelRatio || 1, cap) * this.quality);
    if (this.started) this.refresh();
  }

  show(visible: boolean) {
    if (visible === this.visible) return;
    this.visible = visible;
    if (this.tear && !visible) {
      this.look = this.tear.to;
      this.tear = undefined;
      this.hooks.onTear(-1e4, this.look);
    }
    if (visible) this.wake();
  }

  wake() {
    if (!this.started) return;
    cancelAnimationFrame(this.raf);
    if (this.still) {
      this.settle();
      return;
    }
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  refresh() {
    if (this.still || !this.playing) this.settle();
  }

  private settle() {
    if (!this.started) return;
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame(() => this.draw(this.still ? 10 : 0));
  }

  async wear(look: Look) {
    this.queue = look === (this.tear?.to ?? this.look) ? undefined : look;
    if (!this.queue) return;
    if (!this.started) return;
    await this.painter.load(look);
    if (this.queue !== look) return;
    if (this.still || !this.visible) {
      this.look = look;
      this.queue = undefined;
      this.hooks.onTear(-1e4, look);
      this.settle();
      return;
    }
    this.next();
  }

  warm(looks: readonly Look[]) {
    for (const look of looks) void this.painter.load(look).catch(() => undefined);
  }

  private next() {
    const to = this.queue;
    if (!to || this.tear || !this.painter.has(to)) return;
    this.queue = undefined;
    if (to === this.look) return;
    this.tear = { from: this.look, to, t: 0 };
    if (!this.playing) this.wake();
  }

  act(kind: ActionKind) {
    if (this.action || this.rest > 0 || this.still || this.scrubbing || !this.playing) return;
    this.action = { kind, t: 0 };
  }

  pluck(force = 1) {
    this.bow.v -= 2600 * force;
  }

  private tick = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    if (!this.visible) return;
    this.watch(dt);
    this.draw(dt);
    if (this.playing || this.tear || this.moving()) this.raf = requestAnimationFrame(this.tick);
  };

  private moving() {
    return Math.abs(this.bow.v) > 1 || Math.abs(this.roll - this.rollTo()) > 0.002;
  }

  private watch(dt: number) {
    this.slow = dt > 0.027 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow < 40 || this.quality < 0.7) return;
    this.slow = 0;
    this.quality *= 0.78;
    this.measure();
  }

  private rollTo() {
    return this.gravity < 0 && !["ledge", "finale", "size"].includes(this.scene) ? Math.PI : 0;
  }

  screen(p: P): P {
    const { unit } = virtual(this.width, this.height);
    return [p[0] / unit, p[1] / unit];
  }

  private move(dt: number, w: number, h: number) {
    const tall = isTall(this.width, this.height), base = SHOTS[this.scene][tall ? "tall" : "wide"];
    const goal = this.ledge === undefined ? base : { ...base, feet: this.ledge / this.height };
    const jump = dt >= 1;
    const rate = this.ledge === undefined ? 5 : 11;
    for (const key of ["x", "feet", "z", "eye"] as const) this.shot[key] = jump ? goal[key] : approach(this.shot[key], goal[key], rate, dt);
    if (this.scene === "size") {
      const box = hole(this.size, w, h);
      this.shot.feet = jump ? (box[1] + box[3] * 0.66) / h : approach(this.shot.feet, (box[1] + box[3] * 0.66) / h, 8, dt);
      this.shot.x = jump ? box[0] / w : approach(this.shot.x, box[0] / w, 8, dt);
      const z = Math.min(0.52, box[3] / 640);
      this.shot.z = jump ? z : approach(this.shot.z, z, 8, dt);
    }
    this.roll = jump ? this.rollTo() : approach(this.roll, this.rollTo(), 6, dt);
    const full: [number, number, number, number] = [w / 2, h / 2, w / 2 + 40, h / 2 + 40];
    const target = this.scene === "size" ? hole(this.size, w, h) : full;
    this.framed = this.scene === "size" ? 1 : Math.max(0, this.framed - dt * 1.6);
    this.box = this.box.map((v, i) => (jump ? target[i] ?? v : approach(v, target[i] ?? v, 9, dt))) as typeof this.box;
    this.bow.v += (-this.bow.x * 420 - this.bow.v * 9) * dt;
    this.bow.x = jump ? 0 : this.bow.x + this.bow.v * dt;
  }

  private draw(dt: number) {
    const { w, h } = virtual(this.width, this.height);
    this.move(dt, w, h);
    const live = this.playing && !this.scrubbing && !this.still;
    if (live) this.frame += dt * 60;
    const before = this.frame;
    if (this.scrubbing && this.goal !== undefined) this.frame = Math.abs(this.goal - this.frame) < 0.3 ? this.goal : approach(this.frame, this.goal, 14, dt);
    const pace = live ? SPEED * 0.8 : dt > 0 ? Math.min(60, (Math.abs(this.frame - before) * SPEED) / (dt * 60)) : 0;
    this.advance(dt);

    const { cam, foot, fit } = lens(this.shot, w, h, 0);
    const now = at(this.frame, this.gravity), { hang } = stepFor(this.gravity);
    cam[0] = now.dist + this.offset;
    const body = runner({ phase: now.phase + (this.scrubbing ? 0 : this.shift), hang, action: this.scrubbing ? undefined : this.action, gaze: this.scrubbing ? 0 : this.gaze });
    const z = this.shot.z, hip: P = [foot[0], foot[1] + body.y * z];
    this.look_at(hip, h, dt);

    const sun = this.pointer ? Math.max(-1, Math.min(1, (hip[0] - this.pointer[0]) / 700)) : 0.6;
    const shared = {
      mid: [w / 2, h / 2], fit, cam, hip, roll: this.roll, speed: pace, hole: this.box,
      bow: this.bow.x, framed: this.framed > 0.02 ? 1 : 0, sun, lift: Math.max(0, 1 - Math.max(0, -414 - body.y) / 420),
    };
    this.settleText(dt);
    const dusk = this.horizon(), { box: calm, hush } = this.quiet;
    const paint = (look: Look, cut: P) => {
      const { batch } = this.painter;
      batch.size = 0;
      if (this.scrubbing) for (const n of OUTLINES) this.outline(n, foot, z);
      drawFigure(batch, build(body.pose, hip, z), look, z, look === "3d" ? this.lamp(hip) : undefined);
      this.painter.paint(look, { ...shared, cut, dusk, calm, hush, panel: this.panel(look) }, [w, h], cut[1] > 0);
    };
    if (this.tear) this.rip(this.tear, dt, w, paint);
    else paint(this.look, [0, 0]);
  }

  private rip(tear: Tear, dt: number, w: number, paint: (look: Look, cut: P) => void) {
    tear.t += dt / TEAR;
    const x = (1 - tear.t) * (w + 460) - 230;
    paint(tear.from, [0, 0]);
    paint(tear.to, [x, 1]);
    this.hooks.onTear(x / w, tear.to);
    if (tear.t < 1) return;
    this.look = tear.to;
    this.tear = undefined;
    this.hooks.onTear(-1e4, tear.to);
    this.next();
  }

  private settleText(dt: number) {
    const { unit } = virtual(this.width, this.height), { calm, quiet } = this;
    const jump = dt >= 1 || quiet.hush < 0.02;
    if (calm) quiet.box = quiet.box.map((v, i) => (jump ? (calm[i] ?? 0) / unit : approach(v, (calm[i] ?? 0) / unit, 14, dt)));
    quiet.hush = dt >= 1 ? (calm ? 0.88 : 0) : approach(quiet.hush, calm ? 0.88 : 0, 9, dt);
  }

  private horizon() {
    const { unit } = virtual(this.width, this.height), [x, y] = this.pointer ?? [-9999, -9999];
    return [this.dusk[0] / unit, this.dusk[1] / unit, x, y];
  }

  private panel(look: Look) {
    const kept = this.panels.get(look);
    if (kept) return kept;
    const probe = document.createElement("i");
    probe.dataset.look = look;
    probe.style.color = "var(--world)";
    this.canvas.after(probe);
    const made = (getComputedStyle(probe).color.match(/[\d.]+/g) ?? []).slice(0, 3).map((v) => Number(v) / 255);
    probe.remove();
    this.panels.set(look, made);
    return made;
  }

  private lamp(hip: P): [number, number, number] | undefined {
    if (!this.pointer) return undefined;
    const [x, y] = [this.pointer[0] - hip[0], this.pointer[1] - hip[1]], reach = Math.hypot(x, y, 500);
    return [x / reach, y / reach, 500 / reach];
  }

  private outline(n: number, foot: P, z: number) {
    const f = at(this.frame + n, this.gravity), body = runner({ phase: f.phase, hang: stepFor(this.gravity).hang });
    const hip: P = [foot[0] + n * SPEED * z, foot[1] + body.y * z];
    drawGhost(this.painter.batch, build({ ...body.pose, tails: [] }, hip, z), 5 * z + 1.5, 0.95 - Math.abs(n) * 0.027);
  }

  private advance(dt: number) {
    this.rest = Math.max(0, this.rest - dt);
    if (this.action) {
      this.action.t += dt * 60;
      if (this.action.t >= actionFrames(this.action.kind)) {
        this.action = undefined;
        this.rest = 0.5;
      }
    }
  }

  private look_at(hip: P, h: number, dt: number) {
    let goal = 0;
    if (this.pointer) {
      const p: P = this.rollTo() ? [2 * hip[0] - this.pointer[0], h - this.pointer[1]] : this.pointer;
      const dx = p[0] - hip[0], dy = p[1] - (hip[1] - 330 * this.shot.z);
      goal = Math.max(-26, Math.min(24, (Math.atan2(dy, Math.max(120, Math.abs(dx))) * 180) / Math.PI * 0.5));
    }
    this.gaze = this.still ? 0 : approach(this.gaze, goal, 7, dt);
  }

  menace(p: P, speed: number) {
    const { w, h, unit } = virtual(this.width, this.height);
    const q: P = [p[0] / unit, p[1] / unit];
    this.pointer = q;
    if (!["look", "agent", "gravity", "finale"].includes(this.scene)) return;
    const { foot } = lens(this.shot, w, h, 0), near: P = this.rollTo() ? [2 * foot[0] - q[0], h - q[1]] : q;
    const dx = near[0] - foot[0], up = (foot[1] - near[1]) / this.shot.z;
    if (speed < 260 || Math.abs(dx) > 230 * this.shot.z || up < 0 || up > 900) return;
    this.act(up > 380 ? "slide" : "jump");
  }
}
