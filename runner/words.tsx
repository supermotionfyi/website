import { Svg } from "supermotion";

const INK: Record<string, [string, string]> = {
  pencil: ["#F4F1FF", "#4A4658"], blueprint: ["#FFFFFF", "#0A2670"], riso: ["#F6EBD6", "#0B2A33"], pixel: ["#F4FFF0", "#160A3C"], oil: ["#FFF1D2", "#173A33"],
  paper: ["#FFF8EA", "#8C2A22"], comic: ["#FFFFFF", "#120B1E"], cel: ["#FFF3DC", "#3A4596"], line: ["#F4F1FF", "#3A3650"], "3d": ["#FFF6DF", "#8E2A22"],
};
const YELLOW = "#FFD23F";
const ADVANCE = 0.6;
const safe = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

export function CodeLine(props: { look: string; parts: [string, boolean][]; x: number; y: number; size: number; width: number; height: number }) {
  const { x, y, size, width, height } = props, [ink, side] = INK[props.look] ?? ["#FFFFFF", "#000000"];
  let at = x;
  const out = props.parts.map(([text, yours]) => {
    const start = at, long = text.length * ADVANCE * size;
    at += long + (yours ? size * 0.3 : 0);
    const write = (dx: number, fill: string, edge: string) =>
      '<text xml:space="preserve" x="' + (start + (yours ? size * 0.15 : 0) + dx) + '" y="' + (y + dx) + '" font-family="JetBrains Mono" font-weight="600" font-size="' + size + '" fill="' + fill + '"' + edge + ">" + safe(text) + "</text>";
    if (yours) return '<rect x="' + start + '" y="' + (y - size * 0.95) + '" width="' + (long + size * 0.3) + '" height="' + size * 1.25 + '" rx="' + size * 0.12 + '" fill="' + YELLOW + '"/>' + write(0, "#241A04", "");
    return write(size * 0.05, side, ' stroke="' + side + '" stroke-width="' + size * 0.12 + '" stroke-linejoin="round"') + write(0, ink, "");
  });
  return <Svg style={{ position: "absolute", left: 0, top: 0, width, height }} width={width} height={height} src={'<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '">' + out.join("") + "</svg>"} />;
}
