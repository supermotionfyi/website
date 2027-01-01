import data from "#src/data/benchmarks.json";
import { OWN, ownFirst, share, times, type Chart, type Row } from "#src/lib/row.ts";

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
const either = new Intl.ListFormat("en-GB", { type: "disjunction" });
const WORDS = { failed: "Failed", unsupported: "Not supported", invalid: "Invalid" };
const PARTS = [
  { most: 1 / 4, word: "a quarter of" },
  { most: 1 / 3, word: "a third of" },
  { most: 1 / 2, word: "half" },
];
const gb = (megabytes: number) => (megabytes / 1000).toFixed(1);

type Amount = { tool: string; name: string; amount: number };
type Claims = { times: (ratio: string, rival: string) => string; less: (rival: string) => string; none: string };

const ownAmount = (of: Amount[]) => of.find(({ tool }) => tool === OWN)?.amount ?? Infinity;
const measured = (of: Amount[]) => of.filter(({ amount }) => Number.isFinite(amount));

function widest(of: Amount[], say: Claims) {
  const rival = measured(of).toSorted((a, b) => b.amount - a.amount)[0], ratio = rival ? rival.amount / ownAmount(of) : 0;
  if (!rival || !(ratio > 1)) return say.none;
  return ratio >= 1.5 ? say.times(times(ratio), rival.name) : say.less(rival.name);
}

function fraction(of: Amount[], say: Claims) {
  const rivals = measured(of).filter(({ tool }) => tool !== OWN).toSorted((a, b) => a.amount - b.amount);
  for (const { most, word } of PARTS) {
    const beaten = rivals.filter(({ amount }) => ownAmount(of) / amount < most);
    if (beaten.length > 0) return "Less than " + word + " the memory of " + either.format(beaten.map(({ name }) => name));
  }
  return widest(of, say);
}

const leads = (of: Amount[]) => of.every(({ tool, amount }) => tool === OWN || amount > ownAmount(of));

function sums(from: Benchmarks, track: string) {
  return from.tools.map(({ id, name }) => {
    const own = from.results.filter((r) => r.tool === id && r.track === track), done = own.filter((r) => r.status === "ok");
    return {
      tool: id,
      name,
      seconds: own.reduce((sum, r) => sum + time(r), 0),
      compile: done.reduce((sum, r) => sum + (r.compile ?? 0), 0),
      memory: Math.max(0, ...done.map((r) => r.memory ?? 0)),
    };
  });
}

const bar = (row: Amount, most: number, digits: number, unit: string): Row =>
  Number.isFinite(row.amount)
    ? { tool: row.tool, name: row.name, value: row.amount.toFixed(digits), unit, parts: [{ kind: "tool", width: share(row.amount, most) }] }
    : { tool: row.tool, name: row.name, value: "No total", parts: [], broken: true };

function diskChart(from: Benchmarks) {
  const most = Math.max(...from.setup.map((s) => s.disk_gb + (s.ffmpeg_gb ?? 0)));
  const amounts = from.setup.map((s) => ({ tool: s.tool, name: named(from, s.tool), amount: s.disk_gb, ffmpeg: s.ffmpeg_gb })).toSorted((a, b) => a.amount - b.amount);
  const claim = widest(amounts, { times: (ratio, rival) => ratio + " less disk than " + rival, less: (rival) => "Less disk than " + rival, none: "Disk space" });
  const rows = ownFirst(amounts).map((row): Row => {
    const made = bar(row, most, 2, "GB");
    return row.ffmpeg === null
      ? { ...made, note: "+ system FFmpeg" }
      : { ...made, parts: [...made.parts, { kind: "ffmpeg", width: share(row.ffmpeg, most) }], note: "+ " + row.ffmpeg.toFixed(2) + " GB FFmpeg" };
  });
  return { leads: leads(amounts), chart: { id: "disk", claim, about: "The installed tool. Its FFmpeg is separate, and hatched.", rows } };
}

function memoryChart(from: Benchmarks, track: string) {
  const amounts = sums(from, track).map(({ tool, name, memory }) => ({ tool, name, amount: memory / 1000 })).filter(({ amount }) => amount > 0).toSorted((a, b) => a.amount - b.amount);
  const claim = fraction(amounts, { times: (ratio, rival) => ratio + " less memory than " + rival, less: (rival) => "Less memory than " + rival, none: "Memory" });
  const most = Math.max(...amounts.map(({ amount }) => amount));
  return { leads: leads(amounts), chart: { id: "memory", claim, about: "At its peak, in each tool's heaviest scene.", rows: ownFirst(amounts).map((row) => bar(row, most, 1, "GB")) } };
}

function timeChart(from: Benchmarks, track: string) {
  const amounts = sums(from, track).map(({ tool, name, seconds }) => ({ tool, name, amount: seconds })).toSorted((a, b) => byTime(a.amount, b.amount));
  const claim = widest(amounts, { times: (ratio, rival) => ratio + " faster than " + rival, less: (rival) => "Faster than " + rival, none: "Time" });
  const most = Math.max(...measured(amounts).map(({ amount }) => amount));
  return { leads: leads(amounts), chart: { id: "time", claim, about: from.scenes.length + " scenes added together, at " + (from.tracks[0]?.name ?? "") + " settings.", rows: ownFirst(amounts).map((row) => bar(row, most, 1, "s")) } };
}

export function summary(from: Benchmarks) {
  const track = from.tracks[0]?.id ?? "";
  const parts = [
    { word: "disk", ...diskChart(from) },
    { word: "memory", ...memoryChart(from, track) },
    { word: "waiting", ...timeChart(from, track) },
  ];
  const won = parts.filter((one) => one.leads).map(({ word }) => "less " + word).join(", ");
  return { title: won ? won[0]?.toUpperCase() + won.slice(1) + "." : "Benchmarks.", charts: parts.map(({ chart }): Chart => chart) };
}

export function installChart(from: Benchmarks): Chart {
  const amounts = from.setup.map((s) => ({ tool: s.tool, name: named(from, s.tool), amount: s.install })).toSorted((a, b) => a.amount - b.amount);
  const most = Math.max(...amounts.map(({ amount }) => amount));
  return {
    id: "install-time",
    claim: widest(amounts, { times: (ratio, rival) => "Installs " + ratio + " faster than " + rival, less: (rival) => "Installs faster than " + rival, none: "Time to install" }),
    about: "From an empty folder to ready to render, with the first compile included.",
    rows: ownFirst(amounts).map((row) => bar(row, most, 1, "s")),
  };
}

export const ownInstall = (from: Benchmarks) => from.setup.find(({ tool }) => tool === OWN)?.install;

export function recompiling(from: Benchmarks) {
  const slow = from.setup.filter((s) => s.recompile !== null).map((s) => named(from, s.tool) + " compiles for another " + s.recompile + " s");
  const none = from.setup.filter((s) => s.recompile === null).map((s) => named(from, s.tool));
  return "After a one-line edit to a benchmark scene, " + list.format(slow) + ". " + list.format(none) + " have no compile step.";
}

const fastest = (from: Benchmarks, scene: string, track: string) => {
  const [first] = from.results.filter((r) => r.scene === scene && r.track === track).toSorted((a, b) => byTime(time(a), time(b)));
  return first?.status === "ok" ? first.tool : undefined;
};

export function winners(from: Benchmarks, track: string) {
  const won = from.tools.map(({ id, name }) => ({ name, scenes: from.scenes.filter((scene) => fastest(from, scene.id, track) === id).map((scene) => scene.name) }));
  return won.filter((w) => w.scenes.length > 0).map((w) => w.name + " is fastest in " + list.format(w.scenes) + ".").join(" ");
}

export function sceneTitle(from: Benchmarks) {
  const won = Math.min(...from.tracks.map((track) => from.scenes.filter((scene) => fastest(from, scene.id, track.id) === OWN).length));
  return won > 0 ? "Fastest in " + won + " of " + from.scenes.length + " scenes." : "Scene by scene.";
}

const CROWDED = 0.065;
const order = (from: Benchmarks) => ownFirst(sums(from, from.tracks[0]?.id ?? "").toSorted((a, b) => byTime(a.seconds, b.seconds)));

export function scenePlots(from: Benchmarks, track: string) {
  const tools = order(from);
  const plot = (id: string, name: string, about: string, values: { seconds: number; word: string }[]) => {
    const most = Math.max(...values.map(({ seconds }) => seconds).filter(Number.isFinite));
    const ahead = (seconds: number, i: number) => values.some((other, j) => j > 0 && j !== i && (other.seconds > seconds || (other.seconds === seconds && j > i)) && (other.seconds - seconds) / most < CROWDED);
    return {
      id: track + "-" + id,
      name,
      about,
      marks: tools.map((tool, i) => {
        const { seconds = Infinity, word = "" } = values[i] ?? {}, ok = Number.isFinite(seconds);
        return { tool: tool.tool, name: tool.name, letter: tool.name.charAt(0), value: ok ? seconds.toFixed(2) : word, at: ok ? share(seconds, most) : undefined, low: i > 0 && ok && ahead(seconds, i) };
      }),
    };
  };
  const totals = sums(from, track);
  return [
    ...from.scenes.map((scene) =>
      plot(scene.id, scene.name, scene.about, tools.map(({ tool }) => {
        const result = from.results.find((r) => r.scene === scene.id && r.track === track && r.tool === tool);
        return { seconds: result ? time(result) : Infinity, word: result && result.status !== "ok" ? WORDS[result.status] : "" };
      })),
    ),
    plot("all", "All " + from.scenes.length + " together", "The same scenes, added up.", tools.map(({ tool }) => ({ seconds: totals.find((t) => t.tool === tool)?.seconds ?? Infinity, word: "No total" }))),
  ];
}

export type Plot = ReturnType<typeof scenePlots>[number];

export function sceneTables(from: Benchmarks, track: string) {
  const tools = order(from), totals = sums(from, track);
  const scenes = from.scenes.map((scene) => ({
    name: scene.name,
    rows: tools.map(({ tool, name }) => {
      const r = from.results.find((one) => one.scene === scene.id && one.track === track && one.tool === tool);
      if (!r || r.status !== "ok") return { name, time: r ? WORDS[r.status] : "", note: r?.note };
      return {
        name,
        time: r.seconds.median.toFixed(2) + " s",
        range: r.seconds.min.toFixed(2) + " to " + r.seconds.max.toFixed(2),
        cold: r.cold === undefined ? undefined : r.cold.toFixed(2) + " s",
        memory: r.memory === undefined ? undefined : gb(r.memory) + " GB",
        note: [r.compile === undefined ? "" : r.compile.toFixed(2) + " s of it compiling", r.note ?? ""].filter(Boolean).join(", ") || undefined,
      };
    }),
  }));
  const sum = tools.map(({ tool, name }) => {
    const t = totals.find((one) => one.tool === tool);
    return {
      name,
      time: t && Number.isFinite(t.seconds) ? t.seconds.toFixed(2) + " s" : "No total",
      range: undefined,
      cold: undefined,
      memory: t && t.memory > 0 ? gb(t.memory) + " GB" : undefined,
      note: t && t.compile > 0 ? t.compile.toFixed(2) + " s of it compiling" : undefined,
    };
  });
  return [...scenes, { name: "All " + from.scenes.length + " together", rows: sum }];
}

export const versions = (from: Benchmarks) =>
  list.format(from.tools.map(({ id, name }) => name + " " + list.format([...new Set(from.results.filter((r) => r.tool === id).map((r) => r.version))])));
