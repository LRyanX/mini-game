"use strict";
const GAME = {
  title: "Glaze Run",
  accent: "#ffdb94",
  palette: {sky: 0x69547c, haze: 0xe7a686},
  grade: 0xdeaaa8,
  saturation: 1.19, exposure: 1.12,
  light: [-.56, .78, .52], ambient: [.53, .50, .63], key: [1.14, .97, .86],
  camera: {eye:[.32,4.32,5.38],at:[0,1.26,-3.25],fov:.79},
  foley: {
    snap: {gain: .78, lowpass: 7200,takes:2},
    crackle: {gain: .58, lowpass: 4500},
    spring: {gain: .86, lowpass: 3150,takes:2},
    juice: {gain: .83, lowpass: 4900,takes:2},
    drip: {gain: .62, lowpass: 4450},
    step: {gain: .48, lowpass: 3500}
  },
  finishStyle: "quiet",
  finishDelay: 1730
};

function makeGame(ctx) {
  const heights = [.55,.58,.80,.80,1.05,1.10,1.36,1.36,1.55,1.56,1.80,1.81,2.08,2.10,
    2.12,2.17,2.49,2.53,2.78,2.93,3.20,3.18,3.41,3.43,3.40,3.69,3.69,3.94,
    4.04,4.05,4.48,4.49,4.52,4.80,4.91,4.71,4.72,4.62,4.65,4.18,4.18,4.38,4.40];
  const skins = ["stone","crisp","soft","juice","crisp","juice","soft","crisp","soft","juice",
    "crisp","soft","crisp","juice","stone","juice","soft","crisp","juice","soft","juice","crisp",
    "crisp","soft","juice","crisp","soft","juice","stone","crisp","soft","juice","soft","crisp",
    "juice","soft","crisp","juice","soft","crisp","juice","soft","stone"];
  const gaps = new Set([2,6,9,12,16,20,22,25,28,30,33,36,39,41]);
  const forks = [
    {start: 4, length: 4, left: ["crisp","crisp","soft","crisp"], right: ["juice","soft","juice","soft"]},
    {start: 11, length: 3, left: ["soft","juice","soft"], right: ["crisp","soft","crisp"]},
    {start: 18, length: 4, left: ["crisp","juice","crisp","soft"], right: ["juice","soft","juice","crisp"]},
    {start: 24, length: 4, left: ["soft","juice","soft","juice"], right: ["crisp","crisp","soft","crisp"]},
    {start: 34, length: 4, left: ["crisp","crisp","juice","crisp"], right: ["juice","soft","soft","juice"]}
  ];
  const finish = heights.length - 1, savePoints = [0,14,28];
  const palette = {stone:0x8bcbb7, crisp:0xe9ae64, soft:0xe6abc9, juice:0xd95b78};
  const roomNames = ["Sugar ovens","Filling canal","Cooling bridge"];
  const zline = [0];
  for (let i = 1; i <= finish; i++) zline.push(zline[i-1] - (gaps.has(i) ? 3.50 : 2.43));
  const forkOf = i => forks.find(f => i >= f.start && i < f.start + f.length);
  const center = i => .74*Math.sin(i*.32)-.36*Math.sin(i*.63);
  const stage = i => i >= 28 ? 2 : i >= 14 ? 1 : 0;
  const plank = (i, side=0) => {
    const fork = forkOf(i);
    const shift = fork ? side*(1.31 + .23*Math.sin((i-fork.start)/fork.length*Math.PI)) : 0;
    return {
      p: [center(i)+shift, heights[i]+(fork ? side*(side===1?-.28:.23) : 0), zline[i]],
      kind: fork ? (side === -1 ? fork.left : fork.right)[i-fork.start] : skins[i],
      i, side: fork ? side : 0
    };
  };

  // Run state is independent of the simulation clock. A missed gap rewinds only
  // to the nearest gate and removes the material contacts beyond that gate.
  let mode, index, checkpoint, selections, run, leg, body, cameraAt, effects, history, lastPan, pointer, fall, finale;
  let playthrough = 0;
  const shownTiles = heights.flatMap((_, i) => forkOf(i) ? [plank(i,-1),plank(i,1)] : [plank(i)]);
  const savedSide = i => { const f=forkOf(i); return f ? selections[f.start] : 0; };
  const here = () => plank(index,savedSide(index));
  const progress = () => index/finish;
  function stageLabel() {
    ctx.stage(stage(index)+1,3,roomNames[stage(index)]+ " · "+index+" of "+finish);
  }
  function reset() {
    run = playthrough++;
    mode = "ready"; index = 0; checkpoint = 0; selections = {};
    effects = []; history = []; leg = null; pointer = null; fall = null; lastPan = 0; finale = 0;
    body = [...here().p]; cameraAt = [...body]; stageLabel();ctx.pause(false);
    ctx.ui("Tap or press Space to hop. Swipe at forks.",0);
  }
  function wrongGap() {
    mode = "fall";ctx.pause(false);
    const ground = lerpPoint(here().p,leg.to.p,.66);
    fall = {from:[...body],to:add(ground,[0,-2.65,-.55]),t:0};
    ctx.foley("step",{pan:ctx.pan(body),amount:.33,rate:.61});
    ctx.hint("Missed the gap. Hop on the gold ring.");
  }
  function rewind() {
    index = checkpoint;
    history = history.filter(event => event.i <= checkpoint);
    effects = [];
    for (const f of forks) if (f.start > checkpoint) delete selections[f.start];
    body = [...here().p]; cameraAt = [...body];
    leg = null; mode = "retry";
    stageLabel();ctx.ui("Back at the last gate.",progress());
    ctx.hint("Resume at the gate");
  }

  function plan() {
    const next = index+1, entry = forks.find(f=>f.start===next);
    const fork = forkOf(next);
    const side = entry ? (run%2 ? -1 : 1) : fork ? selections[fork.start] : 0;
    const from=here(), to=plank(next,side);
    leg = {
      from, to, entry, side, picked: false, t: 0, jump: null,
      duration: gaps.has(next) ? 1.98-stage(index)*.10 : 1.36-stage(index)*.05
    };
  }
  function runFromGate() {
    if (mode === "paused") { mode = "run";ctx.pause(true);return; }
    if (mode !== "ready" && mode !== "retry") return;
    mode = "run";ctx.pause(true);
    stageLabel();ctx.ui("Hop when the ring turns gold.",progress());
    plan();
  }
  function pause() {
    if (mode !== "run") return;
    mode = "paused";ctx.pause(false);
  }
  const needsJump = () => !!leg && gaps.has(leg.to.i);
  const timing = () => {
    const i=leg.to.i;
    return (i<5 ? .19 : i<15 ? .24 : i<28 ? .30 : .34)-(leg.from.kind==="soft"?.065:0);
  };
  const jumpOpen = () => needsJump() && leg.jump === null && leg.t >= leg.duration*timing() && leg.t < leg.duration*.687;
  function hop() {
    if (mode==="ready" || mode==="retry" || mode==="paused") { runFromGate(); return; }
    if (mode!=="run" || !leg || leg.jump!==null) return;
    if (!jumpOpen() && needsJump()) {
      if (leg.t<leg.duration*timing() && index<3) ctx.hint("Hop when the ring turns gold.");
      return;
    }
    if (needsJump() || leg.t < leg.duration*.60) {
      leg.jump = leg.t;
      const speed = leg.from.kind === "soft" ? 1.12 : .79;
      ctx.foley(leg.from.kind==="soft"?"spring":"step",{pan:lastPan,amount:.30,rate:speed});
    }
  }
  function steer(side) {
    if (mode!=="run" || !leg?.entry || leg.t/leg.duration>.57) return;
    leg.side=side; leg.picked=true;
    leg.to=plank(leg.to.i,side);
    ctx.foley("step",{pan:ctx.pan(leg.to.p),amount:.33,rate:1.16});
  }
  function gesture(phase, p) {
    if (phase==="down") {
      pointer={x:p[0], y:p[1], turned:false};
      return;
    }
    if (!pointer) return;
    const dx=p[0]-pointer.x,dy=p[1]-pointer.y;
    if (!pointer.turned && Math.abs(dx)>34 && Math.abs(dx)>Math.abs(dy)*1.15) {
      steer(dx<0?-1:1);
      pointer.turned=true;
    }
    if (phase==="end") {
      if (!pointer.turned && Math.hypot(dx,dy)<24) hop();
      pointer=null;
    }
  }
  function keys(key) {
    if (key==="ArrowLeft" || key==="ArrowRight") steer(key==="ArrowLeft"?-1:1);
    else hop();
  }

  function contact(tile) {
    const [x,y,z]=tile.p, contactPoint = [x,y+.06,z], pan=ctx.pan(contactPoint);
    lastPan=pan;
    const velocity=leg?.jump === null ? .82 : 1;
    const kind=tile.kind;
    const makeParticle=seeded((tile.i+1)*541+tile.side*82);
    const fragments = Array.from({length:kind==="crisp"?14:kind==="juice"?14:kind==="soft"?9:4}, (_,i)=>{
      const rnd=makeParticle(), a=i*2.399963+rnd*.42;
      const h=kind==="juice"?.25+rnd*.54:kind==="crisp"?.10+rnd*.41:.08+rnd*.15;
      return {x:Math.cos(a)*(.31+rnd*.48),z:Math.sin(a)*(.29+rnd*.48),h,scale:.033+rnd*.054};
    });
    effects.push({tile,age:0,fragments,point:contactPoint});
    if (kind==="crisp") {
      ctx.foley("snap",{pan,amount:.80*velocity,rate:.94+(tile.i%4)*.037});
      ctx.foley("crackle",{pan:ctx.pan(add(contactPoint,[-.45,0,0])),amount:.45,rate:.94,delay:.055});
      ctx.foley("crackle",{pan:ctx.pan(add(contactPoint,[.43,0,0])),amount:.34,rate:1.14,delay:.113});
    } else if (kind==="soft") {
      ctx.foley("spring",{pan,amount:.90,rate:.84+velocity*.20});
    } else if (kind==="juice") {
      ctx.foley("juice",{pan,amount:.82*velocity,rate:.84+(tile.i%4)*.075});
      ctx.foley("drip",{pan:ctx.pan(add(contactPoint,[.57,0,-.16])),amount:.62,rate:1.06,delay:.104});
      ctx.foley("drip",{pan:ctx.pan(add(contactPoint,[-.50,0,.07])),amount:.48,rate:.84,delay:.192});
    } else {
      ctx.foley("step",{pan,amount:.70,rate:.93});
    }
    if(kind!=="stone")history.push({i:tile.i,side:tile.side,kind});
  }
  function land() {
    const destination = leg.to;
    if (leg.entry) selections[leg.entry.start]=leg.side;
    index++;
    body=[...destination.p];
    contact(destination);
    if(savePoints.includes(index)) {
      checkpoint=index;
      ctx.hint(stage(index)===1?"Filling canal":"Cooling bridge");
    }
    stageLabel();
    ctx.ui(index<6?"Swipe or tap a branch arrow.":"Hop on the gold ring.",progress());
    if (index===finish) {
      mode="won";ctx.pause(false);
      const kinds=new Set(history.map(e=>e.kind)).size;
      const overlaps=history.length;
      ctx.foley("spring",{pan:-.48,amount:.55,rate:.87,delay:.17});
      ctx.foley("snap",{pan:0,amount:.36,rate:1.10,delay:.42});
      ctx.foley("drip",{pan:.53,amount:.63,rate:1.10,delay:.68});
      ctx.finish("Finishing glaze!",overlaps+" landings across "+kinds+" textures.",destination.p);
      return;
    }
    plan();
  }
  function tick(dt) {
    effects.forEach(e=>e.age+=dt);
    effects=effects.filter(e=>e.age<1.23);
    if (mode==="run") {
      leg.t+=dt;
      const f=Math.min(1,leg.t/leg.duration);
      if(needsJump() && leg.jump===null && f>=.687) wrongGap();
      else {
        const a=leg.from.p,b=leg.to.p;
        const lateral=clamp((f-.13)/.63,0,1);
        const slide=lateral*lateral*(3-2*lateral);
        const laneX=lerp(body[0],lerp(a[0],b[0],slide),Math.min(1,dt*9.8));
        body=[laneX,lerp(a[1],b[1],f),lerp(a[2],b[2],f)];
        if (leg.jump!==null) {
          const lift=(leg.t-leg.jump)/Math.max(.05,leg.duration-leg.jump);
          body[1]+=(leg.from.kind==="soft"?.95:.76)*Math.sin(clamp(lift,0,1)*Math.PI);
        }
        if(f>=1) land();
      }
    } else if(mode==="fall") {
      fall.t+=dt;
      const f=Math.min(1,fall.t/.57);
      body=lerpPoint(fall.from,fall.to,f*f);
      if(f===1)rewind();
    }
    if (mode==="won") finale+=dt;
    const goal = [body[0], Math.max(body[1],heights[index]-.15), body[2]];
    cameraAt=lerpPoint(cameraAt,goal,Math.min(1,dt*(mode==="fall"?3.8:5.9)));
  }
  function camera() {
    const [x,y,z]=cameraAt;
    const ahead = center(Math.min(finish,index+2));
    const reach = 5.38+1.64*Math.min(1,finale*.68);
    return {
      eye:[x*.50+.32,y+3.77,z+reach],
      at:[x*.20+ahead*.54,y+.71,z-3.25],
      fov:.79
    };
  }

  function pastryShape(m,p,w,h,d,topTint,sideTint,mat=9) {
    const outline=[[.34,.5],[-.34,.5],[-.5,.34],[-.5,-.34],[-.34,-.5],[.34,-.5],[.5,-.34],[.5,.34]];
    const shape=(i,y,scale)=>add(p,[outline[i][0]*w*scale,y,outline[i][1]*d*scale]);
    for(let i=0;i<outline.length;i++){
      const next=(i+1)%outline.length,a=shape(i,-h,1),b=shape(next,-h,1),c=shape(next,-.059,1),e=shape(i,-.059,1),f=shape(i,0,.91),g=shape(next,0,.91);
      m.quad(b,a,e,c,sideTint,mat);
      m.quad(c,e,f,g,topTint,mat);
      m.tri(p,g,f,topTint,mat);
    }
  }
  function baseTile(m,tile) {
    const [x,y,z]=tile.p,k=tile.kind;
    if (k==="crisp") {
      pastryShape(m,[x,y-.07,z],1.86,.33,2.12,0xbb8055,0x9f5e47,8);
      return;
    }
    if(k==="soft") {
      pastryShape(m,[x,y-.31,z],1.73,.17,2.03,0xa96d98,0x885c8a,8);
      return;
    }
    if(k==="juice") {
      pastryShape(m,[x,y-.082,z],1.92,.36,2.26,0xb75874,0x975270,9);
      return;
    }
    pastryShape(m,tile.p,2.30,.43,2.57,0x8fcabb,0x427e80,9);
    for(const d of [-1,1])m.box(x+d*.85,y-.013,z,.027,.03,2.12,0xd5d3a2,0,4);
    for(let j=0;j<4;j++)m.box(x,y+.013,z-.70+j*.44,.67,.016,.023,0xf5e0ad,0,4);
  }
  function glazeTop(m,tile,hit,landed){
    const [x,y,z]=tile.p,amount=landed?Math.min(1,.24+(hit?.age??.4)/.18):0;
    if(tile.kind==="crisp"){
      for(let col=-1;col<=1;col++)for(let row=-1;row<=1;row++){
        const outer=Math.abs(row)+Math.abs(col);
        const q=[x+col*(.592+amount*.069),y+.034-amount*(.080-outer*.02),z+row*(.684+amount*.09)];
        pastryShape(m,q,.575,.083,.66,(row+col)%2?0xeeb36f:0xf1bd74,0xc8864e,9);
      }
    }else{
      const open=.19+amount*.48,wet=.033-amount*.011;
      m.oval(x,y+.015-amount*.047,z,.87+amount*.11,.085-amount*.038,1.01+amount*.073,palette.juice,0,9,21);
      m.oval(x,y+.049-amount*.044,z,open,wet,.32+amount*.49,0xe9517e,0,9,21);
      for(let j=0;j<8;j++){
        const a=j*TAU/8+.12,px=x+(.71+amount*.142)*Math.cos(a),pz=z+(.92+amount*.081)*Math.sin(a);
        m.oval(px,y+.059-amount*.044,pz,.040,.017,.069,0xffceaa,a*.52,4,9);
      }
    }
  }
  function softTop(m,tile,squash) {
    const [x,y,z]=tile.p;
    m.oval(x,y-.116-squash*.081,z,.87+squash*.13,.185-squash*.068,1.00+squash*.14,0xdc99ca,0,9,17);
    m.oval(x,y-.005-squash*.11,z,.75+squash*.14,.129-squash*.049,.90+squash*.15,0xf3c8d9,0,9,17);
    for(const side of [-1,1])m.oval(x+side*.45,y+.055-squash*.10,z-.35,.069,.024,.29,0xf9e0de,side*.25,9,11);
  }
  function connect(m,from,to) {
    if (gaps.has(to.i)) return;
    const d=sub(to.p,from.p),horizontal=Math.hypot(d[0],d[2]),n=unit([d[0],0,d[2]]);
    const width=to.side!==from.side?.43:.63,mid=lerpPoint(from.p,to.p,.5);
    const pitch=Math.atan2(d[1],horizontal);
    m.box(mid[0],mid[1]-.27,mid[2],width,.13,horizontal*.74,0x845969,Math.atan2(-n[0],-n[2]),8,pitch);
    for(const s of [-1,1]){
      const q=scale([n[2],0,-n[0]],width*.43*s);
      m.tube(add(add(from.p,q),[0,-.16,0]),add(add(to.p,q),[0,-.16,0]),.027,.027,0xffbf83,8,4);
    }
  }
  function gate(m,i,color) {
    const [x,y,z]=plank(i).p;
    for(const s of [-1,1]){
      m.tube([x+1.12*s,y-.56,z],[x+1.12*s,y+1.77,z],.134,.099,0x70466f,16,9);
      m.tube([x+1.12*s,y+1.71,z],[x+.63*s,y+2.23,z],.095,.105,color,13,9);
      m.sphere([x+s*1.105,y+.91,z+.118],[.065,.105,.047],0xffdf9d,1,11,7);
    }
    m.tube([x-.64,y+2.23,z],[x+.64,y+2.23,z],.105,.105,color,14,9);
    for(let j=0;j<5;j++)m.sphere([x+(j-2)*.20,y+2.20,z+.103],[.045,.045,.036],j%2?0xffa99f:0xffe4aa,1,10,7);
  }
  function tank(m,x,y,z,i) {
    const color=[0xd39277,0xbc7692,0x79aaa5][i%3];
    m.tube([x,y-.97,z],[x,y+1.38,z],.83,.85,color,26,9);
    m.oval(x,y+1.38,z,.86,.39,.87,color,0,9,22);
    m.oval(x,y-.94,z,.84,.26,.86,0x824f6f,0,9,20);
    for(const band of [-.73,.66,1.19])ring(m,[x,y+band,z],.851,0xf2ad83,"xz",.033,4,32);
    m.tube([x,y+1.68,z],[x,y+2.62,z],.15,.15,0xbb897f,14,9);
    m.sphere([x,y+2.69,z],[.23,.105,.24],0xf5c98f,9,13,8);
    for(let k=0;k<4;k++)m.box(x-.27+k*.18,y+.41,z+.808,.072,.33,.028,0xffdca2,0,1);
  }
  function finishingStation(m) {
    const [x,y,z]=plank(finish).p, back=z-5.47, deck=z-3.53;
    pastryShape(m,[x,y+.20,deck],3.88,.52,2.52,0x956c91,0x62456c,9);
    m.box(x,y+1.94,back,4.0,3.47,.37,0xb484a2,0,8);
    for(const side of [-1,1]){
      m.box(x+side*1.99,y+1.64,deck,.30,3.31,.39,0xa4719a,0,9);
      m.tube([x+side*1.91,y+.11,deck],[x+side*1.91,y+3.57,deck],.048,.049,0xf0b29c,10,4);
    }
    m.box(x,y+3.63,deck,4.23,.41,.66,0xd09baa,0,9);
    ring(m,[x,y+2.61,back+.203],.79,0xeab99e,"xy",.032,4,39);
    ring(m,[x,y+2.61,back+.225],.69,0xc49ebb,"xy",.020,4,34);
    for(let i=0;i<3;i++){
      const dx=(i-1)*.68,color=[0xe9b978,0xe5a6c8,0xf28597][i];
      m.tube([x+dx,y+2.27,deck],[x+dx,y+3.47,deck],.198,.23,color,19,9);
      m.tube([x+dx,y+2.04,deck],[x+dx,y+2.29,deck],.073,.194,0xe2aa93,16,9);
    }
    m.tube([x,y+.23,deck],[x,y+.41,deck],.77,.67,0xd6a995,25,9);
    ring(m,[x,y+.43,deck],.64,0xffdcaa,"xz",.027,4,32);
  }
  function setup(m) {
    m.box(0,-1.48,-57,35,.64,131,0x95718c,0,8);
    for(let i=0;i<13;i++){
      const z=3-i*9.25;
      m.box(-7.12,.54,z,.17,3.48,8.80,i%2?0xb88b8f:0xba90a2,0,8);
      m.box(7.12,.53,z,.17,3.46,8.80,i%2?0xac8ca1:0xbd939e,0,8);
      m.box(0,-1.15,z,14.2,.085,.04,0xcc9aa2,0,8);
      for(const s of [-1,1]){
        m.box(s*6.95,2.32,z,.31,.16,8.85,0xdcabb1,0,9);
        m.tube([s*5.59,-.37,z+4.64],[s*5.59,-.37,z-4.85],.17,.17,s<0?0xa15c76:0xc78786,14,9);
        m.box(s*7.03,.66,z,.23,2.10,.15,0xe6aa91,0,4);
        for(let j=0;j<5;j++)m.box(s*6.993,1.67,z+(j-2)*.73,.10,.037,.48,0xffd097,0,1);
      }
    }
    for(let i=0;i<18;i++){
      const z=3.7-i*6.42,y=.43+Math.floor(i/4)*.79,s=i%2?-1:1,x=s*(3.63+.45*Math.sin(i*2.1));
      tank(m,x,y,z,i);
      m.tube([x,y-.62,z],[-s*.60,y-.68,z],.088,.088,0xce8d79,13,9);
    }
    for(let i=1;i<=finish;i++){
      const next=shownTiles.filter(tile=>tile.i===i);
      const prior=shownTiles.filter(tile=>tile.i===i-1);
      for(const to of next)for(const from of prior)if(!to.side||!from.side||from.side===to.side)connect(m,from,to);
    }
    for(const tile of shownTiles){
      baseTile(m,tile);
      if(tile.i%3===0||tile.kind==="stone"){
        const [x,y,z]=tile.p;
        m.tube([x,-.99,z],[x,y-.29,z],.20,.14,0x8e5777,11,9);
        m.tube([x,-.96,z],[x,-.71,z],.49,.35,0xa16d87,13,8);
      }
    }
    [0,14,28,finish].forEach((i,n)=>gate(m,i,[0xc68393,0x71b7b2,0xd1959e,0xcfa37a][n]));
    const p=plank(finish).p;
    for(const s of [-1,1])tank(m,p[0]+s*2.73,p[1]-.53,p[2]-.84,s+2);
    finishingStation(m);
  }
  function robot(m,t) {
    const [x,y,z]=body;
    const moving=mode==="run", jumping=leg?.jump!==null&&moving;
    const cadence=moving?t*13.5:0;
    const lean=moving?clamp((leg?.to.p[0]-x)*.10,-.20,.20):0;
    const bounce=jumping?.02:moving?.039*Math.sin(cadence*2)**2:0;
    const lift=y+bounce;
    const shell=[x,lift+.47,z];
    pastryShape(m,shell,.59,.29,.53,0xffd289,0xdd926e,9);
    m.oval(x,lift+.50,z,.289,.237,.278,0xf7ca88,lean,9,19);
    m.box(x,lift+.40,z+.265,.291,.16,.055,0x8e5a87,lean,9);
    m.box(x,lift+.44,z-.262,.395,.105,.051,0x583f68,lean,9);
    for(const s of [-1,1]){
      m.box(x+s*.060,lift+.409,z+.295,.033,.089,.019,0xb6ebe0,lean,1);
      m.oval(x+s*.10,lift+.44,z-.294,.034,.028,.022,0x38274a,0,4,12);
      const q=Math.sin(cadence+s*Math.PI/2);
      const foot=[x+s*.151,lift+.069+(moving&&!jumping?Math.max(q,0)*.056:0),z+q*.124];
      m.oval(...foot,.113,.069,.143,0x86bdb1,lean,9,12);
      m.oval(x+s*.34,lift+.35,z-q*.092,.076,.102,.075,0xe8b88c,0,9,12);
    }
    m.tube([x+.09,lift+.68,z],[x+.12,lift+.83,z+.031],.024,.024,0xc0878b,9,4);
    m.sphere([x+.12,lift+.848,z+.031],[.060,.056,.054],0x8ee4c7,1,10,7);
    if(!jumping&&mode!=="fall")m.oval(x,lift+.021,z,.29,.009,.31,0x745570,0,8,12);
  }
  function feedback(m,event) {
    const {tile,age,fragments,point}=event,k=tile.kind;
    if(k==="stone"||age>1.02)return;
    const u=Math.min(1,age/.65),light=k==="crisp"?0xffd591:k==="juice"?0xff8ba3:0xffc4ed;
    if(k==="juice"){
      m.oval(point[0],point[1]-.010,point[2],.18+u*.46,.018,.22+u*.51,0xe34974,age,9,18);
      ring(m,add(point,[0,.057,0]),.18+u*.54,0xfe9ca5,"xz",.017,9,20);
    }
    if(k==="soft"&&u<.75)ring(m,add(point,[0,.052,0]),.20+u*.65,0xffe0eb,"xz",.014,9,25);
    for(const drop of fragments){
      const z=drop.z*(.22+u*1.17),x=drop.x*(.22+u*1.17),y=.031+drop.h*Math.sin(Math.PI*u)-u*u*.39;
      const p=add(point,[x,y,z]),s=drop.scale*(1-u*.70);
      if(k==="crisp")m.gem(...p,s,s*1.33,s*.74,light,4,age*10+drop.x,9);
      else m.sphere(p,[s,s*(k==="juice"?1.34:.67),s*.92],light,k==="juice"?9:4,9,6);
    }
    if(age<.25)ctx.light(point,light,.46*(1-age/.25));
  }
  function aim(m,t) {
    if(mode!=="run")return;
    if(leg.entry && leg.t/leg.duration<.57){
      for(const side of [-1,1]){
        const tile=plank(leg.to.i,side),p=add(tile.p,[0,.23,0]),active=leg.side===side;
        ring(m,p,.29+.032*Math.sin(t*5),active?0xffdf9d:0xb9d4c8,"xz",active?.026:.017,1,20);
        ctx.mark("branch"+side,side<0?"Left branch":"Right branch",add(p,[0,.20,.12]),()=>steer(side),{kind:"dot",symbol:side<0?"↖":"↗"});
      }
    }
    if(needsJump()){
      const active=jumpOpen(), p=lerpPoint(leg.from.p,leg.to.p,.39);
      const hue=leg.jump!==null?0xa1e6d1:active?0xffdb88:0xffb4b0;
      p[1]+=.11;
      ring(m,p,.235+(active?.034*Math.sin(t*13):0),hue,"xz",active?.032:.019,1,22);
      if(active)ctx.mark("hop","Jump now",add(p,[0,.31,.11]),hop,{kind:"dot",symbol:"↑"});
    }
  }
  function draw(m,t) {
    for(const tile of shownTiles){
      if(tile.kind==="stone"||Math.abs(tile.p[2]-body[2])>20)continue;
      const hit=effects.find(e=>e.tile.i===tile.i&&e.tile.side===tile.side);
      if(tile.kind==="soft"){
        const squash=hit?Math.max(0,Math.sin(Math.min(1,hit.age/.36)*Math.PI*1.6))*(1-hit.age*.52):0;
        softTop(m,tile,squash);
      }else glazeTop(m,tile,hit,history.some(e=>e.i===tile.i&&e.side===tile.side));
    }
    robot(m,t);
    effects.forEach(e=>feedback(m,e));
    aim(m,t);
    if(mode==="ready"||mode==="retry"){
      const launch=here().p;
      gestureCue(m,add(launch,[0,.17,-.69]),add(launch,[0,.18,-2.05]),t,0xffd891);
      ctx.control("run",mode==="ready"?"Start run":"Resume run",runFromGate);
    }
    if(mode==="paused")ctx.control("resume","Continue run",runFromGate);
    if(mode==="won"){
      const p=plank(finish).p, deck=add(p,[0,.43,-3.53]);
      const colors=[0xe9b978,0xe5a6c8,0xf28597];
      for(let i=0;i<3;i++){
        const f=clamp((finale-i*.27)/.54,0,1);
        if(f<=0)continue;
        const level=add(deck,[0,.071+i*.16,0]);
        m.oval(...level,.52+i*-.058,.11*f,.42+i*-.041,colors[i],i*.19,9,22);
        if(f<1){
          const spout=add(deck,[(i-1)*.68,1.60,0]);
          m.tube(spout,lerpPoint(spout,level,Math.min(1,f*1.75)),.041,.026,colors[i],13,9);
        }
      }
      if(finale>.99)ctx.light(add(deck,[0,.64,.27]),0xffc0a7,1.06);
      for(let j=0;j<27;j++){
        const a=j*2.39996+t*.89,r=.80+(j%6)*.18;
        m.sphere(add(p,[Math.cos(a)*r,.15+(j*.31+t*.87)%1.93,Math.sin(a)*r]),[.038,.048,.038],[0xffd588,0xc3eedb,0xffa2bd][j%3],1,10,6);
      }
      ctx.light(p,0xffda99,1.26);
    }
  }
  return {reset,setup,draw,tick,camera,gesture,keys,pause};
}
