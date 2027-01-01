import { OWN, share, times } from "#src/lib/row.ts";

type Time = { seconds: number; compile?: number; min?: number; max?: number; cold?: number; memory?: number } | { failed: string };
type Result = { id: string; name: string; kind?: "2D" | "3D"; width?: number; height?: number; fps?: number; frames?: number; redrawn?: boolean; times: Record<string, Time> };
type Run = {
  test: string;
  name: string;
  machine: { id: string; label: string; short: string };
  date: string;
  settings: string;
  method: string;
  first?: boolean;
  notes: { title: string; text: string }[];
  tools: { id: string; name: string; version?: string }[];
  results: Result[];
};
type Release = { version: string; draft?: boolean; runs: Run[] };
type Entry = { release: Release; run: Run };

const FOLDER = "src/data/versions/";
const files = import.meta.glob<Release>("#root/src/data/versions/*.json", { eager: true, import: "default" });
const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
const list = new Intl.ListFormat("en-GB");

const SHAPE = ["kind", "width", "height", "fps", "frames"] as const;
const SAME_PERCENT = 1;
const TIMES_FROM = 1.5;

const byVersion = (a: Release, b: Release) => Number(a.draft ?? false) - Number(b.draft ?? false) || a.version.localeCompare(b.version, "en", { numeric: true });
const label = ({ version, draft }: Release) => (draft ? version : "v" + version);
const key = ({ test, machine }: Run) => test + " on " + machine.id;
const own = (result: Result) => result.times[OWN];
const secondsOf = (time: Time | undefined) => (time && "seconds" in time ? time.seconds : undefined);

function checkRelease(name: string, { version, draft, runs }: Release) {
  if (!version || (!draft && (!/^\d+\.\d+\.\d+$/.test(version) || name !== version))) throw new Error(FOLDER + name + ".json: needs a version like 0.2.4 that matches the file name, or a draft flag");
  if (!Array.isArray(runs) || runs.length === 0) throw new Error(FOLDER + name + ".json: needs at least one run");
  if (new Set(runs.map(key)).size !== runs.length) throw new Error(FOLDER + name + ".json: has the same test twice on one machine");
}

function checkTime(where: string, time: Time | undefined) {
  if (!time) throw new Error(where + "needs a time, or failed with the reason");
  if ("failed" in time ? !time.failed : !(time.seconds > 0)) throw new Error(where + "needs seconds above 0, or failed with the reason");
}

function checkSetup(where: string, run: Run) {
  const { machine } = run;
  for (const field of ["test", "name", "settings", "method"] as const) if (!run[field]) throw new Error(where + "needs " + field);
  if (!machine?.id || !machine.label || !machine.short) throw new Error(where + "needs machine with id, label and short");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(run.date)) throw new Error(where + "needs a date like 2026-12-31");
  if (!Array.isArray(run.notes)) throw new Error(where + "needs notes, which can be empty");
  if (!run.tools?.some(({ id }) => id === OWN)) throw new Error(where + "needs " + OWN + " in tools");
}

function checkResult(where: string, result: Result, tools: Run["tools"]) {
  if (!result.name) throw new Error(where + "needs a name");
  for (const { id } of tools) checkTime(where + "/ " + id + " ", result.times[id]);
  for (const id of Object.keys(result.times)) if (!tools.some((tool) => tool.id === id)) throw new Error(where + "has a time for " + id + ", which is not in tools");
}

function checkRun(where: string, run: Run) {
  checkSetup(where, run);
  const { results, tools } = run;
  if (!results?.length || new Set(results.map(({ id }) => id)).size !== results.length) throw new Error(where + "needs results, each listed once");
  for (const result of results) checkResult(where + "/ " + result.id + " ", result, tools);
}

function checkPair(where: string, before: Run, after: Run) {
  for (const field of ["name", "settings", "method"] as const) if (before[field] !== after[field]) throw new Error(where + field + " does not match the version before, so the two cannot be compared");
  if (before.machine.label !== after.machine.label) throw new Error(where + "has a different machine from the version before, so the two cannot be compared");
  for (const old of before.results) {
    const now = after.results.find(({ id }) => id === old.id);
    if (!now) throw new Error(where + "leaves out " + old.id + ", which the version before has");
    for (const field of SHAPE) if (old[field] !== now[field]) throw new Error(where + "/ " + old.id + " " + field + " does not match the version before");
  }
}

function groups(releases: Release[]) {
  const found = new Map<string, Entry[]>();
  for (const release of releases) for (const run of release.runs) found.set(key(run), [...(found.get(key(run)) ?? []), { release, run }]);
  return [...found.values()];
}

function checked() {
  const releases = Object.entries(files).map(([path, release]) => {
    const name = path.split("/").at(-1)?.replace(".json", "") ?? "";
    checkRelease(name, release);
    return release;
  });
  if (releases.filter(({ draft }) => draft).length > 1) throw new Error(FOLDER + ": only one file can be a draft");
  for (const { version, runs } of releases) for (const run of runs) checkRun(FOLDER + version + ": " + key(run) + " ", run);
  const sorted = releases.toSorted(byVersion);
  for (const entries of groups(sorted))
    for (const [i, { release, run }] of entries.entries()) {
      const where = FOLDER + release.version + ": " + key(run) + " ", before = entries[i - 1];
      if (!before && !run.first) throw new Error(where + "has no earlier run to compare with. Check test and machine.id, or set first to true");
      if (before && run.first) throw new Error(where + "is marked first, but an earlier version has the same test and machine");
      if (before) checkPair(where, before.run, run);
    }
  return sorted;
}

function change(before: Time | undefined, after: Time | undefined) {
  const old = secondsOf(before), now = secondsOf(after);
  if (old === undefined && now === undefined) return { kind: "failed", gain: 0, lead: "Still fails", rest: "" } as const;
  if (old === undefined) return { kind: "fixed", gain: Infinity, lead: "Renders now", rest: "" } as const;
  if (now === undefined) return { kind: "broken", gain: -Infinity, lead: "Fails now", rest: "" } as const;
  const gain = old / now, part = Math.abs(1 - now / old) * 100;
  if (gain >= TIMES_FROM) return { kind: "less", gain, lead: times(gain), rest: "faster" } as const;
  if (part < SAME_PERCENT) return { kind: "same", gain, lead: "About the same", rest: "" } as const;
  return gain > 1 ? ({ kind: "less", gain, lead: Math.floor(part) + "%", rest: "less time" } as const) : ({ kind: "more", gain, lead: Math.round(part) + "%", rest: "more time" } as const);
}

function step(id: string, entries: Entry[]) {
  const all = entries.flatMap(({ release, run }) => {
    const result = run.results.find((one) => one.id === id);
    return result ? [{ release, result }] : [];
  });
  const shown = all.slice(Math.max(0, all.findLastIndex(({ result }) => result.redrawn)));
  const first = shown[0], last = shown.at(-1);
  if (!first || !last || shown.length < 2) return [];
  const most = Math.max(...shown.map(({ result }) => secondsOf(own(result)) ?? 0)), { name, kind, width, height, frames } = last.result;
  return [
    {
      id,
      name,
      about: [width && height ? width + "×" + height + (kind === "3D" ? " 3D" : "") : "", frames ? frames.toLocaleString("en-GB") + " frames" : ""].filter(Boolean).join(", "),
      change: change(own(first.result), own(last.result)),
      since: first.release,
      lanes: shown.map(({ release, result }) => {
        const time = own(result), seconds = secondsOf(time);
        return { version: label(release), latest: release === last.release, value: seconds?.toFixed(2), width: share(seconds ?? 0, most || 1), why: time && "failed" in time ? time.failed : undefined };
      }),
    },
  ];
}

const COUNTED = [
  { kind: "less", words: "less time" },
  { kind: "same", words: "about the same" },
  { kind: "more", words: "more time" },
] as const;
const GROUPS = [
  { title: "Less time", kinds: ["fixed", "less"], small: false },
  { title: "About the same", kinds: ["same"], small: true },
  { title: "More time", kinds: ["more"], small: true },
  { title: "Failed", kinds: ["failed", "broken"], small: true },
];

function comparison(entries: Entry[]) {
  const first = entries[0], last = entries.at(-1);
  if (!first || !last || entries.length < 2) return [];
  const steps = last.run.results.flatMap(({ id }) => step(id, entries)).toSorted((a, b) => (a.change.gain === b.change.gain ? 0 : b.change.gain - a.change.gain));
  const timed = steps.filter(({ change: { gain } }) => Number.isFinite(gain) && gain > 0), best = timed[0];
  if (!best) return [];
  const named = (kind: string) => list.format(steps.filter((one) => one.change.kind === kind).map(({ name }) => name));
  const counts = COUNTED.map(({ kind, words }) => ({ words, count: steps.filter((one) => one.change.kind === kind).length })).filter(({ count }) => count > 0);
  return [
    {
      id: last.run.test + "-" + last.run.machine.id,
      test: last.run.name,
      machine: last.run.machine,
      from: label(first.release),
      to: (last.release.draft ? "the " : "") + label(last.release),
      best,
      others: steps.length - 1,
      groups: GROUPS.map(({ kinds, ...group }) => ({ ...group, steps: steps.filter((one) => one !== best && kinds.includes(one.change.kind)) })).filter((group) => group.steps.length > 0),
      tally: list.format(counts.map(({ words, count }, i) => count + (i === 0 ? " of " + steps.length + " demos" : "") + (i === 0 ? " took " : " ") + words)),
      fixed: named("fixed"),
      broken: [named("broken"), named("failed")].filter(Boolean).join(", "),
      settings: last.run.settings,
      method: last.run.method,
      notes: last.run.notes,
      dates: [...new Set(entries.map(({ run }) => DATE.format(new Date(run.date))))].join(" and "),
    },
  ];
}

const spread = (time: Time) => ("seconds" in time && time.min !== undefined && time.max !== undefined ? time.min.toFixed(2) + " to " + time.max.toFixed(2) : undefined);
const details = (time: Time) =>
  "seconds" in time ? [spread(time), time.compile && time.compile.toFixed(2) + " s compiling", time.memory && (time.memory / 1000).toFixed(1) + " GB"].filter((part) => typeof part === "string") : [time.failed];

function archive(release: Release) {
  return {
    id: "release-" + release.version.replaceAll(/[^a-z0-9]+/gi, "-"),
    name: label(release).replace(/^./, (letter) => (release.draft ? letter.toUpperCase() : letter)),
    runs: release.runs.map((run) => ({
      title: run.name + ", " + run.machine.short,
      about: run.machine.label + ", " + DATE.format(new Date(run.date)) + ". " + run.settings + " " + run.method,
      notes: run.notes,
      tools: run.tools,
      rows: run.results.map(({ name, times: all }) => ({
        name,
        cells: run.tools.map(({ id }) => {
          const time = all[id];
          return { own: id === OWN, value: secondsOf(time)?.toFixed(2) ?? "Failed", small: time ? details(time) : [] };
        }),
      })),
    })),
  };
}

export function versions() {
  const releases = checked().filter(({ draft }) => !draft || !import.meta.env.PROD || import.meta.env.MODE === "drafts");
  const comparisons = groups(releases).flatMap(comparison).toSorted((a, b) => b.best.change.gain - a.best.change.gain), top = comparisons[0];
  if (!top) return undefined;
  const { gain } = top.best.change;
  return {
    title: gain >= TIMES_FROM ? "Up to " + times(gain) + " faster than " + top.from + "." : "Render times, version by version.",
    comparisons,
    releases: releases.toReversed().map(archive),
  };
}

export type Comparison = NonNullable<ReturnType<typeof versions>>["comparisons"][number];
export type Step = Comparison["best"];
