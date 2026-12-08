export function gardenAudio(){
 let ctx,master,next=0,index=0,muted=false,hum,humVolume;
 const scale=[55,62,65,69,74,69,65,62,57,64,67,71,76,71,67,64,53,60,62,65,69,65,62,60];
 const hz=n=>440*2**((n-69)/12);
 function voice(notes,level=.075,length=1.14,space=.13,type='sine'){
  if(!ctx)return;
  notes.forEach((n,i)=>{
   const time=ctx.currentTime+i*space,o=ctx.createOscillator(),gain=ctx.createGain();o.type=type;o.frequency.value=hz(n);
   gain.gain.setValueAtTime(.0001,time);gain.gain.exponentialRampToValueAtTime(level,time+.055);
   gain.gain.exponentialRampToValueAtTime(.0001,time+length);
   o.connect(gain).connect(master);o.start(time);o.stop(time+length+.02);
  });
 }
 function start(){
  if(!ctx){
   const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return;
   ctx=new Context();master=ctx.createGain();master.gain.value=muted?.001:.53;
   const limiter=ctx.createDynamicsCompressor();master.connect(limiter).connect(ctx.destination);
   hum=ctx.createOscillator();hum.type='triangle';hum.frequency.value=66;
   humVolume=ctx.createGain();humVolume.gain.value=.0004;hum.connect(humVolume).connect(master);hum.start();next=ctx.currentTime+.16;
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function update(speed,align){
  if(!ctx||ctx.state!=='running')return;
  const now=ctx.currentTime;
  hum.frequency.setTargetAtTime(47+speed*4.2+(align?46:0),now,.09);
  humVolume.gain.setTargetAtTime(.001+speed*.0026+(align?.008:0),now,.14);
  if(next<now-.72)next=now;
  if(now>=next){
   const step=index++%scale.length;voice([scale[step]],.034,1.48,0,step%4===0?'triangle':'sine');
   if(step%4===0)voice([scale[step]-12],.044,2.3);
   next+=step%4===3?.62:.42;
  }
 }
 function mute(on){muted=on;if(master)master.gain.setTargetAtTime(on?.001:.53,ctx.currentTime,.08);}
 function cue(name){
  const notes={turn:[55],beam:[60,67,72],plant:[60,64,67,71],secret:[67,70,74,78,81],bloom:[53,60,65,69,72,77,81],pick:[71,77],bump:[46]};
  voice(notes[name]??[62,69],name==='bump'?.045:.10,name==='bloom'?2.8:name==='bump'?.24:1.13,name==='bloom'?.21:.11,name==='turn'?'triangle':'sine');
 }
 return {start,update,mute,cue};
}
