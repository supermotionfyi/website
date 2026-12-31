import { mount } from "nsh";
import { Composition, useVideoConfig } from "supermotion";
import { isTall, SHOTS } from "./lib/camera";
import type { Look } from "./lib/looks";
import { World } from "./world";

function Backdrop(props: { look: Look }) {
  const { width, height } = useVideoConfig();
  return <World look={props.look} frame={70} gravity={9.8} shot={SHOTS.look[isTall(width, height) ? "tall" : "wide"]} width={width} height={height} moving={false} />;
}
const still = { fps: 60, durationInFrames: 1, component: Backdrop, defaultProps: { look: "pencil" as Look } };
mount(() => (
  <>
    <Composition id="wide" width={1600} height={900} {...still} />
    <Composition id="tall" width={780} height={1688} {...still} />
  </>
));
