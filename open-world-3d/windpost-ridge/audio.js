const chords=[[98,146.83,196,246.94],[87.31,130.81,174.61,220],[110,164.81,220,261.63],[73.42,110,146.83,196]];
export function soundscape(){
 let context,output,air,airTone,pan,music,muted=false,next=0,measure=0;
 function start(){
  if(context){context.resume().catch(()=>{});return;}
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  context=new Audio();output=context.createGain();output.gain.value=muted?0:.59;output.connect(context.destination);
  air=context.createGain();airTone=context.createBiquadFilter();airTone.type='lowpass';pan=context.createStereoPanner();
  const noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate);
  const floats=noise.getChannelData(0);let w=0;
  for(let i=0;i<floats.length;i++){w=(w+(Math.random()-.5)*.17)*.89;floats[i]=w;}
  const breeze=context.createBufferSource();breeze.buffer=noise;breeze.loop=true;
  breeze.connect(airTone).connect(air).connect(pan).connect(output);air.gain.value=.004;
  music=context.createGain();music.gain.value=.61;music.connect(output);
  breeze.start();context.resume().catch(()=>{});
 }
 function note(frequency,delay,duration,level,side=0,type='sine',attack=.045,bend=1,bus=output){
  if(!context)return;
  const oscillator=context.createOscillator(),envelope=context.createGain(),stereo=context.createStereoPanner();
  const t=context.currentTime+delay;
  oscillator.frequency.setValueAtTime(frequency,t);
  if(bend!==1)oscillator.frequency.exponentialRampToValueAtTime(frequency*bend,t+duration*.72);
  oscillator.type=type;stereo.pan.value=side;
  envelope.gain.setValueAtTime(.0001,t);envelope.gain.exponentialRampToValueAtTime(level,t+attack);
  envelope.gain.exponentialRampToValueAtTime(.0001,t+duration);
  oscillator.connect(envelope).connect(stereo).connect(bus);oscillator.start(t);oscillator.stop(t+duration+.01);
 }
 function cue(kind,side=0){
  if(kind==='drop'){note(420,0,.46,.085,side,'sine',.03,.57);note(840,.07,.31,.048,side,'triangle',.05,.77);}
  else if(kind==='miss'||kind==='crash'){note(kind==='crash'?155:285,0,.43,.12,side,'triangle',.024,.57);}
  else if(kind==='wind'){note(331,0,.61,.071,side,'sine',.075,1.77);note(662,.12,.31,.053,side,'sine',.041,1.48);}
  else if(kind==='trim'){note(194,0,.21,.038,side,'triangle',.027,.74);note(368,.027,.19,.025,side,'sine',.025,.83);}
  else if(kind==='ready'){note(520,0,.19,.051,side);note(784,.078,.30,.040,side);}
  else if(kind==='return'){note(263,0,.42,.065,side);note(394,.09,.47,.048,side);}
  else if(kind==='land'){note(195,0,.26,.070,side,'triangle',.028,.77);}
  else{
   const major=kind==='ending'?[294,392,494,587,740,988]:[440,554,659];
   major.forEach((n,i)=>note(n,i*(kind==='ending'?.14:.088),kind==='ending'?1.8:.74,.075,side,'sine'));
  }
 }
 function update(speed,bank,lift,mode){
  if(!context)return;
  const now=context.currentTime,active=mode==='air';
  airTone.frequency.setTargetAtTime(115+speed*34+lift*49,now,.19);
  air.gain.setTargetAtTime(active?.06+speed*.013+Math.min(.1,lift*.03):.018,now,.26);
  pan.pan.setTargetAtTime(Math.max(-.59,Math.min(.59,bank*.64)),now,.16);
  if(now<next||context.state!=='running')return;
  const harmony=chords[measure++%chords.length];
  harmony.forEach((frequency,i)=>note(frequency,i*.13,6.9,.026-i*.001,(i-1.5)*.27,'sine',.87,1,music));
  [0,2,3,1,2].forEach((i,j)=>note(harmony[i]*2,j*.83+.24,1.38,.032,j%2?.36:-.40,'sine',.058,1,music));
  next=now+5.2;
 }
 function mute(value){
  muted=value;if(context)output.gain.setTargetAtTime(value?0:.59,context.currentTime,.07);
 }
 return {start,update,cue,mute};
}
