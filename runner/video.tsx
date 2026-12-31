import { mount } from "nsh";
import { AbsoluteFill, Composition, useCurrentFrame, useVideoConfig } from "supermotion";
import { SHOTS, isSize, isTall } from "./lib/camera";
import { isLook, type Look } from "./lib/looks";
import { CodeLine } from "./words";
import { World } from "./world";

type Props = { look: Look; gravity: number; size: string };
const PIXELS = { "16:9": [1920, 1080], "9:16": [1080, 1920], "1:1": [1080, 1080] } as const;

function Shot(props: Props) {
  const frame = useCurrentFrame(), { width, height } = useVideoConfig();
  const look = isLook(props.look) ? props.look : "pencil";
  const base = SHOTS.look[isTall(width, height) ? "tall" : "wide"];
  const size = Math.min(80, width / 17);
  return (
    <AbsoluteFill>
      {() => <World look={look} frame={frame()} gravity={props.gravity} shot={{ ...base, x: 0.54 }} width={width} height={height} />}
      <CodeLine look={look} parts={[['<Runner look="', false], [look, true], ['" />', false]]} x={size * 0.9} y={height - size * 0.95} size={size} width={width} height={height} />
    </AbsoluteFill>
  );
}

mount(() => (
  <Composition
    id="runner"
    width={1920}
    height={1080}
    fps={60}
    durationInFrames={240}
    component={Shot}
    defaultProps={{ look: "pencil", gravity: 9.8, size: "16:9" } as Props}
    calculateMetadata={async ({ props }: { props: Props }) => {
      const [width, height] = PIXELS[isSize(props.size) ? props.size : "16:9"];
      return { width, height };
    }}
  />
));
