import * as T from 'three';

export const ringedPlanet=[51,72,-355];

const worldVertex=`
 varying vec3 n;varying vec3 sight;varying vec2 mapUv;
 void main(){
  vec4 w=modelMatrix*vec4(position,1.);
  n=mat3(modelMatrix)*normal;mapUv=uv;sight=cameraPosition-w.xyz;
  gl_Position=projectionMatrix*viewMatrix*w;
 }
`;
const lightVector='normalize(vec3(-.56,.59,.58))';

function addMesh(parent,geometry,material,p){
 const model=new T.Mesh(geometry,material);
 if(p)model.position.set(...p);
 parent.add(model);return model;
}

export function orbitalSky(scene,glowTexture){
 const pending=[],loader=new T.TextureLoader();
 const load=file=>{
  let res,rej;
  pending.push(new Promise((resolve,reject)=>{res=resolve;rej=reject;}));
  const texture=loader.load('./assets/'+file,res,undefined,rej);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
 };
 const sky=addMesh(scene,new T.SphereGeometry(645,34,22),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 direction;void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 direction;
  void main(){
   vec3 d=normalize(direction);
   float plane=abs(dot(d,normalize(vec3(.24,.92,.31))));
   float cloud=exp(-plane*plane*23.);
   float detail=.55+.20*sin(d.z*12.+sin(d.x*16.))+.13*cos(d.x*37.+d.y*27.);
   float dawn=pow(max(0.,dot(d,normalize(vec3(-.49,.21,-.82)))),7.);
   float teal=pow(max(0.,dot(d,normalize(vec3(.49,-.23,-.67)))),7.);
   vec3 c=vec3(.034,.035,.085)+cloud*detail*vec3(.09,.045,.16)+dawn*vec3(.10,.041,.028)+teal*vec3(.023,.080,.093);
   gl_FragColor=vec4(c,1.);
  }`
 }));
 sky.frustumCulled=false;sky.renderOrder=-8;
 let seed=131;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const points=[],sizes=[],colors=[];
 for(let i=0;i<3950;i++){
  const y=random()*2-1,theta=random()*Math.PI*2,rr=Math.sqrt(1-y*y),r=478+random()*110;
  points.push(rr*Math.sin(theta)*r,y*r,rr*Math.cos(theta)*r);
  sizes.push(.74+random()**5*3.35);
  const color=new T.Color(i%10===0?0xffc6a9:i%4===0?0xb4eeff:0xe8e0ff);
  color.multiplyScalar(.57+random()*.43);colors.push(color.r,color.g,color.b);
 }
 const starsGeo=new T.BufferGeometry();
 starsGeo.setAttribute('position',new T.Float32BufferAttribute(points,3));
 starsGeo.setAttribute('size',new T.Float32BufferAttribute(sizes,1));
 starsGeo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const stars=new T.Points(starsGeo,new T.ShaderMaterial({
  vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float size;varying vec3 rgb;void main(){rgb=color;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_PointSize=size;}`,
  fragmentShader:`varying vec3 rgb;void main(){float r=length(gl_PointCoord-.5);gl_FragColor=vec4(rgb,(1.-smoothstep(.08,.49,r))*.91);}`
 }));
 scene.add(stars);
 function planet(file,p,r,tint,limbColor,tilt){
  const root=new T.Group();root.position.set(...p);root.rotation.z=tilt;scene.add(root);
  const surface=addMesh(root,new T.SphereGeometry(r,56,36),new T.ShaderMaterial({
   uniforms:{albedo:{value:load(file)},tint:{value:new T.Color(tint)},rim:{value:new T.Color(limbColor)}},
   vertexShader:worldVertex,
   fragmentShader:`
    uniform sampler2D albedo;uniform vec3 tint;uniform vec3 rim;
    varying vec3 n;varying vec3 sight;varying vec2 mapUv;
    void main(){
     vec3 normal=normalize(n),view=normalize(sight);
     float sunlight=smoothstep(-.42,.77,dot(normal,${lightVector}));
     float horizon=pow(1.-max(0.,dot(normal,view)),3.0);
     vec3 c=texture2D(albedo,mapUv).rgb*tint*(.24+sunlight*1.22);
     c+=horizon*rim*(.14+sunlight*.32);
     gl_FragColor=vec4(c,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
  }));
  surface.renderOrder=-3;
  const haze=addMesh(root,new T.SphereGeometry(r*1.035,46,31),new T.ShaderMaterial({
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{rim:{value:new T.Color(limbColor)}},
   vertexShader:worldVertex,
   fragmentShader:`
    uniform vec3 rim;varying vec3 n;varying vec3 sight;
    void main(){vec3 q=normalize(n);float v=pow(1.-max(0.,dot(q,normalize(sight))),6.);
     gl_FragColor=vec4(rim,v*(.30+.44*max(0.,dot(q,${lightVector}))));
     #include <colorspace_fragment>
    }`
  }));
  haze.renderOrder=2;
  return {root,surface};
 }
 const amber=planet('jupiter.jpg',[-57,51,-293],20.7,0xffc7ad,0xf0aab9,-.18);
 const rings=planet('saturn.jpg',ringedPlanet,17.9,0xffe6b2,0xf5c1a4,.24);
 const blue=planet('neptune.jpg',[49,-2,-244],8.7,0xbfe9ff,0x74ddfc,-.14);
 const moon=planet('moon.jpg',[-164,53,-255],7.2,0xe8dfff,0xb4aee8,.32);
 const ringTexture=load('saturn_ring_alpha.png');
 const orbitDisk=addMesh(rings.root,new T.RingGeometry(23.8,44,112,1),new T.ShaderMaterial({
  uniforms:{rings:{value:ringTexture}},
  side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 radial;void main(){radial=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
   varying vec2 radial;uniform sampler2D rings;
   void main(){
    float s=clamp((length(radial)-23.8)/20.2,0.,1.);
    vec4 grain=texture2D(rings,vec2(s,.5));
    float fade=(1.-smoothstep(.93,1.,s))*smoothstep(0.,.06,s);
    gl_FragColor=vec4(grain.rgb*vec3(1.03,.78,.57)+vec3(.032,.026,.045),grain.a*fade*.88);
    #include <colorspace_fragment>
   }`
 }));
 orbitDisk.rotation.x=-1.08;orbitDisk.rotation.y=.16;orbitDisk.renderOrder=1;
 const sun=new T.Sprite(new T.SpriteMaterial({map:glowTexture,color:0xffaa9a,opacity:.40,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
 sun.position.set(-159,69,-425);sun.scale.set(135,135,1);scene.add(sun);
 function update(time,camera){
  sky.position.copy(camera);
  amber.surface.rotation.y=time*.033;
  rings.surface.rotation.y=time*.026;
  blue.surface.rotation.y=time*.023;
  moon.surface.rotation.y=time*.008;
 }
 return {pending,update};
}
