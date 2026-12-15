let ac,bus,noise,mute=false,next=0,beat=0;
export function awake(){
 if(ac){if(ac.state==='suspended')ac.resume();return}
 ac=new AudioContext();bus=ac.createGain();bus.gain.value=.7;
 const comp=ac.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=5;bus.connect(comp);const master=ac.createGain();master.gain.value=.60;comp.connect(master);master.connect(ac.destination);
 noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
 const a=noise.getChannelData(0);for(let j=0;j<a.length;j++)a[j]=Math.random()*2-1;
 const bed=ac.createBufferSource(),lp=ac.createBiquadFilter(),g=ac.createGain();
 bed.buffer=noise;bed.loop=true;lp.frequency.value=285;g.gain.value=.14;
 bed.connect(lp).connect(g).connect(bus);bed.start()
}
export function toggle(){awake();mute=!mute;bus.gain.setTargetAtTime(mute?0:.7,ac.currentTime,.03);return mute}
function note(type,f,end,vol,len,x,delay=0){
 const t=ac.currentTime+delay,src=type==='noise'?ac.createBufferSource():ac.createOscillator(),g=ac.createGain(),p=ac.createStereoPanner();
 let o=src;
 if(type==='noise'){src.buffer=noise;o=ac.createBiquadFilter();src.connect(o)}else src.type=type;
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+len);
 p.pan.value=Math.max(-.95,Math.min(.95,x*.18));
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 o.connect(g).connect(p).connect(bus);src.start(t);src.stop(t+len+.015)
}
function brass(freq,pan,span){
 const t=ac.currentTime,b=ac.createBiquadFilter(),p=ac.createStereoPanner(),g=ac.createGain();
 b.frequency.setValueAtTime(410,t);b.frequency.exponentialRampToValueAtTime(1370,t+.24);b.frequency.exponentialRampToValueAtTime(380,t+span);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.055,t+.14);g.gain.linearRampToValueAtTime(.038,t+span*.62);g.gain.exponentialRampToValueAtTime(.0001,t+span);
 p.pan.value=pan;b.connect(g).connect(p).connect(bus);
 for(const multiple of [1,.993,1.502]){
  const source=ac.createOscillator();source.type='sawtooth';
  source.frequency.setValueAtTime(freq*multiple*.97,t);source.frequency.exponentialRampToValueAtTime(freq*multiple,t+.115);
  source.connect(b);source.start(t);source.stop(t+span)
 }
}
export function music(stage,elapsed){
 if(!ac||next>ac.currentTime)return;
 next=ac.currentTime+(stage===1?.214:stage===4?.5:stage===5?.28:stage===6?.197:.293);
 const i=beat++%32,f=[55,43.65,65.41,49][i>>3],q=f*[2,3,4,3,6,4,3,4][i%8];
 if(i%2===0)note('triangle',f,f,.22,.77,0);
 note('sine',q,q,.064,.48,Math.sin(i)*3);
 if(stage===4)return;
 if(stage===1){
  const d=(i%2?1:-1)*2.9;
  if(elapsed<5.65){
   const root=[146.83,174.61,220,293.66,261.63,220,196,293.66][Math.floor(elapsed/.73)%8];
   if(i%3===0)brass(root*.5,d/6,1.05);
   if(i%6===0)brass(root,-d/6,1.65)
  }
  if(elapsed>5.65&&i%8===0){brass(f*2,d/7,1.78);brass(f*3,-d/7,1.62)}
  if(elapsed>5.65&&i%8===5)brass(f*4,-d/6,1.03);
  if(elapsed>2){
   note('noise',186,47,.4,.21,d);note('sine',76,39,.187,.235,d,.01);
   note('noise',452,85,.213,.263,-d,.109)
  }
  if(elapsed>5.9&&i%2){
   note('noise',1630+(i%5)*200,247,.156,.293,d);
   if(i%8===3)note('triangle',282,274,.042,.49,-d,.058)
  }
 }
 if(i%4===0)note('sine',133,36,.24,.31,0);
 if(stage!==5&&i%8===0)for(const k of [1,1.494,2,2.011])note('triangle',f*k,f*k*.994,.083,2.03,k-2);
 if((stage===6||stage===2)&&i%4===2)note('noise',800,91,.41,.41,0)
}
export function sound(ev,x=0,z=0){
 if(!ac)return;
 const n=(a,b,v,l,d=0,k='sine')=>note(k,a,b,v,l,x,d);
 const rumble=(scale=1)=>{
  n(127,26,.84*scale,1.39);n(4600,123,.66*scale,.76,0,'noise');
  for(let j=0;j<3;j++)n(230+j*36,39,.5*scale,1.37,.12+j*.18,'noise')
 };
 if(ev==='front'&&x===0||ev==='rush'||ev==='breach'||ev==='counter'){
  rumble(.91);n(4210,176,.37,.44,.06,'noise');n(183,39,.45,.56,.11);
  if(ev==='counter'||ev==='breach')for(const f of [220,330,440])n(f,f*1.016,.12,1.16,.02,'triangle')
 }
 if(ev==='breach')brass(146.8,.13,1.19);
 if(ev==='brace'){n(1207,873,.21,.52);n(670,522,.14,.49);n(3180,132,.39,.31,0,'noise')}
 if(ev==='charge'||ev==='catch'){
  n(163,61,.35,.18);n(3100,240,.38,.127,0,'noise');n(680,1050,.084,.27,.01,'triangle')
 }
 if(ev==='intercept'){rumble(.81);brass(220,.2,.79)}
 if(ev==='thread'){n(6280,660,.43,.27,0,'noise');n(196,980,.2,.17,.01,'triangle')}
 if(ev==='launch'){n(391,113,.23,.43);n(6600,253,.33,.69,.04,'noise')}
 if(ev==='stone'){brass(123,.14,.57);n(1260,1271,.15,.55);n(1870,1880,.086,.46,.04)}
 if(ev==='arc'){n(5650,73,.69,.43,0,'noise');n(182,49,.39,.38,.05)}
 if(ev==='click'){n(3600,136,.34,.165,0,'noise');n(710,684,.24,.32);n(160,67,.36,.24,.03)}
 if(ev==='align'){[329,493,659,830,987,1318].forEach((hz,i)=>n(hz,hz*1.004,.13,1.07,i*.061,'triangle'))}
 if(ev==='impact'||ev==='punish'){
  n(144,36,.97,.65);n(7400,340,.85,.14,0,'noise');n(183,65,.56,.33,.036,'triangle');
  for(let i=0;i<5;i++)n(690+i*440,72,.43-.043*i,.68+.03*i,.023*i,'noise');
  n(69,31,.45,1.51,.073);
  n(1400,64,.44,.85,.09,'noise');n(ev==='impact'?540:225,176,.093,.27,.08,'triangle')
 }
 if(ev==='swing'||ev==='warp'){n(230,47,.56,.34);n(4190,312,.62,.42,0,'noise');n(272,86,.13,.32,.02);n(1540,400,.46,.62,.053,'noise')}
 if(ev==='hurt'||ev==='lost'||ev==='duel'){n(346,52,.42,1.1,0,'triangle');n(164,39,.54,.84,.22);rumble(.63)}
 if(ev==='warn'){n(335,317,.13,.46);n(335,319,.103,.29,.18);n(890,235,.27,.83,.04,'noise')}
 if(ev==='blast'||ev==='returnFire'||ev==='reflect'){
  rumble();
  for(let j=0;j<4;j++)n(6900-j*732,170,.31,.24,.051*j,'noise');
  if(ev!=='blast'){n(315,1300,.19,.65,.05,'triangle');n(85,28,.79,1.18,.34)}
 }
 if(ev==='snap'||ev==='take'){
  const f=ev==='take'?660:440;n(f,f*1.012,.17,1.1);n(1.5*f,1.5*f,.13,1.12,.093);n(102,59,.28,.3)
 }
 if(ev==='fate'||ev==='undo'){
  n(9500,260,.96,.12,0,'noise');n(2400,670,.21,.13);n(96,23,.89,2.95,.08);
  n(910,280,.45,1.92,.35,'noise');n(1660,1642,.078,3.92,.11)
 }
 if(['won','clear','change'].includes(ev)){
  n(98,29,.48,1.44);n(1780,128,.24,1,0,'noise');
  const seq=ev==='won'?[220,330,440,554,660]:ev==='clear'?[165,247,330]:[110,165,220,294];
  seq.forEach((q,i)=>n(q,q*1.006,.132,1.72,.142*i,'triangle'))
 }
}
