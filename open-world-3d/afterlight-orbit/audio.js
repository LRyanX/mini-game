const harmony=[[110,164.81,220,261.63],[87.31,130.81,174.61,220],[65.41,98,130.81,164.81],[98,146.83,196,246.94]];
export function orbitAudio(){
 let ctx,main,engine,engineFilter,movePan,music,noise,next=0,bar=0,muted=false;
 function layer(frequency,length,delay,volume,pan=0,type='sine',bend=1,attack=.045,bus=main){
  if(!ctx)return;
  const oscillator=ctx.createOscillator(),gain=ctx.createGain(),panner=ctx.createStereoPanner();
  const t=ctx.currentTime+delay;
  oscillator.type=type;oscillator.frequency.setValueAtTime(frequency,t);
  if(bend!==1)oscillator.frequency.exponentialRampToValueAtTime(frequency*bend,t+length*.82);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(volume,t+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  panner.pan.value=pan;
  oscillator.connect(gain).connect(panner).connect(bus);
  oscillator.start(t);oscillator.stop(t+length+.02);
 }
 function soundNoise(amount,length,center,pan=0){
  if(!ctx)return;
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),volume=ctx.createGain(),panner=ctx.createStereoPanner();
  const t=ctx.currentTime;
  source.buffer=noise;filter.type='bandpass';filter.frequency.value=center;filter.Q.value=1.02;
  volume.gain.setValueAtTime(.0001,t);
  volume.gain.exponentialRampToValueAtTime(amount,t+.035);
  volume.gain.exponentialRampToValueAtTime(.0001,t+length);
  panner.pan.value=pan;
  source.connect(filter).connect(volume).connect(panner).connect(main);source.start(t,Math.random()*.37,length+.02);
 }
 function start(){
  if(ctx){ctx.resume().catch(()=>{});return;}
  const AudioCtor=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtor)return;
  ctx=new AudioCtor();
  main=ctx.createGain();main.gain.value=muted?0:.63;main.connect(ctx.destination);
  music=ctx.createGain();music.gain.value=.68;music.connect(main);
  noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  const data=noise.getChannelData(0);
  let n=0;
  for(let i=0;i<data.length;i++){n=(n+(Math.random()-.5)*.12)*.93;data[i]=n;}
  const source=ctx.createBufferSource();source.buffer=noise;source.loop=true;
  engineFilter=ctx.createBiquadFilter();engineFilter.type='lowpass';engineFilter.Q.value=.36;
  engine=ctx.createGain();engine.gain.value=.011;
  movePan=ctx.createStereoPanner();source.connect(engineFilter).connect(engine).connect(movePan).connect(main);
  source.start();ctx.resume().catch(()=>{});next=ctx.currentTime;
 }
 function setMuted(value){
  muted=value;if(ctx)main.gain.setTargetAtTime(value?0:.63,ctx.currentTime,.07);
 }
 function update(speed,turn,phase,hull){
  if(!ctx)return;
  const now=ctx.currentTime;
  const damage=1-hull.integrity;
  const sputter=1-damage*.48*(.5+.5*Math.sin(now*46));
  engineFilter.frequency.setTargetAtTime(115+speed*63-damage*41,now,.23);
  engine.gain.setTargetAtTime(hull.recoverAt!==null?.004:phase==='play'?(.038+speed*.027)*sputter:.023,now,.14);
  movePan.pan.setTargetAtTime(turn*.6,now,.14);
  music.gain.setTargetAtTime(phase==='ending'?.40:.81,now,.43);
  if(now<next)return;
  const chord=harmony[bar++%harmony.length];
  chord.forEach((f,i)=>{
   layer(f,5.9,i*.14,.024-i*.003,(i-1.5)*.28,'sine',1.004,.66,music);
   layer(f*1.004,5.6,i*.17,.008,(1.5-i)*.28,'triangle',1,.75,music);
  });
  [1,3,2,0,2].forEach((i,j)=>layer(chord[i]*2,1.19,.59+j*.70,.026,(j%2?1:-1)*.39,'sine',.998,.046,music));
  next=now+4.62;
 }
 function cue(kind,pan=0){
  if(kind==='attach'){
   soundNoise(.36,.41,900,pan);layer(130,.55,0,.13,pan,'triangle',1.7);layer(644,.47,.16,.073,pan);
  }else if(kind==='impact'||kind==='snap'){
   soundNoise(kind==='snap'?.58:.37,.32,580,pan);layer(100,.42,0,.13,pan,'triangle',.51);
  }else if(kind==='hullHit'){
   soundNoise(.60,.46,730,pan);layer(154,.49,0,.20,pan,'triangle',.43,.012);
   layer(408,.32,.10,.082,pan,'triangle',.82,.023);
  }else if(kind==='recovery'){
   [0,.24,.51].forEach((delay,i)=>layer(397-i*61,.21,delay,.075,pan,'triangle',.93,.027));
  }else if(kind==='repair'){
   [326,442,663].forEach((freq,i)=>layer(freq,.55,i*.095,.063,pan));
  }else if(kind==='warning'){
   layer(215,.18,0,.07,pan,'triangle',.94);
  }else if(kind==='distress'){
   [0,.18,.36].forEach(delay=>layer(483,.12,delay,.046,pan,'sine',.96,.026));
   layer(345,.31,.62,.038,pan,'triangle',.95,.041);
  }else if(kind==='scan'){
   layer(338,.67,0,.084,pan,'sine',2.6);layer(535,.59,.16,.037,pan,'triangle',1.52);
  }else if(kind==='scanReturn'||kind==='scanWeak'){
   const weak=kind==='scanWeak';
   layer(weak?408:687,.28,0,weak?.036:.076,pan,'sine',.97,.017);
   if(!weak)layer(925,.37,.11,.052,pan,'sine',1,.019);
  }else if(kind==='dock'||kind==='ending'){
   soundNoise(.24,.68,1060,pan);
   [220,329.63,440,523.25,659.26,880].forEach((f,i)=>layer(f,kind==='ending'?1.92:1.03,i*.105,.057,pan*.4,'sine',1,.044));
  }else{
   layer(394,.44,0,.078,pan);layer(591,.74,.1,.067,pan);layer(788,1,.22,.041,pan);
  }
 }
 return {start,update,cue,setMuted};
}
