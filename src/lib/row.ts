export type FactKind = "time" | "compile" | "memory" | "disk" | "frames" | "fps" | "size" | "machine" | "gpu" | "note";
export type Fact = { kind: FactKind; value?: string; unit?: string; label?: string };
export type Part = { kind: "tool" | "compile" | "ffmpeg"; width: string };
export type Row = {
  tool: string;
  name: string;
  value: string;
  unit?: string;
  parts: Part[];
  spread?: { left: string; width: string };
  facts: Fact[];
  broken?: boolean;
};
export type Race = { id: string; name: string; about?: string; facts?: Fact[]; gap?: string; rows: Row[] };

export const OWN = "supermotion";
export const share = (value: number, most: number) => (value / most) * 100 + "%";
