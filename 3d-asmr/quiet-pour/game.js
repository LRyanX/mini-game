"use strict";

const GAME = {
  title: "Quiet Pour", description: "Guide a raised brass spout through space, then fill three glasses to their etched lines.",
  finishStyle: "quiet", finishDelay: 1260, materialMap: "honed-jade.jpg",
  foley: {flow: {gain: .67, lowpass: 6100}, drop: {gain: .55, lowpass: 5480}, glass: {gain: .40, lowpass: 5300}},
  accent: "#e1eee1", form: "basins", grade: 0x96c5bf,
  palette: {sky: 0x354b52, haze: 0xa1bbb5},
  lampColor: [.82, 1.08, 1.10], lamps: [[-1.95, 4.4, 1.68], [3.2, 4.7, -1.3]],
  light: [-.56, .76, .49], ambient: [.54, .66, .62], key: [1.02, 1.03, .91]
};

const glasses = [
  {name: "Left glass", x: -1.29, y: .27, z: .92, height: .99, radius: .53, tint: 0x64bac8},
  {name: "Upper glass", x: -.23, y: 1.06, z: -1.60, height: 1.47, radius: .53, tint: 0x72bed1},
  {name: "Right glass", x: 1.34, y: .55, z: .24, height: 1.04, radius: .50, tint: 0x63c1c0}
];
const waterColors = [0x7ecee0, 0xeaa2b7];
const gravity = 3.68;
const initialNose = [-.04, 2.62, 1.37];

function makeGame(ctx) {
  let nose, targetNose, lifted, height, yaw, cameraGoal, grip, navigation, color, cup, holding, flow, settling,
    depths, layers, lows, highs, displayGlow, splash, resultTime, messageKind, lastDrop;

  function reset() {
    nose = [...initialNose]; targetNose = [...nose]; lifted = false; height = nose[1];
    yaw = cameraGoal = .27; grip = null; navigation = false; color = 0; cup = -1; holding = false; flow = 0;
    settling = 0; depths = [0, 0, 0]; layers = [0, 0, 0]; displayGlow = [0, 0, 0]; splash = null;
    lows = [.35, .38, .33].map(value => value + (Math.random() - .5) * .035);
    highs = lows.map((v, i) => v + [.32, .29, .36][i]);
    resultTime = 0; messageKind = ""; lastDrop = -1;
    ctx.ui("Drag the brass spout over a glass.", 0);
  }

  const finished = () => layers.every(n => n === 2);
  const progress = () => layers.reduce((sum, n) => sum + n, 0) / 6;
  const mount = () => [nose[0] + .45, height + .32, nose[2] + .02];
  const emitter = () => [nose[0] - .09, height - .12, nose[2] - .01];
  const jetX = -.67, jetZ = -.17;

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
    return {x: source[0] + jetX * fall, z: source[2] + jetZ * fall, y, fall};
  }

  function findTarget() {
    const source = emitter();
    let candidate = {i: -1, ...flight(.15, source)};
    for (let i = 0; i < glasses.length; i++) {
      const g = glasses[i], lip = g.y + g.height;
      if (source[1] < lip + .085) continue;
      const pit = flight(lip, source);
      if (Math.hypot(pit.x - g.x, pit.z - g.z) < g.radius * .78 && pit.y > candidate.y) candidate = {i, ...pit};
    }
    return candidate;
  }

  function afterMove() {
    if (holding || settling) return;
    const target = findTarget();
    const state = target.i < 0 ? "miss"
      : layers[target.i] === 2 ? "complete" : layers[target.i] === color ? "ready" : "swap";
    if (state === messageKind) return;
    messageKind = state;
    if (state === "ready") ctx.ui("In the rim. Hold to pour.", progress());
    else if (state === "swap") ctx.ui("Switch to " + (color === 0 ? "rose" : "blue") + ".", progress());
    else if (state === "complete") ctx.ui("That glass is ready.", progress());
    else ctx.ui("Move the bright drop into a rim.", progress());
  }

  function gesture(phase, p, project) {
    if (holding || settling || finished()) return;
    if (phase === "down") {
      if (navigation) { grip = {screen: p}; return; }
      const h = project(mount());
      if (Math.hypot(h[0] - p[0], h[1] - p[1]) > 74) return;
      const start = rayToPlane(p, height);
      if (start) grip = {start, home: [...targetNose]};
    } else if (phase === "end") {
      grip = null;
    } else if (grip) {
      if (navigation) {
        cameraGoal = clamp(cameraGoal - (p[0] - grip.screen[0]) * .009, -.48, .61);
        grip.screen = p;
        return;
      }
      const at = rayToPlane(p, height);
      if (!at) return;
      targetNose[0] = clamp(grip.home[0] + at[0] - grip.start[0], -1.98, 2.38);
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
    if (cup >= 0 && layers[cup] === 2) {
      ctx.ui("That glass is already full.", progress());
      return;
    }
    if (cup >= 0 && layers[cup] !== color) {
      ctx.foley("glass", {amount: .34, rate: .71, pan: glasses[cup].x * .37});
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
      ctx.ui("Slide the spout towards a rim.", progress());
      return;
    }
    const i = cup, g = glasses[i], depth = depths[i], correct = layers[i] === 0 ? lows[i] : highs[i];
    const margin = i === 1 ? .044 : .051;
    if (depth < correct - margin) {
      ctx.ui("A little more.", progress());
      return;
    }
    if (depth > correct + margin) {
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
    } else {
      ctx.ui(layers[i] === 1 ? "Blue set. Pick the rose flask." : "Glass finished. Slide to another.", progress());
    }
  }

  function tick(dt, t) {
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
      ctx.texture("flow", {amount: flow * .64, pan, rate: .84 + depth * .30, offset: .12 + depth * .27});
      if (cup >= 0) {
        const g = glasses[cup], filling = (layers[cup] === 0 ? .34 : .29) + (.54 - g.radius) * .82;
        depths[cup] = clamp(depths[cup] + filling * flow * dt * (holding ? 1 : .6), 0, 1);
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
    for (let i = 0; i < glasses.length; i++) {
      const g = glasses[i];
      drawVessel(m, g, depths[i], layers[i], lows[i], highs[i], displayGlow[i], target.i === i, t);
    }
    drawOrangeryLife(m, t, resultTime);

    if (splash && !reduced) makeWaterMarks(m, splash, color);
    if (finished()) return;
    drawBrassSpout(m, mount(), source, waterColors[color], lifted, flow, t);

    const mark = [target.x, target.y + .02, target.z];
    if (flow > .055) {
      const hitGlass = target.i >= 0 ? glasses[target.i] : null;
      const surface = hitGlass ? hitGlass.y + Math.max(.025, depths[target.i] * hitGlass.height) : .129;
      const end = flight(surface, source);
      const trail = u => {
        const f = u * end.fall;
        return [source[0] + jetX * f + .005 * Math.sin(t * 16 + u * 9), source[1] - gravity * f * f / 2, source[2] + jetZ * f];
      };
      let previous = source;
      for (let i = 1; i <= 17; i++) {
        const p = trail(i / 17), r = .019 + flow * .019 - i * .00039;
        m.tube(previous, p, r, r, waterColors[color], 8, 7);
        previous = p;
      }
      ctx.light(add(previous, [.13, .23, .08]), waterColors[color], .65 * flow);
    } else if (!navigation) {
      const matched = target.i >= 0 && layers[target.i] === color;
      const opposite = target.i >= 0 && layers[target.i] !== color;
      const tint = matched ? 0x9df1c7 : opposite ? 0xf2c496 : 0xc0ccc7;
      ring(m, mark, matched ? .122 : .115, tint, "xz", .013, 1, 23);
      const center = [target.x, target.y + .075 + .014 * Math.sin(t * 4.2), target.z];
      m.gem(...center, .035, .057, .034, tint, 6, t*.57, 1);
      if (grip) {
        for (let i = 1; i < 6; i++) {
          const u = target.fall * i / 6;
          const p = [source[0]+jetX*u,source[1]-gravity*u*u*.5,source[2]+jetZ*u];
          m.sphere(p,[.014,.014,.014],tint,1,7,5);
        }
      }
    }

    const handle = mount();
    ctx.mark("handle", "Move the brass spout", add(handle, [.15, .23, .11]), () => {}, {kind: "trace"});
    for (let f = 0; f < 2; f++) drawFlask(m, flaskPositions[f], waterColors[f], color === f);
    if (!holding && !settling) {
      for (let f = 0; f < 2; f++) {
        const p = flaskPositions[f];
        ctx.mark("flask"+f, f === 0 ? "Blue flask" : "Rose flask", add(p, [0, -.068, .28]),
          () => touchFluid(f), {kind: "dot", symbol: f === 0 ? "●" : "◆"});
      }
      ctx.control("lift", lifted ? "Lower spout" : "Raise spout", changeLift);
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

  return {reset, setup: buildOrangery, draw, tick, camera, gesture};
}
