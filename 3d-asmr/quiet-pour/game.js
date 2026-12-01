"use strict";

const GAME = {
  title: "Quiet Pour", description: "Guide a raised brass spout through space, then fill three glasses to their etched lines.",
  finishStyle: "quiet", finishDelay: 1260, materialMap: "honed-jade.jpg",
  foley: {flow: {gain: .67, lowpass: 6100}, drop: {gain: .55, lowpass: 5480}, glass: {gain: .40, lowpass: 5300}},
  accent: "#e1eee1", form: "basins", grade: 0x75c3c1,
  palette: {sky: 0x499988, haze: 0xcbe3bc}, saturation: 1.29, exposure: 0.98,
  lampColor: [1.32, 1.12, .83], lamps: [[-2.45, 4.25, 2.1], [3.2, 4.7, -1.3]],
  light: [-.56, .76, .49], ambient: [.56, .67, .66], key: [1.15, 1.09, .94]
};

const glasses = [
  {name: "Left glass", x: -1.29, y: .27, z: .92, height: .99, radius: .53, tint: 0x489fbf, curve: .15},
  {name: "Upper glass", x: -.23, y: 1.06, z: -1.60, height: 1.47, radius: .53, tint: 0x469fc6, curve: .044},
  {name: "Right glass", x: 1.34, y: .55, z: .24, height: 1.04, radius: .50, tint: 0x439fa5, curve: .24}
];
const glassLayouts = [glasses, glasses.map((g,i)=>({...g,x:-g.x+(i===1?.29:0),z:g.z+(i===1?.16:0)}))];
const waterColors = [0x71c9ea, 0xe994b2];
const glassSequence = [0,2,1];
const gravity = 3.68;
const initialNose = [-.04, 2.62, 1.37];

function makeGame(ctx) {
  let benchSide=-1,vessels;
  let nose, targetNose, lifted, height, yaw, cameraGoal, grip, navigation, color, cup, holding, flow, settling,
    depths, layers, lows, highs, displayGlow, splash, resultTime, messageKind, lastDrop, gentle, retry;

  function reset() {
    benchSide=-benchSide;
    vessels=glassLayouts[benchSide>0?0:1];
    nose = [benchSide*initialNose[0],initialNose[1],initialNose[2]]; targetNose = [...nose]; lifted = false; height = nose[1];
    yaw = cameraGoal = .27; grip = null; navigation = false; color = 0; cup = -1; holding = false; flow = 0;
    settling = 0; depths = [0, 0, 0]; layers = [0, 0, 0]; displayGlow = [0, 0, 0]; splash = null;
    lows = [.35, .38, .33].map(value => value + (Math.random() - .5) * .035);
    highs = lows.map((v, i) => v + [.32, .29, .36][i]);
    resultTime = 0; messageKind = ""; lastDrop = -1; gentle = false;retry=null;
    ctx.stage(1,3,"Fill the low glass");
    ctx.ui("Drag the brass spout over a glass.", 0);
  }

  const finished = () => layers.every(n => n === 2);
  const activeGlass = () => glassSequence.find(i=>layers[i]<2);
  const progress = () => layers.reduce((sum, n) => sum + n, 0) / 6;
  const mount = () => [nose[0] + .45, height + .32, nose[2] + .02];
  const emitter = () => [nose[0] - benchSide*.09, height - .12, nose[2] - .01];
  const jetX = () => benchSide*(gentle ? -.37 : -.67), jetZ = () => gentle ? -.09 : -.17;
  const liftGrip = () => [-1.20,height+.39,-.76];

  function camera() {
    const end = Math.min(1, resultTime * .36), radius = 11.65 + end * .52;
    const at = [.11, 1.48 - .13 * end, -.13];
    return {eye: [radius * Math.sin(yaw), 6.55 - .63 * end, radius * Math.cos(yaw)], at, fov: .75};
  }

  function rayToPlane(p, y) {
    const {eye, at, fov} = camera();
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const back = unit(sub(eye, at)), right = unit(cross([0,1,0], back)), up = cross(back, right);
    const k = Math.tan(fov / 2) * Math.max(1, .47 * h / w);
    const ray = add(scale(back, -1), add(scale(right, (p[0] * 2 / w - 1) * k * w / h), scale(up, (1 - p[1] * 2 / h) * k)));
    if (Math.abs(ray[1]) < .02) return null;
    return add(eye, scale(ray, (y - eye[1]) / ray[1]));
  }

  function flight(y, source = emitter()) {
    const fall = Math.sqrt(Math.max(0, 2 * (source[1] - y) / gravity));
    return {x: source[0] + jetX() * fall, z: source[2] + jetZ() * fall, y, fall};
  }

  function findTarget() {
    const source = emitter();
    let candidate = {i: -1, ...flight(.15, source)};
    for (let i = 0; i < vessels.length; i++) {
      const g = vessels[i], lip = g.y + g.height;
      if (source[1] < lip + .085) continue;
      const pit = flight(lip, source);
      const opening=i===1?(gentle?.265:.155):g.radius*.78;
      if (Math.hypot(pit.x - g.x, pit.z - g.z) < opening && pit.y > candidate.y) candidate = {i, ...pit};
    }
    return candidate;
  }

  function afterMove() {
    if (holding || settling) return;
    const target = findTarget();
    const state = target.i < 0 ? "miss"
      : layers[target.i] === 2 ? "complete" : target.i!==activeGlass()?"locked":layers[target.i] === color ? "ready" : "swap";
    if (state === messageKind) return;
    messageKind = state;
    if (state === "ready") ctx.ui("In the rim. Hold to pour.", progress());
    else if (state === "swap") ctx.ui("Switch to " + (color === 0 ? "rose" : "blue") + ".", progress());
    else if (state === "complete") ctx.ui("That glass is ready.", progress());
    else if (state === "locked") ctx.ui("Follow the glowing rim to the next glass.", progress());
    else ctx.ui("Move the bright drop into a rim.", progress());
  }

  function gesture(phase, p, project) {
    if (holding || settling || finished()) return;
    if (phase === "down") {
      if (navigation) { grip = {screen: p}; return; }
      const step=project(liftGrip());
      if(Math.hypot(step[0]-p[0],step[1]-p[1])<25){grip={lift:p};return;}
      const h = project(mount());
      if (Math.hypot(h[0] - p[0], h[1] - p[1]) > 74) return;
      const start = rayToPlane(p, height);
      if (start) grip = {start, home: [...targetNose]};
    } else if (phase === "end") {
      grip = null;
    } else if (grip) {
      if(grip.lift){
        const delta=p[1]-grip.lift[1];
        if(Math.abs(delta)>28&&lifted===(delta>0))changeLift();
        return;
      }
      if (navigation) {
        cameraGoal = clamp(cameraGoal - (p[0] - grip.screen[0]) * .009, -.48, .61);
        grip.screen = p;
        return;
      }
      const at = rayToPlane(p, height);
      if (!at) return;
      targetNose[0] = clamp(grip.home[0] + at[0] - grip.start[0], benchSide>0?-1.98:-2.38, benchSide>0?2.38:1.98);
      targetNose[2] = clamp(grip.home[2] + at[2] - grip.start[2], -2.12, 1.81);
    }
  }

  function changeLift() {
    lifted = !lifted;
    targetNose[1] = lifted ? 3.43 : initialNose[1];
    grip = null; messageKind = "";
    ctx.foley("glass", {amount: .37, rate: lifted ? 1.04 : .80, pan: .35});
    ctx.ui(lifted ? "Spout raised. Realign the drop." : "Spout lowered.", progress());
  }

  function touchFluid(next) {
    color = next; messageKind = "";
    ctx.foley("glass", {amount: .42, rate: next ? .92 : .80, pan: next ? .50 : -.49});
    afterMove();
  }

  function startPour() {
    if (settling || finished()) return;
    grip = null;
    const target = findTarget();
    cup = target.i;
    retry=null;
    if (cup >= 0 && layers[cup] === 2) {
      ctx.ui("That glass is already full.", progress());
      return;
    }
    if(cup>=0&&cup!==activeGlass()){
      retry={kind:"miss",point:[target.x,target.y,target.z],age:1.6};
      ctx.ui("Follow the glowing rim to the next glass.",progress());return;
    }
    if (cup >= 0 && layers[cup] !== color) {
      retry={kind:"color",age:1.45};
      ctx.foley("glass", {amount: .34, rate: .71, pan: vessels[cup].x * .37});
      ctx.ui("That glass needs " + (layers[cup] === 0 ? "blue." : "rose."), progress());
      return;
    }
    holding = true; lastDrop = -1;
    ctx.ui(cup < 0 ? "The stream misses the rim." : "Release at the lit line.", progress());
  }

  function release() {
    if (!holding) return;
    holding = false; settling = .42; messageKind = "";
    const hit = findTarget(), pan = clamp(hit.x * .36, -.70, .70);
    ctx.foley("drop", {amount: .41, pan, rate: .96, delay: .13});
    if (cup >= 0) ctx.ui("Settling…", progress());
  }

  function check() {
    if (cup < 0) {
      const hit=findTarget();
      retry={kind:"miss",point:[hit.x,hit.y,hit.z],age:1.65};
      ctx.ui("Slide the spout towards a rim.", progress());
      return;
    }
    const i = cup, g = vessels[i], depth = depths[i], correct = layers[i] === 0 ? lows[i] : highs[i];
    const margin = i === 1 ? .033 : i===2?.043:.059;
    if (depth < correct - margin) {
      ctx.ui("A little more.", progress());
      return;
    }
    if (depth > correct + margin) {
      retry={kind:"overflow",depth,age:1.7};
      splash = {point: [g.x, g.y + .022, g.z], age: 0, large: true};
      depths[i] = layers[i] ? lows[i] : 0; displayGlow[i] = .50;
      ctx.foley("drop", {amount: .62, pan: g.x * .37, rate: .77});
      ctx.ui("Past the line. This layer drained.", progress());
      return;
    }
    if (!layers[i]) lows[i] = depth;
    layers[i]++; displayGlow[i] = 1;
    ctx.foley("glass", {amount: .48, pan: g.x * .38, rate: .84 + i * .09, delay: .11});
    if (finished()) {
      cameraGoal = -.27; ctx.stopTexture("flow");
      ctx.finish("Perfect pours!", "Three glass vessels filled to both etched lines.", [0, 1.1, 0]);
    } else if(layers[i]===2){
      const upper=activeGlass()===1;
      ctx.stage(upper?3:2,3,upper?"Raise and fill the fine glass":"Fill the broad glass");
      ctx.ui(upper?"Raise the spout to the high glass. Use the fine valve for control.":"Slide to the next lit glass. The brass valve changes the flow.",progress());
    } else ctx.ui("Blue set. Pick the rose flask.", progress());
  }

  function tick(dt, t) {
    if(retry&&(retry.age-=dt)<=0)retry=null;
    yaw = lerp(yaw, cameraGoal, reduced ? 1 : Math.min(1, dt * 5));
    if (!holding && !settling) {
      height = lerp(height, targetNose[1], reduced ? 1 : Math.min(1, dt * 7.5));
      nose = lerpPoint(nose, targetNose, Math.min(1, dt * 13));
      if (!navigation && (grip || Math.hypot(...sub(nose, targetNose)) > .009)) afterMove();
    }
    for (let i = 0; i < displayGlow.length; i++) displayGlow[i] = Math.max(0, displayGlow[i] - dt * .67);
    if (splash) {
      splash.age += dt;
      if (splash.age > .75) splash = null;
    }
    if (finished()) { resultTime += dt; return; }

    flow = lerp(flow, holding ? 1 : 0, Math.min(1, dt * (holding ? 5.8 : 10.0)));
    if (flow > .032) {
      let hit = findTarget();
      const pan = clamp(hit.x * .42, -.73, .73);
      const depth = cup < 0 ? 0 : depths[cup];
      ctx.texture("flow", {amount: flow * (gentle?.46:.64), pan, rate: .84 + depth * .30, offset: .12 + depth * .27});
      if (cup >= 0) {
        const g = vessels[cup], filling = (layers[cup] === 0 ? .34 : .29) + (.54 - g.radius) * .82;
        depths[cup] = clamp(depths[cup] + filling * flow * dt * (holding ? 1 : .6) * (gentle?.59:1), 0, 1);
        displayGlow[cup] = Math.max(displayGlow[cup], flow * .56);
      }
      if (t > lastDrop && flow > .21) {
        lastDrop = t + (cup < 0 ? .28 : .21) + .022 * Math.sin(t * 9);
        ctx.foley("drop", {amount: .22 + flow * .16, pan, rate: .92 + depth * .26});
        splash = {point: [hit.x, hit.y, hit.z], age: 0, large: false};
      }
    } else ctx.stopTexture("flow", .22);
    if (settling > 0) {
      settling = Math.max(0, settling - dt);
      if (!settling) { flow = 0; check(); }
    }
  }

  function draw(m, t) {
    const target = findTarget(), source = emitter();
    for (let i = 0; i < vessels.length; i++) {
      const g = vessels[i];
      ctx.mark("vessel"+i,["Low rim","High rim","Broad rim"][i],[g.x,g.y+g.height+.035,g.z],()=>{},{kind:"trace"});
      drawVessel(m, g, depths[i], layers[i], lows[i], highs[i], displayGlow[i], target.i === i, t);
      if(i===1&&activeGlass()===1){
        const mouth=[g.x,g.y+g.height+.018,g.z];
        ring(m,mouth,.27,target.i===1?0x9aebc5:0xcd9a55,"xz",.019,4,38);
        for(const side of [-1,1]){
          m.tube(add(mouth,[side*.27,0,0]),add(mouth,[side*.51,0,0]),.024,.018,0xc09a65,10,4);
        }
      }
      if(i===activeGlass()&&target.i!==i){
        ring(m,[g.x,g.y+g.height+.014,g.z],g.radius+.046,0xb4e8a8,"xz",.009+.003*Math.sin(t*5),1,42);
      }
    }
    drawOrangeryLife(m, t, resultTime);

    if (splash && !reduced) makeWaterMarks(m, splash, color);
    if (finished()) return;
    drawBrassSpout(m, mount(), source, waterColors[color], lifted, flow, t, benchSide);

    const mark = [target.x, target.y + .02, target.z];
    if(retry&&!holding&&!settling){
      const i=activeGlass(),g=vessels[i],mouth=[g.x,g.y+g.height+.051,g.z];
      if(retry.kind==="miss"){
        const p=add(retry.point,[0,.063,0]);
        ring(m,p,.18+.10*(1-retry.age/1.65),0xffa18d,"xz",.020,1,26);
        ring(m,mouth,(i===1?.27:g.radius*.83),0xffdb93,"xz",.018,1,32);
      }else if(retry.kind==="color"){
        const p=flaskPositions[layers[i]];
        ring(m,add(p,[0,.03,0]),.25+.04*Math.sin(t*6),waterColors[layers[i]],"xz",.021,1,27);
      }else{
        const want=g.y+g.height*(layers[i]===0?lows[i]:highs[i]);
        const excess=[g.x,Math.min(mouth[1],g.y+g.height*retry.depth),g.z];
        ring(m,excess,g.radius*.85,0xff9582,"xz",.018,1,32);
        ring(m,[g.x,want+.009,g.z],g.radius*.91,0xffd18b,"xz",.018,1,36);
      }
    }
    if (flow > .055) {
      const hitGlass = target.i >= 0 ? vessels[target.i] : null;
      const surface = hitGlass ? hitGlass.y + Math.max(.025, depths[target.i] * hitGlass.height) : .129;
      const end = flight(surface, source);
      const trail = u => {
        const f = u * end.fall;
        return [source[0] + jetX() * f + .005 * Math.sin(t * 16 + u * 9), source[1] - gravity * f * f / 2, source[2] + jetZ() * f];
      };
      let previous = source;
      for (let i = 1; i <= 17; i++) {
        const p = trail(i / 17), r = (gentle?.62:1)*(.019 + flow * .019 - i * .00039);
        m.tube(previous, p, r, r, waterColors[color], 8, 7);
        previous = p;
      }
      ctx.light(add(previous, [.13, .23, .08]), waterColors[color], .65 * flow);
    } else if (!navigation) {
      const matched = target.i === activeGlass() && layers[target.i] === color;
      const opposite = target.i >= 0 && !matched;
      const tint = matched ? 0x9df1c7 : opposite ? 0xf2c496 : 0xc0ccc7;
      ring(m, mark, matched ? .122 : .115, tint, "xz", .013, 1, 23);
      const center = [target.x, target.y + .075 + .014 * Math.sin(t * 4.2), target.z];
      m.gem(...center, .035, .057, .034, tint, 6, t*.57, 1);
      if (grip) {
        for (let i = 1; i < 6; i++) {
          const u = target.fall * i / 6;
          const p = [source[0]+jetX()*u,source[1]-gravity*u*u*.5,source[2]+jetZ()*u];
          m.sphere(p,[.014,.014,.014],tint,1,7,5);
        }
      }
    }

    const handle = mount();
    if(layers[0]===0&&Math.abs(nose[0]-benchSide*initialNose[0])<.06&&!holding&&!navigation){
      gestureCue(m,add(handle,[0,.25,.07]),add(handle,[-benchSide*.79,.20,-.37]),t,0xffdf9c);
    }
    ctx.mark("handle", "Move the brass spout", add(handle, [.15, .23, .11]), () => {}, {kind: "trace"});
    if(!finished()&&!holding&&!settling){
      const grip=liftGrip(),other=add(grip,[0,lifted?-.81:.81,0]);
      const needsHigh=activeGlass()===1&&!lifted;
      if(needsHigh){
        gestureCue(m,grip,other,t,0xffe3a2);
        ring(m,other,.10+.02*Math.sin(t*5),0xffe2a2,"xy",.012,1,21);
      }
      m.tube(grip,other,.020,.019,0xc29263,8,4);
      m.tube(grip,add(grip,[.24,0,.15]),.038,.034,0xdcb177,9,4);
      m.sphere(grip,[.074,.077,.064],needsHigh?0xffd781:0xc49a63,needsHigh?1:4,14,8);
      ctx.mark("lift",lifted?"Lower spout":"Raise spout",add(grip,[.30,.02,.04]),changeLift,{kind:"dot",symbol:lifted?"↓":"↑"});
      if(activeGlass()===2&&findTarget().i!==2){
        const g=vessels[2],lip=[g.x,g.y+g.height+.045,g.z];
        ring(m,lip,g.radius*.78+.023*Math.sin(t*4),0xffdda4,"xz",.011,1,28);
        for(let i=0;i<4;i++){
          const a=i*TAU/4;
          m.gem(lip[0]+Math.cos(a)*g.radius*.75,lip[1]+.014,lip[2]+Math.sin(a)*g.radius*.75,.025,.037,.025,0xf9d298,4,a,1);
        }
      }
    }
    for (let f = 0; f < 2; f++) drawFlask(m, flaskPositions[f], waterColors[f], color === f);
    if(layers[0]===2){
      const valve=[1.85,.32,2.30];
      m.tube(add(valve,[0,-.18,0]),valve,.14,.11,0xa87039,26,4);
      m.sphere(valve,[.11,.08,.11],gentle?0x56c8ac:0xe2a849,9,24,12);
      const spoke=gentle?[0,.028,.17]:[.17,.028,0];
      m.tube(sub(valve,spoke),add(valve,spoke),.029,.029,0xe9b877,13,4);
      if(activeGlass()===1&&lifted&&!gentle)ring(m,add(valve,[0,.065,0]),.20+.039*Math.sin(t*6),0xffdf8e,"xz",.012,1,24);
      if(!holding&&!settling)ctx.mark("valve",gentle?"Full flow":"Fine flow",add(valve,[0,.03,.22]),()=>{
        gentle=!gentle;messageKind="";
        ctx.foley("glass",{amount:.33,rate:gentle?.86:.73,pan:.49});
        ctx.ui(gentle?"Fine flow. Realign the shorter stream.":"Full flow. Realign the longer stream.",progress());
      },{kind:"dot",symbol:gentle?"·":"≋"});
    }
    if (!holding && !settling) {
      for (let f = 0; f < 2; f++) {
        const p = flaskPositions[f];
        ctx.mark("flask"+f, f === 0 ? "Blue flask" : "Rose flask", add(p, [0, -.068, .28]),
          () => touchFluid(f), {kind: "dot", symbol: f === 0 ? "●" : "◆"});
      }
      ctx.control("side", navigation ? "Return to pouring" : "Orbit", () => {
        navigation = !navigation; grip = null;
        if (!navigation) cameraGoal = .27;
      });
    }
    if (!navigation) ctx.control("pour", holding ? "Pouring…" : settling ? "Settling…" : "Hold to pour", () => {}, {
      kind: "active", disabled: settling > 0,
      hold(_, state) {
        if (state === "start") startPour();
        else if (state === "end" || state === "cancel") release();
      }
    });
  }

  return {reset, setup: buildOrangery, layout:()=>benchSide>0?0:1, draw, tick, camera, gesture};
}
