const melody=[
  76,72,74,null,76,79,81,null,79,76,74,72,69,null,72,null,
  77,72,76,null,77,81,84,null,83,79,76,74,71,null,74,null,
  76,72,74,76,81,79,77,null,76,74,72,69,72,null,77,null,
  79,76,74,72,71,74,77,null,76,79,74,71,72,null,null,null,
]
const chords=[[48,55,60],[45,52,57],[53,60,65],[43,50,59],[48,55,60],[53,60,64],[50,57,65],[43,50,55]]
const jingles={bridge:[74,79,83],stairs:[72,76,81],lift:[67,72,76,84],swing:[81,79,76,84],parcel:[84,76,72]}
const pitch=n=>440*2**((n-69)/12)
export function sound(){
  let ac,bus,bed,noise,next=0,beat=0,stepAt=0,muted=false
  function unlock(){
    if(!ac){
      const Context=window.AudioContext||window.webkitAudioContext
      if(!Context)return
      ac=new Context()
      bus=ac.createGain();bus.gain.value=muted?0:.71
      bed=ac.createGain();bed.gain.value=.65
      const limit=ac.createDynamicsCompressor()
      bed.connect(bus);bus.connect(limit);limit.connect(ac.destination)
      noise=ac.createBuffer(1,Math.floor(ac.sampleRate*.54),ac.sampleRate)
      const sample=noise.getChannelData(0)
      for(let i=0;i<sample.length;i++)sample[i]=Math.random()*2-1
    }
    if(ac.state==='suspended')ac.resume().catch(()=>{})
  }
  function tone(n,t,d,volume,type='sine',dest=bus,attack=.009){
    const o=ac.createOscillator(),a=ac.createGain()
    o.type=type;o.frequency.value=pitch(n)
    a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(Math.max(.00015,volume),t+attack)
    a.gain.exponentialRampToValueAtTime(.0001,t+d)
    o.connect(a);a.connect(dest);o.start(t);o.stop(t+d+.01)
  }
  function bell(n,t,d,volume,dest=bus){
    tone(n,t,d,volume,'sine',dest)
    tone(n+19.05,t,d*.46,volume*.195,'sine',dest)
    tone(n+27.32,t,d*.24,volume*.095,'sine',dest)
  }
  function crunch(t,volume,frequency,decay){
    const n=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain()
    n.buffer=noise;f.type='bandpass';f.frequency.value=frequency;f.Q.value=.58
    a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(volume,t+.017)
    a.gain.exponentialRampToValueAtTime(.0001,t+decay)
    n.connect(f);f.connect(a);a.connect(bus)
    n.start(t,Math.random()*.12);n.stop(t+decay+.01)
  }
  function tick(r){
    if(!ac||ac.state!=='running'||muted)return
    const t=ac.currentTime
    if(next<t-.05)next=t+.055
    while(next<t+.14){
      const n=melody[beat%melody.length],chord=chords[Math.floor(beat/8)%chords.length]
      if(n!==null)bell(n,next,.57,beat%4===0?.064:.040,bed)
      if(beat%8===0){
        for(const c of chord)tone(c,next,1.70,.034,'sine',bed,.13)
        tone(chord[0]-12,next,1.36,.032,'sine',bed,.095)
      }
      if(beat%4===2)bell(chord[1]+12,next,.45,.027,bed)
      next+=.224;beat++
    }
    if(r.player.on&&r.player.moving&&!r.finishAt&&t>=stepAt){
      crunch(t+.012,.063,980+Math.random()*590,.105)
      stepAt=t+.27
    }
  }
  function react(e){
    if(!ac||ac.state!=='running'||muted)return
    const t=ac.currentTime+.012
    if(e.kind==='wake'){
      const notes=jingles[e.tag]
      for(const [i,n] of notes.entries())bell(n,t+.067*i,.63,.116)
      crunch(t,.083,510,.32)
    }
    if(e.kind==='settle'){tone(45,t,.32,.102,'triangle');bell(79,t+.06,.51,.083)}
    if(e.kind==='fork'){
      bell(e.route==='high'?77:62,t,1.18,.15)
      tone(e.route==='high'?53:50,t,.78,.10,'triangle')
      crunch(t+.04,.069,421,.42)
    }
    if(e.kind==='fork-docked'){tone(39,t,.25,.11,'triangle');bell(74,t+.05,.45,.079)}
    if(e.kind==='pickup'||e.kind==='bell')for(const [i,n] of [76,81,86].entries())bell(n,t+.087*i,.48,.11)
    if(e.kind==='stocking')for(const [i,n] of [65,69,72,77,81,84].entries())bell(n,t+.088*i,.58,.12)
    if(e.kind==='snow-warning'){
      bell(62,t,.28,.059)
      bell(57,t+.16,.31,.047)
      crunch(t+.23,.070,390,.40)
    }
    if(e.kind==='snow-hit'){crunch(t,.25,275,.35);tone(37,t,.35,.119,'triangle')}
    if(e.kind==='snow-key')for(const [i,n] of [77,83,89].entries())bell(n,t+.085*i,.65,.118)
    if(e.kind==='snow-clear')bell(84,t,.55,.092)
    if(e.kind==='roof-crack'){
      crunch(t,.16,1250,.23)
      crunch(t+.31,.22,920,.24)
    }
    if(e.kind==='roof-break'){crunch(t,.20,530,.39);tone(39,t,.26,.068,'triangle')}
    if(e.kind==='bell-swing')bell(61,t,.61,.067)
    if(e.kind==='roof-hit'){
      crunch(t,.25,385,.34)
      if(e.hazard==='bell')bell(57,t,.85,.15)
      else tone(43,t,.28,.09,'triangle')
    }
    if(e.kind==='ice-warning'){bell(87,t,.25,.053);crunch(t+.12,.046,1380,.29)}
    if(e.kind==='wind-warning'){crunch(t,.077,430,.49);tone(48,t+.1,.45,.046)}
    if(e.kind==='trolley-call'){bell(81,t,.63,.13);bell(74,t+.27,.68,.096)}
    if(e.kind==='trolley-hold'){tone(43,t,.30,.105,'triangle');bell(79,t+.04,.37,.091)}
    if(e.kind==='jump'){tone(61,t,.20,.055,'sine');crunch(t,.073,1130,.16)}
    if(e.kind==='gust'){
      crunch(t,.14,950,.47)
      for(const [i,n] of [67,72,76,81,86].entries())bell(n,t+.037*i,.49,.087)
    }
    if(e.kind==='land'){tone(43,t,.21,.079,'triangle');crunch(t,.14,583,.16)}
    if(e.kind==='fall'){tone(46,t,.53,.063,'triangle');tone(42,t+.105,.42,.052);crunch(t,.075,360,.31)}
    if(e.kind==='checkpoint')bell(88,t,.31,.052)
    if(e.kind==='deliver'){
      for(const [i,n] of [72,76,79,84,88,91,88,84,91].entries())bell(n,t+.14*i,.9,.105)
      for(const n of [36,48,55,64,67])tone(n,t,3.30,.052,'sine',bus,.11)
      for(const [i,n] of [69,74,79,86,91].entries())bell(n,t+1.42+i*.14,1.36,.13)
      crunch(t+1.19,.12,465,.52)
    }
  }
  function toggle(){
    unlock();muted=!muted
    if(ac)bus.gain.setTargetAtTime(muted?0:.71,ac.currentTime,.033)
    return muted
  }
  return {unlock,tick,react,toggle}
}
