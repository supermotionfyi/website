export const FIELD_VERTEX = `#version 300 es
uniform vec4 cell;
out vec2 p;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);p=mix(cell.xy,cell.zw,q);gl_Position=vec4(q*2.-1.,0,1);}`;

export const FIELD_FRAGMENT = `#version 300 es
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

export const SPARK_VERTEX = `#version 300 es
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

export const SPARK_FRAGMENT = `#version 300 es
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
