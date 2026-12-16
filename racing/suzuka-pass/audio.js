const scores = [
  { bpm:150, root:38, changes:[0,-2,3,-5], lead:[0,7,12,15,12,10,5,7], groove:[0,3,6,8,10,14], color:1050 },
  { bpm:140, root:40, changes:[0,3,-4,-2], lead:[12,7,15,10,7,3,5,2], groove:[0,4,7,10,12], color:790 },
  { bpm:164, root:34, changes:[0,-2,-3,3], lead:[12,19,13,15,12,7,13,10], groove:[0,3,7,8,11,14], color:1450 },
  { bpm:146, root:36, changes:[0,3,5,-2], lead:[7,12,10,15,7,17,14,10], groove:[0,2,6,8,12,15], color:1190 },
  { bpm:174, root:42, changes:[0,-3,2,-5], lead:[0,7,12,7,15,12,17,10], groove:[0,3,6,8,12,14], color:1280 },
]
const hz = note => 440 * 2 ** ((note-69)/12)
const scale = (value, min, max) => Math.min(max, Math.max(min,value))

export function motor(config) {
  const {mode,length}=config
  const score=scores[mode]
  const tickSeconds=60/score.bpm/4
  const enabled={music:true,effects:true}
  let audio, master, music, effects, engine, filter, wind, rubber, rain, kerb, rival, rivalPan, underwater, noise
  let oscillators=[], enemyTones=[]
  let allOn=true, nextBeat=0, tick=0, duckUntil=0, racing=false
  let musicSources=new Set()

  function gain(volume, target) {
    const node=audio.createGain()
    node.gain.value=volume
    node.connect(target)
    return node
  }

  function filtered(input, target, frequency, type='lowpass', resonance=.8) {
    const node=audio.createBiquadFilter()
    node.type=type;node.frequency.value=frequency;node.Q.value=resonance
    input.connect(node);node.connect(target)
    return node
  }

  function oscillator(shape, level, output) {
    const tone=audio.createOscillator()
    tone.type=shape;tone.frequency.value=35
    tone.connect(gain(level,output))
    tone.start()
    return tone
  }

  function loopNoise(frequency, q, target) {
    const source=audio.createBufferSource()
    source.buffer=noise;source.loop=true
    const level=gain(0,target)
    filtered(source,level,frequency,'bandpass',q)
    source.start()
    return level
  }

  function set(param, value, time=.05) {
    param.setTargetAtTime(value,audio.currentTime,time)
  }

  function start() {
    if (audio) { if (audio.state!=='running') audio.resume().catch(()=>{}); return }
    const Context=window.AudioContext||window.webkitAudioContext
    if (!Context) return
    try { audio=new Context() } catch { return }
    const limiter=audio.createDynamicsCompressor()
    limiter.threshold.value=-18;limiter.knee.value=15;limiter.ratio.value=4
    limiter.attack.value=.004;limiter.release.value=.16
    limiter.connect(audio.destination)
    master=gain(allOn?.83:0,limiter)
    effects=gain(enabled.effects?.90:0,master)
    music=gain(0,master)
    noise=audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    engine=gain(0,effects)
    filter=audio.createBiquadFilter()
    filter.frequency.value=1280;filter.Q.value=.98;filter.connect(engine)
    const profile=mode===2||mode===4?[.22,.13,.15,.072,.032]:[.26,.14,.115,.052,.024]
    oscillators=profile.map((level,index)=>oscillator(index<2?'sawtooth':'triangle',level,filter))
    wind=loopNoise(420,.63,effects)
    rubber=loopNoise(1380,7.0,effects)
    rain=loopNoise(2680,.65,effects)
    kerb=loopNoise(125,1.6,effects)
    rivalPan=audio.createStereoPanner?.()??gain(1,effects)
    if(rivalPan.pan) rivalPan.connect(effects)
    rival=gain(0,rivalPan)
    enemyTones=[oscillator('sawtooth',.23,rival),oscillator('triangle',.52,rival)]
    underwater=loopNoise(690,1.15,effects)
    audio.resume().catch(()=>{})
  }

  function trackSource(source, bus) {
    if (bus!==music) return
    musicSources.add(source)
    source.onended=()=>musicSources.delete(source)
  }

  function voice(bus,time,from,to,duration,volume,shape='sine',edge=0,attack=.012) {
    const tone=audio.createOscillator()
    const envelope=gain(.0001,bus)
    tone.type=shape
    tone.frequency.setValueAtTime(from,time)
    if (from!==to)tone.frequency.exponentialRampToValueAtTime(to,time+duration*.78)
    envelope.gain.setValueAtTime(.0001,time)
    envelope.gain.exponentialRampToValueAtTime(Math.max(.00011,volume),time+attack)
    envelope.gain.exponentialRampToValueAtTime(.0001,time+duration)
    if (edge) filtered(tone,envelope,edge)
    else tone.connect(envelope)
    trackSource(tone,bus)
    tone.start(time);tone.stop(time+duration+.012)
  }

  function burst(bus,time,duration,volume,frequency,type='bandpass',pan=0,q=1) {
    const source=audio.createBufferSource()
    let output=bus
    if (pan && audio.createStereoPanner) {
      output=audio.createStereoPanner()
      output.pan.value=scale(pan,-1,1);output.connect(bus)
    }
    const envelope=gain(.0001,output)
    source.buffer=noise
    filtered(source,envelope,frequency,type,q)
    envelope.gain.setValueAtTime(Math.max(.00011,volume),time)
    envelope.gain.exponentialRampToValueAtTime(.0001,time+duration)
    trackSource(source,bus)
    source.start(time,Math.random()*.7,duration)
  }

  function musicStep(time, step, pressure) {
    const beat=step%16, bar=Math.floor(step/16), root=score.root+score.changes[Math.floor(bar/2)%score.changes.length]
    const swing=score.bpm===146 && beat%2 ? .017 : 0
    const t=time+swing
    if (score.groove.includes(beat)) {
      voice(music,t,116,41,.19,.31,'sine',0,.005)
      burst(music,t,.024,.075,650,'bandpass',0,1.4)
      const f=hz(root+[0,0,0,7,0,10,0,12][beat%8])
      voice(music,t,f,f,tickSeconds*1.77,.24,'sawtooth',score.color*.51,.008)
      voice(music,t,hz(root-12),hz(root-12),tickSeconds*1.6,.195)
    }
    if(beat===4 || beat===12 || pressure>.7 && beat===15 && bar%2===1){
      burst(music,t,.21,.31,1450,'bandpass',-.1,.75)
      voice(music,t,193,108,.114,.16,'triangle',0,.006)
      burst(music,t+.018,.125,.16,4200,'highpass',.12)
    }
    if (beat%2===0 || pressure>.50 || (bar%2===1 && beat%4===3)) {
      burst(music,t,beat===14?.118:.052,beat%4===2?.19:.103,7300,'highpass',beat%4===2?.32:-.24)
    }
    if (beat%2===0 || pressure>.65 && beat%4===3) {
      const f=hz(root+12+score.lead[(beat/2|0)%score.lead.length])
      voice(music,t,f,f,tickSeconds*1.65,.092+pressure*.033,'sawtooth',score.color+700*pressure,.014)
      voice(music,t+.067,f*1.003,f,tickSeconds*2,.031,'triangle')
    }
    if(beat===0){
      for(const interval of [0,7,15]){
        const f=hz(root+12+interval)
        voice(music,t,f,f,tickSeconds*14,.052+pressure*.018,'triangle',score.color,.16)
      }
      if(bar%4===0)burst(music,t,.38,.16,4800,'highpass')
    }
  }

  function effect(kind, strength=1, pan=0) {
    if (!audio || !kind) return
    const time=audio.currentTime+.006
    if(kind==='impact'){
      duckUntil=time+.42
      const volume=scale(strength,.22,1)
      voice(effects,time,112,35,.32,.46*volume,'triangle',0,.003)
      burst(effects,time,.31,.76*volume,730,'bandpass',pan,.65)
      burst(effects,time+.019,.38,.55*volume,3200,'bandpass',pan,.73)
      voice(effects,time+.036,614,177,.23,.15*volume,'triangle',0,.005)
    }else if(kind==='drift-start'){
      burst(effects,time,.22,.35,1860,'bandpass',pan,2.5)
      voice(effects,time,166,102,.13,.09,'triangle')
    }else if(kind==='boost'||kind==='drift-exit'){
      burst(effects,time,kind==='boost'?.54:.31,.31,650,'bandpass',pan,.74)
      voice(effects,time,98,302,.42,.19,'sawtooth',1080)
    }else if(kind==='shift'){
      const volume=.10+strength*.13
      burst(effects,time,.087,volume,1260,'bandpass',0,1.3)
      voice(effects,time,224,77,.092,volume*.53,'triangle',0,.004)
      if(strength>.7) voice(effects,time+.026,870,610,.083,.095)
    }else if(kind==='splash'||kind==='kerb'){
      burst(effects,time,.40,strength*.38,kind==='splash'?2860:207,'bandpass',pan,.81)
    }else if(kind==='warning'){
      duckUntil=time+.29
      voice(effects,time,810,610,.075,.135*strength)
      voice(effects,time+.113,810,610,.079,.12*strength)
    }else if(kind==='launch'){
      burst(effects,time,.26,.37,2180,'bandpass',0,2.8)
      voice(effects,time,52,113,.24,.23,'sawtooth',470)
    }else if(kind==='bank'){
      voice(effects,time,659,987,.11,.092,'triangle')
      voice(effects,time+.095,987,1175,.23,.079,'triangle')
    }else if(kind==='split'){
      voice(effects,time,650,strength>.7?990:460,.18,.15,'sine')
    }else if(kind==='shift-ready'){
      voice(effects,time,610,950,.11,.12,'sine')
    }else if(kind==='route-enter'||kind==='route-clear'){
      voice(effects,time,kind==='route-enter'?332:551,823,.21,.14,'triangle')
    }else if(kind==='derby-warn'||kind==='derby-charge'){
      duckUntil=time+.22
      voice(effects,time,395,633,.12,.15,'sawtooth',920)
      if(kind==='derby-warn')voice(effects,time+.15,639,745,.12,.13,'triangle')
      burst(effects,time,.13,.19*strength,1980,'bandpass',pan,2.0)
    }else if(kind==='derby-wreck'||kind==='derby-distant-wreck'){
      duckUntil=time+.76
      voice(effects,time,112,31,.51,.51*strength,'triangle',0,.006)
      burst(effects,time,.64,.63*strength,520,'bandpass',pan,.78)
      burst(effects,time+.026,.39,.49*strength,2430,'bandpass',pan,.73)
      burst(effects,time+.11,.72,.23*strength,1785,'highpass',pan,.83)
    }else if(kind==='derby-metal'){
      if(strength>.45)duckUntil=time+.25
      voice(effects,time,163,54,.21,.39*strength,'triangle',0,.004)
      burst(effects,time,.19,.52*strength,760,'bandpass',pan,1.02)
      burst(effects,time+.017,.29,.38*strength,3190,'bandpass',pan,1.1)
      voice(effects,time+.04,683,353,.24,.14*strength,'triangle',2260)
    }else if(kind==='derby-scrape'){
      burst(effects,time,.34,.43*strength,1620,'bandpass',pan,1.1)
      burst(effects,time+.023,.26,.24*strength,4490,'bandpass',pan,1.4)
    }else if(kind==='derby-hurt'||kind==='derby-zone'){
      voice(effects,time,kind==='derby-zone'?355:97,52,.15,.19*strength,'sawtooth',770,.008)
    }else if(kind==='derby-hit'){
      voice(effects,time+.049,430,812,.13,.19*strength,'triangle',0,.004)
    }else if(kind==='derby-repair'){
      duckUntil=time+.53
      burst(effects,time,.31,.22,1590,'bandpass',pan,1.4)
      voice(effects,time,440,660,.26,.17,'sine')
      voice(effects,time+.095,660,880,.31,.18,'triangle',0,.018)
      voice(effects,time+.23,880,1320,.34,.20,'sine')
      voice(effects,time+.23,440,660,.37,.09,'triangle')
    }else if(kind==='derby-dry'){
      voice(effects,time,214,160,.105,.095,'triangle',0,.004)
    }else if(kind==='stunt-launch'){
      burst(effects,time,.41,.42,950,'bandpass',0,.8)
      voice(effects,time,105,306,.36,.18,'triangle')
    }else if(kind==='stunt-land'||kind==='stunt-score'||kind==='stunt-crash'){
      voice(effects,time,134,54,.21,kind==='stunt-crash'?.39:.24,'triangle')
      burst(effects,time,.29,.38,kind==='stunt-crash'?1150:480,'bandpass',0,.75)
      if(kind==='stunt-score')voice(effects,time+.14,622,1244,.31,.18,'sine')
    }else if(kind==='stunt-hoop'){
      voice(effects,time,438,985,.28,.16,'triangle')
    }else if(kind==='service'){
      burst(effects,time,.19,.26,1050,'bandpass',pan,2.6)
      voice(effects,time+.12,392,784,.24,.15,'triangle')
    }else if(kind==='win'||kind==='lose'){
      duckUntil=time+1.2
      const notes=kind==='win'?[55,62,67,71,74]:[55,51,46]
      notes.forEach((note,i)=>voice(effects,time+i*.105,hz(note),hz(note),.36,.16,'triangle'))
      voice(effects,time,83,38,.32,.23,'sine')
    }
  }

  function silenceMusic() {
    if (!audio) return
    set(music.gain,0,.045)
    for (const source of musicSources) {
      // The bus fades while the already scheduled notes release.
      try { source.stop(audio.currentTime+.10) } catch {}
    }
    racing=false
  }

  function update(r, active, paused=false) {
    if (!audio) return
    const time=audio.currentTime
    const playing=r.run && !r.done && !paused
    if (playing && !racing) { nextBeat=time+.035; racing=true }
    else if (!playing && racing) silenceMusic()
    if (playing) {
      const progress=config.derby?r.time/r.timeout:r.s/length
      const pressure=scale(.1+progress*.73+r.impact*.21,0,1)
      if (nextBeat < time-.15) nextBeat=time+.025
      while(nextBeat < time+.11) {
        musicStep(nextBeat,tick++,pressure)
        nextBeat+=tickSeconds
      }
      set(music.gain,enabled.music?(time<duckUntil?.23:.60+pressure*.085):0,.045)
    }
    const speed=r.v/70
    const base=[32,36,28,30,39][mode] + r.rpm*[77,83,73,68,96][mode]
    const orders=[1,1.99,mode===2||mode===4?3:2.92,4.06,5.02]
    oscillators.forEach((tone,i)=>set(tone.frequency,base*orders[i]*(r.lock?.83:1-r.shiftPulse*.33),.031))
    set(filter.frequency,310+r.rpm*1330+r.engineLoad*460+r.surge*360)
    set(engine.gain,active ? .16 + r.engineLoad*.21 + r.rpm*.068 + r.surge*.085 : 0)
    set(wind.gain,playing?scale(speed*(r.air?.35:.12),0,.27):0)
    set(rubber.gain,r.warming?.21:playing?scale((r.slip-.11)*.34+r.brake*.021,0,.27):0)
    set(rain.gain,playing&&mode===2&&!config.stunt?.095+speed*.074:0)
    set(underwater.gain,playing?r.wet*.22+r.spray*.08:0)
    set(kerb.gain,playing&&!config.derby&&Math.abs(r.x)>5.63? .05+Math.abs(r.suspension)*1.9:0)
    let closest=null, distance=28
    for(const car of r.traffic){
      if(car.dead)continue
      const gap=Math.hypot(car.s-r.s,(car.x-r.x)*2)
      if(gap<distance){distance=gap;closest=car}
    }
    if(closest){
      const near=(1-distance/28)**1.7
      const f=42+closest.v*.88*scale(1+(closest.s-r.s)*.005,.87,1.13)
      enemyTones.forEach((tone,i)=>set(tone.frequency,f*(i+1)))
      const side=config.derby?(closest.x-r.x)*Math.cos(r.heading)-(closest.s-r.s)*Math.sin(r.heading):closest.x-r.x
      if(rivalPan.pan)set(rivalPan.pan,scale(side/5,-.9,.9))
      set(rival.gain,playing?near*.19:0)
    }else set(rival.gain,0)
  }

  return {
    start,effect,update,
    reset(){silenceMusic();tick=0;duckUntil=0},
    toggle(){allOn=!allOn;if(audio)set(master.gain,allOn?.83:0,.025);return allOn},
    channel(name){
      enabled[name]=!enabled[name]
      if(audio&&name==='effects')set(effects.gain,enabled.effects?.90:0,.022)
      return enabled[name]
    },
  }
}
