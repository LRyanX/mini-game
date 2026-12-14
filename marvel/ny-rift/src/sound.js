export class FlightAudio {
  muted=false;
  context=null;
  beat=0;
  beatAt=0;

  async wake() {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(!this.context){
      const ctx=this.context=new Audio();
      this.master=ctx.createGain();
      this.master.gain.value=this.muted?0:.67;
      const limiter=ctx.createDynamicsCompressor();
      limiter.threshold.value=-15;
      limiter.ratio.value=4;
      this.master.connect(limiter).connect(ctx.destination);
      this.music=ctx.createGain();
      this.music.gain.value=.30;
      this.music.connect(this.master);
      this.noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
      const data=this.noise.getChannelData(0);
      let value=0;
      for(let i=0;i<data.length;i++){
        const n=Math.random()*2-1;
        value=value*.964+n*.036;
        data[i]=value*.53+n*.47;
      }
      this.turbine=ctx.createBiquadFilter();
      this.turbine.type='bandpass';
      this.turbine.frequency.value=340;
      this.turbine.Q.value=.75;
      this.thrust=ctx.createGain();
      this.thrust.gain.value=.001;
      const engine=ctx.createBufferSource();
      engine.buffer=this.noise;engine.loop=true;
      engine.connect(this.turbine).connect(this.thrust).connect(this.master);engine.start();
      this.motor=ctx.createOscillator();
      this.motor.type='triangle';
      this.motor.frequency.value=69;
      this.motorVolume=ctx.createGain();
      this.motorVolume.gain.value=.001;
      this.motor.connect(this.motorVolume).connect(this.master);this.motor.start();
    }
    if(this.context.state==='suspended') await this.context.resume();
  }

  setMuted(muted) {
    this.muted=muted;
    if(this.context) this.master.gain.setTargetAtTime(muted?0:.67,this.context.currentTime,.03);
  }

  target(pan,out) {
    if(!this.context.createStereoPanner) return out;
    const panner=this.context.createStereoPanner();
    panner.pan.value=pan;
    panner.connect(out);
    return panner;
  }

  tone(freq,end,length,loud,pan=0,type='sine',delay=0,out=this.master) {
    const ctx=this.context;
    const at=ctx.currentTime+delay;
    const o=ctx.createOscillator(),gain=ctx.createGain(),p=this.target(pan,out);
    o.type=type;
    o.frequency.setValueAtTime(freq,at);
    o.frequency.exponentialRampToValueAtTime(end,at+length);
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(loud,at+.017);
    gain.gain.exponentialRampToValueAtTime(.0001,at+length);
    o.connect(gain).connect(p);
    o.start(at);o.stop(at+length+.015);
    o.onended=()=>{gain.disconnect();if(p!==out)p.disconnect();};
  }

  sweep(from,to,length,loud,pan) {
    const ctx=this.context;
    const at=ctx.currentTime;
    const noise=ctx.createBufferSource(),shape=ctx.createBiquadFilter(),gain=ctx.createGain(),p=this.target(pan,this.master);
    noise.buffer=this.noise;
    shape.type='bandpass';shape.Q.value=1.1;
    shape.frequency.setValueAtTime(from,at);
    shape.frequency.exponentialRampToValueAtTime(to,at+length);
    gain.gain.setValueAtTime(.0001,at);
    gain.gain.exponentialRampToValueAtTime(loud,at+.024);
    gain.gain.exponentialRampToValueAtTime(.0001,at+length);
    noise.connect(shape).connect(gain).connect(p);
    noise.start(at,Math.random());noise.stop(at+length+.019);
    noise.onended=()=>{gain.disconnect();if(p!==this.master)p.disconnect();};
  }

  play(event,pan=0) {
    if(this.context?.state!=='running'||this.muted)return;
    if(event==='charge'){
      this.tone(155,622,.57,.146,.27,'triangle');this.sweep(260,1520,.35,.11,.27);
    }
    if(event==='gather'){
      this.sweep(4100,230,.31,.43,-.52);this.tone(158,910,.51,.22,.39,'triangle');
      this.tone(71,345,.48,.22,.34,'sine');this.sweep(290,3100,.51,.32,.42);
    }
    if(event==='dash'){
      this.sweep(170,4900,.16,.32,-pan);this.tone(114,55,.19,.32,pan,'triangle',.18);
      this.sweep(6500,240,.25,.37,pan,.21);
    }
    if(event==='catch'||event==='land'){
      const soft=event==='land';
      this.tone(soft?85:134,37,.24,.29,0,'sine');
      this.sweep(soft?880:2350,97,.28,.46,0);
      for(const k of [-1,1])this.tone(soft?174:310,soft?78:118,.12,.11,k*.5,'triangle',k===1?.12:.03);
    }
    if(event==='impact'){
      this.tone(192,33,.67,.47,pan,'sine');this.sweep(2350,74,.68,.74,pan);
      this.sweep(8200,830,.23,.26,pan);this.tone(115,43,.64,.24,pan,'triangle',.07);
      for(const side of [-1,1])this.tone(201,46,.38,.25,side*.61,'sine',side<0?.09:.17);
    }
    if(event==='beam'||event==='power'){
      this.tone(1720,77,.32,.27,pan,'sawtooth');this.sweep(4900,210,.43,.38,pan);
      this.tone(236,46,.47,.44,pan,'sine');
      if(event==='power')for(let j=0;j<4;j++)this.tone(440+j*220,1850,.34,.13,j%2?.54:-.54,'triangle',j*.057);
    }
    if(event==='blast'){
      this.tone(151,35,.48,.39,pan,'sine');
      this.sweep(2180,86,.57,.66,pan);this.sweep(8800,1250,.16,.23,pan);
      this.tone(94,39,.66,.21,pan,'triangle',.043);
    }
    if(event==="lock"){this.sweep(3800,270,.16,.26,pan);this.tone(960,910,.25,.14,pan,"triangle")}
    if(event==="warning"||event==="loose")for(const delay of [0,.18])this.tone(590,490,.16,.13,pan,"triangle",delay);
    if(event==="hot")this.sweep(1650,300,1.2,.35,0);
    if(event==='switch'){
      this.sweep(860,2150,.22,.18,pan);
      this.tone(201,385,.34,.14,pan,'triangle');
    }
    if(event==='cable'){
      this.sweep(2270,930,.19,.23,pan);
      this.tone(736,358,.14,.13,pan,'triangle');
    }
    if(event==='shove'||event==='hit'){
      this.sweep(event==='hit'?1800:1150,180,.35,.37,pan);
      this.tone(118,58,.35,.23,pan,'triangle');
    }
    if(event==='gate'||event==='win'){
      const notes=event==='win'?[262,330,392,523,659]:[330,440,587];
      notes.forEach((n,i)=>this.tone(n,n*.996,event==='win'?1.19:.55,.20,pan,'triangle',i*.086));
    }
    if(event==='lost') [277,210,132].forEach((n,i)=>this.tone(n,n*.78,.61,.21,0,'triangle',i*.104));
    if(['hit','gate','win','shove','impact'].includes(event)){
      const t=this.context.currentTime;
      this.music.gain.cancelScheduledValues(t);
      this.music.gain.setTargetAtTime(.105,t,.035);
      this.music.gain.setTargetAtTime(.30,t+.43,.33);
    }
  }

  tick(s){
    if(this.context?.state!=='running') return;
    const t=this.context.currentTime;
    const active=!['lost','won'].includes(s.mode), power=s.mode==='flight'?s.speed/10:0;
    this.turbine.frequency.setTargetAtTime(280+power*1000+(s.powered&&!s.web&&s.aligned?770*s.focus/s.duration:0),t,.07);
    this.thrust.gain.setTargetAtTime(.043+power*.245,t,.06);
    this.motor.frequency.setTargetAtTime(63+power*90+s.zone*3,t,.07);
    this.motorVolume.gain.setTargetAtTime(active?.02+power*.09:0,t,.07);
    if(t<this.beatAt||!active||this.muted)return;
    this.beatAt=t+(s.zone>=3?.34:.43);
    const notes=[82.41,123.47,146.83,164.81,73.42,110,130.81,164.81,65.4,98,130.8,164.81,73.42,110,146.83,185];
    const index=this.beat++%notes.length;
    this.tone(notes[index],notes[index]*.998,.71,.15,index%2?.18:-.18,'triangle',.001,this.music);
    if(index%2===0)this.tone(122,42,.21,.37,0,'sine',.001,this.music);
    if(index%4===0)this.tone(notes[index]*.5,notes[index]*.5,1.56,.18,0,'sine',0,this.music);
    if(index%4===2)this.sweep(2200,330,.18,.042,.17);
  }
}
