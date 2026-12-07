export class Score {
  constructor(context, output) {
    this.context=context;
    this.music=context.createGain();
    this.sidechain=context.createGain();
    this.music.gain.value=0;
    this.music.connect(this.sidechain).connect(output);
    this.target=0;
    document.addEventListener('visibilitychange',()=>this.applyLevel());
    void this.load();
  }
  async load() {
    try {
      const response=await fetch(new URL('assets/score.wav',import.meta.url));
      if(!response.ok)throw new Error('Could not load score');
      const player=this.context.createBufferSource();
      player.buffer=await this.context.decodeAudioData(await response.arrayBuffer());
      player.loop=true;
      player.connect(this.music);
      this.player=player;
      player.start();
    }catch(error) {
      console.warn(error);
    }
  }
  level(value) {
    if(value===this.target)return;
    this.target=value;
    this.applyLevel();
  }
  applyLevel() {
    this.music.gain.setTargetAtTime(document.hidden?0:this.target,this.context.currentTime,.37);
  }
  duck(duration=.58) {
    const t=this.context.currentTime,param=this.sidechain.gain;
    param.cancelScheduledValues(t);
    param.setTargetAtTime(.24,t,.022);
    param.setTargetAtTime(1,t+duration,.24);
  }
}
