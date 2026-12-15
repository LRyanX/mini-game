import * as T from 'three';
import {add} from './art.js?g02';
export function fireball(p){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{age:{value:0}},vertexShader:`
 varying vec3 q;varying vec3 n;
 void main(){q=position;n=normalMatrix*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 q;varying vec3 n;uniform float age;
 float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 float noise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec2 a=vec2(1.,0.);
  return mix(mix(mix(hash(i),hash(i+a.xyy),f.x),mix(hash(i+a.yxy),hash(i+a.xxy),f.x),f.y),
   mix(mix(hash(i+a.yyx),hash(i+a.xyx),f.x),mix(hash(i+a.yxx),hash(i+1.),f.x),f.y),f.z);}
 void main(){
  vec3 v=q*3.2-vec3(0.,age*3.,age);
  float f=noise(v)*.55+noise(v*2.21)*.29+noise(v*5.15)*.16;
  float k=1.37-age*1.19-f+.18*n.z;
  vec3 c=mix(vec3(.025,.014,.024),vec3(.85,.037,.001),smoothstep(.04,.27,k));
  c=mix(c,vec3(1.,.38,.009),smoothstep(.26,.49,k));
  c=mix(c,vec3(1.,.997,.72),smoothstep(.45,.68,k));
  gl_FragColor=vec4(c,smoothstep(.08,.55,n.z+f-.47)*(1.-smoothstep(.62,1.,age)));
  #include <colorspace_fragment>
 }`});
 return add(p,new T.Mesh(new T.SphereGeometry(1,22,16),mat));
}
