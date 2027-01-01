import { mount, Text } from "nsh";
import { AbsoluteFill, Composition, Svg, useVideoConfig } from "supermotion";
import type { Shot } from "./lib/camera";
import type { Look } from "./lib/looks";
import onest from "./fonts/onest-600.ttf";
import { CodeLine } from "./words";
import { World } from "./world";

const BOLT = '<polygon fill="#8B5CF6" points="608,192 398,522 524,522 377,812 416,584 218,584"/><polygon fill="#9E77FA" points="608,192 340,536 218,584"/><polygon fill="#7E4FF2" points="608,192 398,522 340,536"/><polygon fill="#6D3CE2" points="524,522 377,812 462,556"/><polygon fill="#F4F5F8" points="623,188 584,416 782,416 392,808 602,478 476,478"/><polygon fill="#FFFFFF" points="584,416 782,416 660,464 538,444"/><polygon fill="#CFD4DF" points="476,478 538,444 660,464 602,478"/>';
const SHOT: Shot = { x: 0.71, feet: 0.85, z: 0.86, eye: 150 };
type Card = { frame: number; from: Look; to: Look; title: string; line: [string, boolean][] };

function Card(props: Card) {
  const { width, height } = useVideoConfig(), size = 46;
  return (
    <AbsoluteFill>
      <World look={props.from} frame={props.frame} gravity={9.8} shot={SHOT} width={width} height={height} />
      <World look={props.to} frame={props.frame} gravity={9.8} shot={SHOT} width={width} height={height} cut={1480} />
      <Svg style={{ position: "absolute", left: 60, top: 52, width: 50, height: 55 }} width={50} height={55} src={'<svg xmlns="http://www.w3.org/2000/svg" viewBox="200 170 600 660" width="50" height="55">' + BOLT + "</svg>"} />
      <Text style={{ position: "absolute", left: 124, top: 58, fontFamily: onest, fontSize: 32, fontWeight: 600, lineHeight: 42, letterSpacing: -0.8, color: "#F4F1FF" }}>supermotion</Text>
      <Text style={{ position: "absolute", left: 56, top: 136, width: 620, fontFamily: onest, fontSize: 116, fontWeight: 600, lineHeight: 106, letterSpacing: -5, color: "#F4F1FF" }}>{props.title}</Text>
      <CodeLine look={props.from} parts={props.line} x={58} y={height - 48} size={size} width={width} height={height} />
    </AbsoluteFill>
  );
}
const still = { width: 1200, height: 630, fps: 60, durationInFrames: 1 };

mount(() => (
  <>
    <Composition id="home" {...still} component={Card} defaultProps={{ frame: 66, from: "pencil", to: "comic", title: "Write video in TSX.", line: [['<Runner look="', false], ["comic", true], ['" />', false]] } as Card} />
    <Composition id="benchmarks" {...still} component={Card} defaultProps={{ frame: 84, from: "pencil", to: "blueprint", title: "Render times, measured.", line: [['settings="', false], ["tuned", true], ['"', false]] } as Card} />
    <Composition id="privacy" {...still} component={Card} defaultProps={{ frame: 66, from: "pencil", to: "paper", title: "Privacy, in plain words.", line: [['analytics="', false], ["on", true], ['"', false]] } as Card} />
    <Composition id="missing" {...still} component={Card} defaultProps={{ frame: 48, from: "line", to: "3d", title: "No frame here.", line: [["<Runner frame={", false], ["404", true], ["} />", false]] } as Card} />
  </>
));
