"use strict";

const canvas = document.querySelector("#world");
const gl = canvas.getContext("webgl", { alpha: false, antialias: true });
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const TAU = Math.PI * 2;
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const lerp = (a, b, amount) => a + (b - a) * amount;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, amount) => a.map(v => v * amount);
const dot = (a, b) => a.reduce((total, v, i) => total + v * b[i], 0);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1));
const rgb = hex => [16, 8, 0].map(shift => ((hex >> shift) & 255) / 255);

function seeded(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

class Mesh {
  data = [];
  actors = [];

  tri(a, b, c, color, material = 0) {
    const n = unit(cross(sub(b, a), sub(c, a)));
    const tint = rgb(color);
    this.data.push(...a, ...n, ...tint, material, ...b, ...n, ...tint, material, ...c, ...n, ...tint, material);
  }

  quad(a, b, c, d, color, material) {
    this.tri(a, b, c, color, material);
    this.tri(a, c, d, color, material);
  }

  smooth(a,b,c,normal,color,material) {
    const tint=rgb(color);
    for (const p of [a,b,c]) this.data.push(...p,...normal(p),...tint,material);
  }

  sphere(center,radii,color,material=0,width=20,height=12) {
    const point=(u,v)=>add(center,[radii[0]*Math.cos(v)*Math.cos(u),radii[1]*Math.sin(v),radii[2]*Math.cos(v)*Math.sin(u)]);
    const normal=p=>unit(p.map((v,i)=>(v-center[i])/(radii[i]*radii[i])));
    for(let row=0;row<height;row++) for(let i=0;i<width;i++){
      const a=(i/width)*TAU,b=((i+1)/width)*TAU;
      const lo=(row/height-.5)*Math.PI,hi=((row+1)/height-.5)*Math.PI;
      const p=point(a,lo),q=point(a,hi),r=point(b,hi),s=point(b,lo);
      this.smooth(p,q,r,normal,color,material);
      this.smooth(p,r,s,normal,color,material);
    }
  }

  box(x, y, z, w, h, d, color, angle = 0, material = 0, tilt = 0) {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const pitch = Math.cos(tilt), rise = Math.sin(tilt);
    const point = (a, b, c) => {
      const depth = b * rise + c * pitch;
      return [x + a * cos + depth * sin, y + b * pitch - c * rise, z - a * sin + depth * cos];
    };
    const a = point(-w/2,-h/2,-d/2), b = point(w/2,-h/2,-d/2);
    const c = point(w/2,-h/2,d/2), e = point(-w/2,-h/2,d/2);
    const f = point(-w/2,h/2,-d/2), g = point(w/2,h/2,-d/2);
    const j = point(w/2,h/2,d/2), k = point(-w/2,h/2,d/2);
    this.quad(f,k,j,g,color,material); this.quad(a,b,c,e,color,material);
    this.quad(e,c,j,k,color,material); this.quad(b,a,f,g,color,material);
    this.quad(a,e,k,f,color,material); this.quad(c,b,g,j,color,material);
  }

  tube(a, b, radiusA, radiusB, color, sides = 8, material = 0) {
    const axis = unit(sub(b,a));
    const u = unit(cross(axis, Math.abs(axis[1]) > .9 ? [0,0,1] : [0,1,0]));
    const v = cross(u, axis);
    const point = (p, radius, angle) => add(p, add(scale(u, radius*Math.cos(angle)), scale(v, radius*Math.sin(angle))));
    const taper = (radiusA - radiusB) / (Math.hypot(...sub(b, a)) || 1);
    const normal = angle => unit(add(add(scale(u,Math.cos(angle)),scale(v,Math.sin(angle))),scale(axis,taper)));
    for (let i = 0; i < sides; i++) {
      const first = (i+.5)/sides*TAU, second = (i+1.5)/sides*TAU;
      const a1 = point(a,radiusA,first), a2 = point(a,radiusA,second);
      const b1 = point(b,radiusB,first), b2 = point(b,radiusB,second);
      const n1=normal(first),n2=normal(second);
      const shading=p=>p===a1||p===b1?n1:n2;
      this.smooth(a1,b1,b2,shading,color,material);
      this.smooth(a1,b2,a2,shading,color,material);
      if (radiusA) this.tri(a,a1,a2,color,material);
      if (radiusB) this.tri(b,b2,b1,color,material);
    }
  }

  gem(x, y, z, w, h, d, color, sides = 6, turn = 0, material = 1) {
    const peak = [x,y+h*.64,z], point = [x,y-h*.44,z];
    for (let i=0;i<sides;i++) {
      const a = i/sides*TAU+turn, b = (i+1)/sides*TAU+turn;
      const l = [x+w*Math.cos(a),y,z+d*Math.sin(a)];
      const r = [x+w*Math.cos(b),y,z+d*Math.sin(b)];
      this.tri(peak,r,l,color,material);
      this.tri(point,l,r,color,material);
    }
  }

  oval(x, y, z, w, h, d, color, rotation = 0, material = 0, sides = 8) {
    const ca=Math.cos(rotation),sa=Math.sin(rotation);
    const point=(lon,lat)=>{
      const a=Math.cos(lat)*Math.cos(lon)*w,b=Math.cos(lat)*Math.sin(lon)*d;
      return [x+a*ca+b*sa,y+h*Math.sin(lat),z-a*sa+b*ca];
    };
    const normal=p=>{
      const dx=p[0]-x,dz=p[2]-z;
      const a=(dx*ca-dz*sa)/(w*w),b=(dx*sa+dz*ca)/(d*d);
      return unit([a*ca+b*sa,(p[1]-y)/(h*h),-a*sa+b*ca]);
    };
    const rows=6;
    for(let j=0;j<rows;j++) for(let i=0;i<sides;i++){
      const a=(j/rows-.5)*Math.PI,b=((j+1)/rows-.5)*Math.PI;
      const u=i/sides*TAU,v=(i+1)/sides*TAU;
      const p=point(u,a),q=point(u,b),r=point(v,b),s=point(v,a);
      this.smooth(p,q,r,normal,color,material);this.smooth(p,r,s,normal,color,material);
    }
  }
}

function shader(kind, source) {
  const s = gl.createShader(kind);
  gl.shaderSource(s,source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}

function program(vertex, fragment) {
  const p = gl.createProgram();
  gl.attachShader(p,shader(gl.VERTEX_SHADER,vertex));
  gl.attachShader(p,shader(gl.FRAGMENT_SHADER,fragment));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return p;
}

function perspective(fov, aspect, near, far) {
  const t=1/Math.tan(fov/2), d=1/(near-far);
  return [t/aspect,0,0,0, 0,t,0,0, 0,0,(far+near)*d,-1, 0,0,2*far*near*d,0];
}
function look(eye, at) {
  const back=unit(sub(eye,at)), right=unit(cross([0,1,0],back)), up=cross(back,right);
  return [right[0],up[0],back[0],0,right[1],up[1],back[1],0,right[2],up[2],back[2],0,
    -dot(right,eye),-dot(up,eye),-dot(back,eye),1];
}
function multiply(a,b) {
  return Array.from({length:16}, (_,i) => {
    const column=Math.floor(i/4)*4, row=i%4;
    return a[row]*b[column]+a[4+row]*b[column+1]+a[8+row]*b[column+2]+a[12+row]*b[column+3];
  });
}
function transform(matrix, [x,y,z]) {
  return [0,1,2,3].map(i=>matrix[i]*x+matrix[4+i]*y+matrix[8+i]*z+matrix[12+i]);
}
function buffer(data, drawMode) {
  const b=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,b);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),drawMode);
  return b;
}

const lerpPoint=(a,b,f)=>a.map((v,i)=>lerp(v,b[i],f));

function orthographic(l,r,b,t,n,f){
  return [
    2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,
    -(l+r)/(r-l),-(b+t)/(t-b),-(f+n)/(f-n),1
  ];
}

function createRenderer(scene,assets){
  const derivatives=gl.getExtension("OES_standard_derivatives");
  const pose=`uniform vec3 actorOrigin;
    uniform vec2 actorRoll;
    uniform float actorKind,actorTime;
    vec3 posedNormal(vec3 n) {
      if(actorKind<.5)return n;
      return vec3(n.x*actorRoll.x-n.y*actorRoll.y,n.x*actorRoll.y+n.y*actorRoll.x,n.z);
    }
    vec3 posedPoint(vec3 p){
      if(actorKind<.5)return p;
      if(actorKind>2.5){
        float leg=(1.-smoothstep(.35,.76,p.y));
        float gait=sin(actorTime*8.+(p.x*p.z>0.?0.:3.14159));
        p.z+=gait*leg*.24;
        p.y+=leg*max(gait*.094,0.);
      }
      return posedNormal(p)+actorOrigin;
    }`;
  const format=GAME.form;
  const rgbText=h=>rgb(h).map(n=>n.toFixed(4)).join(",");
  const top=rgbText(GAME.palette.sky),bottom=rgbText(GAME.palette.haze);
  const cold=["dive","ice","basins"].includes(format),tunnel=["lift","vault"].includes(format);
  const direction=unit(GAME.light || (cold?[.44,.68,-.58]:[-.51,.81,.39]));
  const ambient=GAME.ambient || (cold?[.47,.56,.67]:[.51,.50,.53]);
  const key=GAME.key || (cold?[.69,.86,1.0]:[1.0,.89,.72]);
  const underwater=format==="dive";
  const lampColor=GAME.lampColor || [1,.56,.25];

  const lamps=GAME.lamps || [[-3,3,2],[3,2,-2]];
  const grade=rgbText(GAME.grade || (cold?0xa4c3ff:0xffc2a2));
  const softSky=cold?.18:tunnel?.24:.40;
  const maxTexture=gl.getParameter(gl.MAX_TEXTURE_SIZE)||2048;
  const mapSize=Math.min(maxTexture,1024);
  const renderQuality=Math.min(2.18,Math.max(1.60,devicePixelRatio||1));
  const sky=program(
    `attribute vec2 point; varying vec2 uv;
      void main(){uv=point*.5+.5;gl_Position=vec4(point,0.,1.);}`,
    `precision mediump float; varying vec2 uv;
      uniform sampler2D matte;
      uniform vec2 matteScale;
      uniform float matteReady;
      void main(){
        vec3 low=vec3(${bottom}),high=vec3(${top});
        vec3 c=mix(low,high,smoothstep(.02,1.1,uv.y));
        c*=1.-.08*length((uv-.52)*vec2(1.1,.73));
        float sun=exp(-6.2*length((uv-vec2(.18,.80))*vec2(1.13,.78)));
        c=mix(c,vec3(1.,.92,.80),sun*${softSky.toFixed(2)});
        if(matteReady>.5){
          vec2 xy=(uv-.5)*matteScale+.5;
          vec3 art=texture2D(matte,xy).rgb;
          c=art*.98+c*.02;
        }
        gl_FragColor=vec4(c,1.);
      }`
  );
  const depth=program(
    `attribute vec3 point;attribute float material;uniform mat4 lightMatrix;varying float mat;
      ${pose}
      void main(){mat=material;gl_Position=lightMatrix*vec4(posedPoint(point),1.);}`,
    `precision highp float; varying float mat;
      void main(){
        if((mat>2.5&&mat<3.5)||(mat>10.5&&mat<12.5))discard;
        float v=gl_FragCoord.z*255.;
        gl_FragColor=vec4(floor(v)/255.,fract(v),0.,1.);
      }`
  );
  const world=program(
    `attribute vec3 point,normal,tint;attribute float material;
      uniform mat4 viewProjection,lightMatrix;
      varying vec3 pos,n,col; varying float mat; varying vec4 shadePoint;
      ${pose}
      void main(){
        pos=posedPoint(point);n=posedNormal(normal);col=tint;mat=material;
        shadePoint=lightMatrix*vec4(pos,1.);
        gl_Position=viewProjection*vec4(pos,1.);
      }`,
    `${derivatives?"#extension GL_OES_standard_derivatives : enable":""}
      precision highp float;
      uniform sampler2D albedoMap,roughnessMap,actorNormals;
      uniform float actorKind;
      uniform vec3 eye,drone,sun,ambient,key,lampA,lampB,lampColor;
      uniform float time,shadeAvailable;
      uniform vec4 responseSource[2];
      uniform vec3 responseTint[2];
      uniform sampler2D shadowMap,scenePaint;
      uniform vec2 paintScale,renderSize;
      uniform float painted;
      varying vec3 pos,n,col;
      varying float mat;
      varying vec4 shadePoint;
      float hash(vec2 s){return fract(sin(dot(s,vec2(125.72,311.8)))*43758.54);}
      float noise(vec2 s){
        vec2 p=floor(s),f=fract(s);f=f*f*(3.-2.*f);
        return mix(mix(hash(p),hash(p+vec2(1.,0.)),f.x),mix(hash(p+vec2(0.,1.)),hash(p+1.),f.x),f.y);
      }
      float readLight(vec2 pt,float z){
        vec2 v=texture2D(shadowMap,pt).rg;
        return step(z,v.x+v.y/255.);
      }
      float directLight(float facing){
        if(shadeAvailable<.5)return 1.;
        vec3 uv=shadePoint.xyz/shadePoint.w*.5+.5;
        if(uv.x<.013||uv.y<.013||uv.x>.987||uv.y>.987||uv.z<0.||uv.z>1.)return 1.;
        float d=uv.z-(.00125+(1.-facing)*.00385);
        float s=${(1.64/mapSize).toFixed(7)};
        float pass=readLight(uv.xy,d)*2.;
        pass+=readLight(uv.xy+vec2(s,0.),d)+readLight(uv.xy-vec2(s,0.),d);
        pass+=readLight(uv.xy+vec2(0.,s),d)+readLight(uv.xy-vec2(0.,s),d);
        pass+=.53*(readLight(uv.xy+vec2(s,s),d)+readLight(uv.xy+vec2(s,-s),d));
        pass+=.53*(readLight(uv.xy+vec2(-s,s),d)+readLight(uv.xy+vec2(-s,-s),d));
        return pass/8.12;
      }
      float lantern(vec3 diff,vec3 norm){
        float d=dot(diff,diff);
        return max(.11,dot(norm,diff*inversesqrt(.02+d)))*1.16/(1.+d*.42);
      }
      void main(){
        vec3 norm=normalize(n+vec3(.00003));
        vec3 base=col;
        float textureMetal=0.,textureGloss=0.;
        if(actorKind>.5){
          base=texture2D(albedoMap,col.xy).rgb;
          vec3 properties=texture2D(roughnessMap,col.xy).rgb;
          textureMetal=properties.b;
          textureGloss=1.-properties.g;
          ${derivatives?`
            vec3 a=dFdx(pos),b=dFdy(pos);
            vec2 c=dFdx(col.xy),d=dFdy(col.xy);
            vec3 tangent=a*d.y-b*c.y;
            vec3 bitangent=b*c.x-a*d.x;
            float signUv=sign(c.x*d.y-c.y*d.x);
            float amount=length(tangent)+length(bitangent);
            if(amount>.00001){
              vec3 mapN=texture2D(actorNormals,col.xy).rgb*2.-1.;
              norm=normalize(mix(norm,mat3(normalize(tangent)*signUv,normalize(bitangent)*signUv,norm)*mapN,.41));
            }`:""}
        }
        if(mat>2.5&&mat<3.5){
          float d=length((pos.xz-drone.xz)*vec2(.98,1.14));
          gl_FragColor=vec4(.16,.21,.28,exp(-d*d*3.10)*.15*clamp((1.20-d)*5.,0.,1.));
          return;
        }
        if(mat>6.5&&mat<7.5){
          float wave=sin(pos.x*9.0+pos.z*4.3+time*2.3)*.030+sin(pos.z*13.-time*2.6)*.028;
          norm=normalize(norm+vec3(wave,0.,wave*.64));
        }
        float NdotL=max(0.,dot(norm,sun));
        float sky=.5+.5*norm.y;
        float sh=directLight(NdotL);
        if(mat>11.5&&mat<12.5&&painted>.5){
          vec2 screen=gl_FragCoord.xy/renderSize;
          vec2 uv=(screen-.5)*paintScale+.5;
          vec3 ink=texture2D(scenePaint,uv).rgb;
          float shade=mix(.60,1.,sh);
          float fleck=noise(pos.xz*9.)*.031;
          vec3 c=ink*(shade+fleck);
          if(${underwater}){
            float gleam=pow(.5+.5*sin(pos.x*3.8+sin(pos.z*4.6+time*.7)+time*1.1),14.);
            c+=vec3(.033,.095,.102)*gleam*(.4+.6*sh);
          }
          gl_FragColor=vec4(c,1.);
          return;
        }
        vec3 viewDir=normalize(eye-pos);
        vec3 halfDir=normalize(sun+viewDir);
        vec3 reflected=reflect(-viewDir,norm);
        float edge=pow(1.-clamp(abs(dot(norm,viewDir)),0.,1.),3.);
        // Broad, directional reflections from the sky and the two lit sides of the scene.
        vec2 panel=(reflected.xz+vec2(.47,-.22))*vec2(3.5,1.55);
        float softbox=exp(-dot(panel,panel))*smoothstep(.10,.70,reflected.y);
        float ribbonOffset=(reflected.x-.46)*7.5;
        float strip=exp(-ribbonOffset*ribbonOffset)*smoothstep(-.24,.38,reflected.y)*smoothstep(-.92,-.23,reflected.z);
        vec3 studio=vec3(1.0,.90,.76)*softbox+vec3(.53,.76,1.)*strip;

        float specBase=max(0.,dot(norm,halfDir));
        float metal=step(3.5,mat)*(1.-step(4.5,mat));
        float wood=step(4.5,mat)*(1.-step(5.5,mat));
        float ice=step(5.5,mat)*(1.-step(6.5,mat));
        float water=step(6.5,mat)*(1.-step(7.5,mat));
        vec3 ambientWrap=mix(vec3(.65,.61,.76),vec3(.94,1.02,1.10),sky);
        vec3 diffuse=base*(ambient*ambientWrap+.09*sky+key*(.64+.12*ice)*NdotL*(.14+.86*sh));
        float rough=pow(specBase,12.)*.044+metal*pow(specBase,43.)*.33+ice*pow(specBase,35.)*.27+water*pow(specBase,65.)*.40;
        vec3 c=diffuse+rough*key*(.29+.71*sh);
        if(actorKind>.5){
          float spec=pow(specBase,19.+48.*textureGloss)*(.045+.37*textureGloss);
          c+=spec*mix(key,base,.64*textureMetal)*(.37+.63*sh)+base*textureMetal*.065;
        }
        vec3 sideLight=vec3(${grade});
        c+=base*(lampColor*lantern(lampA-pos,norm)*.84+sideLight*lantern(lampB-pos,norm)*.64);
        float bounce=max(0.,dot(norm,normalize(vec3(.70,.23,-.66))));
        c+=base*sideLight*(.12*bounce+.065*sky);
        for(int i=0;i<2;i++){
          vec3 delta=responseSource[i].xyz-pos;
          float d=dot(delta,delta);
          float power=responseSource[i].w/(1.+d*2.35+d*d*.40);
          vec3 ray=delta*inversesqrt(max(.018,d));
          float facing=.16+.84*max(0.,dot(norm,ray));
          float gloss=pow(max(0.,dot(reflect(-ray,norm),viewDir)),18.);
          c+=responseTint[i]*power*(base*facing*.95+gloss*(.045+.17*metal+.12*ice+.17*water));
        }
        vec2 at=pos.xz+pos.y*vec2(.69,1.52);
        float grain=noise(at*14.);
        float appearance=clamp(13./max(6.,length(eye-pos)),.35,1.);
        vec3 viewFacing=normalize(eye-pos);
        vec3 edgeTint=vec3(.075,.090,.13);
        float edgeWash=pow(1.-clamp(abs(dot(norm,viewFacing)),0.,1.),3.);
        c+=edgeTint*edgeWash*.14*appearance;
        if(painted>.5){
          float wash=.64*noise(at*3.70)+.36*noise(at*13.3);
          float edge=pow(1.-clamp(abs(dot(norm,viewDir)),0.,1.),2.7);
          c*=.83+.22*wash;
          c=mix(c,c+vec3(.038,.037,.055),.64*edge);
          c=mix(c,c*vec3(.88,.93,1.13),.56*(1.-NdotL));
          if(mat>12.5&&mat<13.5){
            vec2 uv=vec2(.78,.57)+vec2(.16,.17)*fract(vec2(at.x*.29+at.y*.11,at.y*.24+at.x*.15));
            vec3 slate=texture2D(scenePaint,uv).rgb;
            c=mix(c,slate*(.58+.34*sh)*vec3(.95,.96,.98),.54);
          }
        }
        if(mat<.50)c*=.97+grain*.064+.026*noise(at*2.8);
        if(mat>7.5&&mat<8.5){
          vec2 strata=vec2(at.x*1.47,pos.y*3.1+at.y*.31);
          c*=.89+.13*noise(strata)+.076*grain;
          if(${underwater}){
            float waveA=sin(at.x*3.8+sin(at.y*2.3-time*.88)*1.6+time*.65);
            float waveB=sin(at.y*3.4+sin(at.x*2.5+time*.56)*1.6-time*.81);
            float caustic=pow(max(0.,1.-abs(waveA+waveB+.17)*1.31),5.);
            c+=vec3(.049,.111,.108)*(caustic*.56+.32*noise(at*1.4))*sky*(.31+.69*sh);
          }
        }
        float grazing=pow(1.-abs(dot(norm,viewDir)),3.);
        float ribbon=pow(max(0.,1.-abs(reflected.y-.38)),12.);
        if(mat>8.5&&mat<9.5)c+=studio*.25+vec3(.14,.17,.20)*(ribbon*.60+grazing*.35)+key*pow(specBase,51.)*.41;
        if(mat>9.5&&mat<10.5){
          float nap=noise(vec2(at.x*46.+noise(at*1.2)*9.,at.y*8.));
          float strand=noise(vec2(at.x*62.,at.y*18.));
          c*=.885+.13*grain+.10*nap+.050*strand*appearance;
          c+=base*grazing*.31;
        }
        if(mat>10.5&&mat<11.5)c+=vec3(.26,.32,.36)*(pow(specBase,57.)+grazing*.65+ribbon*.4);
        if(metal>.5){
          float brush=noise(vec2(at.x*92.,at.y*1.0));
          float hairline=noise(vec2(at.x*137.,at.y*.77));
          c*=.93+.09*brush+.021*hairline*appearance;
          c+=mix(base,sideLight,.32)*(ribbon*.24+grazing*.31);
        }
        if(wood>.5){
          vec2 fibers=vec2(at.x*15.+noise(at*.6)*2.3,at.y*.89);
          float lines=.5+.5*sin(fibers.x*2.10+noise(vec2(fibers.x*.37,fibers.y*.32))*5.3);
          float pores=noise(vec2(fibers.x*5.31,fibers.y*2.5));
          c*=.82+.224*noise(fibers)+.046*pores+.044*lines*appearance;
          c+=vec3(.23,.11,.05)*pow(specBase,29.)*.33;
        }
        if(ice>.5){
          c+=vec3(.029,.049,.092)*pow(1.-abs(dot(norm,viewDir)),2.1);
          c+=(pow(noise(at*45.),10.)*.045)*sky*appearance*key;
        }
        if(water>.5){
          float ripple=sin(at.x*8.2+sin(at.y*6.5+time*.82)*1.7+time*1.9);
          c+=vec3(.071,.107,.113)*pow(.5+.5*ripple,12.)*(.31+.69*sky);
        }
        if(mat>.5&&mat<1.5)c=base*(1.37+.21*NdotL)+vec3(.044,.045,.05);
        if(mat>1.5&&mat<2.5){
          c=mix(c,base+vec3(.10,.13,.15),.31+.39*pow(1.-abs(dot(norm,viewDir)),2.));
          c+=key*pow(specBase,54.)*.23;
        }
        float fog=(1.-exp(-max(0.,length(eye-pos)-19.)*${(cold?.040:tunnel?.025:.023).toFixed(3)}));
        c=mix(c,vec3(${bottom}),fog*${underwater?".84":tunnel?".65":".72"});
        c=max(c,0.);
        c=c/(vec3(.82)+.43*c);
        c=pow(c,vec3(.99));
        gl_FragColor=vec4(c,mat>10.5&&mat<11.5?.29+grazing*.47:1.);
      }`
  );

  const composite=program(
    `attribute vec2 point; varying vec2 uv;
      void main(){uv=point*.5+.5;gl_Position=vec4(point,0.,1.);}`,
    `precision highp float;
      uniform sampler2D image;
      uniform vec2 pixel;
      varying vec2 uv;
      vec3 highlight(vec2 p){
        vec3 c=texture2D(image,p).rgb;
        return c*smoothstep(.91,1.,max(c.r,max(c.g,c.b)));
      }
      void main(){
        vec3 c=texture2D(image,uv).rgb;
        vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
        vec3 spread=highlight(uv+5.*x)+highlight(uv-5.*x)+highlight(uv+5.*y)+highlight(uv-5.*y);
        float luma=dot(c,vec3(.2126,.7152,.0722));
        c=mix(vec3(luma),c,${(GAME.saturation||1.26).toFixed(2)});
        c=max(c,0.);
        c*= ${(GAME.exposure||1.0).toFixed(2)};
        c+=spread*.012;
        c=mix(c,smoothstep(vec3(0.),vec3(1.),c),.14);
        gl_FragColor=vec4(c,1.);
      }`
  );
  const quad=buffer([-1,-1,1,-1,-1,1,1,1],gl.STATIC_DRAW);
  const overlay=gl.createFramebuffer(), colorBuffer=gl.createTexture(), depthBuffer=gl.createRenderbuffer();
  const compositeP=gl.getAttribLocation(composite,"point");
  const compositeImage=gl.getUniformLocation(composite,"image");
  const compositePixel=gl.getUniformLocation(composite,"pixel");
  let overlayReady=false, overlayWidth=0, overlayHeight=0;
  function prepareOverlay(width,height){
    if(width===overlayWidth&&height===overlayHeight)return;
    overlayWidth=width;
    overlayHeight=height;
    gl.bindTexture(gl.TEXTURE_2D,colorBuffer);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,width,height,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindRenderbuffer(gl.RENDERBUFFER,depthBuffer);
    gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,width,height);
    gl.bindFramebuffer(gl.FRAMEBUFFER,overlay);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,colorBuffer,0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthBuffer);
    overlayReady=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  const staticMesh=data=>({buffer:buffer(data,gl.STATIC_DRAW),count:data.length/10});
  const ground=staticMesh(scene.data),move=gl.createBuffer();
  function uploadTexture(image,unit){
    const tx=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0+unit);
    gl.bindTexture(gl.TEXTURE_2D,tx);
    if(image){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
      image.close();
    }else{
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,1,1,0,gl.RGB,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255]));
    }
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    return tx;
  }
  const models=new Map(assets.map((source,id)=>{
    const vertexBuffer=buffer(source.shape,gl.STATIC_DRAW);
    const indexBuffer=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,source.indices,gl.STATIC_DRAW);
    const maps=source.maps.map((image,index)=>uploadTexture(image,index+3));
    return [source.name,{id:id+1,vertexBuffer,indexBuffer,maps,count:source.indices.length}];
  }));
  gl.activeTexture(gl.TEXTURE0);
  const target=gl.createFramebuffer(),depthStorage=gl.createRenderbuffer(),shadowMap=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,shadowMap);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,mapSize,mapSize,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const property of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,property,gl.NEAREST);
  for(const property of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,property,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,target);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shadowMap,0);
  gl.bindRenderbuffer(gl.RENDERBUFFER,depthStorage);
  gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,mapSize,mapSize);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depthStorage);
  const shadows=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);

  const skyP=gl.getAttribLocation(sky,"point");
  const matteLocation=gl.getUniformLocation(sky,"matte");
  const matteScaleLocation=gl.getUniformLocation(sky,"matteScale");
  const matteReadyLocation=gl.getUniformLocation(sky,"matteReady");
  const matteTexture=gl.createTexture();
  gl.activeTexture(gl.TEXTURE2);
  gl.bindTexture(gl.TEXTURE_2D,matteTexture);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.activeTexture(gl.TEXTURE0);
  let matteRatio=0;
  if(GAME.backdrop){
    const painting=new Image();
    painting.onload=()=>{
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D,matteTexture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,painting);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.activeTexture(gl.TEXTURE0);
      matteRatio=painting.width/painting.height;
    };
    painting.src=GAME.backdrop;
  }
  const depthP=gl.getAttribLocation(depth,"point"),depthM=gl.getAttribLocation(depth,"material");
  const matrixD=gl.getUniformLocation(depth,"lightMatrix");
  const actorUniforms=p=>["actorKind","actorOrigin","actorRoll","actorTime"].map(name=>gl.getUniformLocation(p,name));
  const depthActor=actorUniforms(depth),worldActor=actorUniforms(world);
  const stride=40;
  const attrs=["point","normal","tint","material"].map(name=>gl.getAttribLocation(world,name));
  const uniforms=Object.fromEntries(["eye","drone","sun","ambient","key","lampA","lampB","lampColor","time","viewProjection","lightMatrix","shadeAvailable","shadowMap","scenePaint","paintScale","renderSize","painted","albedoMap","roughnessMap","actorNormals"]
    .map(name=>[name,gl.getUniformLocation(world,name)]));
  const responseSource=gl.getUniformLocation(world,"responseSource[0]");
  const responseTint=gl.getUniformLocation(world,"responseTint[0]");
  const responsePosition=new Float32Array(8), responseColor=new Float32Array(6);
  const addresses=[...new Set([skyP,depthP,depthM,compositeP,...attrs])].filter(i=>i>=0);
  const deactivate=()=>{for(const address of addresses)gl.disableVertexAttribArray(address);};
  const enable=(index,count,size,offset)=>{
    if(index<0)return;
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index,count,gl.FLOAT,false,size,offset);
  };
  const bindWorld=b=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,b);
    attrs.forEach((index,n)=>enable(index,n===3?1:3,stride,n*12));
  };
  const bindDepth=b=>{
    gl.bindBuffer(gl.ARRAY_BUFFER,b);
    enable(depthP,3,stride,0);
    enable(depthM,1,stride,36);
  };
  function drawActors(items,locations,bind,withMaps){
    const [kind,origin,roll,time]=locations;
    for(const item of items){
      const model=models.get(item.name);
      if(!model)continue;
      gl.uniform1f(kind,model.id);
      gl.uniform3fv(origin,item.p);
      gl.uniform2f(roll,Math.cos(item.roll),Math.sin(item.roll));
      gl.uniform1f(time,item.t);
      if(withMaps)model.maps.forEach((texture,i)=>{
        gl.activeTexture(gl.TEXTURE0+i+3);
        gl.bindTexture(gl.TEXTURE_2D,texture);
      });
      bind(model.vertexBuffer);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,model.indexBuffer);
      gl.drawElements(gl.TRIANGLES,model.count,gl.UNSIGNED_SHORT,0);
    }
    gl.uniform1f(kind,0);
    gl.activeTexture(gl.TEXTURE0);
  }
  let last=-Infinity, lastStatic=null, lightM=orthographic(-9,9,-9,9,.8,54);
  function writeShadow(time,motion,focus,scenery){
    if(!shadows||(scenery===lastStatic&&time-last<.036))return;
    last=time;
    lastStatic=scenery;
    const span=7.8,step=span*2/mapSize;
    const center=focus.map(v=>Math.round(v/step)*step);
    const sunEye=add(center,scale(direction,25));
    lightM=multiply(orthographic(-span,span,-span,span,.9,55),look(sunEye,center));
    gl.bindFramebuffer(gl.FRAMEBUFFER,target);
    gl.viewport(0,0,mapSize,mapSize);
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    gl.clearColor(1,1,1,1);
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.useProgram(depth);
    gl.uniformMatrix4fv(matrixD,false,lightM);
    deactivate();
    bindDepth(scenery.buffer);
    gl.drawArrays(gl.TRIANGLES,0,scenery.count);
    bindDepth(move);
    gl.drawArrays(gl.TRIANGLES,0,motion.data.length/10);
    drawActors(motion.actors,depthActor,bindDepth,false);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }

  return (eye,vp,drone,time,moving,focus,lights)=>{
    const cssWidth=Math.max(1,canvas.clientWidth),cssHeight=Math.max(1,canvas.clientHeight);
    const ratio=Math.min(renderQuality,Math.sqrt(1500000/(cssWidth*cssHeight)),maxTexture/Math.max(cssWidth,cssHeight));
    const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    prepareOverlay(w,h);
    gl.bindBuffer(gl.ARRAY_BUFFER,move);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(moving.data),gl.DYNAMIC_DRAW);
    const scenery=ground;
    writeShadow(time,moving,focus||[drone.x,drone.y,drone.z],scenery);
    gl.bindFramebuffer(gl.FRAMEBUFFER,overlayReady?overlay:null);
    gl.viewport(0,0,w,h);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(sky);
    gl.uniform1f(matteReadyLocation,matteRatio>0?1:0);
    gl.uniform1i(matteLocation,2);
    if(matteRatio>0){
      gl.uniform2f(matteScaleLocation,Math.min(1,w/h/matteRatio),Math.min(1,matteRatio/(w/h)));
    }
    deactivate();
    gl.bindBuffer(gl.ARRAY_BUFFER,quad);
    enable(skyP,2,0,0);
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(world);
    deactivate();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,shadowMap);
    gl.uniform1i(uniforms.shadowMap,0);
    gl.uniform1i(uniforms.scenePaint,2);
    gl.uniform1i(uniforms.albedoMap,3);
    gl.uniform1i(uniforms.roughnessMap,4);
    gl.uniform1i(uniforms.actorNormals,5);
    gl.uniform1f(uniforms.painted,matteRatio>0?1:0);
    if(matteRatio>0){
      gl.uniform2f(uniforms.paintScale,Math.min(1,w/h/matteRatio),Math.min(1,matteRatio/(w/h)));
      gl.uniform2f(uniforms.renderSize,w,h);
    }
    gl.uniform1f(uniforms.shadeAvailable,shadows?1:0);
    gl.uniform3fv(uniforms.eye,eye);
    gl.uniform3fv(uniforms.drone,[drone.x,drone.y,drone.z]);
    gl.uniform3fv(uniforms.sun,direction);
    gl.uniform3fv(uniforms.ambient,ambient);
    gl.uniform3fv(uniforms.key,key);
    gl.uniform3fv(uniforms.lampA,lamps[0]);
    gl.uniform3fv(uniforms.lampB,lamps[1]);
    gl.uniform3fv(uniforms.lampColor,lampColor);
    responsePosition.fill(0);
    responseColor.fill(0);
    for(let i=0;i<Math.min(2,lights.length);i++){
      const {point,rgb,strength}=lights[i];
      responsePosition.set([...point,strength],i*4);
      responseColor.set(rgb,i*3);
    }
    gl.uniform4fv(responseSource,responsePosition);
    gl.uniform3fv(responseTint,responseColor);
    gl.uniform1f(uniforms.time,time);
    gl.uniformMatrix4fv(uniforms.viewProjection,false,vp);
    gl.uniformMatrix4fv(uniforms.lightMatrix,false,lightM);
    bindWorld(scenery.buffer);
    gl.drawArrays(gl.TRIANGLES,0,scenery.count);
    bindWorld(move);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    gl.drawArrays(gl.TRIANGLES,0,moving.data.length/10);
    drawActors(moving.actors,worldActor,bindWorld,true);
    if(overlayReady){
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.useProgram(composite);
      deactivate();
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D,colorBuffer);
      gl.uniform1i(compositeImage,0);
      gl.uniform2f(compositePixel,1/w,1/h);
      gl.bindBuffer(gl.ARRAY_BUFFER,quad);
      enable(compositeP,2,0,0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    }
  };
}
