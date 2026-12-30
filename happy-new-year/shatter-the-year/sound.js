let ac,main,loop,muted=false
const files='waltz collapse draw ice rain tok wind tick bell gong bang barrage finale crowd'.split(' '),bank={},playing=new Set(),history={}
const raw=files.map(async k=>[k,await (await fetch('assets/'+k+'.wav')).arrayBuffer()])
export function start(){
 if(ac){ac.resume();if(!loop)music();return}
 ac=new AudioContext();main=ac.createGain();main.gain.value=muted?0:.86
 let limiter=ac.createDynamicsCompressor();main.connect(limiter).connect(ac.destination)
 for(let r of raw)r.then(async ([k,a])=>{bank[k]=await ac.decodeAudioData(a);if(k==='waltz')music()})
}
export function play(key,vol=1,pan=0,rate=1,repeat=false){
 if(!bank[key]||ac.currentTime-(history[key]??-1)<.085)return
 history[key]=ac.currentTime;let b=ac.createBufferSource(),g=ac.createGain(),p=ac.createStereoPanner()
 b.buffer=bank[key];g.gain.value=vol;p.pan.value=Math.min(1,Math.max(-1,pan));b.playbackRate.value=rate
 b.loop=repeat;b.connect(g).connect(p).connect(main);playing.add(b);b.onended=()=>playing.delete(b);b.start()
 return {b,g}
}
function music(){if(!loop)loop=play('waltz',.29,0,1,true)}
export function duck(n){if(loop)loop.g.gain.setTargetAtTime(n,ac.currentTime,.14)}
export function stop(){for(let b of playing)b.stop();playing.clear();loop=null;for(let k in history)delete history[k]}
document.querySelector('#sound').onclick=e=>{muted=!muted;start();e.currentTarget.classList.toggle('muted',muted);e.currentTarget.setAttribute('aria-label',muted?'Unmute':'Mute');main.gain.setTargetAtTime(muted?0:.86,ac.currentTime,.03)}
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume()})
