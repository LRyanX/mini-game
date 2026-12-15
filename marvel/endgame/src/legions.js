import * as T from 'three';
import {add,V} from './art.js';
import {fronts,contact,center} from './line.js?en02';
const pi=Math.PI,sat=x=>Math.min(1,Math.max(0,x)),step=x=>sat(x)**2*(3-2*sat(x));
const rows=26,n=rows*fronts;
// Share UV-mapped suit meshes with the main cast. Per-instance stride,
// guard, palette and stagger drive the same geometry across all acts.
export function troop(scene,ally,actors,limit=n){
 const source=actors[ally?'rhodes':'scout'];
 let body;
 source.root.traverse(o=>{if(o.isSkinnedMesh&&!body)body=o});
 const g=body.geometry.clone(),pos=g.attributes.position,ctrl=[];
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
  const d=x>0?1:-1;
  const arm=Math.abs(x)>.24&&y>.79&&y<1.82;
  const leg=y<.97&&!arm;
  ctrl.push(arm?d*2:leg?d:0);
  if(!ally){
   const bulk=y>1.68?.92:y>1.04?1.22:1;
   pos.setXYZ(i,x*bulk,y*.95,z*1.15+(y>1.54?(y-1.54)*.37:0))
  }
 }
 g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight');
 g.setAttribute('pivot',new T.Float32BufferAttribute(ctrl,1));
 const gait=new T.InstancedBufferAttribute(new Float32Array(limit*3),3);
 g.setAttribute('gait',gait);
 const mat=new T.MeshPhongMaterial({map:body.material.map,shininess:34,specular:0x807879,side:T.DoubleSide});
 mat.customProgramCacheKey=()=>ally?'allied-ranks':'hostile-ranks';
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying float variation;attribute float pivot;attribute vec3 gait;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   variation=fract(float(gl_InstanceID)*.618);
   float arm=step(1.5,abs(pivot));
   float height=mix(.94,1.63,arm);
   float angle=(1.-arm*1.72)*sign(pivot)*gait.x+arm*gait.y;
   vec2 origin=vec2(height,0.);
   if(arm>.5){
    transformed.x=sign(pivot)*(.26+(abs(transformed.x)-.26)*.58);
    transformed.z+=max(0.,1.37-transformed.y)*.82;
   }else if(abs(pivot)>.5){
    float knee=max(0.,-sign(pivot)*gait.x)*.93;
    if(transformed.y<.51){
     transformed.yz=mat2(cos(knee),sin(knee),-sin(knee),cos(knee))*(transformed.yz-vec2(.51,0.))+vec2(.51,0.);
    }
   }
   float co=cos(angle),si=sin(angle);
   transformed.yz=mat2(co,si,-si,co)*(transformed.yz-origin)+origin;
   transformed.y+=gait.z;
  `);
  shader.fragmentShader='varying float variation;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    float shade=dot(diffuseColor.rgb,vec3(.42,.43,.15));
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(shade),.48);
    diffuseColor.rgb*=${ally?'mix(vec3(.38,1.32,2.93),vec3(.74,1.29,1.78),variation)':'mix(vec3(2.1,.61,.45),vec3(1.15,.73,.94),variation)'};
  `)
 };
 const o=add(scene,new T.InstancedMesh(g,mat,limit));
 o.frustumCulled=false;o.visible=false;o.instanceMatrix.setUsage(T.DynamicDrawUsage);
 return {o,gait}
}
export function legions(scene,actors){
 const squads=[troop(scene,true,actors),troop(scene,false,actors)],tmp=new T.Object3D();
 return function draw(s){
  for(const q of squads)q.o.visible=s.stage===1;
  if(s.stage!==1)return;
  const l=s.line,t=s.t;
  for(let side=0;side<2;side++){
   const {o,gait}=squads[side],sign=side?-1:1;let k=0;
   for(let i=0;i<fronts;i++){
    const xx=(i-10)*1.7;
    for(let j=0;j<rows;j++){
     const id=i*rows+j,phase=id*43.18+side*3.89,seed=Math.sin(phase),a=t*13.2+phase;
     const offset=j*1.66+(j?seed*.41:0),wing=Math.abs(xx);
     const delay=side?0:Math.max(0,(j-3)*.067+Math.abs(Math.sin(i*2.3))*.46);
     const gap=(contact-t)*4.67+Math.sin(i*2.6)*1.34+(side?0:delay*1.64);
     const free=Math.max(0,Math.min(side?27:19,gap));
     const inFight=gap<.2;
     const spread=step((t-1.15-delay)/1.26);
     let x=xx+Math.sin(phase*2.31)*.37+Math.sin(t*1.84+phase)*.19;
     let z=l.edge[i]+sign*(.59+offset+free);
     const cycle=Math.sin(phase+6*t);
     if(inFight){
      z+=sign*(cycle*.29+Math.sin(t*2+phase)*.23);
      x+=Math.sin(a*.55)*.25;
      if(j<2){
       z-=sign*.33*Math.max(0,cycle);
       x+=.45*Math.sin(phase+t*1.77);
      }
     }
     if(!side){
      if(spread<.03||z>34)continue;
      z+=Math.max(0,3.2-t)*1.23;
      if(t>5.6&&Math.abs(x-l.x)<2.45&&z>l.z+1.4&&z<l.z+16)continue;
      if(j<3&&Math.abs(x-l.x)<1.74)continue
     }
     let size=(side?.98:.88)+seed*.091,y=0,spin=0;
     if(!side)size*=spread;
     if(side&&inFight){
      let fly=-1;
      for(const w of l.waves){
       if(Math.abs(x-w.x)>w.size*3.14||Math.abs(z-w.z)>w.size*3.36)continue;
       fly=t-w.at-Math.abs(x-w.x)*.044
      }
      if(s.finish)fly=2.42-s.finish-Math.abs(x)*.037-j*.034;
      if(fly>0){
       if(fly<1.07){
        x+=seed*3*fly;z-=fly*6.4;y=fly*(10.45+seed*3.3-fly*10.6);
        spin=fly*6;size*=1-step((fly-.66)/.42)
       }else if(s.finish)continue;
       else size*=step((fly-1.06)/.5)
      }
     }
     if(!side&&t>5.6&&z>l.z+3.6&&Math.abs(x)<8.2)size*=.84;
     if(!side&&t>6.7&&z>l.z+3.6&&j%4!==0){
      const v=(j*1.66+(t-6.7)*-3.35+80)%20;
      if(v<1.4||v>16.4)continue;
      z=l.edge[i]+v+2.54;size*=step((v-1.4)/1.32)*step((16.4-v)/2.3)
     }
     if(!side&&inFight&&j<2){
      const recoil=(t+id*.617)%4.82;
      if(recoil<.78&&Math.abs(x-l.x)>2.55){
       spin=-recoil*2.48;y=Math.max(0,4*recoil-6.3*recoil*recoil);z+=2.62*recoil;
       size*=1-step((recoil-.42)/.36)
      }else if(recoil<1.28&&recoil>.78)size*=step((recoil-.78)/.5)
     }
     if(!side&&s.finish)z-=(2.42-s.finish)*5;
     if(size<.015||Math.abs(x)>13&&j>10||z<-29&&j%2)continue;
     if(l.film&&Math.abs(x-l.film.x)<3.8&&Math.abs(z-l.film.z)<10)continue;
     tmp.position.set(x,y,z);tmp.rotation.set(spin+(inFight?.23*cycle:.17),side?.14*seed:pi+seed*.11,spin*.47,'YXZ');
     tmp.scale.setScalar(size);tmp.updateMatrix();
     o.setMatrixAt(k,tmp.matrix);
     const gaitSize=inFight?.23:t<2.7?.1:.84;
     gait.setXYZ(k++,Math.sin(a)*gaitSize,inFight&&j<3?-.46-cycle*.56:Math.sin(phase)*.21+.12,.11*Math.abs(Math.sin(a))*gaitSize)
    }
   }
   o.count=k;gait.needsUpdate=true;o.instanceMatrix.needsUpdate=true
  }
 }
}
