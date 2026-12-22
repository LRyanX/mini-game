import { active, beat, storm, flight, fade } from './voyage.js'
import * as T from 'three'
export const wave = (x, z, t) =>
  0.24 * Math.sin(x * 0.41 + z * 0.36 + t * 2.25) +
  0.16 * Math.sin(z * 0.79 - x * 0.35 + t * 2.58) +
  0.075 * Math.sin(x * 1.42 + z * 1.1 - t * 2.8)
export function ocean(scene, norm, sky, clouds) {
  norm.wrapT = norm.wrapS = sky.wrapS = T.RepeatWrapping
  const stroke = { value: new T.Vector2() },
    charge = { value: 0 },
    time = { value: 0 },
    boats = { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] },
    skybox = { value: sky }
  clouds.wrapS = T.RepeatWrapping
  const weather = { value: new T.Vector2() },
    lips = { value: new T.Vector2() },
    signal = { value: new T.Vector4() },
    air = { value: 0 }
  const landing = { value: 10 }
  const rhythm = { value: new T.Vector3() }
  const common = { weather, skybox, clouds: { value: clouds } }
  const header = `
uniform sampler2D skybox,clouds;
uniform vec2 weather;
const float PI=3.14159265;
const vec3 sun=vec3(.087,.066,-.994);
vec3 sky(vec3 d){
 vec2 uv=vec2(.6+(atan(d.x,-d.z)-.087)/6.2831853,.5+asin(clamp(d.y,-1.,1.))/PI);
 vec3 col=texture2D(skybox,uv).rgb;
 float glow=max(0.,dot(sun,d));
 vec3 gold=col*vec3(1.14,.82,.72)+vec3(1.,.39,.085)*(.26*pow(glow,25.)+.46*pow(glow,450.)+2.8*pow(glow,3800.));
 vec3 cold=texture2D(clouds,vec2(uv.x+.32,.56+max(0.,uv.y-.5)*.85)).rgb;
 return mix(gold,cold*vec3(.18,.36,.71)+vec3(.009,.025,.06),weather.x)+vec3(.4,.7,1.)*weather.y;
}
`
  const bg = new T.Mesh(
    new T.SphereGeometry(380, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: common,
      vertexShader: `
varying vec3 v;
void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+v,1.);}`,
      fragmentShader:
        header +
        `
varying vec3 v;
void main(){vec3 d=normalize(v);gl_FragColor=vec4(sky(d),1.);
#include <colorspace_fragment>
}`,
    }),
  )
  bg.frustumCulled = false
  bg.renderOrder = -5
  const geo = new T.PlaneGeometry(175, 230, 194, 225)
  geo.rotateX(-Math.PI / 2)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      a = (115 - pos.getZ(i)) / 230
    pos.setX(i, x * (0.38 + (0.62 * Math.abs(x)) / 87.5 + 2.6 * (x / 87.5) ** 8))
    pos.setZ(i, 32 - 230 * a * (0.37 + 0.63 * a) - 168 * a ** 10)
  }
  const sea = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: {
        time,
        charge,
        stroke,
        boats,
        ...common,
        signal,
        rhythm,
        lips,
        air,
        landing,
        nrm: { value: norm },
      },
      vertexShader: `uniform float time;uniform vec2 lips;varying float swell;
 varying vec3 w;
 varying vec2 grad;
 void main(){
 vec3 p=(modelMatrix*vec4(position,1.)).xyz;
 vec3 phase=vec3(p.x*.41+p.z*.36+time*2.25,p.z*.79-p.x*.35+time*2.58,p.x*1.42+p.z*1.1-time*2.8);
 vec3 a=vec3(.24,.16,.075);
 swell=dot(sin(phase),a);
 p.y=swell-24.*smoothstep(-1.5,4.5,-p.z-lips.x)-39.*smoothstep(-1.5,4.5,-p.z-lips.y);vec3 slopes=cos(phase)*a;
 grad=vec2(dot(slopes,vec3(.41,-.35,1.42)),dot(slopes,vec3(.36,.79,1.1)));
 w=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,
      fragmentShader:
        header +
        `
 uniform sampler2D nrm;
 uniform float charge,air,landing;
 uniform vec2 lips;
 uniform vec4 signal;
 uniform vec3 rhythm;
 varying float swell;
 uniform vec2 stroke;
 uniform float time;
 uniform vec4 boats[3];
 varying vec3 w;
 varying vec2 grad;
 void main(){
 vec3 eye=normalize(cameraPosition-w);
 vec2 uv=w.xz;
 vec3 a=texture2D(nrm,uv*.043+time*vec2(.023,-.021)).rgb-.5;
 vec3 b=texture2D(nrm,uv.yx*.142+time*vec2(.031,.039)).rgb-.5;
 vec3 c=texture2D(nrm,uv*.32-time*.048).rgb-.5;
 vec2 noise=a.xy+.54*b.yx+.26*c.xy;
 vec3 n=normalize(vec3(-grad.x+noise.x*.95,1.,-grad.y+noise.y*.9));
 vec3 r=reflect(-eye,n);r.y=abs(r.y);
 float fr=pow(1.-max(dot(eye,n),0.),3.4);
 vec3 water=mix(vec3(.001,.024,.058),vec3(.002,.165,.211),clamp(.26+swell*.43+noise.x+.2*grad.y,0.,1.));
 float edge=smoothstep(7.,21.,abs(w.x));
 vec3 col=mix(water,sky(r)*.68,(.036+.47*fr)*(1.-edge*.75));
 float gleam=max(dot(sun,r),0.);
 col+=(1.-weather.x*.94)*vec3(1.,.54,.17)*(pow(gleam,75.)*.4+pow(gleam,580.)*3.);
 col*=1.-weather.x*.51;float shadow=0.,foam=0.;
 for(int i=0;i<3;i++){
 if(i==0&&air>.5)continue;vec4 ship=boats[i];
 vec2 v=(w.xz-ship.xy)/ship.z;
 float inner=abs(v.x-v.y*ship.w);
 if(inner<1.47*(1.-v.y*v.y*.011)) {gl_FragColor=vec4(.106,.067,.047,1.);return;}
 float x=abs(v.x-v.y*ship.w+noise.x*.95);
 float along=v.y+11.;
 float hull=1.-smoothstep(1.15,3.4,length(vec2(x,v.y*.24)));
 shadow+=hull;
 if(i==0){
 float sideX=(v.x-v.y*ship.w)*stroke.x;
 float splash=exp(-abs(sideX-5.7+noise.x*1.4)*1.32)*(1.-smoothstep(5.9,9.1,abs(v.y)));
 col+=stroke.y*splash*vec3(.18,1.15,1.38)*(.78+b.y*1.9);
 
 float crest=abs(x-2.-max(0.,along)*.17);
 float powerWake=exp(-crest*1.8)*smoothstep(0.,10.,along)*(1.-smoothstep(18.,36.,along));
 col+=pow(charge,1.25)*powerWake*vec3(.03,1.6,1.8)*(.86+c.x*2.);
 }
 float trail=abs(x-.55-max(0.,along)*.248);
 foam+= (1.-smoothstep(.05,1.25+max(0.,along)*.042,trail))*smoothstep(0.,6.,along)*(1.-smoothstep(20.,46.,along));
 foam+=.72*(1.-smoothstep(.2,1.8,abs(x-1.75)))*(1.-smoothstep(6.,12.,abs(v.y)));
 foam+=.76*(1.-smoothstep(0.,4.2,x))*smoothstep(7.,16.,v.y)*(1.-smoothstep(19.,40.,v.y));
 }
 col*=1.-clamp(shadow*.66+edge*.37,0.,.83);
 foam+=.4*edge+.31*smoothstep(.24,.45,swell);
 float bubbles=smoothstep(.55,1.09,foam+.35*abs(noise.x)+b.y*2.+c.x*1.3);
 col=mix(col,vec3(.49,.78,.84),bubbles*.83);
 
 float lip=min(abs(w.z+lips.x),abs(w.z+lips.y));
 col+=vec3(.38,.85,1.)*(1.-smoothstep(1.,7.,lip+noise.y*5.))*(.65+noise.x);
 if(landing<1.35){
   float dist=length(vec2(w.x-boats[0].x,(w.z-boats[0].y-landing*15.)*.68));
   float ripple=abs(dist+noise.x*1.1-landing*14.-1.);
   col+=vec3(.34,1.21,1.7)*(1.-smoothstep(.05,1.8,ripple))*(1.-smoothstep(.3,1.35,landing));
 }
 float ahead=boats[0].y-w.z;
 float lane=abs(abs(w.x)-5.8+noise.x*1.3);
 float windowMask=smoothstep(1.,9.,ahead)*(1.-smoothstep(38.,65.,ahead));
 float band=1.-smoothstep(0.,3.9,lane);
 float foamLine=pow(max(0.,cos(.88*(ahead-signal.z)+abs(w.x)*.8+noise.y*3.)),6.);
 vec3 gold=vec3(1.,.49,.045),blue=vec3(.02,.96,1.);
 bool same=w.x*signal.y>=0.;
 if(signal.x==1.||signal.x==4.){
  vec3 tint=same?gold:blue;
  if(signal.x==4.) tint=same?blue:vec3(0.);
  col+=windowMask*band*tint*(.61+foamLine+noise.y);
  col+=windowMask*band*tint*2.5*(1.-smoothstep(.35,1.65,abs(ahead-signal.z+noise.x)));
 }else if(signal.x==2.){
  float crack=exp(-abs(sin(w.x*.91+sin(ahead*2.2+time*9.)*.56+noise.y*2.))*6.);
  col+=windowMask*band*(same?vec3(.78,.12,1.)*(.54+crack*3.):blue*(.13+.48*foamLine));
 }else if(signal.x==3.){
  vec4 rival=signal.y<0.?boats[1]:boats[2];
  float back=w.z-rival.y;
  float distanceX=abs(w.x-rival.x+noise.x);
  float lines=exp(-abs(distanceX-1.65-back*.046)*2.);
  col+=gold*smoothstep(5.,10.,back)*(1.-smoothstep(32.,68.,back))*((1.-smoothstep(1.,4.,distanceX))*(.21+foamLine*.55)+lines*(1.4+signal.w));
 }
 // An incoming ripple marks the accented stroke. Two wakes answer a hit.
 float ripple=abs(ahead-8.-rhythm.x*15.+noise.y*.6);
 float rollEdge=abs(abs(w.x-boats[0].x)-3.+ahead*.12+noise.x);
 col+=vec3(.4,.99,1.)*rhythm.y*(1.-smoothstep(.18,1.04,ripple))*(1.-smoothstep(2.,7.,abs(w.x-boats[0].x)));
 col+=vec3(.3,.85,1.)*rhythm.z*(1.-smoothstep(.12,1.55,rollEdge))*(1.-smoothstep(7.,16.,abs(ahead)));
 float wake=1.-smoothstep(0.,.85,abs(abs(w.x-boats[0].x+noise.x)-3.+ahead*.17));
 col+=gold*signal.w*wake*(1.-smoothstep(-2.,8.,ahead))*(.89+noise.y);
 col=mix(col,mix(vec3(.56,.45,.34),vec3(.045,.102,.21),weather.x),smoothstep(39.,187.,cameraPosition.z-w.z)*.86);
 gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sea.frustumCulled = false
  scene.add(bg, sea)
  return (t, r, fleet, flash) => {
    const e = active(r),
      f = flight(r)
    landing.value = r.t - r.splash
    weather.value.set(storm(r.t / beat), flash)
    air.value = Number(!!f)
    lips.value.set(...r.drops)
    if (f) lips.value.setComponent(f.i, r.drops[f.i] - 42 * fade(0.12, 0.48, f.u))
    const rolling = (r.t / beat) % 1
    const pulse = 1 - fade(0, 0.5, r.t - r.accent)
    rhythm.value.set(
      e ? Math.max(0, e.at - r.t / beat) : 0,
      e?.type === 'stroke' ? 1 - fade(1, 1.75, e.at - r.t / beat) : 0,
      r.hold ? Math.pow(1 - ((rolling * 2) % 1), 3) : pulse,
    )
    signal.value.set(
      { fork: 1, dodge: 2, brace: 2, draft: 3, cut: 4 }[e?.type] || (e?.role === 'turn' ? 2 : 0),
      (e?.type === 'dodge' || e?.role === 'turn' ? -1 : 1) * (e?.side || 0),
      e ? 10 + (e.at * beat - r.t) * 14 : 0,
      r.hold?.start != null ? fade(0, 0.72, r.t - r.hold.start) : 1 - fade(0, 2, r.t - r.burst),
    )
    time.value = t
    stroke.value.set(r.lastSide, Math.max(0, 1 - (r.t - Math.max(...r.hit)) / 0.45))
    charge.value = Math.max(0, 1 - (r.t - r.boost) / 1.37)
    sea.position.z = -r.d
    fleet.forEach(({ root }, i) =>
      boats.value[i].set(root.position.x, root.position.z, root.scale.x, root.rotation.y - Math.PI),
    )
  }
}
