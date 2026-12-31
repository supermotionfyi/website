import data from "#src/data/benchmarks.json";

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
const share = (value: number, most: number) => (value / most) * 100 + "%";

export function lanes(from: Benchmarks, scene: string, track: string) {
  const rows = from.results.filter((r) => r.scene === scene && r.track === track).toSorted((a, b) => byTime(time(a), time(b)));
  const longest = Math.max(...rows.map((r) => (r.status === "ok" ? r.seconds.max : 0)));
  return rows.map((row) => ({ row, name: named(from, row.tool), at: (seconds: number) => share(seconds, longest) }));
}

export function totals(from: Benchmarks, track: string) {
  const rows = from.tools.map(({ id, name }) => {
    const own = from.results.filter((r) => r.tool === id && r.track === track);
    return { tool: id, name, seconds: own.reduce((sum, r) => sum + time(r), 0), compile: own.reduce((sum, r) => sum + (r.status === "ok" ? (r.compile ?? 0) : 0), 0) };
  }).toSorted((a, b) => byTime(a.seconds, b.seconds));
  const longest = Math.max(...rows.map((r) => r.seconds).filter(Number.isFinite));
  return rows.map((row) => ({ ...row, width: Number.isFinite(row.seconds) ? share(row.seconds, longest) : undefined }));
}

export function winners(from: Benchmarks, track: string) {
  const list = new Intl.ListFormat("en-GB");
  const won = from.tools.map(({ id, name }) => ({ name, scenes: from.scenes.filter((scene) => {
    const [first] = lanes(from, scene.id, track);
    return first?.row.tool === id && first.row.status === "ok";
  }).map((scene) => scene.name) }));
  return won.filter((w) => w.scenes.length > 0).map((w) => w.name + " is fastest in " + list.format(w.scenes) + ".").join(" ");
}

const COSTS = [
  { key: "install", name: "Install", about: "From an empty folder to ready to render, with the first compile included.", unit: "s", none: "" },
  { key: "recompile", name: "Compile again", about: "Extra time to compile after changing one line.", unit: "s", none: "no compile step" },
  { key: "disk_gb", name: "Disk space", about: "Used after the install, without ffmpeg.", unit: "GB", none: "" },
  { key: "ffmpeg_gb", name: "Its ffmpeg", about: "Every tool uses ffmpeg in this benchmark. Super Motion can also use your system's own encoder. This is the copy each one installs.", unit: "GB", none: "uses the system's" },
] as const;
export const costs = (from: Benchmarks) =>
  COSTS.map(({ key, name, about, unit, none }) => {
    const rows = from.setup.toSorted((a, b) => (a[key] ?? 0) - (b[key] ?? 0)), most = Math.max(...rows.map((r) => r[key] ?? 0));
    return { name, about, rows: rows.map((r) => {
      const value = r[key];
      return { tool: r.tool, name: named(from, r.tool), text: value === null ? none : value + " " + unit, width: value === null ? undefined : share(value, most) };
    }) };
  });

export const versions = (from: Benchmarks) =>
  from.tools.map(({ id, name }) => name + " " + [...new Set(from.results.filter((r) => r.tool === id).map((r) => r.version))].join(" and ")).join(", ");
