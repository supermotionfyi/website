import { Bar, FLOATS_PER_BAR, type Seconds } from "./spark-bar.ts";
import { SparkPainter } from "./spark-painter.ts";

const OWN_BARS = '.run > [data-own="bar"]';
const MAX_BARS = 24;
const MAX_ATLAS = 4096;
const REST_INTERVAL: Seconds = 0.031;
const SWEEP_STAGGER: Seconds = 0.07;
const COMBO_WINDOW: Seconds = 1.1;

class Sparkbars {
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)");
  private readonly bars = new Map<Element, Bar>();
  private readonly live: Bar[] = [];
  private readonly free = Array.from({ length: MAX_BARS }, (_, slot) => slot);
  private readonly pool = new Float32Array(MAX_BARS * FLOATS_PER_BAR);
  private readonly began = performance.now();
  private readonly atlas: HTMLCanvasElement;
  private readonly painter: SparkPainter;
  private looping = 0;
  private unpacked = false;
  private nextIgnition: Seconds = 0;
  private lastEntry: Seconds = -COMBO_WINDOW;
  private combo = 0;
  private readonly sight = new IntersectionObserver((entries) => this.look(entries), { threshold: [0, 0.9] });
  private readonly resize = new ResizeObserver((entries) => this.refit(entries));

  constructor(
    private readonly gl: WebGL2RenderingContext,
    atlas: HTMLCanvasElement,
    tools: Iterable<HTMLElement>,
  ) {
    this.atlas = atlas;
    this.painter = new SparkPainter(gl, this.pool);
    [...tools].forEach((tool, index) => this.add(tool, index));
    this.watch();
  }

  private clock(): Seconds {
    return (performance.now() - this.began) / 1000;
  }

  private add(tool: HTMLElement, index: number) {
    const run = tool.parentElement;
    if (!run) return;
    const bar = new Bar(run, tool, index);
    this.bars.set(run, bar);
    this.bars.set(tool, bar);
    this.listen(bar);
    this.sight.observe(tool);
    this.resize.observe(run);
    this.resize.observe(tool);
  }

  private listen(bar: Bar) {
    const { area } = bar;
    area.addEventListener("pointerenter", (event) => {
      bar.hover(event);
      this.greet(bar);
    });
    area.addEventListener("pointermove", (event) => bar.follow(event, this.clock()));
    area.addEventListener("pointerdown", (event) => bar.press(event, this.clock()));
    area.addEventListener("pointerleave", (event) => bar.unhover(event, this.clock()));
    area.addEventListener("focusin", (event) => {
      if (!(event.target instanceof Element && event.target.matches(":focus-visible"))) return;
      bar.focus();
      this.greet(bar);
    });
    area.addEventListener("focusout", () => bar.blur(this.clock()));
  }

  private watch() {
    const restage = () => this.restage();
    document.addEventListener("visibilitychange", () => this.wake());
    new MutationObserver(restage).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["data-look"] });
    matchMedia("(prefers-color-scheme: light)").addEventListener("change", restage);
    this.still.addEventListener("change", restage);
    this.atlas.addEventListener("webglcontextlost", (event) => {
      event.preventDefault();
      for (const bar of this.live) bar.clear();
    });
    this.atlas.addEventListener("webglcontextrestored", () => this.restore());
  }

  private greet(bar: Bar) {
    if (!this.live.includes(bar)) return;
    const now = this.clock();
    this.combo = now - this.lastEntry < COMBO_WINDOW ? Math.min(this.combo + 1, 4) : 0;
    this.lastEntry = now;
    bar.greet(now, this.combo);
  }

  private look(entries: IntersectionObserverEntry[]) {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      const bar = this.bars.get(target);
      if (!bar) continue;
      if (!isIntersecting) this.leave(bar);
      else if (!this.live.includes(bar)) this.enter(bar);
      if (intersectionRatio > 0.85 && bar.ignitesAt === Infinity) this.ignite(bar);
    }
    this.wake();
  }

  private refit(entries: ResizeObserverEntry[]) {
    for (const { target } of entries) {
      const bar = this.bars.get(target);
      if (bar && this.live.includes(bar)) this.measure(bar);
    }
    this.wake();
  }

  private restage() {
    for (const bar of this.live) this.measure(bar);
    this.wake();
  }

  private restore() {
    this.painter.restore();
    for (const bar of this.live) {
      if (bar.ignitesAt < Infinity) this.ignite(bar);
      bar.fresh = this.unpacked = true;
    }
    this.wake();
  }

  private measure(bar: Bar) {
    bar.measure();
    this.unpacked = true;
  }

  private enter(bar: Bar) {
    const slot = this.free.pop();
    if (slot === undefined) return;
    bar.slot = slot;
    bar.sparks = this.pool.subarray(slot * FLOATS_PER_BAR, (slot + 1) * FLOATS_PER_BAR);
    bar.sparks.fill(0);
    bar.fresh = true;
    bar.drawnAt = this.clock() - (slot % 2) * REST_INTERVAL * 0.5;
    this.live.push(bar);
    this.measure(bar);
  }

  private leave(bar: Bar) {
    const index = this.live.indexOf(bar);
    if (index < 0) return;
    this.live.splice(index, 1);
    this.free.push(bar.slot);
    bar.clear();
    this.unpacked = true;
  }

  private ignite(bar: Bar) {
    const at = Math.max(this.clock(), this.nextIgnition);
    this.nextIgnition = at + SWEEP_STAGGER;
    bar.ignite(at);
  }

  private linked() {
    if (!this.painter.link()) return false;
    this.nextIgnition = 0;
    for (const bar of this.live) if (bar.ignitesAt < Infinity) this.ignite(bar);
    return true;
  }

  private pack() {
    this.unpacked = false;
    let x = 0, y = 0, shelf = 0, wide = 0;
    for (const bar of this.live) {
      const cell = bar.cell(MAX_ATLAS);
      if (x + cell.width > MAX_ATLAS) {
        x = 0;
        y += shelf;
        shelf = 0;
      }
      bar.placed = y + cell.height <= MAX_ATLAS;
      if (!bar.placed) continue;
      bar.cellX = x;
      bar.cellY = y;
      x += cell.width;
      shelf = Math.max(shelf, cell.height);
      wide = Math.max(wide, x);
      bar.fit(cell);
    }
    if (wide > this.atlas.width) this.atlas.width = wide;
    if (y + shelf > this.atlas.height) this.atlas.height = y + shelf;
  }

  private isDue(bar: Bar, now: Seconds) {
    if (!bar.placed || bar.ignitesAt === Infinity) return false;
    if (this.still.matches) return bar.stale;
    return now >= bar.ignitesAt && (bar.stale || now < bar.awakeUntil || now - bar.drawnAt > REST_INTERVAL);
  }

  private frame(stamp: number) {
    this.looping = 0;
    if (this.gl.isContextLost() || document.hidden || !this.live.length) return;
    if (this.painter.ready || this.linked()) this.draw(Math.max(0, (stamp - this.began) / 1000));
    if (!this.painter.ready || !this.still.matches) this.wake();
  }

  private draw(now: Seconds) {
    if (this.unpacked) this.pack();
    const due = this.live.filter((bar) => this.isDue(bar, now));
    for (const bar of due) {
      if (this.still.matches) bar.pose(now);
      else bar.step(now);
      this.painter.paint(bar, now);
    }
    for (const bar of due) {
      bar.show(this.atlas);
      bar.stale = false;
    }
  }

  private wake() {
    this.looping ||= requestAnimationFrame((stamp) => this.frame(stamp));
  }
}

export function sparkbars(root: ParentNode = document) {
  const tools = root.querySelectorAll<HTMLElement>(OWN_BARS);
  if (!tools.length) return;
  const atlas = document.createElement("canvas");
  const gl = atlas.getContext("webgl2", { antialias: false, depth: false, stencil: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (gl) new Sparkbars(gl, atlas, tools);
}
