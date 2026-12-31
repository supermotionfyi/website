import { mount } from "nsh";
import { Composition } from "supermotion";
import { SHOTS } from "./lib/camera";
import { World } from "./world";
import type { Look } from "./lib/looks";

const Backdrop = (props: { look: Look }) => <World look={props.look} frame={70} gravity={9.8} shot={SHOTS.look.wide} width={1600} height={900} moving={false} />;
mount(() => <Composition id="backdrop" width={1600} height={900} fps={60} durationInFrames={1} component={Backdrop} defaultProps={{ look: "pencil" as Look }} />);
