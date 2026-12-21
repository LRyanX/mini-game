const A = window.AudioContext || window.webkitAudioContext
let context, output, songClock=0, beat=0, silent=false, tune, breeze
const melody=[67,72,72,74,72,71,69,69,69,74,74,76,74,72,71,67,67,76,76,77,76,74,72,69,67,67,69,74,71,72]

function tone(note, at, length, gain, wave='sine', bus=output) {
  if(!context)return
  const o=context.createOscillator(), g=context.createGain()
  o.type=wave;o.frequency.value=440*2**((note-69)/12)
  g.gain.setValueAtTime(.0001,at)
  g.gain.exponentialRampToValueAtTime(gain,at+.025)
  g.gain.exponentialRampToValueAtTime(.0001,at+length)
  o.connect(g);g.connect(bus)
  o.start(at);o.stop(at+length+.025)
}

export function activate(){
  if(!A)return
  if(!context){
    context=new A()
    output=context.createGain();output.gain.value=silent?0:.72;output.connect(context.destination)
    tune=context.createGain();tune.gain.value=.67;tune.connect(output)
    const buffer=context.createBuffer(1,2*context.sampleRate,context.sampleRate)
    const samples=buffer.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    breeze=context.createBufferSource();breeze.buffer=buffer;breeze.loop=true
    const low=context.createBiquadFilter();low.type='lowpass';low.frequency.value=660
    const quiet=context.createGain();quiet.gain.value=.032
    breeze.connect(low);low.connect(quiet);quiet.connect(output);breeze.start()
  }
  context.resume().catch(()=>{})
}

export function setMute(value) {
  silent=value
  if(output)output.gain.setTargetAtTime(silent?0:.72,context.currentTime,.045)
}

export function tickMusic(){
  if(context?.state!=='running')return
  if(songClock<context.currentTime)songClock=context.currentTime+.02
  if(songClock>context.currentTime+.25)return
  const at=songClock,n=melody[beat%melody.length]
  tone(n,at,.37,.069,'sine',tune)
  tone(n+12,at,.21,.021,'triangle',tune)
  if(beat%4===0){
    const root=[48,53,50,55,48,45,53,55][Math.floor(beat/4)%8]
    tone(root,at,.93,.066,'sine',tune)
    tone(root+7,at+.07,.67,.025,'triangle',tune)
  }
  beat++;songClock+=beat%7===1?.43:.255
}

const effects={
  step: [[33,0,.07,.042,'triangle'],[47,.015,.049,.026,'triangle']],
  jump: [[60,0,.12,.087],[68,.046,.19,.043]],
  spring: [[46,0,.15,.16,'triangle'],[66,.035,.20,.11],[77,.094,.35,.092],[89,.14,.22,.055]],
  land: [[37,0,.12,.081,'triangle']],
  collect: [[76,0,.32,.14],[81,.058,.40,.13],[88,.11,.55,.10],[97,.145,.45,.049]],
  portal: [[55,0,.40,.14],[67,.085,.43,.11],[74,.135,.49,.08],[86,.21,.64,.08]],
  bump: [[37,0,.20,.15,'triangle'],[51,.065,.13,.067], [44,.13,.26,.07]],
  near: [[77,0,.13,.043],[72,.060,.16,.027]],
  ending: [[60,0,1.0,.17],[67,.11,.88,.16],[72,.21,1.1,.17],[76,.33,.91,.096],[84,.52,1.2,.10],[91,.77,.94,.078]],
}

export function sound(key) {
  if(context?.state!=='running')return
  const t=context.currentTime
  for(const [n,delay,len,gain,wave] of effects[key])tone(n,t+delay,len,gain,wave)
  if(key==='collect'||key==='ending'){
    tune.gain.cancelScheduledValues(t)
    tune.gain.setTargetAtTime(.25,t,.045)
    tune.gain.setTargetAtTime(.67,t+.48,.20)
  }
}
