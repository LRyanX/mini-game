import {file} from './world.js'
const ctx=new AudioContext({latencyHint:'interactive'}),master=ctx.createGain(),bus=ctx.createDynamicsCompressor()
master.connect(bus).connect(ctx.destination)
const samples={}
export let origin=0,muted=false
export function prepare(){
 return Promise.all('concert bell tok bang barrage finale oops tick crowd wind'.split(' ').map(async k=>{
  let r=await fetch(file(k+'.wav'));samples[k]=await ctx.decodeAudioData(await r.arrayBuffer())
 }))
}
export function play(k,t,vol=.35,pan=0,rate=1){
 const a=ctx.createBufferSource(),g=ctx.createGain(),p=ctx.createStereoPanner()
 a.buffer=samples[k];a.playbackRate.value=rate;g.gain.value=vol;p.pan.value=pan
 a.connect(g).connect(p).connect(master)
 const at=Math.max(ctx.currentTime,origin+t)
 if(k==='concert'){g.gain.setValueAtTime(vol,at+84.5);g.gain.linearRampToValueAtTime(0,at+85.97)}
 a.start(at)
}
export function begin(){
 ctx.resume();origin=ctx.currentTime+.05
 play('concert',0,.67);play('crowd',0,.32);play('bell',0,.29)
 for(let i=0;i<10;i++)play('tick',64+i,.43,0,1+i*.037)
 for(let i=0;i<4;i++)play('crowd',18*(i+1),.18)
 play('finale',74,.63);play('crowd',74,.52);play('barrage',74,.4)
 play('barrage',78.5,.45);play('crowd',82,.36)
}
export function now(){return Math.max(0,ctx.currentTime-origin)}
export function mute(){
 muted=!muted;master.gain.setTargetAtTime(muted?0:1,ctx.currentTime,.015)
}
document.addEventListener('visibilitychange',()=>{if(origin)document.hidden?ctx.suspend():ctx.resume()})

