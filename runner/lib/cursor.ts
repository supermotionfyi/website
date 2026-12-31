import type { P } from "./rig";

const RAW = {
  tip: [0, 0], wing: [0, 100], armpit: [23, 79], heelA: [39, 116], heel: [48.5, 112], heelB: [58, 108],
  hip: [42, 72], ear: [73, 72], ridge: [27, 65], spine: [36, 82],
} as const;
type Key = keyof typeof RAW;
export const CURSOR_RIM: Key[] = ["tip", "wing", "armpit", "heelA", "heelB", "hip", "ear"];
export const CURSOR_FACETS: { at: Key[]; light: number }[] = [
  { at: ["tip", "wing", "ridge"], light: 0.66 },
  { at: ["wing", "armpit", "spine", "ridge"], light: 0.4 },
  { at: ["tip", "ridge", "ear"], light: 1 },
  { at: ["ridge", "spine", "hip", "ear"], light: 0.55 },
  { at: ["armpit", "heelA", "heel", "spine"], light: 0.3 },
  { at: ["spine", "heel", "heelB", "hip"], light: 0.7 },
];
export const CURSOR_CREASES: [Key, Key][] = [["ridge", "tip"], ["ridge", "ear"], ["ridge", "wing"], ["spine", "hip"], ["ridge", "spine"]];
export const cursorPoint = (key: Key): P => [RAW[key][0], RAW[key][1]];
export const points = (keys: readonly Key[]) => keys.map((key) => RAW[key].join(",")).join(" ");
