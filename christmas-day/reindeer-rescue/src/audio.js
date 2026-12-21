const theme=[67,71,74,78,76,74,71,67,69,72,76,81,79,76,72,69,66,69,74,78,76,74,69,66,67,71,74,79,78,74,71,67]
const hz=n=>440*2**((n-69)/12)
export function sound(){
  let ctx,bus,noise,wind,muted=false,playAt=0,beat=0
  function unlock(){
    if(!ctx){
      const C=window.AudioContext||window.webkitAudioContext
      if(!C)return
      ctx=new C();bus=ctx.createGain();bus.gain.value=muted?0:.69
      const limiter=ctx.createDynamicsCompressor()
      bus.connect(limiter);limiter.connect(ctx.destination)
      noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*1.8),ctx.sampleRate)
      const a=noise.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
      const n=ctx.createBufferSource(),f=ctx.createBiquadFilter()
      wind=ctx.createGain();wind.gain.value=.004
      n.buffer=noise;n.loop=true;f.type='bandpass';f.frequency.value=430;f.Q.value=.58
      n.connect(f);f.connect(wind);wind.connect(bus);n.start()
    }
    if(ctx.state==='suspended')ctx.resume().catch(()=>{})
  }
  function tone(note,t,volume,life,type='sine'){
    const o=ctx.createOscillator(),g=ctx.createGain()
    o.type=type;o.frequency.value=hz(note)
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.014)
    g.gain.exponentialRampToValueAtTime(.0001,t+life)
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+life+.02)
  }
  function bell(note,t,volume,life=.61){
    tone(note,t,volume,life);tone(note+19.02,t,volume*.17,life*.43)
  }
  function noiseAt(t,volume,frequency,life){
    const n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
    n.buffer=noise;f.type='bandpass';f.frequency.value=frequency;f.Q.value=.75
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(volume,t+.024)
    g.gain.exponentialRampToValueAtTime(.0001,t+life)
    n.connect(f);f.connect(g);g.connect(bus);n.start(t,Math.random()*.23);n.stop(t+life+.02)
  }
  function chord(steps,t,volume=.085){
    steps.forEach((n,i)=>bell(n,t+i*.085,volume,.91))
  }
  function tick(r){
    if(!ctx||ctx.state!=='running'||muted)return
    const t=ctx.currentTime,speed=Math.hypot(r.sled.vx,r.sled.vz)
    wind.gain.setTargetAtTime(.010+speed*.008+(r.rope?.tension??0)*.011,t,.12)
    if(playAt<t-.08)playAt=t+.045
    while(playAt<t+.15){
      const note=theme[beat%theme.length]
      if(beat%8===0){tone(note-24,playAt,.035,1.52);tone(note-17,playAt+.05,.022,1.3)}
      bell(note,playAt,.022+(beat%4===0?.023:0),.74)
      playAt+=.255;beat++
    }
  }
  function play(e){
    if(!ctx||ctx.state!=='running'||muted)return
    const t=ctx.currentTime+.012
    switch(e.kind){
      case 'attach':chord([74,82,89],t,.109);break
      case 'board':tone(45,t,.12,.31,'triangle');bell(82,t+.02,.07,.49);break
      case 'dock-hold':tone(45,t,.12,.31,'triangle');bell(76,t+.08,.08,.56);break
      case 'wind':noiseAt(t,.20,583,1.19);tone(49,t+.08,.050,.64,'triangle');break
      case 'winch':noiseAt(t,.105,e.long?940:1490,.22);bell(e.long?67:76,t+.04,.052,.43);break
      case 'rescue':chord([69,74,78,81],t,.114);break
      case 'crack':noiseAt(t,.15,1320,.42);bell(56,t,.05,.40);break
      case 'break':noiseAt(t,.26,670,.65);tone(34,t,.11,.52,'triangle');break
      case 'snap':noiseAt(t,.189,1050,.23);tone(48,t,.077,.49);break
      case 'deer-slip':case 'fall':noiseAt(t,.25,358,.58);tone(39,t,.132,.66,'triangle');break
      case 'bump':noiseAt(t,.114,410,.26);break
      case 'recovered':chord([60,67],t,.056);break
      case 'finale':
        chord([67,71,74,79,83,86,91,86,93],t+.16,.113)
        chord([55,62,67,71,74],t+1.26,.075)
        break
      case 'timeout':chord([72,64,60],t,.093);break
    }
  }
  function toggle(){
    unlock();muted=!muted
    if(ctx)bus.gain.setTargetAtTime(muted?0:.69,ctx.currentTime,.035)
    return muted
  }
  return {unlock,tick,play,toggle}
}
