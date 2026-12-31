type Vec = { x: number; y: number };
const REST = 7000;

export class Cursor {
  at: Vec;
  private to: Vec;
  private lean = 0;
  private size = 1;
  private sizeTo = 1;
  private hop = 0;
  private free = false;
  private lastSeen = 0;
  private last = 0;
  private raf = 0;
  onSwoop: (p: [number, number], speed: number) => void = () => undefined;

  constructor(private readonly root: HTMLElement, private readonly still: boolean) {
    this.at = { x: innerWidth * 0.5, y: innerHeight * 0.3 };
    this.to = { ...this.at };
    if (still) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    addEventListener("pointermove", (event) => {
      if (event.pointerType !== "mouse" || !fine.matches) return;
      this.follow(event);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => this.release());
    addEventListener("pointerdown", () => { this.hop = 1; }, { passive: true });
  }

  get held() {
    return this.free && performance.now() - this.lastSeen < REST;
  }

  private follow(event: PointerEvent) {
    const now = performance.now(), dt = Math.max(8, now - this.lastSeen);
    if (!this.free) {
      this.free = true;
      document.documentElement.dataset.cursor = "yours";
    }
    const dx = event.clientX - this.at.x, dy = event.clientY - this.at.y;
    this.lastSeen = now;
    this.at = { x: event.clientX, y: event.clientY };
    this.to = { ...this.at };
    this.lean += Math.max(-26, Math.min(26, dx * 0.5 - this.lean)) * 0.25;
    this.sizeTo = event.target instanceof Element && event.target.closest("a,button,input,select,label,summary,p,h1,h2,code,video,footer,header,[data-small]") ? 0.3 : 1;
    this.onSwoop([this.at.x, this.at.y], (Math.hypot(dx, dy) / dt) * 1000);
    this.wake();
  }

  release() {
    this.free = false;
    delete document.documentElement.dataset.cursor;
  }

  fly(x: number, y: number, size = 1) {
    if (this.held) return;
    this.to = { x, y };
    this.sizeTo = size;
    if (this.still) {
      this.at = { x, y };
      this.size = size;
      this.place();
      return;
    }
    this.wake();
  }

  tap() {
    this.hop = 1;
    this.wake();
  }

  wake() {
    if (this.raf || this.still) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number) => {
    this.raf = 0;
    const dt = Math.min(0.05, (now - this.last) / 1000), ease = (rate: number) => 1 - Math.exp(-rate * dt);
    this.last = now;
    if (!this.held) {
      const from = { ...this.at };
      this.at.x += (this.to.x - this.at.x) * ease(8);
      this.at.y += (this.to.y - this.at.y) * ease(8);
      this.lean += ((this.at.x - from.x) * 1.4 - this.lean) * ease(12);
      this.onSwoop([this.at.x, this.at.y], 0);
    } else this.lean *= 1 - ease(7);
    this.size += (this.sizeTo - this.size) * ease(13);
    this.hop = Math.max(0, this.hop - dt * 4.5);
    this.place();
    const busy = Math.abs(this.to.x - this.at.x) + Math.abs(this.to.y - this.at.y) > 0.4 || Math.abs(this.lean) > 0.2 || Math.abs(this.size - this.sizeTo) > 0.004 || this.hop > 0;
    if (busy) this.wake();
  };

  private place() {
    const squash = 1 - 0.22 * Math.sin(this.hop * Math.PI);
    this.root.style.transform = `translate3d(${this.at.x.toFixed(1)}px,${this.at.y.toFixed(1)}px,0) rotate(${(this.lean - this.hop * 9).toFixed(1)}deg) scale(${(this.size * (2 - squash)).toFixed(3)},${(this.size * squash).toFixed(3)})`;
  }
}
