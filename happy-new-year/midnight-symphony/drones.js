import * as T from 'three'
import {V,canvasTex} from './lights.js'
import {clamp} from './show.mjs'
function outline(s){
 let c=canvasTex(256,66,g=>{
  g.font='900 74px Arial';g.textAlign='center';g.fillStyle='white';g.fillText(s,128,60)
 })
 let data=c.image.getContext('2d').getImageData(0,0,256,66).data,pts=[]
 for(let x=0;x<256;x+=2)for(let y=0;y<66;y+=2)
  if(data[(x+y*256)*4+3]>136)pts.push([(x-128)/163,(33-y)/163])
 c.dispose()
 return pts
}
export function drones(scene){
 let forms=['2026','2027'].map(outline),n=Math.max(...forms.map(p=>p.length))
 let g=new T.BufferGeometry(),data=new Float32Array(n*3)
 g.setAttribute('position',new T.BufferAttribute(data,3))
 let m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},size:{value:1}},
 vertexShader:`uniform float t,size;varying float z;
 void main(){z=sin(22.*position.x+10.*t+position.y*5.);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 gl_PointSize=size*(1.+.13*z);}`,
 fragmentShader:`varying float z; void main(){float d=length(gl_PointCoord-.5);
 gl_FragColor=vec4(mix(vec3(1.,.55,.02),vec3(1.,1.,.77),smoothstep(-.3,.8,z)),1.-smoothstep(.24,.49,d));}`})
 let o=new T.Points(g,m);o.frustumCulled=false;o.renderOrder=15;scene.add(o)
 return (t,camera,zoom,w)=>{
  o.visible=t>=72&&t<81.3
  if(!o.visible)return
  const q=clamp((t-72.87)/1.13),a=1-clamp((t-72)/.8)+Math.sin(q*Math.PI)*.53+clamp((t-78.3)/3)*1.4
  m.uniforms.t.value=t;m.uniforms.size.value=clamp(w*.0112,2.4,12)
  const d=12,sz=d*.68/zoom
  for(let i=0;i<n;i++){
   const [x,y]=forms[0][i%forms[0].length],[xx,yy]=forms[1][i%forms[1].length]
   data[3*i]=sz*(x+(xx-x)*q+Math.sin(11*i+.82*t)*a)
   data[3*i+1]=sz*(y+(yy-y)*q+Math.cos(i*9+t)*a*.63)
   data[3*i+2]=.11*Math.cos(t+i*.17)+a*Math.sin(i*5)*3
  }
  g.attributes.position.needsUpdate=true
  o.quaternion.copy(camera.quaternion)
  o.position.set(0,d*.241/(camera.aspect*zoom),-d).applyQuaternion(camera.quaternion).add(camera.position)
 }
}

