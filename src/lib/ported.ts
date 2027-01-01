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
type Machine = { id: string; label: string; short: string; tag: string; date: string; supermotion_version: string; tested: number; demos: Demo[] };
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
  if (!machine.label || !machine.short || !machine.tag || !machine.supermotion_version || !/^\d{4}-\d{2}-\d{2}$/.test(machine.date)) throw new Error(where + "needs label, short, tag, supermotion_version and a date like 2026-12-31");
  if (!Number.isInteger(machine.tested) || machine.tested < machine.demos.length) throw new Error(where + "needs tested, at least as many as its demos");
  if (new Set(machine.demos.map((demo) => demo.id)).size !== machine.demos.length) throw new Error(where + "lists a demo twice");
  if (!machine.demos.some(sooner)) throw new Error(where + "has no demo to show");
  for (const demo of machine.demos)
    for (const key of NUMBERS) if (!(demo[key] > 0)) throw new Error(where + "/ " + demo.id + " needs " + key);
}

const FFRAMES = "https://github.com/dmtrKovalenko/fframes/tree/32a303c906d38e8688fc268ba843d9d7610f129a/examples/";
const PORTS = "https://github.com/supermotionfyi/benchmarks/tree/master/demos/";

const ratio = (demo: Demo) => fframesSeconds(demo) / demo.supermotion_seconds;
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

function result(machine: Machine, demo: Demo) {
  const compile = cents(demo.fframes_compile_seconds), render = cents(demo.fframes_render_seconds), own = cents(demo.supermotion_seconds);
  const most = Math.max(own, compile + render);
  return {
    machine: machine.id,
    on: machine.tag,
    lead: times(ratio(demo)),
    own: { value: text(own), width: share(own, most) },
    other: { value: text(compile + render), compile: { value: text(compile), width: share(compile, most) }, render: { value: text(render), width: share(render, most) } },
  };
}

type Run = { machine: Machine; demo: Demo };

function card(runs: [Run, ...Run[]]) {
  const [{ demo }] = runs;
  return {
    id: demo.id,
    name: demo.name,
    picture: picture(demo.id),
    about: demo.width + "×" + demo.height + (demo.kind === "3D" ? " 3D, " : ", ") + demo.fps + " fps, " + demo.frames.toLocaleString("en-GB") + " frames",
    code: [
      { name: "Super Motion", href: PORTS + demo.id + "/supermotion", own: true },
      { name: "FFrames", href: FFRAMES + demo.id, own: false },
    ],
    results: runs.map((run) => result(run.machine, run.demo)),
  };
}

function runsByDemo(machines: Machine[]) {
  const found = new Map<string, [Run, ...Run[]]>();
  for (const machine of machines)
    for (const demo of machine.demos.filter(sooner)) {
      const runs = found.get(demo.id);
      if (runs) runs.push({ machine, demo });
      else found.set(demo.id, [{ machine, demo }]);
    }
  return [...found.values()].toSorted(([a], [b]) => a.demo.name.localeCompare(b.demo.name, "en"));
}

const totalGap = (runs: Run[]) => sum(runs.map(({ demo }) => gap(demo)));
const lowestRatio = (runs: Run[]) => Math.min(...runs.map(({ demo }) => ratio(demo)));

export const mostSooner = (machines: PortedMachine[]) => times(Math.min(...machines.map((machine) => machine.best)));

export function counts(machines: PortedMachine[]) {
  const [first] = machines, count = ({ tested, shown }: PortedMachine) => tested + " tested, " + shown + " shown";
  if (first && machines.every((machine) => count(machine) === count(first))) return count(first) + (machines.length > 1 ? " on each machine" : "");
  return machines.map((machine) => count(machine) + " on " + machine.short).join("; ");
}

export function ported() {
  if (all.draft && import.meta.env.PROD) return undefined;
  const machines = all.draft ? all.machines.filter((machine) => machine.demos.length > 0) : all.machines;
  machines.forEach(verify);
  const demos = runsByDemo(machines);
  const key = demos.filter((runs) => runs.length === machines.length).toSorted((a, b) => totalGap(b) - totalGap(a)).slice(0, KEY_DEMOS).toSorted((a, b) => lowestRatio(b) - lowestRatio(a));
  return {
    machines: machines.map((machine) => {
      const shown = machine.demos.filter(sooner);
      return {
        id: machine.id,
        label: machine.label,
        short: machine.short,
        tag: machine.tag,
        measured: DATE.format(new Date(machine.date)),
        version: machine.supermotion_version,
        tested: machine.tested,
        shown: shown.length,
        rendersSooner: shown.filter((demo) => demo.fframes_render_seconds < demo.supermotion_seconds).length,
        best: Math.max(...shown.map(ratio)),
      };
    }),
    key: key.map(card),
    rest: demos.filter((runs) => !key.includes(runs)).map(card),
  };
}

export type PortedDemos = NonNullable<ReturnType<typeof ported>>;
export type PortedMachine = PortedDemos["machines"][number];
export type DemoCard = ReturnType<typeof card>;
