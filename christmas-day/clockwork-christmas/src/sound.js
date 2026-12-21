const melody=[72,76,79,76,74,77,81,77,76,79,84,79,74,77,81,71,72,76,79,84,77,81,84,81,76,79,83,79,74,71,67,71]
const bass=[48,50,52,43,48,41,47,43]
const pitch=n=>440*2**((n-69)/12)

export function createSound(){
  let context,output,muted=false,cursor=0,step=0,playing=false,threat=false,duckUntil=0
  function tone(f,to,at,len,volume,type='sine',end=.0001,pan=0){
    if(!context)return
    const o=context.createOscillator(),g=context.createGain()
    o.type=type;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(Math.max(16,to),at+len)
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.01);g.gain.exponentialRampToValueAtTime(end,at+len)
    o.connect(g)
    if(pan&&context.createStereoPanner){const s=context.createStereoPanner();s.pan.value=pan;g.connect(s);s.connect(output)}
    else g.connect(output)
    o.start(at);o.stop(at+len+.012)
  }
  let noiseBuffer
  function crack(at,len,volume,cutoff,to=200){
    if(!context)return
    if(!noiseBuffer){
      noiseBuffer=context.createBuffer(1,context.sampleRate,context.sampleRate)
      const a=noiseBuffer.getChannelData(0)
      for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
    }
    const source=context.createBufferSource(),f=context.createBiquadFilter(),g=context.createGain()
    source.buffer=noiseBuffer;f.type='lowpass';f.frequency.setValueAtTime(cutoff,at);f.frequency.exponentialRampToValueAtTime(to,at+len)
    g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+.012);g.gain.exponentialRampToValueAtTime(.0001,at+len)
    source.connect(f);f.connect(g);g.connect(output);source.start(at,.12,len+.02)
  }
  function start(){
    if(!context){
      const Audio=window.AudioContext||window.webkitAudioContext
      if(!Audio)return
      context=new Audio()
      const compressor=context.createDynamicsCompressor()
      output=context.createGain();output.gain.value=muted?0:.69
      output.connect(compressor);compressor.connect(context.destination)
      cursor=context.currentTime+.04
    }
    if(context.state==='suspended')context.resume().catch(()=>{})
  }
  function update(r){
    if(!context||context.state!=='running')return
    playing=r.started&&!r.result&&!r.ending&&!document.hidden
    threat=!!r.boss
    const now=context.currentTime
    if(cursor<now)cursor=now+.03
    if(!playing)return
    while(cursor<now+.11){
      const i=step%32,p=pitch(melody[i])
      const duck=cursor<duckUntil?.40:1
      tone(p,p*.998,cursor,.24,.030*duck,'triangle',.0001,i%2?.38:-.31)
      tone(p*2.01,p*1.997,cursor,.20,.017*duck)
      if(i%4===0){
        const f=pitch(bass[Math.floor(i/4)]-(threat?5:0))
        tone(f,f*.999,cursor,.49,(threat?.073:.042)*duck,'triangle')
        tone(f*.5,f*.49,cursor,.22,.05*duck)
      }
      if(i%4===2)crack(cursor,.11,.062*duck,3200,850)
      if(threat&&i%2===0)tone(83,43,cursor,.14,.065*duck,'triangle')
      step++;cursor+=threat?.169:.203
    }
  }
  function play(e){
    if(!context||context.state!=='running')return
    const t=context.currentTime+.014
    switch(e.kind){
      case 'strike':
        tone(e.hit?255:370,e.hit?66:122,t,.18,e.hit?.16:.072,'triangle')
        crack(t,.19,e.hit?.22:.08,4900,400)
        if(e.hit)tone(950,580,t+.035,.23,.059)
        if(e.gift==='snow'){crack(t,.32,.16,6800,670);tone(770,380,t,.28,.086,'triangle')}
        if(e.gift==='star')tone(965,1166,t+.07,.43,.10,'triangle')
        break
      case 'steal':
        tone(703,222,t,.48,.17,'triangle')
        tone(153,62,t+.08,.43,.12,'sawtooth')
        break
      case 'returnLight': case 'ward': case 'bellReady':
        for(const [i,n] of [71,76,83].entries())tone(pitch(n),pitch(n)*.997,t+i*.057,.32,.087,'triangle')
        break
      case 'gift':
        tone(1046,1038,t,.11,.044);tone(1568,1545,t+.055,.165,.036);break
      case 'bells':
        duckUntil=t+.99
        for(const [i,n] of [60,67,72,76,79,84].entries()){
          const f=pitch(n),at=t+i*.092
          const pan=(i%2?1:-1)*(.18+i*.095)
          tone(f,f*.999,at,1.24,.12,'sine',.0001,pan)
          tone(f*2.71,f*2.69,at,.76,.069,'triangle',.0001,pan)
        }
        tone(133,39,t,1.13,.16,'triangle')
        crack(t+.21,.73,.13,3100,120)
        tone(620,1010,t+.40,.71,.075,'triangle')
        break
      case 'belt':
        for(let i=0;i<5;i++)tone(143+i*28,57,t+i*.083,.118,.085,'triangle',.0001,Math.sign(e.x)*.62)
        crack(t+.07,.46,.123,2400,350)
        break
      case 'slamTell':
        duckUntil=t+1.09
        tone(96,155,t,.66,.122,'triangle')
        tone(198,390,t+.37,.55,.075,'triangle')
        crack(t+.52,.38,.126,3300,900)
        break
      case 'slamImpact':
        duckUntil=t+.59
        tone(114,31,t,.66,.34,'triangle')
        crack(t,.62,.31,4100,118)
        tone(740,222,t+.03,.24,.10,'triangle')
        break
      case 'warning':
        tone(e.type==='boss'?207:513,189,t,.21,.055,'triangle');break
      case 'drumCast':
        for(let i=0;i<3;i++)tone(191,83,t+i*.115,.155,.104,'triangle')
        break
      case 'guard':
        tone(873,380,t,.23,.123,'triangle')
        tone(1404,821,t+.026,.19,.074)
        break
      case 'boss':
        tone(150,41,t,.73,.25,'sawtooth');crack(t,.61,.23,3200,120)
        for(const [i,n] of [40,45,52,55].entries())tone(pitch(n),pitch(n)*.98,t+i*.12,.62,.085,'triangle')
        break
      case 'victory':
        for(const [i,n] of [72,76,79,84,88].entries())tone(pitch(n),pitch(n),t+i*.075,.33,.10,'triangle')
        break
      case 'loss': tone(252,47,t,.60,.12,'triangle');break
      case 'start': tone(622,938,t,.26,.10,'triangle');break
    }
  }
  function toggle(){
    start();muted=!muted
    if(context)output.gain.setTargetAtTime(muted?0:.69,context.currentTime,.029)
    return muted
  }
  return {start,update,play,toggle}
}
