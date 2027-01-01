export type Seconds = number;
export type Pixels = number;

export const SPARKS_PER_BAR = 96;
export const FLOATS_PER_SPARK = 8;
export const FLOATS_PER_BAR = SPARKS_PER_BAR * FLOATS_PER_SPARK;
export const GATHER: Seconds = 0.1;
export const SWEEP: Seconds = 0.62;
const MAX_DENSITY = 2;
const ATTENTION: Seconds = 2.5;
const AFTERGLOW: Seconds = 1.6;
const TAP_HOLD: Seconds = 0.9;
const WHIP: Pixels = 1400;
const LONG_AGO: Seconds = -100;

const ease = (from: number, to: number, elapsed: Seconds, time: Seconds) => to + (from - to) * Math.exp(-elapsed / time);
const even = (value: number) => Math.round(value / 2) * 2;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const density = () => Math.min(MAX_DENSITY, devicePixelRatio);

const dropper = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
function inkIsDark(element: HTMLElement) {
  if (!dropper) return false;
  dropper.fillStyle = getComputedStyle(element).color;
  dropper.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0] = dropper.getImageData(0, 0, 1, 1).data;
  return red + green + blue < 384;
}

type Layer = { canvas: HTMLCanvasElement; pen: CanvasRenderingContext2D | null };
function layer(name: string, parent: HTMLElement): Layer {
  const canvas = document.createElement("canvas");
  canvas.className = name;
  canvas.width = 0;
  canvas.ariaHidden = "true";
  parent.append(canvas);
  return { canvas, pen: canvas.getContext("2d") };
}

export class Bar {
  readonly area: HTMLElement;
  readonly seed: number;
  slot = 0;
  sparks = new Float32Array(0);
  onPaper = 0;
  width: Pixels = 0;
  height: Pixels = 0;
  track: Pixels = 0;
  bleedLeft: Pixels = 0;
  bleedTop: Pixels = 0;
  bleedRight: Pixels = 0;
  bleedBottom: Pixels = 0;
  cellX = 0;
  cellY = 0;
  cellWidth = 0;
  cellHeight = 0;
  placed = false;
  fresh = false;
  stale = false;
  hovered = false;
  focused = false;
  drawnAt: Seconds = 0;
  ignitesAt: Seconds = Infinity;
  awakeUntil: Seconds = LONG_AGO;
  chargedAt: Seconds = LONG_AGO;
  launchesAt: Seconds = LONG_AGO;
  hitsAt: Seconds = Infinity;
  struckAt: Seconds = LONG_AGO;
  power = 1;
  origin: Pixels = 0;
  lightX: Pixels = 0;
  lightY: Pixels = 0;
  bend = 0;
  heat = 0;
  flare = 0;
  flow: Pixels;
  private readonly glow: Layer;
  private readonly body: Layer;
  private pageLeft: Pixels = 0;
  private pageTop: Pixels = 0;
  private touchedAt: Seconds = LONG_AGO;
  private releasesAt: Seconds = LONG_AGO;
  private aimX: Pixels = 0;
  private aimY: Pixels = 0;
  private owed: number;
  private next = 0;

  constructor(
    readonly run: HTMLElement,
    readonly tool: HTMLElement,
    index: number,
  ) {
    this.glow = layer("spark-glow", run);
    this.body = layer("spark-body", tool);
    this.area = run.closest<HTMLElement>(".race") ?? run.closest<HTMLElement>(".lane") ?? run;
    this.seed = (index * 0.618) % 1;
    this.flow = index * 377;
    this.owed = (index * 0.37) % 1;
  }

  get span(): Pixels {
    return this.bleedLeft + this.width + this.bleedRight;
  }

  locate() {
    const box = this.run.getBoundingClientRect();
    this.pageLeft = box.left;
    this.pageTop = box.top;
    return box;
  }

  measure() {
    const box = this.locate(), { width } = this.tool.getBoundingClientRect(), { height } = box;
    this.width = width;
    this.height = height;
    this.track = box.width;
    this.bleedLeft = even(14 + height * 0.4);
    this.bleedTop = even(18 + height * 0.6);
    this.bleedBottom = even(36 + height * 0.9);
    this.bleedRight = clamp(document.documentElement.clientWidth - box.left - width, 0, even(66 + height * 1.5));
    this.onPaper = inkIsDark(this.run) ? 1 : 0;
    this.stale = true;
  }

  cell(widest: number) {
    const scale = Math.min(density(), widest / this.span);
    return { scale, width: Math.floor(this.span * scale), height: Math.ceil((this.bleedTop + this.height + this.bleedBottom) * scale) };
  }

  fit({ scale, width, height }: ReturnType<Bar["cell"]>) {
    const { canvas: glow, pen: glowPen } = this.glow, { canvas: body, pen: bodyPen } = this.body;
    if (this.cellWidth === width && this.cellHeight === height && glow.width === width) return;
    this.cellWidth = glow.width = width;
    this.cellHeight = glow.height = height;
    body.width = Math.max(1, Math.round(this.width * scale));
    body.height = Math.max(1, Math.round(this.height * scale));
    glow.style.cssText = "left:" + -this.bleedLeft + "px;top:" + -this.bleedTop + "px;width:" + width / scale + "px;height:" + height / scale + "px";
    for (const pen of [glowPen, bodyPen]) if (pen) pen.globalCompositeOperation = "copy";
    this.stale = true;
  }

  show(atlas: HTMLCanvasElement) {
    const { canvas: body, pen } = this.body, scale = this.cellWidth / this.span;
    this.glow.pen?.drawImage(atlas, this.cellX, this.cellY, this.cellWidth, this.cellHeight, 0, 0, this.cellWidth, this.cellHeight);
    pen?.drawImage(atlas, this.cellX + Math.round(this.bleedLeft * scale), this.cellY + Math.round(this.bleedTop * scale), body.width, body.height, 0, 0, body.width, body.height);
  }

  clear() {
    this.glow.canvas.width = this.body.canvas.width = 0;
  }

  ignite(at: Seconds) {
    this.ignitesAt = at;
    this.hitsAt = at + SWEEP * 0.86;
    this.awakeUntil = this.hitsAt + AFTERGLOW;
    this.power = 0.55;
  }

  step(now: Seconds) {
    const elapsed = clamp(now - this.drawnAt, 0, 0.05), active = this.hovered || this.focused || now < this.releasesAt;
    const aim = active ? (now - this.touchedAt < ATTENTION ? 1 : 0.5) : 0;
    this.drawnAt = now;
    this.heat = ease(this.heat, aim, elapsed, aim > this.heat ? 0.09 : 0.42);
    this.bend = ease(this.bend, active ? 1 : 0, elapsed, active ? 0.07 : 0.3);
    this.lightX = ease(this.lightX, this.aimX, elapsed, 0.06);
    this.lightY = ease(this.lightY, this.aimY, elapsed, 0.06);
    this.flare = ease(this.flare, 0, elapsed, 0.2);
    this.flow += elapsed * (70 + 250 * this.heat + 260 * this.flare);
    if (now >= this.hitsAt) this.strike(now);
    if (now < this.ignitesAt + SWEEP) return;
    this.owed += elapsed * (3.5 + 26 * this.heat);
    for (; this.owed >= 1; this.owed--) this.throwSpark(now, 110 + this.height * 2 + this.heat * (70 + this.height * 2), 0.5 + 0.4 * this.heat, 0.6);
  }

  pose(now: Seconds) {
    if (this.ignitesAt !== LONG_AGO) for (const { canvas } of [this.glow, this.body]) canvas.animate({ opacity: [0, 1] }, 400);
    this.ignitesAt = this.struckAt = this.launchesAt = LONG_AGO;
    this.hitsAt = Infinity;
    this.bend = this.flare = 0;
    this.flow = this.seed * 900;
    this.heat = 0.35;
    for (let i = 0; i < 16; i++) this.throwSpark(now - Math.random() * 0.3, 130 + this.height * 5, 0.55, 1);
  }

  hover(event: PointerEvent) {
    this.locate();
    this.point(event);
    this.hovered = true;
  }

  focus() {
    this.aimX = this.width * 0.12;
    this.aimY = this.height / 2;
    this.focused = true;
  }

  follow(event: PointerEvent, now: Seconds) {
    const from = this.aimX, since = Math.max(0.004, now - this.touchedAt);
    this.point(event);
    this.touch(now);
    if ((this.aimX - from) / since > WHIP && now > this.struckAt + 0.28 && this.hitsAt === Infinity) this.charge(now, 0.8);
  }

  press(event: PointerEvent, now: Seconds) {
    this.point(event);
    this.touch(now);
    this.charge(now, 1.35);
  }

  unhover(event: PointerEvent, now: Seconds) {
    const hold = event.pointerType === "mouse" ? 0 : TAP_HOLD;
    this.hovered = false;
    if (hold > 0) this.releasesAt = now + hold;
    this.release(now + hold);
  }

  blur(now: Seconds) {
    this.focused = false;
    this.release(now);
  }

  greet(now: Seconds, combo: number) {
    this.lightX = this.aimX;
    this.lightY = this.aimY;
    this.touch(now);
    this.charge(now, 1 + combo * 0.14);
  }

  private point(event: PointerEvent) {
    this.aimX = clamp(event.clientX - this.pageLeft, 0, this.width);
    this.aimY = clamp(this.height - (event.clientY - this.pageTop), 0, this.height);
  }

  private touch(now: Seconds) {
    this.touchedAt = now;
    this.awakeUntil = Math.max(this.awakeUntil, now + ATTENTION);
  }

  private release(now: Seconds) {
    this.awakeUntil = Math.max(this.awakeUntil, now + AFTERGLOW);
  }

  private charge(now: Seconds, power: number) {
    this.power = power;
    this.origin = this.aimX;
    this.chargedAt = now;
    this.launchesAt = now + GATHER;
    this.hitsAt = this.launchesAt + clamp((this.width - this.origin) / 3000, 0.05, 0.24);
    this.awakeUntil = Math.max(this.awakeUntil, this.hitsAt + AFTERGLOW);
  }

  private strike(now: Seconds) {
    this.hitsAt = Infinity;
    this.struckAt = now;
    this.flare = this.power;
    const count = Math.round((20 + Math.min(36, this.height * 0.8)) * this.power);
    for (let i = 0; i < count; i++) this.throwSpark(now + Math.random() * 0.05, (210 + this.height * 5) * this.power, 1.25, 0.95);
  }

  private throwSpark(born: Seconds, speed: number, spread: number, life: Seconds) {
    const angle = (Math.random() + Math.random() - 1) * spread + 0.16, pace = speed * (0.3 + 1.1 * Math.random() ** 1.5);
    const launch = [this.width - 1, this.height * (0.12 + 0.76 * Math.random()), Math.cos(angle) * pace, Math.sin(angle) * pace];
    const size = (0.75 + Math.min(0.5, this.height / 90)) * (0.65 + 1.1 * Math.random() ** 3);
    this.sparks.set([...launch, born, life * (0.55 + 0.65 * Math.random()), size, 430], this.next * FLOATS_PER_SPARK);
    this.next = (this.next + 1) % SPARKS_PER_BAR;
    this.fresh = true;
  }
}
