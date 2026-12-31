import { View } from "nsh";
import { RuntimeShader } from "supermotion";
import { lens, virtual, type Shot } from "./lib/camera";
import { drawFigure, svgPen } from "./lib/ink";
import { GHOST, REPEATS, type Look } from "./lib/looks";
import { build, type P } from "./lib/rig";
import { at, runner, SPEED, stepFor } from "./lib/run";
import { sksl } from "./lib/shader";

type Props = { look: Look; frame: number; gravity: number; shot: Shot; width: number; height: number; cut?: number; moving?: boolean };

function draw(props: Props) {
  const { look, frame, gravity, shot, width, height } = props;
  const now = at(frame, gravity);
  const { unit, w, h } = virtual(width, height);
  const { cam, foot, fit } = lens(shot, w, h, now.dist);
  const body = runner({ phase: now.phase, hang: stepFor(gravity).hang });
  const hip: P = [foot[0], foot[1] + body.y * shot.z];
  const pen = svgPen();
  drawFigure(pen, build(body.pose, hip, shot.z), look, shot.z);
  const svg = (scale: number, mode: string) =>
    '<svg xmlns="http://www.w3.org/2000/svg" width="' + width * scale + '" height="' + height * scale + '"><g transform="scale(' + unit * scale + ')" shape-rendering="' + mode + '">' + pen.art() + "</g></svg>";
  const plate = (kind: string, tile: "mirror" | "repeat") => ({ src: "plates/" + kind + "-" + look + ".webp", tile, coords: "pixels" as const });
  const flat = { filter: "nearest" as const, coords: "pixels" as const };
  return (
    <View style={{ position: "absolute", left: 0, top: 0, width, height }}>
      <RuntimeShader
        source={sksl(look)}
        width={width}
        height={height}
        uniforms={{
          unit, res: [w, h], mid: [w / 2, h / 2], fit, cam, speed: props.moving === false ? 0 : SPEED * 0.8, hip,
          cut: [props.cut ?? 0, props.cut === undefined ? 0 : 1], roll: gravity < 0 ? Math.PI : 0, hole: [w / 2, h / 2, w, h], bow: 0, framed: 0,
          ghost: GHOST[look], sun: 0.6, lift: Math.max(0, 1 - Math.max(0, -414 - body.y) / 420), texel: 1 / unit, dusk: [0, 0, 0, 0], panel: [0, 0, 0], calm: [0, 0, 0, 0], hush: 0,
        }}
        images={{
          sky: plate("sky", "mirror"),
          near: plate("near", REPEATS.includes(look) ? "repeat" : "mirror"),
          tile: plate("floor", "repeat"),
          code: { svg: svg(2, "crispEdges"), width: width * 2, height: height * 2, ...flat },
        }}
      />
    </View>
  );
}

export const World = (props: Props) => <>{() => draw(props)}</>;
