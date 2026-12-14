import {details} from './street.js';
import * as T from 'three';
import {group,V,add,box,rod,orb,ring,panel,glow,batch,canvasMap,steel,black,ivory,paint,light,mint,gold,warm,red} from './art.js';
import {model} from './cast.js';
const blue=light(0x62edff),sand=paint(0xd8b997,.11,.62),glass=paint(0x203144,.52,.32),brick=paint(0xae472e,.52,.51);
function terminal(p){
 const g=group(p,0,-13,-27);
 box(g,sand,0,5,-3,28,10,6);
 for(let j=0;j<3;j++){
  const x=(j-1)*7.1;
  box(g,glass,x,5.1,.04,5.42,4.32,.23);
  const fan=new T.Mesh(new T.CircleGeometry(2.71,28,0,Math.PI),glass);
  add(g,fan,x,7.26,.168);
  const arch=new T.Mesh(new T.TorusGeometry(2.79,.158,6,32,Math.PI),ivory);add(g,arch,x,7.26,.24);
  for(let k=-3;k<=3;k++)box(g,steel,x+k*.69,5.1,.23,.087,4.33,.12);
  for(let k=0;k<9;k++)rod(g,steel,[x,7.26,.22],[x+2.66*Math.cos(Math.PI*k/8),7.26+2.66*Math.sin(Math.PI*k/8),.22],.051);
  for(let k=0;k<4;k++)box(g,steel,x,3.13+1.25*k,.25,5.44,.087,.12);
  for(let k=-1;k<=1;k++)box(g,black,x+k*1.43,1.18,.21,1.15,2.44,.22);
 }
 for(let j=0;j<4;j++){
  for(const k of [-1,1]){
   const x=(j-1.5)*7.1+k*.36;
   rod(g,sand,[x,1,.44],[x,10,.44],.31);
   box(g,ivory,x,9.94,.43,.81,.47,.88);box(g,ivory,x,1.11,.43,.82,2.01,.88);
  }
 }
 for(let j=0;j<4;j++)box(g,j%2?sand:ivory,0,10.16+.27*j,-2,28.7+.12*j,.3,6);
 panel(g,0,10.66,1.11,13,.78,'GRAND  CENTRAL  TERMINAL','#dabc92','#28211e');
 ring(g,gold,0,12,1.22,1.22,.16);
 const face=new T.Mesh(new T.CircleGeometry(1.19,28),warm);add(g,face,0,12,1.2);
 rod(g,black,[0,12,1.25],[.14,12.89,1.25],.048);rod(g,black,[0,12,1.25],[-.74,11.87,1.25],.052);
 for(let k=0;k<12;k++)box(g,black,Math.cos(k*.524)*1.01,12+Math.sin(k*.524)*1.01,1.24,.072,.1,.03);
}
function portal(p){
 const root=group(p);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{clock:{value:0}},vertexShader:'varying vec2 pt;void main(){pt=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec2 pt;uniform float clock;
 void main(){
   float r=length(pt);float a=atan(pt.y,pt.x);float t=clock;
   float spiral=sin(a*7.-r*25.+t*3.)*.015+sin(a*13.+r*14.-t*3.)*.013+sin(a*23.-t*1.5)*.009;
   float band=r-.62+spiral;
   spiral+=.01*sin(49.*a+t*6.);float f=exp(-abs(band)*17.)+.3*exp(-abs(band)*5.);
   float gas=.5+.5*sin(a*3.+t-r*33.+3.*sin(a*5.+r*6.-t)+sin(14.*a+15.*r+t)+.68*sin(a*29.+r*9.));
   vec3 c=mix(vec3(.001,.004,.026),vec3(.056,.046,.355),gas*r);
   c+=vec3(.04,.85,1.)*f*(.65+gas)+vec3(.74,.87,1.)*exp(-abs(band)*71.);
   c*=.28+.72*smoothstep(.25,.62,r);float alpha=1.-smoothstep(.59,.98,r);
   gl_FragColor=vec4(c,alpha);
   #include <colorspace_fragment>
 }`});
 const disc=add(root,new T.Mesh(new T.PlaneGeometry(2,2),mat));
 for(let i=0;i<3;i++){
  const arc=new T.Mesh(new T.TorusGeometry(.655+i*.041,.0043,4,62,3.92),i%2?blue:light(0xffffff));
  arc.rotation.z=i*2.1;root.add(arc);
 }
 return {root,mat};
}
function avenue(scene){
 const street=group(scene);
 box(street,0x2d3645,0,-13.42,-135,27,.8,364);
 for(const k of [-1,1]){
  box(street,0x857d72,k*10.84,-12.91,-135,3,.25,364);
  box(street,gold,k*.153,-12.99,-135,.114,.018,362);
  for(let j=0;j<43;j++)box(street,ivory,k*4.32,-12.99,-8*j,.18,.017,4);
  for(let j=0;j<16;j++){
   const z=10-j*21;
   rod(street,steel,[k*9.87,-13,z],[k*9.87,-6.78,z],.107);
   rod(street,steel,[k*9.87,-6.78,z],[k*7.55,-6.22,z],.082);
   box(street,warm,k*7.55,-6.22,z,1.08,.12,.43);
   if(j%4===0){
     box(street,gold,k*7.37,-6.98,z,.64,1.53,.5);
     for(let i=0;i<3;i++)orb(street,i===0?red:black,k*7.37,-6.47-i*.48,z+.28,.18,.18,.095);
   }
  }
 }
 for(let j=0;j<5;j++)for(let k=-7;k<=7;k++)box(street,ivory,k*1.28,-12.98,-38-j*64,.67,.023,3.17);
 return batch(street);
}
function towers(scene){
 let seed=135,rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const block=group(scene);
 const materials=[['#565667','#272f45'],['#44495f','#738190'],['#7a6a66','#2d3548'],['#3d4859','#1c2c41']].map(([frame,win])=>{
  const map=canvasMap(256,1024,c=>{
    c.fillStyle=frame;c.fillRect(0,0,256,1024);
    for(let j=0;j<64;j++)for(let i=0;i<16;i++){
      c.fillStyle=rand()<.088?'#f1be77':win;c.fillRect(i*16+1,j*16+3,13,10);
      c.fillStyle='#24314655';c.fillRect(i*16+2,j*16+3,13,2);
    }
  });
  return new T.MeshStandardMaterial({map,metalness:.35,roughness:.43});
 });
 for(let j=0;j<180;j++){
   const x=(j%2?1:-1)*(32+rand()*126),z=37-rand()*501,h=27+rand()*94,w=10+rand()*21;
   box(block,materials[j%4],x,h*.5-31,z,w,h,15);box(block,steel,x,h-30,z,w*.67,2.4,10);
   if(j%4===0)rod(block,steel,[x,h-30,z],[x,h-21,z],.19);
 }
 for(let j=0;j<17;j++){
  const h=25+rand()*47;box(block,materials[j%4],(j-8)*15,h/2-26,-385-rand()*39,14,h,19);
 }
 return batch(block);
}
export async function buildCity(scene){
 const [deco,office,ruins,ny,crane,cab]=await Promise.all(['art-deco-skyscraper','glass-office-building','ruined-skyscraper','new-york-city-building','skyscraper-under-construction','yellow-taxi-cab'].map(model));
 const mats=[ny,office,deco,ruins,crane,cab];
 for(const g of mats){
   const b=new T.Box3().setFromObject(g),q=b.getSize(V());
   g.userData.size=q;g.userData.center=b.getCenter(V());
   g.traverse(o=>{if(o.isMesh){o.material.roughness=.78;o.material.envMapIntensity=.61;o.material.metalness=.54;o.material.color.multiplyScalar(.68)}});
 }
 function place(src,p,x,y,z,w,h,d,turn=0){
   const g=src.clone(),root=group(p,x,y,z),size=src.userData.size;
   g.scale.set(w/size.x,h/size.y,d/size.z);
   g.position.copy(src.userData.center).multiply(g.scale).negate();g.position.y+=h*.5;
   root.rotation.y=turn;root.add(g);return root;
 }
 const detail=details(scene),street=avenue(scene),far=towers(scene),river=group(scene);
 box(river,paint(0x226380,.65,.21),0,-13,-135,159,.4,375);
 for(const k of [-1,1]){
   box(river,steel,k*11,-11,-135,2,1,376);
   for(let j=0;j<2;j++){
     const z=-42-j*165;
     box(river,brick,k*12,4,z,2.3,43,3.8);
     box(river,brick,0,23,z,25,1,3.7);
     for(let n=0;n<24;n++){
       const pt=m=>[k*12,18-27*Math.sin(m*Math.PI/24),z-m*6.86];
       rod(river,brick,pt(n),pt(n+1),.17);
       rod(river,steel,pt(n),[k*12,-11,z-n*6.86],.056);
     }
   }
 }
 batch(river);
 const blocks=[];
 for(let j=0;j<16;j++)for(const k of [-1,1]){
   const z=9-j*22,src=[ny,office,ruins,deco,office,crane,ny][(j+(k===1?2:0))%7];
   const o=place(src,scene,k*22,-14,z,19.4,src===deco?95:src===ruins?28:33+12*Math.sin(j*3.47+k),19.8,k*Math.PI/2);
   blocks.push({z,o,k});
 }
 const cabs=Array.from({length:7},(_,i)=>place(cab,scene,(i%2?1:-1)*(2+i%3*2),-13,3-43*i,2.05,1.65,4.55,i*.25));
 const station=group(scene);terminal(station);batch(station);
 const gateRoot=[group(scene)];
 const taxi=place(cab,scene,0,0,0,1.94,1.71,4.34);
 const rift=portal(scene);
 const deck=group(scene);
 const asphalt=paint(0x39445a,.18,.84);
 box(deck,asphalt,0,-.36,0,38,.72,6.2);
 box(deck,steel,0,-.82,2.86,38,.44,.45);
 box(deck,gold,0,.012,2.76,38,.02,.13);
 box(deck,steel,0,.52,-2.9,38,.18,.14);
 for(let i=-6;i<=6;i++){
   box(deck,ivory,i*3,.015,-1.24,1.62,.03,.085);
   box(deck,steel,i*3,.25,-2.9,.095,.62,.095);
   box(deck,warm,i*3,.61,-2.9,.26,.09,.17);
   if(i%3===0)box(deck,sand,i*3,-7,0,1.54,12.5,4.47);
 }
 batch(deck);
 const shade=new T.Mesh(new T.CircleGeometry(1,32),new T.MeshBasicMaterial({color:0x091323,transparent:true,opacity:.56,depthWrite:false}));
 shade.rotation.x=-Math.PI/2;shade.scale.set(2.2,1.04,1);scene.add(shade);
 const target=group(scene);
 const waterMat=new T.ShaderMaterial({uniforms:{seconds:{value:0}},vertexShader:'varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`
 varying vec3 v;uniform float seconds;
 void main(){vec3 q=normalize(v-cameraPosition);float r=sin(3.3*v.z+seconds*1.3+sin(v.x*.75+v.z*.46))+cos(6.*v.z-seconds*2.1+sin(v.x*1.23+v.z*2.1));
 vec3 c=mix(vec3(.012,.045,.092),vec3(.16,.37,.49),pow(1.+q.y,3.));
 c+=vec3(.2,.43,.53)*pow(abs(r)*.5,6.)+vec3(.83,.51,.27)*exp(-abs(q.x+.16)*14.)*pow(abs(r)*.5,3.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 const water=add(scene,new T.Mesh(new T.PlaneGeometry(175,386),waterMat),0,-12.715,-136);water.rotation.x=-Math.PI/2;
 const gates=[];
 function makeGates(zone){
  for(const root of gateRoot){
   for(const child of root.children)child.geometry.dispose();
   root.clear();
   if(zone===1||zone===3){
     for(const k of [-1,1]){
       box(root,black,0,k*6.32,0,42,.37,4.13);
       box(root,black,0,k*3.19,0,42,.21,3.89);
       for(let u=-7;u<=7;u++){
        const xx=u*3;
        box(root,black,xx,k*4.76,1.82,.17,3.08,.25);
        box(root,warm,xx,k*3.46,1.98,.48,.118,.028);
        box(root,steel,xx,k*6.94,1.55,.088,1.34,.119);
       }
       box(root,steel,0,k*7.52,1.55,42,.093,.124);
       box(root,steel,0,k*4.76,0,42,3.25,3.5);
       box(root,red,0,k*3.202,1.78,42,.095,.08);
       for(let j=-10;j<10;j++)rod(root,brick,[j*2,k*3.31,1.79],[j*2+2,k*5.5,1.79],.135);
       if(zone===3){
         box(root,black,k*10.1,0,0,13.1,6.4,3.4);
         for(let j=0;j<6;j++){
           const x=k*(4.91+j*2.25);
           box(root,sand,x,0,1.72,1.88,6.32,.24);
           box(root,glass,x,.42,1.85,1.57,4.45,.14);
           for(let r=0;r<5;r++)box(root,steel,x,r*.94-1.43,1.94,1.56,.074,.13);
           box(root,warm,x,2.92,1.93,1.67,.12,.12);
         }
         box(root,red,k*3.6,0,1.76,.081,6.3,.1);
       }
     }
   }
   if(zone===2)for(const k of [-1,1]){
     box(root,gold,k*10.2,0,0,13.8,10,3);
     for(let j=0;j<18;j++)box(root,brick,k*(3.65+j*.74),0,1.5,.2,9.8,.15);
     box(root,red,k*3.42,0,1.62,.12,10,.086);
     for(const sign of [-1,1]){
       box(root,black,k*10.2,sign*4.9,1.55,13.86,.36,.24);
       box(root,steel,k*4.08,sign*2.12,1.63,.22,4.5,.23);
       for(let j=0;j<9;j++)box(root,warm,k*(4.1+j*1.47),sign*4.92,1.682,.82,.174,.07);
     }
     for(let j=0;j<3;j++)box(root,steel,k*4.53,-3+j*3,1.74,.89,.31,.26);
     box(root,black,k*6.62,1.38,1.64,2.5,1.36,.137);
     for(let k2=0;k2<4;k2++)box(root,warm,k*6.62,1.01+.264*k2,1.723,2.13,.096,.05);
     rod(root,steel,[k*6,5,0],[k*6,27,0],.086);
   }
   if(zone===5||zone===4||zone===0)for(let j=0;j<9;j++){
     const arm=group(root);arm.rotation.z=j*.69813;box(arm,black,7,0,0,6.3,.69,1.1);
     box(arm,blue,7,.32,.58,6.3,.091,.121);
   }
   if(root.children.length)batch(root);
  }
  gates[0]=zone;
 }
 const skyline=new T.TextureLoader().load('./assets/sky.jpg',t=>{t.mapping=T.EquirectangularReflectionMapping;scene.environment=t;scene.environmentIntensity=.94});
 skyline.colorSpace=T.SRGBColorSpace;
 const sky=new T.Mesh(new T.SphereGeometry(466,30,22),new T.ShaderMaterial({uniforms:{photo:{value:skyline},tint:{value:new T.Color()}},side:T.BackSide,depthWrite:false,
 vertexShader:'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 dir; uniform sampler2D photo;uniform vec3 tint;
 void main(){vec3 d=normalize(dir);vec2 uv=vec2(atan(d.x,-d.z)*.159155+.64,asin(d.y)*.31831+.53);
 vec3 cloud=texture2D(photo,uv).rgb;
 vec3 col=mix(vec3(1.,.56,.28),vec3(.073,.19,.38),smoothstep(-.06,.34,d.y))*(.68+cloud*1.17);
 col+=vec3(1.,.46,.11)*exp(-distance(d,normalize(vec3(-.18,.13,-1.)))*7.);
 gl_FragColor=vec4(col*tint,1.);
 #include <colorspace_fragment>
 }`}));
 scene.add(sky);
 return {target,rift,taxi,shade,update(s,camera,web){
   const {zone,t,d}=s;detail(s);
   sky.position.copy(camera.position);sky.material.uniforms.tint.value.setHex([0xffeee3,0xbcdfff,0xffc4a2,0xe4b8ad,0x7e9aff,0xef9fb8][zone]);
   scene.fog.color.setHex([0xa0a4af,0x92bccd,0xc9a98d,0x9592aa,0x667395,0xbb7283][zone]);
   water.visible=zone===1;waterMat.uniforms.seconds.value=t;street.visible=zone!==1;river.visible=zone===1;
   station.visible=zone===3;station.position.z=-291;station.position.y=1.8;
   for(const {o,k,z} of blocks){o.position.x=k*(zone===1?48:zone===4?27:22);o.position.y=(zone===4?-33:-14);o.visible=zone!==1&&z<-d+21&&z>-d-114}
   for(const c of cabs)c.visible=zone!==1&&zone!==4&&Math.abs(c.position.z+d)<54;
   if(zone!==gates[0])makeGates(zone);
   gateRoot.forEach((o,i)=>{
    const g=s.gate;o.visible=!web&&s.kind==='T'&&s.left>-.7;
    o.position.set(g.x,g.y,-g.z);if(zone>=4||!zone)o.rotation.z=t*.66;else o.rotation.z=0;
   });
   target.visible=false;
   deck.visible=(s.kind==='S'||s.step==='guard')&&s.mode!=='won';shade.visible=false;
   if(s.kind==='S')deck.position.set(0,-2,-d-23.5);
   if(s.step==='guard')deck.position.set(0,s.cab.y-.75,-d-s.cab.z);
   const g=s.gate;target.position.set(g.x,g.y,-g.z);

   rift.mat.uniforms.clock.value=t;rift.root.rotation.z=t*.38;
   if(!web){
     rift.root.position.set(1+3*Math.sin(d*.024),21+Math.sin(d*.037)*4,-d-84);rift.root.scale.setScalar(19.6+1.7*Math.cos(d*.04));
   }
 }};
}
