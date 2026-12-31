import { GHOST, REPEATS, plateLook, type Medium } from "#runner/lib/looks.ts";
import type { Pen } from "#runner/lib/ink.ts";
import type { P } from "#runner/lib/rig.ts";
import { glsl, UNIFORMS, VERTEX } from "#runner/lib/shader.ts";
import { plates } from "./plates.ts";

const INK_VERTEX = `#version 300 es
in vec2 at; in vec3 code; uniform vec2 res; out vec3 tint;
void main(){ tint=code; gl_Position=vec4(at.x/res.x*2.0-1.0,1.0-at.y/res.y*2.0,0.0,1.0); }`;
const INK_FRAGMENT = `#version 300 es
precision highp float; in vec3 tint; out vec4 colour; void main(){ colour=vec4(tint,1.0); }`;
const FLOATS = 5;

type Program = { program: WebGLProgram; at: Map<string, WebGLUniformLocation | null> };
type World = Program & { maps: WebGLTexture[] };
export type Uniforms = Partial<Record<(typeof UNIFORMS)[number][1], number | readonly number[]>>;

export class Batch implements Pen {
  data = new Float32Array(FLOATS * 60000);
  size = 0;
  private vertex(p: P, r: number, g: number, b: number) {
    const i = this.size, { data } = this;
    if (i + FLOATS > data.length) return;
    data[i] = p[0];
    data[i + 1] = p[1];
    data[i + 2] = r;
    data[i + 3] = g;
    data[i + 4] = b;
    this.size = i + FLOATS;
  }
  fill = (points: P[], paint: { tone: number; group: number; ink: number }) => {
    const [first, ...rest] = points;
    if (!first) return;
    if (points.length > 5) {
      this.ears(points, paint);
      return;
    }
    for (let i = 0; i + 1 < rest.length; i++) this.triangle(first, rest[i] ?? first, rest[i + 1] ?? first, paint);
  };
  private triangle(a: P, b: P, c: P, paint: { tone: number; group: number; ink: number }) {
    const g = paint.group / 255;
    this.vertex(a, paint.tone, g, paint.ink);
    this.vertex(b, paint.tone, g, paint.ink);
    this.vertex(c, paint.tone, g, paint.ink);
  }
  private ears(points: P[], paint: { tone: number; group: number; ink: number }) {
    const ring = [...points];
    const cross = (a: P, b: P, c: P) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const area = ring.reduce((sum, p, i) => { const q = ring[(i + 1) % ring.length] ?? p; return sum + p[0] * q[1] - q[0] * p[1]; }, 0);
    const sign = area < 0 ? -1 : 1;
    for (let guard = 0; ring.length > 3 && guard < 200; guard++) {
      const i = guard % ring.length, n = ring.length;
      const a = ring[(i + n - 1) % n], b = ring[i], c = ring[(i + 1) % n];
      if (!a || !b || !c || cross(a, b, c) * sign <= 0) continue;
      const blocked = ring.some((p) => p !== a && p !== b && p !== c && cross(a, b, p) * sign > 0 && cross(b, c, p) * sign > 0 && cross(c, a, p) * sign > 0);
      if (blocked) continue;
      this.triangle(a, b, c, paint);
      ring.splice(i, 1);
    }
    const [a, b, c] = ring;
    if (a && b && c) this.triangle(a, b, c, paint);
  }
  stroke = (points: P[], width: number, paint: { tone: number; group: number; ink: number }, closed = true) => {
    const n = points.length, r = width / 2, last = closed ? n : n - 1;
    for (let i = 0; i < last; i++) {
      const a = points[i], b = points[(i + 1) % n];
      if (!a || !b) continue;
      const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = (dx / l) * r, uy = (dy / l) * r;
      const p: P = [a[0] - uy, a[1] + ux], q: P = [a[0] + uy, a[1] - ux], s: P = [b[0] + uy, b[1] - ux], t: P = [b[0] - uy, b[1] + ux];
      this.triangle(p, q, s, paint);
      this.triangle(p, s, t, paint);
      if (width < 2.5) continue;
      const e: P = [b[0] + ux, b[1] + uy], f: P = [a[0] - ux, a[1] - uy];
      this.triangle(s, e, t, paint);
      this.triangle(p, f, q, paint);
    }
  };
}

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string, names: readonly string[]): Program {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind);
    if (!shader) throw new Error("no shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "at");
  gl.bindAttribLocation(program, 1, "code");
  gl.linkProgram(program);
  return { program, at: new Map(names.map((name) => [name, null])) };
}

const ready = (gl: WebGL2RenderingContext, program: WebGLProgram) =>
  new Promise<void>((resolve, reject) => {
    const parallel = gl.getExtension("KHR_parallel_shader_compile") as { COMPLETION_STATUS_KHR: number } | null;
    const poll = () => {
      if (gl.isContextLost()) reject(new Error("context lost"));
      else if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) setTimeout(poll, 12);
      else if (gl.getProgramParameter(program, gl.LINK_STATUS)) resolve();
      else reject(new Error((gl.getAttachedShaders(program) ?? []).map((shader) => gl.getShaderInfoLog(shader)).join("\n") || "link failed"));
    };
    poll();
  });

async function picture(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

export class Painter {
  readonly batch = new Batch();
  private readonly gl: WebGL2RenderingContext;
  private readonly ink: Program;
  private readonly worlds = new Map<Medium, Promise<World>>();
  private readonly loaded = new Map<Medium, World>();
  private readonly quad: WebGLVertexArrayObject;
  private readonly shapes: WebGLVertexArrayObject;
  private readonly buffer: WebGLBuffer;
  private readonly code: WebGLTexture;
  private readonly target: WebGLFramebuffer;
  private codeSize: [number, number] = [0, 0];

  constructor(private readonly canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no webgl2");
    this.gl = gl;
    this.ink = compile(gl, INK_VERTEX, INK_FRAGMENT, ["res"]);
    this.ink.at.set("res", gl.getUniformLocation(this.ink.program, "res"));
    this.quad = gl.createVertexArray();
    gl.bindVertexArray(this.quad);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.shapes = gl.createVertexArray();
    gl.bindVertexArray(this.shapes);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.batch.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, FLOATS * 4, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, FLOATS * 4, 8);
    this.code = gl.createTexture();
    this.target = gl.createFramebuffer();
  }

  has(look: Medium) {
    return this.loaded.has(look);
  }

  load(look: Medium): Promise<World> {
    const kept = this.worlds.get(look);
    if (kept) return kept;
    const made = this.make(look);
    this.worlds.set(look, made);
    made.then((world) => this.loaded.set(look, world), () => this.worlds.delete(look));
    return made;
  }

  private async make(look: Medium): Promise<World> {
    const { gl } = this, names = [...UNIFORMS.map(([, name]) => name), "px", "skyMap", "nearMap", "tileMap", "codeMap"];
    const built = compile(gl, VERTEX, glsl(look), names);
    const source = plates[plateLook(look)];
    const [sky, near, tile] = await Promise.all([picture(source.sky), picture(source.near), picture(source.floor), ready(gl, built.program)]);
    for (const name of names) built.at.set(name, gl.getUniformLocation(built.program, name));
    const nearWrap = REPEATS.includes(look) ? gl.REPEAT : gl.MIRRORED_REPEAT;
    return { ...built, maps: [this.map(sky, gl.MIRRORED_REPEAT, false), this.map(near, nearWrap, false), this.map(tile, gl.REPEAT, true)] };
  }

  private map(image: HTMLImageElement, wrap: number, mips: boolean): WebGLTexture {
    const { gl } = this, texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, mips ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    if (mips) {
      gl.generateMipmap(gl.TEXTURE_2D);
      const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
    return texture;
  }

  resize(width: number, height: number, scale: number) {
    const w = Math.max(1, Math.round(width * scale)), h = Math.max(1, Math.round(height * scale));
    if (this.canvas.width === w && this.canvas.height === h) return;
    this.canvas.width = w;
    this.canvas.height = h;
    const { gl } = this, limit = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number, k = Math.min(2, limit / Math.max(w, h));
    this.codeSize = [Math.floor(w * k), Math.floor(h * k)];
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.code);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, this.codeSize[0], this.codeSize[1], 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const)
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.code, 0);
  }

  paint(look: Medium, uniforms: Uniforms, res: [number, number], over: boolean) {
    const world = this.loaded.get(look), { gl, batch } = this;
    if (!world) return false;
    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.target);
    gl.viewport(0, 0, ...this.codeSize);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.ink.program);
    gl.uniform2f(this.ink.at.get("res") ?? null, ...res);
    gl.bindVertexArray(this.shapes);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, batch.data, 0, batch.size);
    gl.drawArrays(gl.TRIANGLES, 0, batch.size / FLOATS);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(world.program);
    [...world.maps, this.code].forEach((map, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, map);
      gl.uniform1i(world.at.get(["skyMap", "nearMap", "tileMap", "codeMap"][i] ?? "") ?? null, i);
    });
    gl.uniform1f(world.at.get("px") ?? null, this.canvas.width / res[0]);
    const all: Uniforms = { ...uniforms, res, ghost: GHOST[look], texel: res[0] / this.canvas.width };
    for (const [type, name] of UNIFORMS) this.uniform(world.at.get(name) ?? null, type, all[name] ?? 0);
    if (over) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    gl.bindVertexArray(this.quad);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }

  private uniform(place: WebGLUniformLocation | null, type: string, value: number | readonly number[]) {
    const { gl } = this, list = typeof value === "number" ? [value, value, value, value] : value;
    if (type === "float") gl.uniform1f(place, list[0] ?? 0);
    else if (type === "vec2") gl.uniform2fv(place, list.slice(0, 2));
    else if (type === "vec3") gl.uniform3fv(place, list.slice(0, 3));
    else gl.uniform4fv(place, list.slice(0, 4));
  }
}
