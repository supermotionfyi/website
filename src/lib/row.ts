export type Part = { kind: "tool" | "compile" | "render" | "ffmpeg"; width: string };
export type Row = { tool: string; name: string; value: string; unit?: string; parts: Part[]; note?: string; broken?: boolean };
export type Chart = { id: string; claim: string; about: string; rows: Row[] };

export const OWN = "supermotion";
export const share = (value: number, most: number) => (value / most) * 100 + "%";
export const times = (ratio: number) => (ratio >= 10 ? Math.floor(ratio) : Math.round(ratio * 10) / 10) + "×";
export const ownFirst = <T extends { tool: string }>(rows: T[]) => rows.toSorted((a, b) => Number(b.tool === OWN) - Number(a.tool === OWN));
