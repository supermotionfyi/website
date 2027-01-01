type Seconds = number;
type Pixels = number;

interface Bar {
  run: HTMLElement;
  tool: HTMLElement;
  area: HTMLElement;
  glow: HTMLCanvasElement;
  body: HTMLCanvasElement;
  glowPen: CanvasRenderingContext2D;
  bodyPen: CanvasRenderingContext2D;
  slot: number;
  seed: number;
  onPaper: number;
  width: Pixels;
  height: Pixels;
  track: Pixels;
  pageLeft: Pixels;
  pageTop: Pixels;
  bleedLeft: Pixels;
  bleedTop: Pixels;
  bleedRight: Pixels;
  bleedBottom: Pixels;
  cellX: number;
  cellY: number;
  cellWidth: number;
  cellHeight: number;
  placed: boolean;
  fresh: boolean;
  stale: boolean;
  due: boolean;
  hovered: boolean;
  focused: boolean;
  drawnAt: Seconds;
  ignitesAt: Seconds;
  touchedAt: Seconds;
  releasesAt: Seconds;
  awakeUntil: Seconds;
  chargedAt: Seconds;
  launchesAt: Seconds;
  hitsAt: Seconds;
  struckAt: Seconds;
  power: number;
  origin: Pixels;
  aimX: Pixels;
  aimY: Pixels;
  lightX: Pixels;
  lightY: Pixels;
  bend: number;
  heat: number;
  flare: number;
  flow: Pixels;
  owed: number;
  next: number;
}

const OWN_BARS = '.run > [data-own="bar"]';
const MAX_BARS = 24;
const SPARKS_PER_BAR = 96;
const FLOATS_PER_SPARK = 8;
const FLOATS_PER_BAR = SPARKS_PER_BAR * FLOATS_PER_SPARK;
const BYTES_PER_FLOAT = 4;
const MAX_DENSITY = 2;
const MAX_ATLAS = 4096;
const COMPLETION_STATUS_KHR = 0x91b1;

const REST_INTERVAL: Seconds = 0.031;
const GATHER: Seconds = 0.1;
const SWEEP: Seconds = 0.62;
const SWEEP_STAGGER: Seconds = 0.07;
const ATTENTION: Seconds = 2.5;
const AFTERGLOW: Seconds = 1.6;
const TAP_HOLD: Seconds = 0.9;
const COMBO_WINDOW: Seconds = 1.1;
const SHOCK_LIFE: Seconds = 0.5;
const WHIP: Pixels = 1400;
const LONG_AGO: Seconds = -100;

const FIELD_VERTEX = `#version 300 es
uniform vec4 cell;
out vec2 p;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);p=mix(cell.xy,cell.zw,q);gl_Position=vec4(q*2.-1.,0,1);}`;

const FIELD_FRAGMENT = `#version 300 es
precision highp float;
in vec2 p;
out vec4 ink;
uniform vec4 cell,bar,power,light,pulse;
uniform vec2 wave;
const vec3 DEEP=vec3(.357,.169,.816),VIOLET=vec3(.545,.361,.965),HOT=vec3(.871,.8,1.);
float hash(float n){return fract(sin(n*91.345+bar.w*7.13)*47453.55);}
float hash2(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7))+bar.w)*43758.55);}
float noise(vec2 q){vec2 i=floor(q),f=q-i;f*=f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+1.),f.x),f.y);}
float lift(float e,float i){return 1.-(1.-e)*(1.-clamp(i,0.,1.));}
float streaks(vec2 q,float rows,float pace,float span){
  float y=q.y*rows,row=floor(y),s=hash(row+rows),x=fract((q.x-power.x*pace*(.7+.9*s))/(span*(.7+s))+s*9.7),v=abs(fract(y)*2.-1.);
  return pow(x,7.)*smoothstep(1.,.97,x)*(1.-v*v)*step(.25,hash(row*3.1+rows));
}
void main(){
  float W=bar.x,H=bar.y,ahead=W-p.x,heat=power.y,flare=power.z,paper=wave.y;
  vec2 mid=vec2(p.x-W*.5,p.y-H*.5),corner=abs(mid)-vec2(W,H)*.5;
  float radius=p.x>W*.5?min(4.,H*.5):0.;
  float edge=length(max(corner+radius,0.))+min(max(corner.x,corner.y)+radius,0.)-radius;
  float shock=length(vec2(p.x-W,p.y-H*.5))-pulse.w;
  float near=exp(-pow((p.x-light.x)/(16.+H*.9),2.))*light.z;
  vec3 c;
  if(edge<-.2){
    vec2 q=p;
    float ring=exp(-shock*shock/50.)*wave.x;
    q.x+=ring*12.;
    q.y+=(q.y-light.y)*near*1.2;
    q.y+=(q.y-H*.5)*1.3*exp(-ahead/(H*.8+6.));
    float v=q.y/H,u=p.x/W,reach=min(14.+H*1.2,W*.55),tip=exp(-ahead*2.2/reach),drive=.3+.7*u*u;
    float rim=abs(p.y/H*2.-1.);
    float slow=noise(vec2((q.x-power.x)/(70.+H*2.2),v*2.2+bar.w*9.));
    float fine=noise(vec2((q.x-power.x*1.6)/(110.+H*2.4),v*3.4+slow*1.3));
    float silk=pow(1.-abs(2.*fine-1.),14.)+.5*pow(1.-abs(2.*slow-1.),22.);
    float period=W*.8+240.,bow=rim*rim*H*.55,surge=fract((q.x+bow-power.x*1.9)/period+bar.w);
    surge=pow(surge,period/110.)*smoothstep(1.,1.-14./period,surge);
    float e=.06+.27*smoothstep(0.,.9,u)+(slow*.6+fine*.4-.5)*.34;
    float rows=max(3.,floor(H/3.2)),span=min(280.,W*1.3+50.);
    float line=streaks(vec2(q.x,v),rows,2.8,span)+.7*streaks(vec2(q.x,v+.37),floor(rows*.5)+1.,4.3,span*1.6);
    e=lift(e,(silk*.42+line*.85)*drive*(.85+.6*heat));
    e=lift(e,surge*(.38+.2*heat));
    e-=.16*rim*rim*rim;
    e=lift(e,near*(.1+.5*exp(-pow((p.y-light.y)/(H*.22+3.),2.))));
    e=lift(e,light.w*1.1*exp(-length((p-light.xy)*vec2(.6,1.))/(4.+(1.-light.w)*H*.8)));
    float behind=pulse.x-p.x-bow,comet=(70.+H*2.)*(1.-.75*rim*rim)+30.*line;
    e=lift(e,min(pulse.y,1.)*(behind>0.?exp(-behind/comet):exp(-behind*behind/12.)));
    e=lift(e,tip*(.6+.3*flare));
    e=lift(e,exp(-(ahead+rim*rim*reach*.12)/(reach*.17))*(.95+.4*heat)+tip*tip*flare*.9);
    e=lift(e,ring*.65);
    float sweep=pulse.z-p.x-bow;
    e=lift(e,(.55*exp(-sweep/90.)+.8*exp(-sweep/12.))*step(0.,sweep));
    c=e<.42?mix(DEEP*(1.+min(e,0.)*1.6),VIOLET,max(e,0.)/.42):e<.8?mix(VIOLET,HOT,(e-.42)/.38):mix(HOT,vec3(1),(e-.8)/.2);
    c=mix(mix(c,VIOLET,smoothstep(min(7.,reach*.5),2.,ahead)*paper*.8),DEEP,smoothstep(2.6,1.4,ahead)*paper);
    ink=vec4(clamp(c,0.,1.),1)*smoothstep(0.,1.5,sweep);
    return;
  }
  float off=max(corner.y,0.),out_=p.x-W,away=max(edge,0.),spot=length(vec2(max(out_,0.)+max(-out_,0.)*.45+max(-p.x,0.),off));
  float u=clamp(p.x/W,0.,1.),lit=smoothstep(0.,20.,pulse.z-min(p.x,W)+8.);
  float glow=.42*exp(-spot/(5.+H*.2))+heat*.3*exp(-away/(4.+H*.2))*(.3+.7*u*u);
  glow+=heat*.34*exp(-spot/(12.+H*.5));
  glow+=flare*.75*exp(-spot/(10.+H*.5));
  glow+=near*.4*exp(-away/(4.+H*.16));
  glow+=pulse.y*.7*exp(-away/(4.+H*.14))*exp(-pow((p.x-pulse.x)/(16.+H*.5),2.));
  float lane=step(out_,bar.z-W)*step(0.,out_)*step(corner.y,0.);
  glow+=lane*exp(-out_/(16.+H*1.3))*(.16+.3*heat+.5*flare);
  float blade=exp(-abs(out_+.5)/.8)*exp(-off/(3.+H*.16))*(flare*1.7+.12*heat)*step(0.,corner.y);
  float front=shock+out_*.1,ahead_=smoothstep(-.1,.9,out_/(length(vec2(out_,p.y-H*.5))+1.));
  float ring=wave.x*ahead_*(front>0.?exp(-front*front/1.8):exp(front/(4.+pulse.w*.14))*.8);
  float up=p.y>H?(cell.w-p.y)/(cell.w-H):p.y<0.?(p.y-cell.y)/-cell.y:1.;
  float keep=smoothstep(0.,.8,up)*smoothstep(0.,1.,min((p.x-cell.x)/-cell.x,(cell.z-p.x)/max(1.,min(56.,cell.z-W))))*lit;
  float limit=mix(.95,.38,smoothstep(0.,5.,off));
  glow=limit*(1.-exp(-glow/limit))*keep;
  float hard=(blade+ring*.8)*keep*mix(1.,.5,smoothstep(2.,8.,off));
  float a=clamp(mix(glow*.6+hard*.7,glow*.6+hard*.85,paper),0.,1.);
  c=mix(VIOLET*glow+mix(HOT,vec3(1),.4)*hard,mix(VIOLET,DEEP,hard*.3)*a,paper);
  ink=vec4(c,a)+(hash2(gl_FragCoord.xy)-.5)/170.*step(.002,a);
}`;

const SPARK_VERTEX = `#version 300 es
layout(location=0) in vec4 launch;
layout(location=1) in vec4 life;
uniform vec4 cell;
uniform vec2 clock;
out vec2 q,place;
out vec3 state;
void main(){
  float t=clock.x-life.x,u=t/life.y;
  vec2 corner=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  float k=2.9,drag=exp(-k*t),reach=(1.-drag)/k;
  vec2 pull=vec2(0,-life.w),at=launch.xy+launch.zw*reach+pull*(t-reach)/k,speed=launch.zw*drag+pull*reach;
  float fast=length(speed),size=life.z*(1.-.5*u),tail=min(clamp(fast*.06,size*3.,40.),max(size,length(at-launch.xy)));
  vec2 along=speed/max(fast,.001),side=vec2(-along.y,along.x);
  float halo=size*2.6;
  vec2 pos=at+along*mix(-tail-halo,halo,corner.x*.5+.5)+side*corner.y*halo;
  q=vec2(mix(-tail-halo,halo,corner.x*.5+.5),corner.y*halo);
  place=pos;
  state=vec3(u,tail,size);
  gl_Position=u<0.||u>1.?vec4(2,2,2,1):vec4((pos-cell.xy)/(cell.zw-cell.xy)*2.-1.,0,1);
  vec2 inset=min(at-cell.xy,cell.zw-at);
  state.x=u+(1.-u)*(1.-smoothstep(0.,22.,min(inset.x,inset.y)));
}`;

const SPARK_FRAGMENT = `#version 300 es
precision highp float;
in vec2 q,place;
in vec3 state;
out vec4 ink;
uniform vec2 clock,box;
const vec3 DEEP=vec3(.357,.169,.816),VIOLET=vec3(.545,.361,.965),HOT=vec3(.851,.788,1.);
void main(){
  float u=state.x,back=clamp(-q.x/state.y,0.,1.),d=length(vec2(q.x>0.?q.x:min(q.x+state.y,0.),q.y));
  float wide=state.z*(.82-.1*clock.y)*(1.-.9*back);
  float core=smoothstep(wide+.35,wide-.35,d)*(1.-back*back),halo=exp(-d*d/(state.z*state.z*2.))*(1.-back)*.4,fade=1.-u*u*u;
  vec3 c=mix(mix(vec3(1),HOT,smoothstep(0.,.3,u)),mix(VIOLET,DEEP,smoothstep(.75,1.,u)),smoothstep(.3,.8,u));
  c=mix(c,mix(vec3(.45,.2,.93),VIOLET,smoothstep(0.,.3,u)),clock.y);
  float a=(core+halo*(1.-.4*clock.y))*fade*(place.x<box.x&&place.y>0.&&place.y<box.y?0.:1.);
  ink=vec4(mix(mix(VIOLET,c,core)*a,c*a,clock.y),a*mix(.75,1.,clock.y));
}`;

const ease = (from: number, to: number, elapsed: Seconds, time: Seconds) => to + (from - to) * Math.exp(-elapsed / time);
const even = (value: number) => Math.round(value / 2) * 2;
const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

export function sparkbars(root: ParentNode = document) {
  const tools = root.querySelectorAll<HTMLElement>(OWN_BARS);
  if (!tools.length) return;

  const atlas = document.createElement("canvas");
  const gl = atlas.getContext("webgl2", { antialias: false, depth: false, stencil: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  if (!gl) return;

  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const scheme = matchMedia("(prefers-color-scheme: light)");
  const bars = new Map<Element, Bar>();
  const live: Bar[] = [];
  const free = Array.from({ length: MAX_BARS }, (_, slot) => slot);
  const pool = new Float32Array(MAX_BARS * FLOATS_PER_BAR);
  const began = performance.now();
  const dropper = document.createElement("canvas").getContext("2d", { willReadFrequently: true });

  let field: WebGLProgram, sparks: WebGLProgram;
  let at: Record<"cell" | "bar" | "power" | "light" | "pulse" | "wave" | "sparkCell" | "clock" | "box", WebGLUniformLocation | null>;
  let parallel: KHR_parallel_shader_compile | null;
  let ready = false;
  let looping = 0;
  let density = 1;
  let unpacked = false;
  let nextIgnition: Seconds = 0;
  let lastEntry: Seconds = LONG_AGO;
  let combo = 0;

  const clock = (): Seconds => (performance.now() - began) / 1000;

  const program = (vertex: string, fragment: string) => {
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
  };

  const build = () => {
    ready = false;
    // why: a restored context rejects COMPLETION_STATUS_KHR until the extension is asked for again.
    parallel = gl.getExtension("KHR_parallel_shader_compile");
    field = program(FIELD_VERTEX, FIELD_FRAGMENT);
    sparks = program(SPARK_VERTEX, SPARK_FRAGMENT);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, pool, gl.DYNAMIC_DRAW);
    for (const location of [0, 1]) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribDivisor(location, 1);
    }
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };

  const linked = () => {
    if (parallel && !(gl.getProgramParameter(field, COMPLETION_STATUS_KHR) && gl.getProgramParameter(sparks, COMPLETION_STATUS_KHR))) return false;
    for (const made of [field, sparks]) if (!gl.getProgramParameter(made, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error("sparkbar: " + gl.getProgramInfoLog(made));
    const find = (name: string) => gl.getUniformLocation(field, name);
    at = { cell: find("cell"), bar: find("bar"), power: find("power"), light: find("light"), pulse: find("pulse"), wave: find("wave"), sparkCell: gl.getUniformLocation(sparks, "cell"), clock: gl.getUniformLocation(sparks, "clock"), box: gl.getUniformLocation(sparks, "box") };
    nextIgnition = 0;
    for (const bar of live) if (bar.ignitesAt < Infinity) ignite(bar);
    return (ready = true);
  };

  const locate = (bar: Bar) => {
    const box = bar.run.getBoundingClientRect();
    bar.pageLeft = box.left;
    bar.pageTop = box.top;
    return box;
  };

  const measure = (bar: Bar) => {
    const box = locate(bar), { width } = bar.tool.getBoundingClientRect(), { height } = box;
    density = Math.min(MAX_DENSITY, devicePixelRatio);
    bar.width = width;
    bar.height = height;
    bar.track = box.width;
    bar.bleedLeft = even(14 + height * 0.4);
    bar.bleedTop = even(18 + height * 0.6);
    bar.bleedBottom = even(36 + height * 0.9);
    bar.bleedRight = clamp(document.documentElement.clientWidth - box.left - width, 0, even(66 + height * 1.5));
    bar.onPaper = inkIsDark(bar.run) ? 1 : 0;
    bar.stale = unpacked = true;
  };

  const inkIsDark = (element: HTMLElement) => {
    if (!dropper) return false;
    dropper.fillStyle = getComputedStyle(element).color;
    dropper.fillRect(0, 0, 1, 1);
    const [red = 0, green = 0, blue = 0] = dropper.getImageData(0, 0, 1, 1).data;
    return red + green + blue < 384;
  };

  const pack = () => {
    unpacked = false;
    let x = 0, y = 0, shelf = 0, wide = 0;
    for (const bar of live) {
      const scale = Math.min(density, MAX_ATLAS / (bar.bleedLeft + bar.width + bar.bleedRight));
      const width = Math.floor((bar.bleedLeft + bar.width + bar.bleedRight) * scale), height = Math.ceil((bar.bleedTop + bar.height + bar.bleedBottom) * scale);
      if (x + width > MAX_ATLAS) {
        x = 0;
        y += shelf;
        shelf = 0;
      }
      bar.placed = y + height <= MAX_ATLAS;
      if (!bar.placed) continue;
      bar.cellX = x;
      bar.cellY = y;
      x += width;
      shelf = Math.max(shelf, height);
      wide = Math.max(wide, x);
      if (bar.cellWidth === width && bar.cellHeight === height && bar.glow.width === width) continue;
      bar.cellWidth = bar.glow.width = width;
      bar.cellHeight = bar.glow.height = height;
      bar.body.width = Math.max(1, Math.round(bar.width * scale));
      bar.body.height = Math.max(1, Math.round(bar.height * scale));
      bar.glow.style.cssText = "left:" + -bar.bleedLeft + "px;top:" + -bar.bleedTop + "px;width:" + width / scale + "px;height:" + height / scale + "px";
      bar.glowPen.globalCompositeOperation = bar.bodyPen.globalCompositeOperation = "copy";
      bar.stale = true;
    }
    if (wide > atlas.width) atlas.width = wide;
    if (y + shelf > atlas.height) atlas.height = y + shelf;
  };

  const throwSpark = (bar: Bar, born: Seconds, speed: number, spread: number, life: Seconds) => {
    const i = bar.slot * FLOATS_PER_BAR + bar.next * FLOATS_PER_SPARK;
    const angle = (Math.random() + Math.random() - 1) * spread + 0.16, pace = speed * (0.3 + 1.1 * Math.random() ** 1.5);
    bar.next = (bar.next + 1) % SPARKS_PER_BAR;
    pool[i] = bar.width - 1;
    pool[i + 1] = bar.height * (0.12 + 0.76 * Math.random());
    pool[i + 2] = Math.cos(angle) * pace;
    pool[i + 3] = Math.sin(angle) * pace;
    pool[i + 4] = born;
    pool[i + 5] = life * (0.55 + 0.65 * Math.random());
    pool[i + 6] = (0.75 + Math.min(0.5, bar.height / 90)) * (0.65 + 1.1 * Math.random() ** 3);
    pool[i + 7] = 430;
    bar.fresh = true;
  };

  const charge = (bar: Bar, now: Seconds, power: number) => {
    bar.power = power;
    bar.origin = bar.aimX;
    bar.chargedAt = now;
    bar.launchesAt = now + GATHER;
    bar.hitsAt = bar.launchesAt + clamp((bar.width - bar.origin) / 3000, 0.05, 0.24);
    bar.awakeUntil = Math.max(bar.awakeUntil, bar.hitsAt + AFTERGLOW);
  };

  const strike = (bar: Bar, now: Seconds) => {
    bar.hitsAt = Infinity;
    bar.struckAt = now;
    bar.flare = bar.power;
    const count = Math.round((20 + Math.min(36, bar.height * 0.8)) * bar.power);
    for (let i = 0; i < count; i++) throwSpark(bar, now + Math.random() * 0.05, (210 + bar.height * 5) * bar.power, 1.25, 0.95);
  };

  const step = (bar: Bar, now: Seconds) => {
    const elapsed = clamp(now - bar.drawnAt, 0, 0.05), active = bar.hovered || bar.focused || now < bar.releasesAt;
    const aim = active ? (now - bar.touchedAt < ATTENTION ? 1 : 0.5) : 0;
    bar.drawnAt = now;
    bar.heat = ease(bar.heat, aim, elapsed, aim > bar.heat ? 0.09 : 0.42);
    bar.bend = ease(bar.bend, active ? 1 : 0, elapsed, active ? 0.07 : 0.3);
    bar.lightX = ease(bar.lightX, bar.aimX, elapsed, 0.06);
    bar.lightY = ease(bar.lightY, bar.aimY, elapsed, 0.06);
    bar.flare = ease(bar.flare, 0, elapsed, 0.2);
    bar.flow += elapsed * (70 + 250 * bar.heat + 260 * bar.flare);
    if (now >= bar.hitsAt) strike(bar, now);
    if (now < bar.ignitesAt + SWEEP) return;
    bar.owed += elapsed * (3.5 + 26 * bar.heat);
    for (; bar.owed >= 1; bar.owed--) throwSpark(bar, now, 110 + bar.height * 2 + bar.heat * (70 + bar.height * 2), 0.5 + 0.4 * bar.heat, 0.6);
  };

  const pose = (bar: Bar, now: Seconds) => {
    if (bar.ignitesAt !== LONG_AGO) for (const canvas of [bar.glow, bar.body]) canvas.animate({ opacity: [0, 1] }, 400);
    bar.ignitesAt = bar.struckAt = bar.launchesAt = LONG_AGO;
    bar.hitsAt = Infinity;
    bar.bend = bar.flare = 0;
    bar.flow = bar.seed * 900;
    bar.heat = 0.35;
    for (let i = 0; i < 16; i++) throwSpark(bar, now - Math.random() * 0.3, 130 + bar.height * 5, 0.55, 1);
  };

  const paint = (bar: Bar, now: Seconds) => {
    const { width, height, slot } = bar, right = width + bar.bleedRight, top = height + bar.bleedTop;
    const gathering = now >= bar.chargedAt && now < bar.launchesAt ? (now - bar.chargedAt) / GATHER : 0;
    const racing = now >= bar.launchesAt && bar.hitsAt < Infinity ? Math.min(1, (now - bar.launchesAt) / (bar.hitsAt - bar.launchesAt)) : 0;
    const shock = (now - bar.struckAt) / SHOCK_LIFE, swept = (now - bar.ignitesAt) / SWEEP;
    gl.viewport(bar.cellX, atlas.height - bar.cellY - bar.cellHeight, bar.cellWidth, bar.cellHeight);
    const offset = slot * FLOATS_PER_BAR, stride = FLOATS_PER_SPARK * BYTES_PER_FLOAT;
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, stride, offset * BYTES_PER_FLOAT);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, (offset + 4) * BYTES_PER_FLOAT);
    gl.useProgram(field);
    gl.disable(gl.BLEND);
    gl.uniform4f(at.cell, -bar.bleedLeft, -bar.bleedBottom, right, top);
    gl.uniform4f(at.bar, width, height, bar.track, bar.seed);
    gl.uniform4f(at.power, bar.flow, bar.heat, bar.flare, now);
    gl.uniform4f(at.light, bar.lightX, bar.lightY, bar.bend, gathering);
    gl.uniform4f(at.pulse, bar.origin + (width - bar.origin) * racing * racing, racing > 0 ? bar.power : 0, swept < 1 ? (width + 60) * swept * swept * (3 - 2 * swept) : 1e5, (height * 0.5 + bar.bleedTop) * (1 - (1 - Math.min(1, shock)) ** 3));
    gl.uniform2f(at.wave, shock < 1 ? (1 - shock) ** 1.4 * bar.power : 0, bar.onPaper);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    if (bar.fresh) gl.bufferSubData(gl.ARRAY_BUFFER, offset * BYTES_PER_FLOAT, pool, offset, FLOATS_PER_BAR);
    bar.fresh = false;
    gl.useProgram(sparks);
    gl.enable(gl.BLEND);
    gl.uniform4f(at.sparkCell, -bar.bleedLeft, -bar.bleedBottom, right, top);
    gl.uniform2f(at.clock, now, bar.onPaper);
    gl.uniform2f(at.box, width, height);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, SPARKS_PER_BAR);
  };

  const show = (bar: Bar) => {
    const scale = bar.cellWidth / (bar.bleedLeft + bar.width + bar.bleedRight);
    bar.glowPen.drawImage(atlas, bar.cellX, bar.cellY, bar.cellWidth, bar.cellHeight, 0, 0, bar.cellWidth, bar.cellHeight);
    bar.bodyPen.drawImage(atlas, bar.cellX + Math.round(bar.bleedLeft * scale), bar.cellY + Math.round(bar.bleedTop * scale), bar.body.width, bar.body.height, 0, 0, bar.body.width, bar.body.height);
  };

  const isDue = (bar: Bar, now: Seconds) => {
    if (!bar.placed || bar.ignitesAt === Infinity) return false;
    if (still.matches) return bar.stale;
    return now >= bar.ignitesAt && (bar.stale || now < bar.awakeUntil || now - bar.drawnAt > REST_INTERVAL);
  };

  const frame = (stamp: number) => {
    looping = 0;
    if (gl.isContextLost() || document.hidden || !live.length) return;
    if (!ready && !linked()) return wake();
    const now = Math.max(0, (stamp - began) / 1000);
    if (unpacked) pack();
    for (const bar of live) {
      bar.due = isDue(bar, now);
      if (!bar.due) continue;
      if (still.matches) pose(bar, now);
      else step(bar, now);
      paint(bar, now);
    }
    for (const bar of live) {
      if (!bar.due) continue;
      show(bar);
      bar.stale = false;
    }
    if (!still.matches) wake();
  };

  const wake = () => {
    looping ||= requestAnimationFrame(frame);
  };

  const enter = (bar: Bar) => {
    const slot = free.pop();
    if (slot === undefined) return;
    bar.slot = slot;
    pool.fill(0, slot * FLOATS_PER_BAR, (slot + 1) * FLOATS_PER_BAR);
    bar.fresh = true;
    bar.drawnAt = clock() - (slot % 2) * REST_INTERVAL * 0.5;
    live.push(bar);
    measure(bar);
  };

  const leave = (bar: Bar) => {
    const index = live.indexOf(bar);
    if (index < 0) return;
    live.splice(index, 1);
    free.push(bar.slot);
    bar.glow.width = bar.body.width = 0;
    unpacked = true;
  };

  const ignite = (bar: Bar) => {
    const now = clock();
    bar.ignitesAt = Math.max(now, nextIgnition);
    nextIgnition = bar.ignitesAt + SWEEP_STAGGER;
    bar.hitsAt = bar.ignitesAt + SWEEP * 0.86;
    bar.awakeUntil = bar.hitsAt + AFTERGLOW;
    bar.power = 0.55;
  };

  const sight = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      const bar = bars.get(target);
      if (!bar) continue;
      if (!isIntersecting) leave(bar);
      else if (!live.includes(bar)) enter(bar);
      if (intersectionRatio > 0.85 && bar.ignitesAt === Infinity) ignite(bar);
    }
    wake();
  }, { threshold: [0, 0.9] });

  const resize = new ResizeObserver((entries) => {
    for (const { target } of entries) {
      const bar = bars.get(target);
      if (bar && live.includes(bar)) measure(bar);
    }
    wake();
  });

  const point = (bar: Bar, event: PointerEvent) => {
    bar.aimX = clamp(event.clientX - bar.pageLeft, 0, bar.width);
    bar.aimY = clamp(bar.height - (event.clientY - bar.pageTop), 0, bar.height);
  };

  const touch = (bar: Bar, now: Seconds) => {
    bar.touchedAt = now;
    bar.awakeUntil = Math.max(bar.awakeUntil, now + ATTENTION);
  };

  const greet = (bar: Bar, now: Seconds) => {
    if (!live.includes(bar)) return;
    combo = now - lastEntry < COMBO_WINDOW ? Math.min(combo + 1, 4) : 0;
    lastEntry = now;
    bar.lightX = bar.aimX;
    bar.lightY = bar.aimY;
    touch(bar, now);
    charge(bar, now, 1 + combo * 0.14);
  };

  const release = (bar: Bar, now: Seconds) => {
    bar.awakeUntil = Math.max(bar.awakeUntil, now + AFTERGLOW);
  };

  const listen = (bar: Bar) => {
    const { area } = bar;
    area.addEventListener("pointerenter", (event) => {
      locate(bar);
      point(bar, event);
      bar.hovered = true;
      greet(bar, clock());
    });
    area.addEventListener("pointermove", (event) => {
      const now = clock(), from = bar.aimX, since = Math.max(0.004, now - bar.touchedAt);
      point(bar, event);
      touch(bar, now);
      if ((bar.aimX - from) / since > WHIP && now > bar.struckAt + 0.28 && bar.hitsAt === Infinity) charge(bar, now, 0.8);
    });
    area.addEventListener("pointerdown", (event) => {
      point(bar, event);
      touch(bar, clock());
      charge(bar, clock(), 1.35);
    });
    area.addEventListener("pointerleave", (event) => {
      const now = clock();
      bar.hovered = false;
      if (event.pointerType !== "mouse") bar.releasesAt = now + TAP_HOLD;
      release(bar, now + (event.pointerType === "mouse" ? 0 : TAP_HOLD));
    });
    area.addEventListener("focusin", (event) => {
      if (!(event.target instanceof Element && event.target.matches(":focus-visible"))) return;
      bar.aimX = bar.width * 0.12;
      bar.aimY = bar.height / 2;
      bar.focused = true;
      greet(bar, clock());
    });
    area.addEventListener("focusout", () => {
      bar.focused = false;
      release(bar, clock());
    });
  };

  const canvas = (name: string, parent: HTMLElement) => {
    const made = document.createElement("canvas"), pen = made.getContext("2d");
    made.className = name;
    made.width = 0;
    made.ariaHidden = "true";
    parent.append(made);
    return { made, pen };
  };

  const restage = () => {
    for (const bar of live) measure(bar);
    wake();
  };

  build();
  tools.forEach((tool, index) => {
    const run = tool.parentElement;
    if (!run) return;
    const glow = canvas("spark-glow", run), body = canvas("spark-body", tool);
    if (!glow.pen || !body.pen) return;
    const bar: Bar = {
      run, tool, area: run.closest<HTMLElement>(".race") ?? run.closest<HTMLElement>(".lane") ?? run,
      glow: glow.made, body: body.made, glowPen: glow.pen, bodyPen: body.pen,
      slot: 0, seed: (index * 0.618) % 1, onPaper: 0, width: 0, height: 0, track: 0, pageLeft: 0, pageTop: 0,
      bleedLeft: 0, bleedTop: 0, bleedRight: 0, bleedBottom: 0, cellX: 0, cellY: 0, cellWidth: 0, cellHeight: 0,
      placed: false, fresh: false, stale: false, due: false, hovered: false, focused: false,
      drawnAt: 0, ignitesAt: Infinity, touchedAt: LONG_AGO, releasesAt: LONG_AGO, awakeUntil: LONG_AGO,
      chargedAt: LONG_AGO, launchesAt: LONG_AGO, hitsAt: Infinity, struckAt: LONG_AGO, power: 1,
      origin: 0, aimX: 0, aimY: 0, lightX: 0, lightY: 0, bend: 0, heat: 0, flare: 0, flow: index * 377, owed: (index * 0.37) % 1, next: 0,
    };
    bars.set(run, bar);
    bars.set(tool, bar);
    listen(bar);
    sight.observe(tool);
    resize.observe(run);
    resize.observe(tool);
  });

  document.addEventListener("visibilitychange", wake);
  new MutationObserver(restage).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["data-look"] });
  scheme.addEventListener("change", restage);
  still.addEventListener("change", restage);
  atlas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    for (const bar of live) bar.glow.width = bar.body.width = 0;
  });
  atlas.addEventListener("webglcontextrestored", () => {
    build();
    for (const bar of live) {
      if (bar.ignitesAt < Infinity) ignite(bar);
      bar.fresh = unpacked = true;
    }
    wake();
  });
}
