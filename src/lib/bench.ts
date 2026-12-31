import data from "#src/data/benchmarks.json";

type Named = { id: string; name: string };
type Spread = { median: number; min: number; max: number };
export type Result = { scene: string; track: string; tool: string; version: string; encoder?: string } & (
  | { status: "ok"; seconds: Spread; cold?: number; compile?: number; memory?: number; note?: string }
  | { status: "failed" | "unsupported" | "invalid"; note: string }
);
export type Benchmarks = {
  published: boolean;
  repository: string;
  machine: string;
  tools: Named[];
  tracks: (Named & { about: string })[];
  scenes: (Named & { about: string })[];
  results: Result[];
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

export function published(): Benchmarks | undefined {
  if (!all.published) return undefined;
  if (!all.machine) throw new Error("benchmarks.json: name the machine");
  for (const scene of all.scenes) for (const track of all.tracks) for (const tool of all.tools) verify(scene.id, track.id, tool.id);
  return all;
}

const time = (result: Result) => (result.status === "ok" ? result.seconds.median : Infinity);
export function lanes(from: Benchmarks, scene: string, track: string) {
  const rows = from.results.filter((r) => r.scene === scene && r.track === track).toSorted((a, b) => (time(a) === time(b) ? 0 : time(a) - time(b)));
  const longest = Math.max(...rows.map((r) => (r.status === "ok" ? r.seconds.max : 0)));
  return rows.map((row) => ({ row, name: from.tools.find((tool) => tool.id === row.tool)?.name ?? row.tool, at: (seconds: number) => (seconds / longest) * 100 + "%" }));
}
