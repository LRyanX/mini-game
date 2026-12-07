import {Score} from './score.js';

const patterns={
 tap:[['triangle',404,289,0,.11,.072]],
 lens:[['noise',1300,510,0,.13,.08],['sine',340,380,.06,.14,.07]],
 patrolCue:[['noise',590,274,0,.31,.15],['triangle',179,71,.075,.30,.105]],
 patrolStep:[['noise',675,285,0,.18,.133],['triangle',126,56,0,.22,.14]],
 step:[['noise',370,185,0,.125,.10],['sine',102,47,0,.15,.10]],
 shutter:[['noise',2140,550,0,.115,.19],['triangle',315,156,.018,.13,.13],['noise',950,465,.083,.13,.14]],
 focus:[['sine',656,715,0,.14,.088],['sine',877,932,.082,.18,.083]],
 bad:[['triangle',245,146,0,.18,.115],['noise',990,390,.08,.16,.09]],
 wind:[['noise',1450,595,0,.19,.08],['noise',1010,430,.14,.16,.10],['triangle',238,143,.29,.19,.09]],
 loaded:[['triangle',301,230,0,.13,.085],['sine',494,588,.085,.19,.075]],
 print:[['noise',1070,390,0,.30,.085],['sine',464,505,.18,.28,.08],['sine',614,651,.35,.32,.063]],
 creak:[['noise',760,312,0,.36,.12],['triangle',221,96,.22,.34,.091]],
 windup:[['noise',1730,610,0,.63,.17],['triangle',251,81,.18,.51,.133],['noise',565,220,.55,.33,.14]],
 portraitWarning:[['noise',1220,465,0,.53,.14],['triangle',179,86,.22,.32,.11],['triangle',181,93,.91,.25,.127],['noise',734,287,1.46,.44,.16],['triangle',198,91,1.76,.34,.14]],
 rush:[['noise',898,290,0,.18,.129],['triangle',163,56,0,.215,.17]],
 recede:[['noise',527,280,0,.19,.078],['triangle',102,51,.12,.27,.09],['noise',427,230,.32,.29,.048]],
 relay:[['noise',1560,605,0,.19,.16],['triangle',351,143,.03,.26,.12]],
 safe:[['sine',393,440,0,.19,.067],['sine',584,615,.15,.28,.082]],
 hit:[['noise',2240,420,.02,.48,.24],['sawtooth',168,47,.06,.53,.14],['sine',91,39,.11,.76,.18]],
 finale:[['noise',870,320,0,.46,.083],['sine',220,220,0,1.04,.092],['triangle',330,330,.18,.95,.067],['sine',440,439,.39,1.02,.07],['sine',523,522,.53,1.17,.058],['sine',659,656,.83,1.16,.056]],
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
  ac.resume().catch(()=>{});
 }
 mute(value){
  this.muted=value;
  if(this.out)this.out.gain.setTargetAtTime(value?0:.67,this.context.currentTime,.03);
 }
 play(kind,pan=0,volume=1){
  if(this.muted||this.context?.state!=='running')return;
  if(kind==='portraitWarning')this.score.duck(2.25);
  else if(['creak','windup','rush','hit','focus','relay','safe','patrolCue','patrolStep'].includes(kind))this.score.duck(.63);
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
