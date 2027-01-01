import { type Bar, FLOATS_PER_BAR, FLOATS_PER_SPARK, GATHER, type Seconds, SPARKS_PER_BAR, SWEEP } from "./spark-bar.ts";
import { FIELD_FRAGMENT, FIELD_VERTEX, SPARK_FRAGMENT, SPARK_VERTEX } from "./spark-shaders.ts";

const BYTES_PER_FLOAT = 4;
const COMPLETION_STATUS_KHR = 0x91b1;
const SHOCK_LIFE: Seconds = 0.5;
const FIELD_NAMES = ["cell", "bar", "power", "light", "pulse", "wave"] as const;
const SPARK_NAMES = ["cell", "clock", "box"] as const;

type Program<Name extends string> = { made: WebGLProgram; at: Partial<Record<Name, WebGLUniformLocation | null>> };

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const made = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) continue;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return made;
}

function find<Name extends string>(gl: WebGL2RenderingContext, program: Program<Name>, names: readonly Name[]) {
  if (!gl.getProgramParameter(program.made, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("sparkbar: " + gl.getProgramInfoLog(program.made));
  for (const name of names) program.at[name] = gl.getUniformLocation(program.made, name);
}

function moment(bar: Bar, now: Seconds) {
  const gathering = now >= bar.chargedAt && now < bar.launchesAt ? (now - bar.chargedAt) / GATHER : 0;
  const racing = now >= bar.launchesAt && bar.hitsAt < Infinity ? Math.min(1, (now - bar.launchesAt) / (bar.hitsAt - bar.launchesAt)) : 0;
  return { gathering, racing, shock: (now - bar.struckAt) / SHOCK_LIFE, swept: (now - bar.ignitesAt) / SWEEP };
}

export class SparkPainter {
  ready = false;
  private parallel: KHR_parallel_shader_compile | null = null;
  private field: Program<(typeof FIELD_NAMES)[number]>;
  private sparks: Program<(typeof SPARK_NAMES)[number]>;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly pool: Float32Array,
  ) {
    [this.field, this.sparks] = this.build();
  }

  restore() {
    [this.field, this.sparks] = this.build();
  }

  link() {
    const { gl, parallel, field, sparks } = this;
    if (parallel && ![field, sparks].every(({ made }) => gl.getProgramParameter(made, COMPLETION_STATUS_KHR))) return false;
    find(gl, field, FIELD_NAMES);
    find(gl, sparks, SPARK_NAMES);
    return (this.ready = true);
  }

  paint(bar: Bar, now: Seconds) {
    const { gl } = this, offset = bar.slot * FLOATS_PER_BAR, stride = FLOATS_PER_SPARK * BYTES_PER_FLOAT;
    gl.viewport(bar.cellX, gl.canvas.height - bar.cellY - bar.cellHeight, bar.cellWidth, bar.cellHeight);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, stride, offset * BYTES_PER_FLOAT);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, (offset + 4) * BYTES_PER_FLOAT);
    this.paintField(bar, now);
    if (bar.fresh) gl.bufferSubData(gl.ARRAY_BUFFER, offset * BYTES_PER_FLOAT, this.pool, offset, FLOATS_PER_BAR);
    bar.fresh = false;
    this.paintSparks(bar, now);
  }

  private build(): [SparkPainter["field"], SparkPainter["sparks"]] {
    const { gl } = this;
    this.ready = false;
    // why: a restored context rejects COMPLETION_STATUS_KHR until the extension is asked for again.
    this.parallel = gl.getExtension("KHR_parallel_shader_compile");
    const field = { made: compile(gl, FIELD_VERTEX, FIELD_FRAGMENT), at: {} }, sparks = { made: compile(gl, SPARK_VERTEX, SPARK_FRAGMENT), at: {} };
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, this.pool, gl.DYNAMIC_DRAW);
    for (const location of [0, 1]) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribDivisor(location, 1);
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    return [field, sparks];
  }

  private paintField(bar: Bar, now: Seconds) {
    const { gl } = this, { made, at } = this.field, { width, height } = bar, { gathering, racing, shock, swept } = moment(bar, now);
    gl.useProgram(made);
    gl.disable(gl.BLEND);
    gl.uniform4f(at.cell ?? null, -bar.bleedLeft, -bar.bleedBottom, width + bar.bleedRight, height + bar.bleedTop);
    gl.uniform4f(at.bar ?? null, width, height, bar.track, bar.seed);
    gl.uniform4f(at.power ?? null, bar.flow, bar.heat, bar.flare, now);
    gl.uniform4f(at.light ?? null, bar.lightX, bar.lightY, bar.bend, gathering);
    gl.uniform4f(at.pulse ?? null, bar.origin + (width - bar.origin) * racing * racing, racing > 0 ? bar.power : 0, swept < 1 ? (width + 60) * swept * swept * (3 - 2 * swept) : 1e5, (height * 0.5 + bar.bleedTop) * (1 - (1 - Math.min(1, shock)) ** 3));
    gl.uniform2f(at.wave ?? null, shock < 1 ? (1 - shock) ** 1.4 * bar.power : 0, bar.onPaper);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  private paintSparks(bar: Bar, now: Seconds) {
    const { gl } = this, { made, at } = this.sparks;
    gl.useProgram(made);
    gl.enable(gl.BLEND);
    gl.uniform4f(at.cell ?? null, -bar.bleedLeft, -bar.bleedBottom, bar.width + bar.bleedRight, bar.height + bar.bleedTop);
    gl.uniform2f(at.clock ?? null, now, bar.onPaper);
    gl.uniform2f(at.box ?? null, bar.width, bar.height);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SPARKS_PER_BAR);
  }
}
