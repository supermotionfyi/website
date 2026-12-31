import { shaderId, type Medium } from "./looks";

const NOISE = `float h1(vec2 p){ p=fract(p*vec2(0.1031,0.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
vec2 spin(vec2 p,float a){ return vec2(p.x*cos(a)+p.y*sin(a),-p.x*sin(a)+p.y*cos(a)); }
vec3 ramp5(float t,vec3 a,vec3 b,vec3 c,vec3 d,vec3 e){ t=clamp(t,0.0,0.999)*5.0; return t<1.0?a:t<2.0?b:t<3.0?c:t<4.0?d:e; }
float dotty(vec2 b,float gap,float r){ vec2 q=spin(b,0.4)/gap; q.y/=0.866; float row=floor(q.y+0.5); q.x+=mod(row,2.0)*0.5; vec2 c=vec2(fract(q.x+0.5)-0.5,(fract(q.y+0.5)-0.5)*0.866); return 1.0-smoothstep(r-0.06,r+0.06,length(c)); }`;
const SKIN = `vec3 inkOf(int id){ return id==0?vec3(0.957,0.945,1.0):id==1?vec3(1):id==2?vec3(0.965,0.922,0.839):id==3?vec3(0.086,0.039,0.235):id==4?vec3(0.17,0.07,0.47):id==5?vec3(1):id==6?vec3(0.07,0.043,0.118):id==7?vec3(0.04,0.024,0.094):vec3(0.79,0.7,1.0); }
float inkForce(int id){ return id==5?0.5:id==4?0.55:id==0?0.92:1.0; }
vec3 skin(int id,int mat,float t,vec2 b,float flow){
  vec3 c;
  if(id==10&&mat!=2) return mat==1?vec3(0.957,0.945,1.0):mix(vec3(0.07,0.066,0.09),vec3(0.43,0.24,0.89),0.16+0.4*t);
  if(mat==2) return id==0||id==1||id==8?vec3(0.03,0.02,0.07)+(id==1?vec3(0.05,0.2,0.62):vec3(0)):vec3(0.075,0.035,0.2);
  bool w=mat==1, y=false;
  vec3 v0=y?vec3(0.54,0.35,0.0):w?vec3(0.60,0.60,0.75):vec3(0.20,0.11,0.51), v1=y?vec3(0.79,0.54,0.04):w?vec3(0.75,0.74,0.86):vec3(0.32,0.19,0.77), v2=y?vec3(0.93,0.72,0.14):w?vec3(0.88,0.87,0.94):vec3(0.47,0.29,0.93), v3=y?vec3(1.0,0.824,0.247):w?vec3(0.96,0.95,0.98):vec3(0.60,0.42,0.99), v4=y?vec3(1.0,0.914,0.56):w?vec3(1):vec3(0.82,0.73,1.0);
  if(id==0){ vec3 on=y?v3:w?vec3(0.957,0.945,1.0):t>0.6?vec3(0.85,0.795,1.0):vec3(0.56,0.39,1.0); float g=n(b*0.42)*0.5+n(b*0.95+9.0)*0.5; float s=0.5+0.5*sin(spin(b,-0.95).y*(t>0.3?0.42:0.62)+n(b*0.05)*2.2); float cover=(w?0.45:0.42)+t*0.42+(s-0.5)*(0.42-0.12*t); return mix(vec3(0.092,0.088,0.115),on,clamp(cover*smoothstep(0.16,0.42,g+t*0.16),0.0,1.0)); }
  if(id==1) return mix(vec3(0.082,0.275,0.753),y?v3:w?vec3(1):vec3(0.663,0.545,1.0),0.2+0.62*t);
  if(id==2){ c=y?(t>0.4?v3:v1):w?(t>0.5?vec3(0.95,0.93,0.86):vec3(0.49,0.80,0.78)):ramp5(t,vec3(0.23,0.11,0.61),vec3(0.36,0.18,0.84),vec3(0.49,0.30,0.94),vec3(0.635,0.48,1.0),vec3(0.89,0.72,0.92)); float d=dotty(b,10.0,0.33); if(t>0.25&&t<0.62) c=mix(c,c*(y?vec3(0.85,0.6,0.4):vec3(0.55,0.55,0.86)),d); return c*(0.95+0.1*n(b*0.6))+0.12*step(0.985,h1(floor(b*0.45))); }
  if(id==3) return y?(t>0.6?vec3(1.0,0.95,0.62):t>0.35?v3:vec3(0.82,0.5,0.06)):w?(t>0.45?vec3(1):vec3(0.663,0.769,0.91)):t<0.4?vec3(0.29,0.137,0.72):t<0.78?vec3(0.545,0.36,0.965):vec3(0.83,0.745,1.0);
  if(id==4){ float a=flow*6.2832; vec2 q=spin(b,a); float s=n(vec2(q.x*0.034,q.y*0.27)), s2=n(vec2(q.x*0.034,(q.y+1.5)*0.27)), k=n(vec2(q.x*0.07+9.0,q.y*0.6)); float u=clamp(t*1.02+(s-0.5)*0.34+(k-0.5)*0.16,0.0,0.99)*4.0; c=u<1.0?mix(v0,v1,u):u<2.0?mix(v1,v2,u-1.0):u<3.0?mix(v2,v3,u-2.0):mix(v3,v4,u-3.0); if(!w&&!y) c=mix(c,vec3(1.0,0.85,0.63),0.22*smoothstep(0.62,0.8,s)*step(0.5,t)); return c+(s-s2)*0.42*vec3(1.0,0.95,0.82); }
  if(id==5){ c=ramp5(t,v0*1.04,mix(v0,v2,0.5),v2,v3,v4); float e=n(b*0.32)+n(b*0.75)-n(b*0.32-0.5)-n(b*0.75-0.9); return c*(1.0+e*0.16); }
  if(id==6){ if(t<0.28) return vec3(0.07,0.043,0.118); c=y?(t>0.85?vec3(1.0,0.97,0.82):v3):w?(t>0.42?vec3(1):vec3(0.81,0.89,1.0)):t>0.7?vec3(0.85,0.776,1.0):vec3(0.545,0.36,0.965); if(!w&&t<0.55) c=mix(c,y?vec3(0.88,0.54,0.0):vec3(0.29,0.12,0.75),dotty(b,11.0,0.33)); return c; }
  if(id==7) return y?(t>0.45?v3:v1):w?(t>0.5?vec3(1):vec3(0.61,0.6,0.776)):t>0.48?vec3(0.604,0.42,1.0):vec3(0.29,0.137,0.72);
  if(id==8) return y?mix(vec3(0.07,0.066,0.09),v3,0.2+0.5*t):w?vec3(0.95):mix(vec3(0.07,0.066,0.09),vec3(0.43,0.24,0.89),0.16+0.4*t);
  return mix(mix(v0,v2,clamp(t*2.0,0.0,1.0)),v4,clamp(t*2.0-1.0,0.0,1.0));
}`;
const SOFT = `float at(vec2 p){ vec4 q=FIG(p); return q.a*(1.0-step(0.7,q.g)); }
float soft(vec2 p,float r){ float s=0.0; for(int i=0;i<32;i++){ float g=float(i)*2.399, d=sqrt((float(i)+0.5)/32.0)*r; s+=at(p+vec2(cos(g),sin(g))*d); } return s/32.0; }`;
const PAINT = `vec3 back(vec2 p){
  vec2 s=vec2((p.x-mid.x)*fit+960.0+cam.x*(ID==4?0.018:0.05),(p.y-cam.z)*fit+(ID==9?866.0:900.0));
  if(ID==10) return vec3(0.055,0.054,0.075)*(0.94+0.12*n(p*0.7));
  vec3 c=SKY(vec2(s.x,max(2.0,s.y)));
  vec4 m=NEAR(vec2((p.x-mid.x)*fit+960.0+cam.x*0.12,max(2.0,s.y)));
  c=c*(1.0-m.a)+m.rgb;
  if(p.y>cam.z){
    float k=max(0.02,(p.y-cam.z)/max(1.0,cam.y)), u=(p.x-mid.x)/k, v=cam.w*1100.0/k-1100.0;
    vec2 g=vec2(u+cam.x,-v);
    vec3 f=vec3(0.0);
    for(int i=0;i<6;i++) f+=TILE((g+vec2((float(i)/5.0-0.5)*speed*(ID==3||ID==1?0.0:0.7),0.0))*0.62)/6.0;
    vec3 far=(TILE(vec2(100.0,200.0))+TILE(vec2(520.0,700.0))+TILE(vec2(830.0,330.0)))/3.0;
    if(ID==7) far=vec3(0.075,0.09,0.21);
    if(ID==8) far=vec3(0.075,0.07,0.095);
    c=mix(far,f,smoothstep(0.12,0.5,k));
    if(ID<9) c*=mix(0.9,1.0,smoothstep(0.0,90.0,p.y-cam.z));
  }
  return c;
}
float tear(float y){
  float r=clamp(y/res.y*8.0,0.0,7.999), i=floor(r), f=r-i;
  float a=i<1.0?0.0:i<2.0?-34.0:i<3.0?30.0:i<4.0?-16.0:i<5.0?52.0:i<6.0?8.0:i<7.0?-40.0:22.0;
  float b=i<1.0?-34.0:i<2.0?30.0:i<3.0?-16.0:i<4.0?52.0:i<5.0?8.0:i<6.0?-40.0:i<7.0?22.0:-12.0;
  return mix(a*1.6-(i-4.0)*26.0,b*1.6-(i-3.0)*26.0,f);
}
float b2(vec2 a){ a=floor(a); return fract(a.x/2.0+a.y*a.y*0.75); }
float b8(vec2 a){ return (b2(a*0.25)*0.25+b2(a*0.5))*0.25+b2(a); }
vec3 melt(vec3 c, vec2 raw){
  vec2 q=floor(raw/9.0), m=(q+0.5)*9.0;
  float y=(m.y-dusk.x)/dusk.y, t=cam.x*0.00055, u=m.x/res.x;
  if(y<=0.0) return panel;
  float wave=0.16*sin(u*9.0+t)+0.12*sin(u*23.0-y*7.0+t*1.7)+0.08*sin((u+y)*31.0-t*2.6);
  float warm=exp(-dot(m-dusk.zw,m-dusk.zw)/52000.0);
  float v=pow(max(0.0,1.0-y),1.5)*1.08+wave*(1.0-y)*step(y,1.0);
  vec2 o=abs(raw-m);
  float lit=step(b8(q)+0.01,v-warm*0.9), hot=step(b8(q)+0.03,warm*0.8*(1.0-smoothstep(0.7,1.3,y)))*step(max(o.x,o.y),3.0);
  float s=v>0.92?4.6:3.6;
  c=mix(c,panel,lit*step(max(o.x,o.y),s));
  return mix(c,vec3(1.0,0.824,0.247),hot);
}
vec4 paint(vec2 raw){
  float e=raw.x-cut.x-tear(raw.y), a0=cut.y>0.5?smoothstep(-1.0,1.0,e):1.0;
  if(a0<=0.0){ float w=smoothstep(-64.0,0.0,e); return vec4(0.0,0.0,0.0,0.42*w*w); }
  vec2 d=raw-hole.xy, h=hole.zw;
  float pull=bow*exp(-d.y*d.y/(h.y*h.y*0.16));
  float side=max(max(-d.x-h.x,d.x-h.x+pull),abs(d.y)-h.y);
  vec2 pivot=vec2(hip.x,mid.y), turned=pivot+spin(raw-pivot,roll);
  turned.x+=pull*smoothstep(0.0,1.0,(d.x+h.x)/(2.0*h.x))*0.6;
  vec2 p=ID==3?(floor(turned/6.0)+0.5)*6.0:turned;
  if(ID==0||ID==8||ID==10) p+=(vec2(n(p*0.05),n(p*0.05+40.0))-0.5)*3.0;
  vec3 c=back(p);
  float fy=cam.z+cam.y*cam.w;
  if(ID!=1&&ID!=8&&ID!=10){ vec2 o=(p-vec2(hip.x,fy))/vec2(300.0,30.0)/cam.w; c*=1.0-0.34*(1.0-smoothstep(0.1,1.0,length(o)))*lift; }
  if(ID==9&&p.y>fy-4.0){ float q=p.y-fy; c*=1.0-0.42*at(vec2(p.x-q*sun*1.5,fy-q*2.6)); }
  if(ID==5) c*=1.0-0.5*soft(p-vec2(18.0,26.0),24.0);
  if(ID==2){ c=mix(c,vec3(1.0,0.31,0.47),at(p-vec2(-9.0,6.0))*0.85); c=mix(c,c*vec3(0.10,0.58,0.62),at(p-vec2(10.0,-6.0))*0.8); }
  if(ID==7) c=mix(c,vec3(1.0,0.953,0.863),at(p-vec2(-5.0,-3.0)));
  if(ID==8) c+=vec3(0.36,0.2,0.75)*0.35*(at(p-vec2(9.0,0.0))+at(p+vec2(9.0,0.0))+at(p-vec2(0.0,9.0))+at(p+vec2(0.0,9.0)))*0.25;
  vec3 k=vec3(0.0); float hits=0.0, trace=0.0; vec2 b=p-hip;
  float flow=0.86+(n(b*0.011)-0.5)*0.35;
  for(int j=0;j<4;j++){
    vec4 z=CODE(p+vec2(j==0||j==2?-0.25:0.25,j<2?-0.25:0.25)*texel);
    if(z.a<0.5) continue;
    if(z.g>0.7){ trace+=z.r*0.25; continue; }
    int m=z.g<0.125?1:z.g<0.375?0:2;
    k+=mix(skin(ID,m,z.r,b,flow),inkOf(ID),z.b*inkForce(ID)); hits+=1.0;
  }
  c=mix(c,ghost,trace);
  if(hits>0.0) c=mix(c,k/hits,ID==3?step(1.5,hits):hits*0.25);
  if(ID==4) c+=sin(p.x*1.9)*sin(p.y*1.9)*0.012;
  if(ID==2) c=c*(0.965+0.05*n(p*0.5))+0.05*step(0.996,h1(floor(p*0.45)));
  if(ID==5){ float v=n(p*0.3)-n(p*0.3-0.6)+n(p*0.8)-n(p*0.8-0.9); c*=1.0+v*0.07; }
  if(framed>0.0){
    vec3 night=vec3(0.052,0.052,0.09);
    float fallen=smoothstep(60.0,0.0,side-6.0)*0.6;
    c=mix(mix(c,vec3(1.0),smoothstep(-5.0,-4.0,side)),night*(1.0-fallen),smoothstep(-0.5,0.5,side));
  }
  if(dusk.y>0.0) c=melt(c,raw);
  if(cut.y>0.5) c=mix(vec3(1.0,0.965,0.875),c,smoothstep(27.0,29.0,e));
  return vec4(clamp(c,0.0,1.0)*a0,a0);
}`;

export const UNIFORMS = [["vec2","res"],["vec2","mid"],["float","fit"],["vec4","cam"],["float","speed"],["vec2","hip"],["vec2","cut"],["float","roll"],["vec4","hole"],["float","bow"],["float","framed"],["vec3","ghost"],["float","sun"],["float","lift"],["float","texel"],["vec4","dusk"],["vec3","panel"]] as const;
const declared = UNIFORMS.map(([type, name]) => `uniform ${type} ${name};`).join("\n");
const body = (look: Medium) => [NOISE, SKIN, SOFT, PAINT].join("\n").replace(/\bID\b/g, String(shaderId(look)));

export const VERTEX = `#version 300 es
in vec2 at; void main(){ gl_Position=vec4(at,0.0,1.0); }`;

export const glsl = (look: Medium) => `#version 300 es
precision highp float; precision highp int;
uniform sampler2D skyMap, nearMap, tileMap, codeMap;
uniform float px;
${declared}
out vec4 colour;
vec3 SKY(vec2 p){ return texture(skyMap,p/vec2(2400.0,1100.0)).rgb; }
vec4 NEAR(vec2 p){ return texture(nearMap,p/vec2(2400.0,1100.0)); }
vec3 TILE(vec2 p){ return texture(tileMap,p/1024.0).rgb; }
vec4 CODE(vec2 p){ return texture(codeMap,vec2(p.x,res.y-p.y)/res); }
vec4 FIG(vec2 p){ return CODE(p); }
${body(look)}
void main(){ colour=paint(vec2(gl_FragCoord.x,res.y*px-gl_FragCoord.y)/px); }`;

const sampled = (source: string) =>
  source
    .replace(/SKY\(/g, "SKY_(").replace(/NEAR\(/g, "NEAR_(").replace(/TILE\(/g, "TILE_(").replace(/CODE\(/g, "CODE_(").replace(/FIG\(/g, "FIG_(");

export const sksl = (look: Medium) => `uniform shader sky; uniform shader near; uniform shader tile; uniform shader code; uniform float unit;
${declared}
vec3 SKY_(vec2 p){ return vec3(sky.eval(p*0.75).rgb); }
vec4 NEAR_(vec2 p){ return vec4(near.eval(p*0.75)); }
vec3 TILE_(vec2 p){ return vec3(tile.eval(p).rgb); }
vec4 CODE_(vec2 p){ return vec4(code.eval(p*unit*2.0)); }
vec4 FIG_(vec2 p){ return CODE_(p); }
${sampled(body(look))}
vec4 main(vec2 p){ return paint(p/unit); }`;
