// Exercise pose and mesh updates without a browser. Chrome is used separately
// for real shaders, projection screenshots and touch events.
import {registerHooks} from 'node:module';
import {Run} from '../src/mission.js';
import {choose} from './pilot.mjs';
import assert from 'node:assert/strict';
registerHooks({resolve(name,context,next){
 if(name==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.js',import.meta.url).href};
 return next(name,context)
}});
globalThis.document={createElement:()=>({getContext:()=>({
 createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
})})};
const T=await import('three');
const {action}=await import('../src/action.js');
const {arenaArt}=await import('../src/arena-art.js');
const scene=new T.Scene(),paint=arenaArt(scene),camera=new T.PerspectiveCamera(64,.5,.1,512);
const h={spider:new T.Group(),iron:new T.Group(),palm:()=>new T.Vector3(),hand:()=>new T.Vector3()};
function finite(...args){
 for(const a of args)if(a?.isVector3)assert(a.toArray().every(Number.isFinite),player.step)
}
const pool=()=>Array.from({length:12},()=>new T.Group());
const objects={mob:pool(),bubbles:pool(),hits:Array.from({length:10},()=>({show:finite}))};
const player=new Run(()=>{},()=>.37);
for(let i=0;i<2700&&player.mode!=='won';i++){
 const p=choose(player);
 if(p)player.held?player.drag({...p}):player.begin({...p});
 else player.release();
 for(let n=0;n<10;n++)player.tick(1/90);
 camera.position.set(0,1.46,8.1-player.d);camera.lookAt(0,.63,-16-player.d);camera.fov=64;
 if(player.kind==='C')continue;
 action(player,h,camera,64);
 paint(player,h,{...objects,line:finite,beam:finite,bolt:finite,mark:finite});
 finite(h.iron.position,h.spider.position,camera.position);
 for(const g of scene.children)if(g.visible)finite(g.position,g.scale);
 if(player.step==='sling'&&player.held&&player.aligned){
  const dir=new T.Vector3(0,1,0).applyQuaternion(h.iron.quaternion);
  assert.equal(Math.sign(dir.x),player.field.target);
  assert.equal(Math.sign(h.iron.position.x),player.field.target)
 }
}
assert.equal(player.mode,'won');
console.log('Battle poses, slingshot heading and visible geometry passed');
