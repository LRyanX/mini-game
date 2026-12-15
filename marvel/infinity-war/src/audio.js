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
 if(key==='rush'){tone(340,3600,.235,.18,'noise');tone(88,250,.18,.18,'triangle')}
 if(key==='fist'){
  tone(188,38,.22,.81);tone(85,29,.38,.51,'sine',.027);tone(3150,120,.135,.72,'noise');
  tone(940,64,.088,.31,'triangle');tone(1530,412,.23,.24,'noise',.041)
 }
 if(key==='cast1'){tone(155,22,1.04,.69);tone(160,29,.47,.18,'sawtooth');tone(4900,93,.83,.39,'noise');tone(104,30,1.16,.47,'sine',.08)}
 if(key==='cast2'){tone(1360,67,.49,.25);tone(100,1750,.88,.19,'triangle',.14);tone(6320,550,.96,.14,'noise')}
 if(key==='cast4')for(let i=0;i<8;i++){tone(1574+241*i,608+i*140,.4,.085,'sine',i*.036);tone(7300,370,.16,.081,'noise',i*.043)}
 if(key==='cast8'){tone(61,1801,1.09,.13,'noise');for(let j=0;j<7;j++)tone(1275-j*90,1172-j*90,.083,.16,'triangle',.138*j)}
 if(key==='cast16')for(const [j,f] of [493,740,987,1479].entries()){tone(f,f*1.014,1.3,.118,'sine',j*.076);tone(f*1.99,f*2,1.23,.052,'sine',.052*j)}
 if(key==='cast32'){for(const d of [0,.19,.52,.73])tone(104,39,.31,.46,'sine',d);tone(220,880,1.1,.136,'triangle')}
 if(key.startsWith('gem')){
  const f=[261.63,329.63,392,493.88,587.33,783.99][+key[3]];
  tone(f*.8,f,.49,.16);tone(f*2.01,f*2,.71,.067,'sine',.034)
 }
 if(key==='boom'){
  if(ctx.currentTime-lastBoom<.09)return;
  lastBoom=ctx.currentTime;power*=.62
 }
 if(key==='phase'){
  tone(86,580,.55,.19,'triangle');tone(145,960,.59,.063,'sine',.09);tone(6800,240,.66,.13,'noise',.17);
  [620,932,1240].forEach((p,i)=>tone(p,p*1.02,.72,.048,'sine',.2+i*.08))
 }
 if(key==='rip'||key==='danger'){
  const g=key==='rip'?1:.68;
  tone(46,122,.97,.21*g,'sawtooth');tone(830,66,1.13,.25*g,'noise');tone(160,43,.72,.23*g,'triangle',.17);
  tone(311,81,.65,.084,'sawtooth',.16);tone(1500,560,.36,.104,'noise',.18)
 }
 if(key==='cannon'){tone(296,43,.65,.29,'triangle');tone(4032,160,.69,.23,'noise');tone(89,32,.84,.37,'sine',.11)}
 if(key==='drive'){
  tone(83,237,.5,.13,'triangle');tone(620,4200,.31,.14,'noise');tone(2700,126,.39,.16,'noise',.09)
 }
 if(key==='break'){
  tone(146,27,.69,.51);tone(58,31,1.1,.42,'sine',.04);tone(3700,118,.26,.24,'noise');tone(750,90,.7,.21,'noise',.07);
  for(let i=0;i<5;i++)tone(1430+i*372,213+i*83,.29,.063,'triangle',.07+.063*i)
 }
 if(key==='pass'){
  tone(440,86,.95,.23,'noise');tone(3400,171,.72,.12,'noise',.12);tone(97,41,.96,.22,'triangle',.074)
 }
 if(key==='roar'){
  tone(132,34,1.86,.17,'triangle');tone(71,32,1.94,.23,'sine',.09);
  tone(380,78,1.73,.27,'noise');tone(880,136,1.21,.093,'noise',.23)
 }
 if(key==='snap'){
  tone(16400,970,.14,.71,'noise');tone(2700,1890,.079,.32);tone(104,21,2.89,.56);tone(1479,1452,3.3,.064,'sine',.13)
 }
 if(key==='ash'){
  tone(2100,360,3.3,.086,'noise');
  [146.83,174.61,220,329.63].forEach((f,i)=>tone(f,f*.997,4.87,.078,'sine',i*.44))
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
 if((beat-=dt)>0)return;
 const quiet=level===3||level===6;
 beat=[.246,.194,.183,.32,.221,.174,.302,.196,.18][level];
 const i=music.i=(music.i+1)%32;
 const hz=(quiet?[65.41,82.41,55,49]:level>=7?[55,69.30,73.42,82.41]:[55,55,58.27,49])[i>>3];
 if(!quiet&&(i%8===0||i%8===3||i%8===6))note(151,32,.45,.182);
 if(i%2===0)note(hz,hz,.57,.105,50,'triangle');
 if(i%8===0){note(hz*2,hz*2,2.14,.065,26);note(hz*3,hz*3,2.2,.046,77)}
 if(!quiet&&i%8===4)note(3700,210,.29,.057,60,'noise');
 if(i%2===1){
  const pitch=hz*(quiet?[6,8,9,12]:[4,6,8,6])[(i%8-1)/2];
  note(pitch,pitch,quiet?1.7:.55,quiet?.067:.043,i%4===1?29:71,quiet?'sine':'triangle')
 }
}
music.i=31;
