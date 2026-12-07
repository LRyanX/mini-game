import {Score} from './score.js';

const patterns={
 motor:[['triangle',76,62,0,.36,.025]],
 brake:[['noise',530,290,0,.15,.065],['sine',88,45,0,.15,.046]],
 turn:[['noise',780,350,0,.10,.055],['triangle',173,108,.06,.08,.047]],
 knock:[['noise',610,270,0,.24,.14],['sine',109,47,0,.21,.18],['triangle',214,126,.09,.16,.07],['noise',900,430,.19,.15,.10]],
 step:[['noise',490,185,0,.17,.15],['sine',86,46,0,.18,.18],['triangle',177,116,.08,.13,.052]],
 grab:[['noise',1720,460,0,.29,.14],['sine',55,32,.06,.46,.15],['triangle',371,203,.03,.35,.095]],
 relay:[['noise',1370,680,0,.12,.10],['triangle',217,185,.07,.15,.055]],
 block:[['noise',1500,720,0,.24,.16],['triangle',411,145,0,.29,.14],['triangle',613,256,.044,.25,.09]],
 arc:[['noise',1940,810,0,.43,.135],['sawtooth',142,93,0,.33,.055]],
 arcClear:[['sine',520,650,0,.18,.07]],
 dock:[['sine',330,345,0,.30,.08],['triangle',520,530,.13,.22,.055],['sine',660,694,.26,.34,.08]],
 beam:[['triangle',280,242,0,.12,.09],['triangle',250,223,.17,.13,.08]],
 harm:[['noise',2000,250,.095,.53,.23],['sawtooth',138,48,.065,.48,.14],['sine',86,34,.14,.72,.19],['noise',960,410,.32,.45,.13]],
 roof:[['sine',196,196,0,1.00,.11],['triangle',294,295,.12,.83,.06],['sine',392,393,.23,1.03,.08],['sine',494,491,.49,1.06,.07],['triangle',587,586,.74,1.22,.048]],
};

export class Sound{
 constructor(){this.muted=false;}
 open(){
  if(this.context){
   this.context.resume().catch(()=>{});
   return;
  }
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{this.context=new Audio();}catch{return;}
  const ac=this.context;
  this.out=ac.createGain();
  this.out.gain.value=this.muted?0:.67;
  this.out.connect(ac.destination);
  this.score=new Score(ac,this.out);
  this.noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
  const channel=this.noise.getChannelData(0);
  for(let i=0;i<channel.length;i++)channel[i]=Math.random()*2-1;
  this.hum=ac.createGain();
  this.hum.gain.value=0;
  this.hum.connect(this.out);
  for(const [type,hz] of [['triangle',56],['sine',109],['sine',113]]){
   const voice=ac.createOscillator();
   voice.type=type;
   voice.frequency.value=hz;
   voice.connect(this.hum);
   voice.start();
  }
  ac.resume().catch(()=>{});
 }
 mute(value){
  this.muted=value;
  if(this.out)this.out.gain.setTargetAtTime(value?0:.67,this.context.currentTime,.03);
 }
 ambience(level){
  if(!this.hum||Math.abs((this.ambienceLevel??0)-level)<.002)return;
  this.ambienceLevel=level;
  this.hum.gain.setTargetAtTime(level,this.context.currentTime,.23);
 }
 play(kind,pan=0,volume=1){
  if(this.muted||this.context?.state!=='running')return;
  if(['knock','grab','arc','block','harm'].includes(kind))this.score.duck(.63);
  const ac=this.context,voices=patterns[kind];
  if(!voices)return;
  const seat=ac.createStereoPanner();
  seat.pan.value=pan;
  seat.connect(this.out);
  const now=ac.currentTime;
  let end=0;
  for(const [type,from,to,offset,duration,gain] of voices){
   const start=now+offset;
   const envelope=ac.createGain();
   envelope.gain.setValueAtTime(.0001,start);
   envelope.gain.exponentialRampToValueAtTime(gain*volume,start+.014);
   envelope.gain.exponentialRampToValueAtTime(.0001,start+duration);
   envelope.connect(seat);
   let source;
   if(type==='noise'){
    source=ac.createBufferSource();
    source.buffer=this.noise;
    const filter=ac.createBiquadFilter();
    filter.type='bandpass';
    filter.Q.value=.8;
    filter.frequency.setValueAtTime(from,start);
    filter.frequency.exponentialRampToValueAtTime(to,start+duration);
    source.connect(filter).connect(envelope);
   }else{
    source=ac.createOscillator();
    source.type=type;
    source.frequency.setValueAtTime(from,start);
    source.frequency.exponentialRampToValueAtTime(to,start+duration);
    source.connect(envelope);
   }
   source.start(start);
   source.stop(start+duration+.01);
   end=Math.max(end,offset+duration);
  }
  setTimeout(()=>seat.disconnect(),end*1000+100);
 }
}
