import { isSize, SIZES, type SceneName, type Size } from "#runner/lib/camera.ts";
import { isLook, LOOKS, type Look } from "#runner/lib/looks.ts";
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
let tearing: Look | undefined;
let covered = false;

function tint(bar: HTMLElement) {
  const color = getComputedStyle(bar).getPropertyValue("--world").trim();
  for (const meta of all<HTMLMetaElement>('meta[name="theme-color"]')) {
    meta.content = color;
    Object.assign(meta.dataset, { dark: color, light: color });
  }
}

function flip(el: HTMLElement, look: Look) {
  if (el.dataset.look === look) return;
  el.dataset.look = look;
  if (el.dataset.slot === "nav-bar") tint(el);
}

function onTear(x: number, to: Look) {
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

function wear(medium: Look) {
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
  for (const button of all("[data-pick]")) {
    const on = button.dataset.pick === state.look;
    if (on && button.parentElement) button.parentElement.scrollTo({ left: button.offsetLeft - button.parentElement.offsetLeft - 80 });
    button.setAttribute("aria-pressed", String(on));
  }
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
  else stage?.act("flinch");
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

const trays = all("[data-tray]");
one("[data-dock]").append(...trays);

const sections = all(":is(section, #finale)[data-scene]");
const seen = new Set<Prop>(["look"]);
const grounded = (name: SceneName) => name === "ledge" || name === "finale";
const finale = one("#finale");
const take = one("#take [data-ledge]");
const panels = all(".bench[data-ledge]");
const texts = all("section[data-scene]:not([data-scene=ledge]) :is(.title, p, [data-slot=copy-row])");
const SHAPES = Object.keys(SIZES).filter(isSize);
const PULLS = [9.8, 4, 1.6, -9.8];
const turns: Record<string, () => void> = {
  look: () => setLook(step(1)),
  gravity: () => setGravity(PULLS[(PULLS.indexOf(state.gravity) + 1) % PULLS.length] ?? 9.8),
  size: () => setSize(SHAPES[(SHAPES.indexOf(state.size) + 1) % SHAPES.length] ?? "16:9"),
};
one("[data-dot]").addEventListener("click", () => {
  stop();
  cursor.tap();
  setLook(step(1));
});
for (const button of all("[data-turn]"))
  button.addEventListener("click", () => {
    stop();
    const name = button.dataset.turn as Prop;
    turns[name]?.();
    button.setAttribute("aria-label", `${state[name]}, change ${name}`);
  });
const roof = one("#line .line");
const ROUTE: Partial<Record<SceneName, Look>> = { look: "riso", frame: "paper", gravity: "comic", size: "blueprint" };
let led: Look | undefined;
function lead() {
  if (touched || still || (scene === "look" && scrollY < 40)) return;
  const to = ROUTE[scene];
  if (to === led) return;
  led = to;
  if (!to) return;
  typing++;
  setLook(to);
}
function quieten() {
  if (!stage) return;
  const boxes = texts.filter((el) => !el.hasAttribute("data-under")).map((el) => el.getBoundingClientRect()).filter((box) => box.width > 0 && box.bottom > 0 && box.top < innerHeight);
  stage.calm = boxes.length === 0 ? undefined : [
    Math.min(...boxes.map((box) => box.left)), Math.min(...boxes.map((box) => box.top)),
    Math.max(...boxes.map((box) => Math.min(box.right, innerWidth * 0.62))), Math.max(...boxes.map((box) => box.bottom)),
  ];
}
function yieldToLine() {
  const top = Math.min(roof.getBoundingClientRect().top, one("[data-dock]").getBoundingClientRect().top) - 4;
  for (const el of texts) el.toggleAttribute("data-under", !grounded(scene) && el.getBoundingClientRect().bottom > top);
}
function stand(name: SceneName) {
  if (!stage) return;
  const open = finale.getBoundingClientRect().top, shut = take.getBoundingClientRect().top <= 0;
  covered = (shut && open >= innerHeight) || panels.some((el) => el.getBoundingClientRect().top <= 0 && el.getBoundingClientRect().bottom >= innerHeight);
  const ledge = ledges.map((el) => el.getBoundingClientRect().top).find((top) => top > innerHeight * 0.12) ?? innerHeight * 1.4;
  stage.ledge = grounded(name) ? Math.min(innerHeight * 1.4, ledge) : undefined;
  stage.dusk = shut ? [open, Math.min(420, innerHeight * 0.46)] : [0, 0];
  stage.show(!document.hidden && !covered);
}
function survey() {
  const middle = innerHeight * 0.5;
  const current = sections.findLast((el) => el.getBoundingClientRect().top < middle) ?? sections[0];
  const next = (current?.dataset.scene ?? "look") as SceneName;
  stand(next);
  if (next !== scene) enter(next);
  else if (still) stage?.refresh();
  yieldToLine();
  quieten();
  lead();
  if (scene === "finale") rest();
}

const SIZES_OF_LINE = ["", "", "3rem", "2.5rem", "2rem"];
function dress(active: Prop) {
  seen.add(active);
  const wide = innerWidth >= 1200;
  for (const el of trays) el.toggleAttribute("data-on", el.dataset.tray === active);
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
  const last = scene, away = grounded(next);
  scene = next;
  document.documentElement.dataset.scene = next;
  line.toggleAttribute("data-away", away);
  line.inert = away;
  dress(next === "agent" || grounded(next) ? "look" : next);
  cue(last);
  if (next === "frame") stage?.warm(["comic", "blueprint"]);
  rest();
  if (last === "agent") giveBack();
  if (next !== "agent") return;
  if (touched) borrowed = state.look;
  void perform((["oil", "comic", "3d"] as const).filter((look) => look !== state.look), true);
}

function rest() {
  const field = scene === "look" || scene === "agent" ? lookInput : scene === "frame" ? frameInput : scene === "gravity" ? gravityInput : scene === "size" ? sizeInput : undefined;
  if (!field) {
    if (scene === "finale") {
      const dot = one("[data-dot]").getBoundingClientRect();
      cursor.fly(dot.left + dot.width * 0.6, dot.top + dot.height * 0.5, 0.9);
      return;
    }
    cursor.fly(innerWidth * 0.86, innerHeight * 0.16, 0.5);
    return;
  }
  const box = field.getBoundingClientRect();
  if (innerWidth < 768) cursor.fly(box.left + box.width * 0.5, box.bottom - 5, 0.5);
  else cursor.fly(box.right - 6, box.top + box.height * 0.55, 1);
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
  await wait(900);
  for (const word of looks) {
    if (!mine()) break;
    rest();
    cursor.tap();
    await wait(260);
    await erase(mine);
    if (!mine()) break;
    stage?.act("flinch");
    await wait(260);
    await write(word, mine);
    if (!mine()) break;
    setLook(word);
    await wait(3200);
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
  setTimeout(rest, 1400);
}, { passive: true });

const film = one<HTMLVideoElement>("[data-film] video");
const playFilm = one("[data-film] button");
film.controls = false;
playFilm.hidden = false;
const sound = one("[data-sound]");
let rested = false;
playFilm.addEventListener("click", () => {
  playFilm.hidden = true;
  film.controls = true;
  film.focus({ preventScroll: true });
  void film.play();
});
sound.addEventListener("click", () => (film.muted = !film.muted));
film.addEventListener("volumechange", () => {
  const quiet = film.muted || film.volume === 0;
  one("[data-sound-state]").textContent = quiet ? "off" : "on";
  one("[data-film] button span").textContent = quiet ? "Play without sound" : "Play with sound";
});
film.addEventListener("play", () => {
  if (!stage?.playing) return;
  rested = true;
  setPlaying(false);
});
for (const name of ["pause", "ended"])
  film.addEventListener(name, () => {
    if (rested) setPlaying(true);
    rested = false;
  });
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

let tries = 0;
function flatten(why: string) {
  stage = undefined;
  live = false;
  delete stageBox.dataset.ready;
  Object.assign(stageBox.dataset, { flat: "", why });
  document.documentElement.dataset.flat = "";
  wear(state.look);
  if (why === "no webgl2" || ++tries > 3) return;
  setTimeout(() => {
    const canvas = one<HTMLCanvasElement>("#stage canvas");
    canvas.replaceWith(canvas.cloneNode());
    void light();
  }, 700 * tries);
}

async function light() {
  try {
    const { Stage } = await import("./stage.ts");
    stage = new Stage(one<HTMLCanvasElement>("#stage canvas"), state.look, still, {
      onTear,
      onLost: () => flatten("context lost"),
      onReady: () => {
        live = true;
        delete stageBox.dataset.flat;
        delete document.documentElement.dataset.flat;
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
    stage?.warm(["riso"]);
    await wait(1200);
    stage?.warm(innerWidth >= 768 ? ["paper", "comic", "blueprint", "oil"] : ["paper"]);
  } catch (error) {
    flatten(error instanceof Error ? error.message : "unknown");
  }
}
if ("requestIdleCallback" in window) requestIdleCallback(() => void light(), { timeout: 600 });
else setTimeout(() => void light(), 120);
