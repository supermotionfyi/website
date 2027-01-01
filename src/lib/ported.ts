import data from "#src/data/ported-demos.json";
import { picture } from "#src/lib/pictures.ts";
import { share, times } from "#src/lib/row.ts";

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
type Machine = { id: string; label: string; short: string; date: string; supermotion_version: string; tested: number; demos: Demo[] };
type Ported = { draft: boolean; machines: Machine[] };

const all = data as unknown as Ported;
const NUMBERS = ["frames", "width", "height", "fps", "supermotion_seconds", "fframes_compile_seconds", "fframes_render_seconds"] as const;
const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });

const cents = (seconds: number) => Math.round(seconds * 100);
const text = (hundredths: number) => (hundredths / 100).toFixed(2);
const KEY_DEMOS = 4;
const fframesSeconds = (demo: Demo) => demo.fframes_compile_seconds + demo.fframes_render_seconds;
const gap = (demo: Demo) => fframesSeconds(demo) - demo.supermotion_seconds;
const sooner = (demo: Demo) => gap(demo) > 0;

function verify(machine: Machine) {
  const where = "ported-demos.json: " + machine.id + " ";
  if (!machine.label || !machine.short || !machine.supermotion_version || !/^\d{4}-\d{2}-\d{2}$/.test(machine.date)) throw new Error(where + "needs label, short, supermotion_version and a date like 2026-12-31");
  if (!Number.isInteger(machine.tested) || machine.tested < machine.demos.length) throw new Error(where + "needs tested, at least as many as its demos");
  if (new Set(machine.demos.map((demo) => demo.id)).size !== machine.demos.length) throw new Error(where + "lists a demo twice");
  if (!machine.demos.some(sooner)) throw new Error(where + "has no demo to show");
  for (const demo of machine.demos)
    for (const key of NUMBERS) if (!(demo[key] > 0)) throw new Error(where + "/ " + demo.id + " needs " + key);
}

const FFRAMES = "https://github.com/dmtrKovalenko/fframes/tree/32a303c906d38e8688fc268ba843d9d7610f129a/examples/";
const PORTS = "https://github.com/supermotionfyi/benchmarks/tree/master/demos/";

const ratio = (demo: Demo) => fframesSeconds(demo) / demo.supermotion_seconds;

function card(machine: string, demo: Demo) {
  const compile = cents(demo.fframes_compile_seconds), render = cents(demo.fframes_render_seconds), own = cents(demo.supermotion_seconds);
  const most = Math.max(own, compile + render), saved = compile + render - own;
  return {
    id: machine + "-" + demo.id,
    name: demo.name,
    picture: picture(demo.id),
    lead: ratio(demo) >= 2 ? times(ratio(demo)) : Math.floor(saved / 100) + " s",
    about: demo.width + "×" + demo.height + (demo.kind === "3D" ? " 3D, " : ", ") + demo.fps + " fps, " + demo.frames.toLocaleString("en-GB") + " frames",
    code: [
      { name: "Super Motion", href: PORTS + demo.id + "/supermotion", own: true },
      { name: "FFrames", href: FFRAMES + demo.id, own: false },
    ],
    own: { value: text(own), width: share(own, most) },
    other: { value: text(compile + render), compile: { value: text(compile), width: share(compile, most) }, render: { value: text(render), width: share(render, most) } },
  };
}

export const mostSooner = (machines: PortedMachine[]) => times(Math.min(...machines.map((machine) => machine.best)));

export function ported() {
  if (all.draft && import.meta.env.PROD) return undefined;
  const machines = all.draft ? all.machines.filter((machine) => machine.demos.length > 0) : all.machines;
  machines.forEach(verify);
  return machines.map((machine) => {
    const shown = machine.demos.filter(sooner), key = shown.toSorted((a, b) => gap(b) - gap(a)).slice(0, KEY_DEMOS).toSorted((a, b) => ratio(b) - ratio(a));
    return {
      id: machine.id,
      label: machine.label,
      short: machine.short,
      measured: DATE.format(new Date(machine.date)),
      version: machine.supermotion_version,
      tested: machine.tested,
      shown: shown.length,
      rendersSooner: shown.filter((demo) => demo.fframes_render_seconds < demo.supermotion_seconds).length,
      best: Math.max(...shown.map(ratio)),
      key: key.map((demo) => card(machine.id, demo)),
      rest: shown.filter((demo) => !key.includes(demo)).map((demo) => card(machine.id, demo)),
    };
  });
}

export type PortedMachine = NonNullable<ReturnType<typeof ported>>[number];
export type DemoCard = PortedMachine["key"][number];
