import {Score} from './score.js';

const sounds={
 step:[[192,91,.14,.10,'triangle'],[86,50,.19,.11,'sine',.03]],
 plate:[[344,166,.22,.09,'triangle'],[76,39,.31,.12,'sine',.035]],
 boot:[[81,52,.11,.034,'triangle']],
 turn:[[268,106,.40,.11,'triangle'],[108,76,.22,.09,'sine',.17]],
 windup:[[352,128,.58,.092,'sawtooth'],[135,60,.70,.10,'triangle',.22]],
 rearWindup:[[2050,530,.59,.19,'noise'],[420,155,.25,.11,'triangle',.20],[116,54,.24,.15,'triangle',.31],[105,46,.25,.13,'triangle',.54]],
 rush:[[119,76,.25,.18,'triangle'],[75,36,.27,.14,'sine',.035]],
 rearRush:[[1030,390,.16,.10,'noise'],[133,58,.24,.19,'triangle']],
 passed:[[525,280,.14,.064,'noise'],[108,57,.20,.10,'triangle'],[440,220,.21,.029,'noise',.23]],
 hit:[[112,49,.36,.22,'sawtooth'],[86,34,.52,.15,'triangle',.025]],
 door:[[99,175,.31,.10,'triangle'],[172,274,.39,.12,'sine',.15]],
 music:[[784,769,.34,.105,'sine'],[983,939,.38,.105,'triangle',.16],[667,615,.51,.09,'sine',.35]],
 steam:[[812,100,.65,.12,'sawtooth'],[1180,497,.37,.07,'triangle',.17]],
 wheel:[[173,109,.45,.13,'triangle'],[78,44,.44,.13,'sine',.22]],
 escapeLatch:[[188,76,.26,.14,'triangle'],[332,275,.16,.09,'triangle',.1],[421,385,.23,.07,'sine',.19]],
 escapeLift:[[87,193,.72,.10,'triangle'],[330,440,.54,.057,'sine',.12],[494,660,.65,.066,'sine',.31],[660,836,.77,.055,'triangle',.48]],
 ending:[[220,254,.5,.085,'sine'],[330,394,.73,.094,'sine',.16],[660,702,1.02,.068,'triangle',.29]],
};
export function directionTo(listener,x,z){
 const dx=x-listener.x,dz=z-listener.z,yaw=listener.yaw;
 return {side:dx*Math.cos(yaw)+dz*Math.sin(yaw),front:dx*Math.sin(yaw)-dz*Math.cos(yaw)};
}

export class Sound {
 constructor(){this.voices=new Set();this.listener={x:0,z:0,yaw:0};}
 wake(){
  if(!this.ctx){
   const Context=window.AudioContext??window.webkitAudioContext;
   if(!Context)return;
   this.ctx=new Context();
   this.master=this.ctx.createGain();
   this.master.gain.value=.78;
   this.master.connect(this.ctx.destination);
   this.score=new Score(this.ctx,this.master);
   this.noise=this.ctx.createBuffer(1,this.ctx.sampleRate,this.ctx.sampleRate);
   const data=this.noise.getChannelData(0);
   for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
  }
  if(this.ctx.state==='suspended')void this.ctx.resume().catch(()=>{});
 }
 pose(x,z,yaw){
  this.listener={x,z,yaw};
  for(const voice of this.voices)this.position(voice);
 }
 position({x,z,stereo,filter},initial=false){
  const {side,front}=directionTo(this.listener,x,z);
  const pan=side/Math.max(1.8,Math.hypot(side,front)*.86);
  const cutoff=front<-.25?1370:7200;
  if(initial){
   stereo.pan.value=Math.min(.86,Math.max(-.86,pan));
   filter.frequency.value=cutoff;
  }else{
   const t=this.ctx.currentTime;
   stereo.pan.setTargetAtTime(Math.min(.86,Math.max(-.86,pan)),t,.045);
   filter.frequency.setTargetAtTime(cutoff,t,.075);
  }
 }
 at(id,x,z,strength=1){this.play(id,strength,{x,z});}
 play(id,strength=1,source=null){
  if(this.ctx?.state!=='running'||this.muted)return;
  if(['rearWindup','windup','rearRush','hit','passed'].includes(id))this.score.duck(id==='rearWindup'?1.27:.52);
  const ctx=this.ctx,at=ctx.currentTime+.008,stereo=ctx.createStereoPanner();
  stereo.connect(this.master);
  let voice,input=stereo;
  if(source){
   const filter=ctx.createBiquadFilter();
   filter.type='lowpass';
   filter.connect(stereo);
   input=filter;
   voice={...source,stereo,filter};
   this.position(voice,true);
   this.voices.add(voice);
  }
  let life=0;
  for(const [pitch,finish,length,gain,shape,offset=0] of sounds[id]){
   const volume=ctx.createGain(),start=at+offset;
   volume.gain.setValueAtTime(.001,start);
   volume.gain.linearRampToValueAtTime(gain*strength,start+.026);
   volume.gain.exponentialRampToValueAtTime(.001,start+length);
   let generator;
   if(shape==='noise'){
    generator=ctx.createBufferSource();
    generator.buffer=this.noise;
    const band=ctx.createBiquadFilter();
    band.type='bandpass';
    band.frequency.setValueAtTime(pitch,start);
    band.frequency.exponentialRampToValueAtTime(finish,start+length);
    generator.connect(band).connect(volume);
   }else{
    generator=ctx.createOscillator();
    generator.type=shape;
    generator.frequency.setValueAtTime(pitch,start);
    generator.frequency.exponentialRampToValueAtTime(finish,start+length);
    generator.connect(volume);
   }
   volume.connect(input);
   generator.start(start);
   generator.stop(start+length+.026);
   life=Math.max(life,length+offset);
  }
  setTimeout(()=>{
   this.voices.delete(voice);
   if(voice)voice.filter.disconnect();
   stereo.disconnect();
  },(life+.12)*1000);
 }
}
