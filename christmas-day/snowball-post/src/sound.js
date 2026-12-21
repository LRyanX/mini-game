const tune=[72,76,79,84,79,76,74,81,72,76,79,83,81,77,74,67,69,72,76,81,79,76,74,72,71,74,77,79,76,72,69,67]
const pitch=n=>440*2**((n-69)/12)
const laterBass=[48,53,48,55,45,53,43,48]
const deliveries=[
  {notes:[74,81,78,86],pace:.092,sustain:.37,over:2.71,type:'triangle'},
  {notes:[72,79,84,88],pace:.134,sustain:.69,over:2.02,type:'sine'},
  {notes:[67,72,76,74,79,83],pace:.076,sustain:.31,over:1.49,type:'triangle'},
  {notes:[48,55,60],pace:.21,sustain:1.03,over:2.76,type:'sine'},
  {notes:[64,67,72,76,79,84,88],pace:.100,sustain:.61,over:2.71,type:'triangle'},
]

export function makeSound(){
  let context,out,roll,filter,next=0,note=0,quiet=false
  let noise
  function enable(){
    if(!context){
      const Engine=window.AudioContext||window.webkitAudioContext
      if(!Engine)return
      context=new Engine()
      const compressor=context.createDynamicsCompressor()
      out=context.createGain();out.gain.value=quiet?0:.68
      out.connect(compressor);compressor.connect(context.destination)
      noise=context.createBuffer(1,context.sampleRate*2,context.sampleRate)
      const samples=noise.getChannelData(0)
      let prev=0
      for(let i=0;i<samples.length;i++){prev=prev*.62+(Math.random()*2-1)*.38;samples[i]=prev}
      const surface=context.createBufferSource();surface.buffer=noise;surface.loop=true
      filter=context.createBiquadFilter();filter.type='bandpass';filter.frequency.value=780;filter.Q.value=.62
      roll=context.createGain();roll.gain.value=0
      surface.connect(filter);filter.connect(roll);roll.connect(out);surface.start()
    }
    if(context.state==='suspended')context.resume().catch(()=>{})
  }
  function tone(from,to,at,len,level,type='sine',pan=0){
    const o=context.createOscillator(),g=context.createGain()
    o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+len)
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.009);g.gain.exponentialRampToValueAtTime(.0001,at+len)
    o.connect(g)
    if(context.createStereoPanner&&pan){const p=context.createStereoPanner();p.pan.value=pan;g.connect(p);p.connect(out)}
    else g.connect(out)
    o.start(at);o.stop(at+len+.02)
  }
  function play(e){
    if(!context||context.state!=='running')return
    const t=context.currentTime+.013
    if(e.kind==='post'){
      const phrase=deliveries[e.index]
      for(const [i,n] of phrase.notes.entries()){
        const f=pitch(n)
        const lead=t+i*phrase.pace
        tone(f,f*.997,lead,phrase.sustain,.108,phrase.type,i%2===0?-.40:.40)
        tone(f*phrase.over,f*phrase.over*.996,lead,phrase.sustain*.64,.067)
      }
    }else if(e.kind==='launch')tone(312,740,t,.37,.15,'triangle')
    else if(e.kind==='drop')tone(690,259,t,.34,.095,'triangle')
    else if(e.kind==='ferry'){
      tone(260,130,t,.27,.11,'triangle')
      tone(835,826,t+.07,.28,.067)
    }
    else if(e.kind==='crossBridge'){
      tone(322,119,t,.25,.092,'triangle')
      tone(684,678,t+.08,.31,.092)
    }else if(e.kind==='padOpen'){
      tone(277,123,t,.16,.149,'triangle')
      tone(690,954,t+.14,.41,.085,'triangle')
    }else if(e.kind==='dockMiss')tone(339,180,t,.31,.09,'triangle')
    else if(e.kind==='padBlocked')tone(216,82,t,.22,.095,'triangle')
    else if(e.kind==='land'||e.kind==='bump'){
      tone(171,52,t,.22,.18,'triangle')
      tone(728,395,t,.16,.06)
    }else if(e.kind==='fall'||e.kind==='miss')tone(605,97,t,.52,.11,'triangle')
    else if(e.kind==='reset')tone(880,1108,t,.19,.064)
    else if(e.kind==='loss')tone(218,88,t,.61,.09,'triangle')
  }
  function music(r){
    if(!context||context.state!=='running')return
    const t=context.currentTime
    const rolling=r.ball.ground&&r.active&&!r.resetAt&&!r.finishAt&&!r.result&&r.time>=r.resumeAt
    filter.frequency.setTargetAtTime(r.theme==='wood'?530:r.theme==='ice'?1580:815,t,.07)
    roll.gain.setTargetAtTime(rolling?r.ball.vs*.031:0,t,.067)
    if(next<t)next=t+.04
    if(!r.active||r.result||r.finishAt||r.time<r.resumeAt||document.hidden)return
    while(next<t+.16){
      const n=tune[note%tune.length],f=pitch(n)
      tone(f,f*.999,next,.19,note%2?.028:.047,'triangle',note%2?.29:-.22)
      tone(f*2.01,f*1.99,next,.16,.014)
      if(note%4===0){
        const b=pitch(laterBass[(note/4)%8])
        tone(b,b*.999,next,.62,.043,'triangle')
      }
      next+=.224
      note++
    }
  }
  function toggle(){
    enable();quiet=!quiet
    if(context)out.gain.setTargetAtTime(quiet?0:.68,context.currentTime,.023)
    return quiet
  }
  return {enable,play,music,toggle}
}
