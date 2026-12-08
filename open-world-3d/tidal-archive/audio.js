export function harborAudio(){
 let ctx,master,motor,motorGain,seaGain,muted=false,next=0,beat=0;
 const score=[55,62,65,69,67,62,57,53,52,60,64,67,65,64,60,55];
 const hz=n=>440*2**((n-69)/12);
 function tone(freq,length,volume,delay=0,type='sine',bend=0){
  const at=ctx.currentTime+delay,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type=type;osc.frequency.setValueAtTime(freq,at);
  if(bend)osc.frequency.exponentialRampToValueAtTime(Math.max(18,freq+bend),at+length);
  gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(volume,at+Math.min(.09,length*.22));
  gain.gain.exponentialRampToValueAtTime(.001,at+length);
  osc.connect(gain).connect(master);osc.start(at);osc.stop(at+length+.02);
 }
 function start(){
  if(!ctx){
   const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
   ctx=new Context();master=ctx.createGain();master.gain.value=muted?.001:.56;
   const compressor=ctx.createDynamicsCompressor();master.connect(compressor).connect(ctx.destination);
   const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),samples=buffer.getChannelData(0);
   let prev=0;
   for(let i=0;i<samples.length;i++){prev=(prev+Math.random()*.044-.022)*.97;samples[i]=prev*5;}
   const surf=ctx.createBufferSource();surf.buffer=buffer;surf.loop=true;
   const filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.value=360;
   seaGain=ctx.createGain();seaGain.gain.value=.18;surf.connect(filter).connect(seaGain).connect(master);surf.start();
   motor=ctx.createOscillator();motor.type='triangle';motor.frequency.value=44;
   motorGain=ctx.createGain();motorGain.gain.value=.002;motor.connect(motorGain).connect(master);motor.start();
   next=ctx.currentTime+.22;
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function mute(value){muted=value;if(ctx)master.gain.setTargetAtTime(value?.001:.56,ctx.currentTime,.07);}
 function update(speed,playing){
  if(!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime;
  motor.frequency.setTargetAtTime(43+speed*3.1,now,.1);
  motorGain.gain.setTargetAtTime(playing?.004+speed*.0022:.002,now,.10);
  seaGain.gain.setTargetAtTime(.12+speed*.012,now,.12);
  if(now>next+.7)next=now+.05;
  if(now>=next){
   const step=beat++%score.length;
   tone(hz(score[step]),1.85,.038,0,step%4===0?'triangle':'sine');
   if(step%4===0)tone(hz(score[step]-12),3.1,.049,0,'sine');
   next+=step%4===3?.82:.55;
  }
 }
 function cue(name){
  if(!ctx)return;
  switch(name){
   case 'tide': tone(98,.85,.10,0,'triangle',-42);tone(210,.55,.046,.31,'sine',86);break;
   case 'bump':tone(86,.30,.13,0,'triangle',-48);break;
   case 'lift':tone(167,.42,.065,0,'triangle',58);break;
   case 'buoy':tone(438,.43,.10,0,'sine',186);break;
   case 'secret': [303,407,510,607].forEach((f,i)=>tone(f,1.9,.10,i*.19,'sine',28));break;
   case 'done': [196,246.94,293.66,392,493.88].forEach((f,i)=>tone(f,2.6,.11,i*.24,'triangle'));break;
   default: [329.63,440,659.25].forEach((f,i)=>tone(f,.77,.11,i*.13,'sine'));
  }
 }
 return {start,mute,update,cue};
}
