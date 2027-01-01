import data from "#src/data/ported-demos.json";
import { OWN, share, type Race } from "#src/lib/row.ts";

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
const text = (hundredths: number) => (hundredths / 100).toFixed(2);
const KEY_DEMOS = 4;
const fframesSeconds = (demo: Demo) => demo.fframes_compile_seconds + demo.fframes_render_seconds;
const gap = (demo: Demo) => fframesSeconds(demo) - demo.supermotion_seconds;
const sooner = (demo: Demo) => gap(demo) > 0;

function verify(machine: Machine) {
  const where = "ported-demos.json: " + machine.id + " ";
  if (!machine.label || !machine.supermotion_version || !/^\d{4}-\d{2}-\d{2}$/.test(machine.date)) throw new Error(where + "needs label, supermotion_version and a date like 2026-12-31");
  if (!Number.isInteger(machine.tested) || machine.tested < machine.demos.length) throw new Error(where + "needs tested, at least as many as its demos");
  if (new Set(machine.demos.map((demo) => demo.id)).size !== machine.demos.length) throw new Error(where + "lists a demo twice");
  if (!machine.demos.some(sooner)) throw new Error(where + "has no demo to show");
  for (const demo of machine.demos)
    for (const key of NUMBERS) if (!(demo[key] > 0)) throw new Error(where + "/ " + demo.id + " needs " + key);
}

function race(machine: string, demo: Demo): Race {
  const compile = cents(demo.fframes_compile_seconds), render = cents(demo.fframes_render_seconds), own = cents(demo.supermotion_seconds);
  const most = Math.max(own, compile + render);
  return {
    id: machine + "-" + demo.id,
    name: demo.name,
    gap: text(compile + render - own),
    facts: [
      { kind: "size", value: demo.width + "×" + demo.height, label: demo.kind },
      { kind: "fps", value: String(demo.fps), unit: "fps" },
      { kind: "frames", value: demo.frames.toLocaleString("en-GB"), unit: "frames" },
    ],
    rows: [
      { tool: OWN, name: "Super Motion", value: text(own), unit: "s", parts: [{ kind: "tool", width: share(own, most) }], facts: [] },
      {
        tool: "fframes",
        name: "FFrames",
        value: text(compile + render),
        unit: "s",
        parts: [{ kind: "compile", width: share(compile, most) }, { kind: "tool", width: share(render, most) }],
        facts: [
          { kind: "compile", value: text(compile), unit: "s", label: "recompile" },
          { kind: "time", value: text(render), unit: "s", label: "render" },
        ],
      },
    ],
  };
}

export function ported() {
  if (all.draft && import.meta.env.PROD) return undefined;
  const machines = all.draft ? all.machines.filter((machine) => machine.demos.length > 0) : all.machines;
  machines.forEach(verify);
  return machines.map((machine) => {
    const shown = machine.demos.filter(sooner), key = shown.toSorted((a, b) => gap(b) - gap(a)).slice(0, KEY_DEMOS);
    return {
      id: machine.id,
      label: machine.label,
      measured: DATE.format(new Date(machine.date)),
      version: machine.supermotion_version,
      tested: machine.tested,
      shown: shown.length,
      rendersSooner: shown.filter((demo) => demo.fframes_render_seconds < demo.supermotion_seconds).length,
      key: key.map((demo) => race(machine.id, demo)),
      rest: shown.filter((demo) => !key.includes(demo)).map((demo) => race(machine.id, demo)),
    };
  });
}

export type PortedMachine = NonNullable<ReturnType<typeof ported>>[number];
