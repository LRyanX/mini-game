let ctx,master,wind,drone,muted=false,beat=0,lastBoom=-10;
export function wake(){
 if(ctx){ctx.resume();return}
 ctx=new AudioContext();
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-15;comp.ratio.value=6;comp.attack.value=.0015;
 comp.connect(ctx.destination);master=ctx.createGain();master.connect(comp);
 wind=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const a=wind.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;
 const s=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),g=ctx.createGain();
 filter.frequency.value=410;g.gain.value=.11;s.buffer=wind;s.loop=true;s.connect(filter).connect(g).connect(master);s.start();
 drone=ctx.createGain();drone.gain.value=0;
 const thruster=ctx.createOscillator();thruster.type='triangle';thruster.frequency.value=89;thruster.connect(drone).connect(master);thruster.start()
}
export function mute(){wake();muted=!muted;master.gain.setTargetAtTime(+!muted,ctx.currentTime,.015);return muted}
function note(a,b,len,amp,x=50,shape='sine',delay=0){
 const s=shape==='noise'?ctx.createBufferSource():ctx.createOscillator(),g=ctx.createGain(),pan=ctx.createStereoPanner(),t=ctx.currentTime+delay;
 let f=s;
 if(shape==='noise'){s.buffer=wind;f=ctx.createBiquadFilter();s.connect(f)}else s.type=shape;
 f.frequency.setValueAtTime(a,t);f.frequency.exponentialRampToValueAtTime(b,t+len);
 pan.pan.value=Math.max(-.96,Math.min(.96,(x-50)/55));
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.016);g.gain.exponentialRampToValueAtTime(.0001,t+len);
 f.connect(g).connect(pan).connect(master);if(shape==="noise")s.start(t,Math.random()*.23);else s.start(t);s.stop(t+len+.02)
}
export function sound(key,x=50,power=1){
 if(!ctx)return;
 const tone=(a,b,l,v,type,d)=>note(a,b,l,v*power,x,type,d);
 if(key==='boom'){
  if(ctx.currentTime-lastBoom<.09)return;
  lastBoom=ctx.currentTime;power*=.62
 }
 if(key==='roar'){
  tone(132,34,1.86,.17,'triangle');tone(71,32,1.94,.23,'sine',.09);
  tone(380,78,1.73,.27,'noise');tone(880,136,1.21,.093,'noise',.23)
 }
 if(key==='punch'){
  tone(181,35,.39,.49);tone(380,59,.26,.22,'triangle');tone(932,142,.42,.24,'noise');tone(3700,1200,.14,.098,'noise',.025)
 }
 if(key==='lock'){
  tone(1800,300,.13,.1,'noise');tone(1120,640,.115,.106,'triangle');tone(980,970,.33,.093,'sine',.069)
 }
 if(key==='rebound'){
  tone(67,31,.91,.28);tone(330,1440,.29,.12,'triangle');tone(7300,270,.42,.23,'noise');
  [392,586,782,1291].forEach((f,i)=>tone(f,f*.982,1.18,.12/(1+i),'sine',.035+i*.022))
 }
 if(key==='crash'){
  tone(2250,76,1.6,.19,'noise',.11);tone(92,35,1.14,.21,'sine',.16);
  for(let i=0;i<8;i++)tone(6400-i*260,890,.21,.097,'noise',.14+i*.063)
 }
 if(key==='clang'){[392,851,1311,2323].forEach((f,i)=>tone(f,f*.98,.79-i*.11,.19/(i+1)));tone(6400,460,.14,.21,'noise')}
 if(key==='boom'||key==='thunder')power*=.72;
 if(key==='thunder'){tone(98,29,1.55,.47);tone(5420,81,1.66,.37,'noise');tone(1750,75,1.04,.26,'noise',.29)}
 if(key==='alarm'){tone(580,380,.23,.12,'triangle');tone(580,390,.25,.12,'triangle',.16)}
 if(key==='shot'){tone(720,97,.49,.16,'triangle');tone(3900,510,.35,.08,'noise')}
 if(key==='catch'){tone(209,980,.28,.19);tone(784,1568,.53,.08,'sine',.065);tone(5200,350,.18,.22,'noise')}
 if(key==='burst'){tone(2100,50,.42,.27,'noise');tone(990,70,.39,.17,'triangle');tone(115,28,.5,.42)}
 if(key==='boom'||key==='hit'){tone(135,26,.85,.5);tone(7000,68,1.1,.48,'noise');tone(530,48,.7,.23,'noise',.13);if(key==='hit')tone(180,86,.68,.18,'sawtooth')}
 if(key==='safe'||key==='end')[330,494,659,830,988,1318].slice(0,key==='end'?6:3).forEach((f,i)=>tone(f,f,1.2,.105,'triangle',i*.105))
}
export function music(dt,level,held){
 if(!ctx)return;drone.gain.setTargetAtTime(held?.048:.005,ctx.currentTime,.07);
 if((beat-=dt)>0)return;beat=.265-level*.012;
 const i=music.i=(music.i+1)%32,hz=[73.42,58.27,65.41,55][i>>3];
 if(i%4===0)note(127,36,.32,.19);
 if(i%2===0||i%8===5)note(hz,hz,.46,.086,50,'triangle');
 if(i%8===0){note(hz*2,hz*2,1.95,.056,26);note(hz*3,hz*3,1.9,.044,77)}
 if(i%4===2)note(2400,230,.19,.054,60,'noise');
 if(i%4===1)note(hz*6,hz*6,.39,.036,30,'triangle')
}
music.i=31;
