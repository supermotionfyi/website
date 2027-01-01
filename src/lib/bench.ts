import data from "#src/data/benchmarks.json";
import { share, type Fact, type Race, type Row } from "#src/lib/row.ts";

type Named = { id: string; name: string };
type Spread = { median: number; min: number; max: number };
export type Result = { scene: string; track: string; tool: string; version: string; encoder?: string } & (
  | { status: "ok"; seconds: Spread; cold?: number; compile?: number; memory?: number; note?: string }
  | { status: "failed" | "unsupported" | "invalid"; note: string }
);
export type Setup = { tool: string; install: number; recompile: number | null; disk_gb: number; ffmpeg_gb: number | null };
export type Benchmarks = {
  published: boolean;
  repository: string;
  machine: string;
  tools: Named[];
  tracks: (Named & { about: string })[];
  scenes: (Named & { about: string })[];
  results: Result[];
  setup: Setup[];
};

const all = data as unknown as Benchmarks;

function problem(result: Result) {
  if (result.status !== "ok") return result.note ? undefined : "needs a note that says what happened";
  const { min, median, max } = result.seconds;
  return min > 0 && min <= median && median <= max ? undefined : "needs min, median and max in that order";
}

function verify(scene: string, track: string, tool: string) {
  const found = all.results.filter((r) => r.scene === scene && r.track === track && r.tool === tool);
  const [result] = found, where = "benchmarks.json: " + [scene, track, tool].join(" / ") + " ";
  if (!result || found.length > 1) throw new Error(where + "needs exactly one result");
  const wrong = problem(result);
  if (wrong) throw new Error(where + wrong);
}

function verifySetup(tool: string) {
  const found = all.setup.filter((s) => s.tool === tool), [setup] = found, where = "benchmarks.json: setup / " + tool + " ";
  if (!setup || found.length > 1) throw new Error(where + "needs exactly one entry");
  if (!(setup.install > 0 && setup.disk_gb > 0)) throw new Error(where + "needs install and disk_gb");
  if (setup.ffmpeg_gb !== null && !(setup.ffmpeg_gb > 0)) throw new Error(where + "needs ffmpeg_gb, or null when the tool uses the system's ffmpeg");
  if (setup.recompile !== null && !(setup.recompile > 0)) throw new Error(where + "needs recompile in seconds, or null for no compile step");
  if (setup.recompile === null && all.results.some((r) => r.tool === tool && r.status === "ok" && r.compile !== undefined))
    throw new Error(where + "has no compile step, but a result has a compile time");
}

export function published(): Benchmarks | undefined {
  if (!all.published) return undefined;
  if (!all.machine) throw new Error("benchmarks.json: name the machine");
  for (const scene of all.scenes) for (const track of all.tracks) for (const tool of all.tools) verify(scene.id, track.id, tool.id);
  for (const tool of all.tools) verifySetup(tool.id);
  return all;
}

const time = (result: Result) => (result.status === "ok" ? result.seconds.median : Infinity);
const byTime = (a: number, b: number) => (a === b ? 0 : a - b);
const named = (from: Benchmarks, id: string) => from.tools.find((tool) => tool.id === id)?.name ?? id;

const list = new Intl.ListFormat("en-GB");
const WORDS = { failed: "Failed", unsupported: "Not supported", invalid: "Invalid" };
const gb = (megabytes: number) => (megabytes / 1000).toFixed(1);

function ordered(from: Benchmarks, scene: string, track: string) {
  return from.results.filter((r) => r.scene === scene && r.track === track).toSorted((a, b) => byTime(time(a), time(b)));
}

function timeline(seconds: number, compile: number, longest: number): Row["parts"] {
  const tool = { kind: "tool" as const, width: share(seconds - compile, longest) };
  return compile > 0 ? [{ kind: "compile", width: share(compile, longest) }, tool] : [tool];
}

function details(row: Result): Fact[] {
  if (row.status !== "ok") return [{ kind: "note", label: row.note }];
  const facts: Fact[] = [{ kind: "time", value: row.seconds.min.toFixed(2) + " to " + row.seconds.max.toFixed(2), unit: "s" }];
  if (row.cold !== undefined) facts.push({ kind: "time", value: row.cold.toFixed(2), unit: "s", label: "first run" });
  if (row.memory !== undefined) facts.push({ kind: "memory", value: gb(row.memory), unit: "GB", label: "memory" });
  if (row.compile !== undefined) facts.push({ kind: "compile", value: row.compile.toFixed(2), unit: "s", label: "compile check" });
  if (row.encoder?.endsWith("faster")) facts.push({ kind: "note", label: "x264 preset faster" });
  if (row.note) facts.push({ kind: "note", label: row.note });
  return facts;
}

export function sceneRaces(from: Benchmarks, track: string): Race[] {
  return from.scenes.map((scene) => {
    const rows = ordered(from, scene.id, track);
    const longest = Math.max(...rows.map((r) => (r.status === "ok" ? r.seconds.max : 0)));
    return {
      id: track + "-" + scene.id,
      name: scene.name,
      about: scene.about,
      rows: rows.map((row) => ({
        tool: row.tool,
        name: named(from, row.tool),
        facts: details(row),
        ...(row.status === "ok"
          ? { value: row.seconds.median.toFixed(2), unit: "s", parts: timeline(row.seconds.median, row.compile ?? 0, longest), spread: { left: share(row.seconds.min, longest), width: share(row.seconds.max - row.seconds.min, longest) } }
          : { value: WORDS[row.status], parts: [], broken: true }),
      })),
    };
  });
}

export function totals(from: Benchmarks, track: string): Row[] {
  const sums = from.tools.map(({ id, name }) => {
    const own = from.results.filter((r) => r.tool === id && r.track === track), done = own.filter((r) => r.status === "ok");
    return {
      id,
      name,
      seconds: own.reduce((sum, r) => sum + time(r), 0),
      compile: done.reduce((sum, r) => sum + (r.compile ?? 0), 0),
      memory: Math.max(0, ...done.map((r) => r.memory ?? 0)),
    };
  }).toSorted((a, b) => byTime(a.seconds, b.seconds));
  const longest = Math.max(...sums.map((r) => r.seconds).filter(Number.isFinite));
  return sums.map(({ id, name, seconds, compile, memory }) => {
    const facts: Fact[] = [];
    if (memory > 0) facts.push({ kind: "memory", value: gb(memory), unit: "GB", label: "memory at its peak" });
    if (compile > 0) facts.push({ kind: "compile", value: compile.toFixed(1), unit: "s", label: "of it is the compile check" });
    return Number.isFinite(seconds)
      ? { tool: id, name, value: seconds.toFixed(1), unit: "s", parts: timeline(seconds, compile, longest), facts }
      : { tool: id, name, value: "No total", parts: [], broken: true, facts };
  });
}

export function winners(from: Benchmarks, track: string) {
  const won = from.tools.map(({ id, name }) => ({ name, scenes: from.scenes.filter((scene) => {
    const [first] = ordered(from, scene.id, track);
    return first?.tool === id && first.status === "ok";
  }).map((scene) => scene.name) }));
  return won.filter((w) => w.scenes.length > 0).map((w) => w.name + " is fastest in " + list.format(w.scenes) + ".").join(" ");
}

export function disk(from: Benchmarks): Row[] {
  const most = Math.max(...from.setup.map((s) => s.disk_gb + (s.ffmpeg_gb ?? 0)));
  return from.setup.toSorted((a, b) => a.disk_gb - b.disk_gb).map((s) => ({
    tool: s.tool,
    name: named(from, s.tool),
    value: s.disk_gb.toFixed(2),
    unit: "GB",
    parts: [{ kind: "tool", width: share(s.disk_gb, most) }, ...(s.ffmpeg_gb === null ? [] : [{ kind: "ffmpeg" as const, width: share(s.ffmpeg_gb, most) }])],
    facts: [s.ffmpeg_gb === null ? { kind: "disk", label: "plus the system's FFmpeg, not measured" } : { kind: "disk", value: "+ " + s.ffmpeg_gb.toFixed(2), unit: "GB", label: "for its copy of FFmpeg" }],
  }));
}

export function waits(from: Benchmarks): Race[] {
  const race = (key: "install" | "recompile", name: string, about: string): Race => {
    const most = Math.max(...from.setup.map((s) => s[key] ?? 0));
    return {
      id: key,
      name,
      about,
      rows: from.setup.toSorted((a, b) => (a[key] ?? 0) - (b[key] ?? 0)).map((s) => {
        const value = s[key], row = { tool: s.tool, name: named(from, s.tool), facts: [] };
        return value === null
          ? { ...row, value: "No compile step", parts: [] }
          : { ...row, value: String(value), unit: "s", parts: [{ kind: key === "recompile" ? "compile" : "tool", width: share(value, most) }] };
      }),
    };
  };
  return [
    race("install", "Time to install", "From an empty folder to ready to render, with the first compile included."),
    race("recompile", "Recompile after an edit", "Extra time to compile after changing one line of a benchmark scene."),
  ];
}

export const versions = (from: Benchmarks) =>
  list.format(from.tools.map(({ id, name }) => name + " " + list.format([...new Set(from.results.filter((r) => r.tool === id).map((r) => r.version))])));
