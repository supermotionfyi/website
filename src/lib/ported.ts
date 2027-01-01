import data from "#src/data/ported-demos.json";

type Demo = {
  id: string;
  name: string;
  kind: "2D" | "3D";
  frames: number;
  width: number;
  height: number;
  fps: number;
  supermotion_seconds: number;
  fframes_compile_seconds: number;
  fframes_render_seconds: number;
};
type Machine = { id: string; label: string; date: string; supermotion_version: string; tested: number; demos: Demo[] };
type Ported = { draft: boolean; machines: Machine[] };

const all = data as unknown as Ported;
const NUMBERS = ["frames", "width", "height", "fps", "supermotion_seconds", "fframes_compile_seconds", "fframes_render_seconds"] as const;
const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

const cents = (seconds: number) => Math.round(seconds * 100);
const text = (hundredths: number) => (hundredths / 100).toFixed(2) + " s";
const share = (value: number, most: number) => (value / most) * 100 + "%";
const fframesSeconds = (demo: Demo) => demo.fframes_compile_seconds + demo.fframes_render_seconds;
const sooner = (demo: Demo) => demo.supermotion_seconds < fframesSeconds(demo);

function verify(machine: Machine) {
  const where = "ported-demos.json: " + machine.id + " ";
  if (!machine.label || !machine.supermotion_version || !/^\d{4}-\d{2}-\d{2}$/.test(machine.date)) throw new Error(where + "needs label, supermotion_version and a date like 2026-12-31");
  if (!Number.isInteger(machine.tested) || machine.tested < machine.demos.length) throw new Error(where + "needs tested, at least as many as its demos");
  if (new Set(machine.demos.map((demo) => demo.id)).size !== machine.demos.length) throw new Error(where + "lists a demo twice");
  if (!machine.demos.some(sooner)) throw new Error(where + "has no demo to show");
  for (const demo of machine.demos)
    for (const key of NUMBERS) if (!(demo[key] > 0)) throw new Error(where + "/ " + demo.id + " needs " + key);
}

function bars(demo: Demo) {
  const compile = cents(demo.fframes_compile_seconds), render = cents(demo.fframes_render_seconds), own = cents(demo.supermotion_seconds);
  const most = Math.max(own, compile + render);
  return {
    id: demo.id,
    name: demo.name,
    about: [demo.kind, demo.width + "×" + demo.height, demo.fps + " fps", demo.frames + " frames"].join(", "),
    supermotion: { text: text(own), width: share(own, most) },
    fframes: { text: text(compile + render), compile: { text: text(compile), width: share(compile, most) }, render: { text: text(render), width: share(render, most) } },
  };
}

export function ported() {
  if (all.draft && import.meta.env.PROD) return undefined;
  const machines = all.draft ? all.machines.filter((machine) => machine.demos.length > 0) : all.machines;
  machines.forEach(verify);
  return machines.map((machine) => ({
    id: machine.id,
    label: machine.label,
    measured: DATE.format(new Date(machine.date)),
    version: machine.supermotion_version,
    tested: machine.tested,
    demos: machine.demos.filter(sooner).map(bars),
  }));
}
