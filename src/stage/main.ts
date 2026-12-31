import { isSize, SIZES, type SceneName, type Size } from "#runner/lib/camera.ts";
import { isLook, LOOKS, type Look, type Medium } from "#runner/lib/looks.ts";
import { Cursor } from "./cursor.ts";
import type { Stage } from "./stage.ts";

const all = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];
const one = <T extends HTMLElement>(selector: string) => {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error("missing " + selector);
  return found;
};

const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const state: { look: Look; frame: number; gravity: number; size: Size } = { look: "pencil", frame: 128, gravity: 9.8, size: "16:9" };
const stageBox = one("#stage");
const line = one("#line");
const lookInput = one<HTMLInputElement>("[data-look-input]");
const frameInput = one<HTMLInputElement>("[data-frame-input]");
const gravityInput = one<HTMLInputElement>("[data-gravity-input]");
const sizeInput = one<HTMLSelectElement>("[data-size-input]");
const frameDial = one<HTMLInputElement>("[data-frame-dial]");
const gravityDial = one<HTMLInputElement>("[data-gravity-dial]");
const pause = one<HTMLButtonElement>("[data-pause]");
const wearers = all("[data-wear]");
const cursor = new Cursor(one("#cursor"), still);
const ledges = all("[data-ledge]");
type Prop = keyof typeof state;

let stage: Stage | undefined;
let live = false;
let scene: SceneName = "look";
let touched = false;
let typing = 0;
let borrowed: Look | undefined;
let edges: { el: HTMLElement; x: number }[] = [];
let tearing: Medium | undefined;
let covered = false;

function flip(el: HTMLElement, look: Medium) {
  if (el.dataset.look !== look) el.dataset.look = look;
}

function onTear(x: number, to: Medium) {
  if (tearing !== to) {
    tearing = to;
    edges = wearers.map((el) => {
      const box = el.getBoundingClientRect();
      return { el, x: el === stageBox || el.dataset.slot === "nav-bar" ? 0.02 : (box.left + Math.min(box.width, 500) / 2) / innerWidth };
    });
  }
  for (const edge of edges) if (edge.x > x) flip(edge.el, to);
  if (x < -100) tearing = undefined;
}

function wear(medium: Medium) {
  if (live && stage) void stage.wear(medium).catch(() => wearers.forEach((el) => flip(el, medium)));
  else {
    if (stage) stage.look = medium;
    wearers.forEach((el) => flip(el, medium));
  }
}

const quote = (props: Record<string, string | number>) => "'" + JSON.stringify(props) + "'";
function command() {
  const props: Record<string, string | number> = {};
  if (state.look !== "pencil") props.look = state.look;
  if (state.gravity !== 9.8) props.gravity = state.gravity;
  if (state.size !== "16:9") props.size = state.size;
  const flags = Object.keys(props).length > 0 ? " --props " + quote(props) : "";
  return "git clone https://github.com/supermotionfyi/website\ncd website/runner\nsupermotion render video.tsx" + flags + " -o runner.mp4";
}

function show() {
  if (document.activeElement !== lookInput || isLook(lookInput.value)) lookInput.value = state.look;
  for (const button of all("[data-pick]")) button.setAttribute("aria-pressed", String(button.dataset.pick === state.look));
  for (const button of all("[data-size]")) button.setAttribute("aria-pressed", String(button.dataset.size === state.size));
  for (const [input, value] of [[frameInput, state.frame], [frameDial, state.frame], [gravityInput, state.gravity], [gravityDial, state.gravity]] as const)
    if (document.activeElement !== input) input.value = String(value);
  sizeInput.value = state.size;
  fit();
  for (const el of all("[data-frame-text]")) el.textContent = String(state.frame);
  for (const el of all("[data-out]")) el.textContent = String(state[el.dataset.out as Prop]);
  one("[data-command]").textContent = command();
  if (stage) one("[data-hash]").textContent = stage.fingerprint(state.frame);
}

function fit() {
  lookInput.style.width = Math.max(1, lookInput.value.length) * 0.96 + "ch";
  frameInput.style.width = Math.max(1, frameInput.value.length) + "ch";
  gravityInput.style.width = Math.max(1, gravityInput.value.length) + "ch";
  sizeInput.style.width = sizeInput.value.length + "ch";
}

function setLook(look: Look) {
  state.look = look;
  wear(look);
  show();
}
function setFrame(value: number) {
  if (!Number.isFinite(value)) return;
  state.frame = Math.round(Math.max(0, Math.min(239, value)));
  if (scene === "frame") stage?.scrub(state.frame);
  show();
}
function setGravity(value: number) {
  if (!Number.isFinite(value)) return;
  state.gravity = Math.round(Math.max(-9.8, Math.min(9.8, value)) * 10) / 10;
  stage?.pull(state.gravity);
  show();
}
function setSize(size: Size) {
  if (size !== state.size) stage?.pluck();
  state.size = size;
  if (stage) stage.size = size;
  stage?.refresh();
  show();
}

const step = (by: number) => LOOKS[(LOOKS.indexOf(state.look) + by + LOOKS.length) % LOOKS.length] ?? "pencil";
const stop = () => {
  touched = true;
  borrowed = undefined;
  typing++;
};

lookInput.addEventListener("input", () => {
  stop();
  const word = lookInput.value.trim().toLowerCase();
  fit();
  if (isLook(word)) setLook(word);
  else wear("bare");
});
lookInput.addEventListener("focus", () => lookInput.select());
lookInput.addEventListener("blur", () => setLook(state.look));
lookInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") lookInput.blur();
  if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
  event.preventDefault();
  stop();
  lookInput.value = step(event.key === "ArrowDown" ? 1 : -1);
  setLook(lookInput.value as Look);
  lookInput.select();
});
for (const button of all("[data-pick]"))
  button.addEventListener("click", () => {
    stop();
    if (isLook(button.dataset.pick ?? "")) setLook(button.dataset.pick as Look);
  });
for (const button of all("[data-size]"))
  button.addEventListener("click", () => {
    if (isSize(button.dataset.size ?? "")) setSize(button.dataset.size as Size);
  });
sizeInput.addEventListener("change", () => isSize(sizeInput.value) && setSize(sizeInput.value));
for (const input of [frameInput, frameDial]) {
  input.addEventListener("input", () => input.value !== "" && setFrame(Number(input.value)));
  input.addEventListener("change", () => (input.value = String(state.frame)));
}
for (const input of [gravityInput, gravityDial]) {
  input.addEventListener("input", () => input.value !== "" && setGravity(Number(input.value)));
  input.addEventListener("change", () => (input.value = String(state.gravity)));
}

function setPlaying(playing: boolean) {
  if (!stage) return;
  stage.playing = playing;
  pause.setAttribute("aria-label", playing ? "Pause the Runner" : "Play the Runner");
  for (const icon of pause.querySelectorAll<SVGElement>("[data-when]")) icon.toggleAttribute("hidden", (icon.dataset.when === "playing") !== playing);
  if (playing) stage.wake();
}
if (still) pause.hidden = true;
pause.addEventListener("click", () => {
  stop();
  setPlaying(!stage?.playing);
});

async function copy(button: HTMLElement) {
  try {
    await navigator.clipboard.writeText(command());
    button.textContent = "Copied";
    one("[data-copied]").textContent = "Commands copied";
  } catch {
    button.textContent = "Select the text above to copy it";
  }
  setTimeout(() => (button.textContent = "Copy the commands"), 2400);
}
const copyButton = one("[data-copy-command]");
copyButton.addEventListener("click", () => void copy(copyButton));

const trays = all("[data-tray]").map((el) => {
  const mark = document.createComment("tray");
  el.before(mark);
  return { el, mark };
});
const narrow = matchMedia("(width < 48rem)");
function dock() {
  for (const { el, mark } of trays) {
    if (narrow.matches) one("[data-dock]").append(el);
    else mark.after(el);
  }
}
dock();
narrow.addEventListener("change", dock);

const sections = all("section[data-scene]");
const seen = new Set<Prop>(["look"]);
const texts = all("section[data-scene]:not([data-scene=ledge]) :is(.title, p, [data-slot=copy-row])");
const SHAPES = Object.keys(SIZES).filter(isSize);
const PULLS = [9.8, 4, 1.6, -9.8];
const turns: Record<string, () => void> = {
  look: () => setLook(step(1)),
  gravity: () => setGravity(PULLS[(PULLS.indexOf(state.gravity) + 1) % PULLS.length] ?? 9.8),
  size: () => setSize(SHAPES[(SHAPES.indexOf(state.size) + 1) % SHAPES.length] ?? "16:9"),
};
for (const button of all("[data-turn]"))
  button.addEventListener("click", () => {
    stop();
    const name = button.dataset.turn as Prop;
    turns[name]?.();
    button.setAttribute("aria-label", `Change ${name}, now ${state[name]}`);
  });
const roof = one("#line .line");
function yieldToLine() {
  const top = Math.min(roof.getBoundingClientRect().top, one("[data-dock]").getBoundingClientRect().top) - 4;
  for (const el of texts) el.toggleAttribute("data-under", scene !== "ledge" && el.getBoundingClientRect().bottom > top);
}
function survey() {
  const middle = innerHeight * 0.5;
  const current = sections.findLast((el) => el.getBoundingClientRect().top < middle) ?? sections[0];
  const next = (current?.dataset.scene ?? "look") as SceneName;
  const ledge = next === "ledge" ? ledges.map((el) => el.getBoundingClientRect().top).filter((top) => top > innerHeight * 0.12).at(0) : undefined;
  if (stage) stage.ledge = next === "ledge" ? Math.min(innerHeight * 1.4, ledge ?? innerHeight * 1.4) : undefined;
  covered = (ledges.at(-1)?.getBoundingClientRect().top ?? 1) <= 0;
  stage?.show(!document.hidden && !covered);
  if (next !== scene) enter(next);
  else if (still) stage?.refresh();
  yieldToLine();
}

const SIZES_OF_LINE = ["", "", "3rem", "2.5rem", "2rem"];
function dress(active: Prop) {
  seen.add(active);
  const wide = innerWidth >= 1200;
  for (const { el } of trays) el.toggleAttribute("data-on", el.dataset.tray === active);
  for (const prop of all("[data-prop]")) prop.hidden = wide ? !seen.has(prop.dataset.prop as Prop) : prop.dataset.prop !== active;
  one("#line .line").style.setProperty("--line-size", wide ? (SIZES_OF_LINE[seen.size] ?? "") : "");
}

function giveBack() {
  if (!borrowed) return;
  typing++;
  setLook(borrowed);
  borrowed = undefined;
}

function cue(last: SceneName) {
  if (!stage) return;
  stage.scene = scene;
  if (scene === "frame") stage.scrub(state.frame);
  else if (last === "frame") stage.scrub(undefined);
  if (scene === "size") stage.pluck(0.5);
  stage.refresh();
}

function enter(next: SceneName) {
  const last = scene, away = next === "ledge";
  scene = next;
  document.documentElement.dataset.scene = next;
  line.toggleAttribute("data-away", away);
  line.inert = away;
  dress(next === "agent" || next === "ledge" ? "look" : next);
  cue(last);
  rest();
  if (last === "agent") giveBack();
  if (next !== "agent") return;
  if (touched) borrowed = state.look;
  void perform((["oil", "comic", "3d"] as const).filter((look) => look !== state.look), true);
}

function rest() {
  const field = scene === "look" || scene === "agent" ? lookInput : scene === "frame" ? frameInput : scene === "gravity" ? gravityInput : scene === "size" ? sizeInput : undefined;
  if (!field) {
    cursor.fly(innerWidth * 0.86, innerHeight * 0.16, 0.5);
    return;
  }
  const box = field.getBoundingClientRect();
  cursor.fly(box.right - 6, box.top + box.height * 0.55, innerWidth < 768 ? 0.6 : 1);
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function erase(mine: () => boolean) {
  while (mine() && lookInput.value) {
    lookInput.value = lookInput.value.slice(0, -1);
    fit();
    await wait(38);
  }
}
async function write(word: string, mine: () => boolean) {
  for (const letter of word) {
    if (!mine()) return;
    lookInput.value += letter;
    fit();
    rest();
    await wait(85);
  }
}
async function perform(looks: readonly Look[], insist = false) {
  if (still || (touched && !insist)) return;
  const turn = ++typing;
  const mine = () => turn === typing && document.activeElement !== lookInput && !document.hidden && stage?.playing !== false;
  await wait(insist ? 900 : 2600);
  for (const word of looks) {
    if (!mine()) break;
    rest();
    cursor.tap();
    await wait(260);
    await erase(mine);
    if (!mine()) break;
    wear("bare");
    await wait(420);
    await write(word, mine);
    if (!mine()) break;
    setLook(word);
    await wait(4200);
  }
  if (turn === typing) giveBack();
  if (document.activeElement !== lookInput) setLook(state.look);
}

cursor.onSwoop = (p, speed) => stage?.menace(p, speed);
addEventListener("pointerdown", (event) => {
  if (event.target instanceof Element && event.target.closest("a,button,input,select,label,video,summary,pre")) return;
  if (event.pointerType === "mouse") {
    stage?.act("slash");
    return;
  }
  cursor.fly(event.clientX, event.clientY, 1);
  stage?.act(event.clientY < innerHeight * 0.5 ? "slide" : "jump");
}, { passive: true });

addEventListener("scroll", survey, { passive: true });
addEventListener("resize", () => {
  stage?.measure();
  survey();
  rest();
});
document.addEventListener("visibilitychange", () => stage?.show(!document.hidden && !covered));
show();
enter(scene);
survey();

async function light() {
  try {
    const { Stage } = await import("./stage.ts");
    stage = new Stage(one<HTMLCanvasElement>("#stage canvas"), state.look, still, {
      onTear,
      onReady: () => {
        live = true;
        stageBox.dataset.ready = "";
        wear(state.look);
      },
    });
    Object.assign(stage, { scene, size: state.size, gravity: state.gravity });
    if (scene === "frame") stage.scrub(state.frame);
    survey();
    show();
    await stage.start();
    void perform(["riso", "paper", "comic"]);
    await wait(1200);
    if (innerWidth >= 768) stage.warm(["bare", "riso", "paper", "comic"]);
  } catch (error) {
    stageBox.dataset.why = error instanceof Error ? error.message : "unknown";
    stage = undefined;
    live = false;
    stageBox.dataset.flat = "";
    document.documentElement.dataset.flat = "";
  }
}
if ("requestIdleCallback" in window) requestIdleCallback(() => void light(), { timeout: 600 });
else setTimeout(() => void light(), 120);
