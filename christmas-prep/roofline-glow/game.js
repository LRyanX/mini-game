"use strict";

const GAME = {
  title: "Roofline Glow",
  description: "Hang Christmas lights around an alpine lodge. Thread the cable above snow and below the roof guard.",
  accent: "#ffd28b", form: "ice", grade: 0x789be3, materialMap: "slate-shingles.jpg",
  palette: {sky: 0x243567, haze: 0xc18ca9}, saturation: 1.25, exposure: 1.00,
  lampColor: [1.55, .92, .60], lamps: [[-1.5, 1.8, 4.0], [3.6, 5.7, -1.4]],
  light: [-.57, .72, .37], ambient: [.57, .61, .72], key: [1.03, 1.00, 1.05],
  finishDelay: 1400
};

const chaletAnchors = {
  reel: {point: [-2.92, .48, 3.42], name: "Reel"},
  porch: {point: [-2.79, 2.02, 3.10], name: "Porch lantern", color: 0xffad63},
  rafter: {point: [-2.48, 3.58, 1.24], name: "Snow hook"},
  wrap: {point: [-3.13, 2.77, .02], name: "Side bracket"},
  crest: {point: [-1.72, 4.75, .62], name: "Gable hook"},
  farcrest: {point: [-1.72, 4.71, -.70], name: "Ridge lantern", color: 0x9de5d9},
  cold: {point: [-2.66, 2.38, -2.99], name: "Back rail"},
  mid: {point: [.18, 2.06, -3.04], name: "Back eave"},
  wide: {point: [2.59, 2.98, -1.94], name: "Garden lantern", color: 0xecb3f3},
  crown: {point: [1.87, 4.86, -.79], name: "High bracket"},
  south: {point: [2.39, 3.53, 1.06], name: "Front gable"},
  branch: {point: [3.62, 3.25, 1.21], name: "Branch clasp"},
  fir: {point: [3.69, 2.79, 2.13], name: "Tree clasp"},
  star: {point: [3.87, 3.54, 2.12], name: "Fir star", color: 0xffd890}
};

const chaletLinks = {
  reel: ["porch"],
  porch: ["rafter", "wrap"],
  rafter: ["crest", "wrap"],
  wrap: ["cold", "crest"],
  crest: ["farcrest", "crown"],
  farcrest: ["cold", "mid", "crown"],
  cold: ["mid", "farcrest"],
  mid: ["wide", "south"],
  wide: ["crown", "south", "branch", "fir"],
  crown: ["south", "fir"],
  south: ["branch", "fir"],
  branch: ["fir"],
  fir: ["star"],
  star: []
};

const roofHeight = z => 4.14 - .895 * Math.abs(z);
const requiredLanterns = ["porch", "farcrest", "wide"];
const shortSag = .09, longSag = .56;
const fullCable = 21.25;

function obstacle(point, bough) {
  const [x, y, z] = point;
  const [cx,cy,cz]=bough;
  if(Math.abs(x-cx)<.22&&Math.abs(y-cy)<.44&&Math.abs(z-cz)<.28)return "snowy bough";
  if (x > -.10 && x < .79 && z > -.72 && z < .24 && y > 3.68 && y < 5.25) return "chimney";
  if (x > -.62 && x < -.28 && z > -2.44 && z < -2.01 && y > 2.77 && y < 3.22) return "snow guard";
  if (Math.abs(x) < 2.75 && Math.abs(z) < 2.68 && y > -.39 && y < roofHeight(z) + .045) return "roof";
  return "";
}

function measureCable(from, to, slack, bough) {
  const a = chaletAnchors[from].point, b = chaletAnchors[to].point;
  const fall = slack ? longSag : shortSag, points = [];
  let hits = "", hitPoint = null, meters = 0;
  for (let i = 0; i <= 40; i++) {
    const t = i / 40, p = lerpPoint(a, b, t);
    p[1] -= 4 * fall * t * (1 - t);
    if (points.length) meters += Math.hypot(...sub(p, points.at(-1)));
    if (i > 0 && i < 40 && !hits) {
      hits = obstacle(p, bough);
      if (hits) hitPoint = p;
    }
    points.push(p);
  }
  return {points, meters, hits, hitPoint};
}

function makeGame(ctx) {
  const view = {reel: -.29, porch: -.38, rafter: -.39, wrap: -1.45, crest: -.66, farcrest: -2.70, cold: -2.89,
    mid: -3.10, wide: -3.76, crown: -4.53, south: -5.41, branch: -5.31, fir: -5.31, star: -5.27};
  let path, segments, preview, slack, yaw, desiredYaw, spent, pulse, errorTime, resultTime, slingFrom, sway, result, turnAge;
  const boughPositions=[[3.17,2.71,.16],[2.21,3.67,-1.34]];
  let attempt = 0, bough;
  const remaining = () => fullCable + (bough===boughPositions[0] ? 1.70 : 0) - spent;
  const current = () => path.at(-1);
  const lights = () => requiredLanterns.filter(id => path.includes(id)).length;
  const progress = () => Math.min(.97, (lights() * 2 + segments.length * .26) / 9);
  const allowed = id => chaletLinks[current()].includes(id) && !path.includes(id);
  const measure = (from,to,loose) => measureCable(from,to,loose,bough);
  function stage() {
    if (path.includes("wide")) ctx.stage(3,3,"Light the fir");
    else if (path.includes("crest")) ctx.stage(2,3,"Cross the ridge");
    else ctx.stage(1,3,"Wire the porch");
  }
  const lookToward = angle => { desiredYaw = angle + TAU * Math.round((yaw - angle) / TAU); };

  function reset() {
    bough = boughPositions[attempt++%boughPositions.length];
    path = ["reel"]; segments = []; preview = null; slack = false; yaw = desiredYaw = view.reel;
    spent = 0; pulse = 0; errorTime = 0; resultTime = 0; slingFrom = null; sway = 0; result = false; turnAge = 0;
    stage(); ctx.ui("Tap the porch lantern.", 0);
  }

  function choose(id) {
    if (!allowed(id) || result) return;
    if (preview?.id !== id) {
      preview = {id, ...measure(current(), id, slack)};
      explain();
      ctx.cue(252, .18, "wood", .46);
      return;
    }
    if (preview.hits || preview.meters > remaining() || id === "star" && lights() < 3) {
      errorTime = .55;
      ctx.cue(137, .26, "wood", .53);
      explain();
      return;
    }
    const segment = preview;
    path.push(id); segments.push(segment); spent += segment.meters; preview = null;
    stage();
    slack = false; pulse = 1; sway = .26;
    turnAge=0;
    lookToward(id === "farcrest" ? view.crest-.42 : view[id] ?? yaw);
    ctx.cue(338 + lights() * 52, .35, "wood", .59);
    if (chaletAnchors[id].color) {
      ctx.cue(476 + lights() * 85, .6, "bell", .59, .09);
      ctx.sparkle(chaletAnchors[id].point, chaletAnchors[id].color, 14);
    }
    if (id === "star") {
      result = true; lookToward(.64);
      ctx.finish("Chalet glowing!", "Three lanterns and the fir star lit · " + remaining().toFixed(1) + " m left.", chaletAnchors[id].point);
      return;
    }
    const possible = chaletLinks[id].filter(allowed).filter(next => [false, true].some(mode => {
      const candidate = measure(id, next, mode);
      return !candidate.hits && candidate.meters <= remaining();
    }));
    ctx.ui(possible.length ? ("Choose the next hook · " + remaining().toFixed(1) + " m") : "No clear route. Undo a clip.", progress());
  }

  function explain() {
    const {id, hits, meters} = preview;
    const message = hits ? "Cable hits the " + hits + "."
      : meters > remaining() ? "Cable is too short."
      : id === "star" && lights() < 3 ? "Light all three lanterns first."
      : "Clear · " + meters.toFixed(1) + " m. Tap again to clip.";
    ctx.ui(message, progress());
  }

  function changeTension() {
    slack = !slack;
    preview = {id: preview.id, ...measure(current(), preview.id, slack)};
    explain();
    ctx.cue(slack ? 210 : 275, .20, "wood", .45);
  }

  function undo() {
    if (preview) {
      preview = null; slack = false;
    } else if (segments.length) {
      spent -= segments.pop().meters; path.pop(); lookToward(view[current()]); stage();
    }
    ctx.ui("Choose the next hook · " + remaining().toFixed(1) + " m", progress());
  }

  function camera() {
    const finish = Math.min(1, resultTime * .46);
    const radius = 14.4 + finish * 3.3;
    const at = [finish * .50, 2.32 - finish * .38, finish * .34];
    return {eye: [Math.sin(yaw) * radius, 7.6 - finish * 1.25, Math.cos(yaw) * radius], at, fov: .91};
  }

  function inView(point) {
    const {eye, at, fov} = camera();
    const back = unit(sub(eye, at)), right = unit(cross([0, 1, 0], back)), up = cross(back, right);
    const offset = sub(point, eye), w = canvas.clientWidth, h = canvas.clientHeight;
    const lens = Math.tan(fov / 2) * Math.max(1, .47 * h / w) * -dot(back, offset);
    if (Math.abs(dot(right, offset)) * h / lens > w - 38 ||
        dot(up, offset) * h / lens > h - 224 || dot(up, offset) * h / lens < -h + 68) return false;
    for (let i = 1; i < 29; i++) {
      if (obstacle(lerpPoint(eye, point, i / 30),bough)) return false;
    }
    return true;
  }

  function gesture(phase, p) {
    if (result) return;
    if (phase === "down") slingFrom = p[0];
    else if (phase === "end") slingFrom = null;
    else if (slingFrom !== null) {
      desiredYaw -= (p[0] - slingFrom) * .011;
      slingFrom = p[0];
    }
  }

  function drawCable(m, line, active, time) {
    const tint = active ? (line.hits || line.meters > remaining() ? 0xf08387 : 0x92e4d5) : 0x36565d;
    for (let i = 1; i < line.points.length; i++) {
      const a = line.points[i - 1], b = line.points[i];
      m.tube(a, b, active ? .018 : .026, active ? .018 : .024, tint, 6, active ? 1 : 4);
      if (!active && i % 5 === 1) {
        const colors = [0xffb67b, 0xb3e9db, 0xf4acc5];
        const drop = add(b, [0, -.049, 0]);
        const index = (Math.floor(i / 5) + Math.floor(line.meters)) % 3;
        m.tube(b, drop, .021, .022, 0x6b6159, 6, 4);
        m.sphere(add(drop, [0, -.019, 0]), [.041, .054, .041], colors[index], 1, 10, 7);
      }
    }
    if (!active && line === segments.at(-1) && pulse > 0) {
      const p = line.points[Math.min(40, Math.floor((1 - pulse) * 59))];
      m.sphere(p, [.066, .064, .066], 0xffd9a0, 1, 11, 7);
      ctx.light(add(p, [0, .09, .09]), 0xffbb78, pulse * 1.45);
    }
    if (active && line.hitPoint) {
      m.sphere(line.hitPoint, [.07 + errorTime * .09, .07, .07], 0xff7582, 1, 10, 7);
      ring(m, add(line.hitPoint, [0, .012, 0]), .18 + .03 * Math.sin(time * 7), 0xff9a9d, "xz", .013, 1, 18);
    }
  }

  function draw(m, t, dt) {
    yaw = lerp(yaw, desiredYaw, reduced ? 1 : Math.min(1, dt * 7.0));
    turnAge += dt;
    pulse = Math.max(0, pulse - dt * 1.85);
    errorTime = Math.max(0, errorTime - dt * 2);
    sway = Math.max(0, sway - dt);
    if (result) resultTime += dt;

    for (const [id, anchor] of Object.entries(chaletAnchors)) {
      const p = anchor.point, on = path.includes(id), candidate = allowed(id);
      const glows = on ? (anchor.color || 0xffc578) : candidate ? 0xcee7ed : 0x5a6d81;
      chaletFixture(m, id, p, glows, on, sway, t);
      if (on && anchor.color) ctx.light(add(p, [0, .16, .13]), anchor.color, id === "star" ? 2.85 : 1.45);
    }
    for (const line of segments) drawCable(m, line, false, t);
    if (preview) drawCable(m, preview, true, t);
    if(path.length===1&&!preview)gestureCue(m,chaletAnchors.reel.point,chaletAnchors.porch.point,t,0xffc26d);
    const branchRoot=bough===boughPositions[0]?[3.90,2.33,2.18]:[3.68,3.28,-.32];
    m.tube(branchRoot,bough,.10,.047,0x78604b,10,5);
    m.sphere(bough,[.23,.36,.30],0x12685e,0,19,11);
    m.sphere(add(bough,[0,.23,0]),[.20,.16,.26],0xa8d2f3,6,17,10);
    chaletAtmosphere(m, t, resultTime);

    if (result) return;
    let visible = 0;
    for (const id of chaletLinks[current()]) {
      if (!allowed(id)) continue;
      const p = chaletAnchors[id].point, selected = preview?.id === id;
      if (!inView(add(p, [0, .09, 0])) && !selected) continue;
      visible++;
      const bad = selected && (preview.hits || preview.meters > remaining());
      const symbol = selected ? (bad ? "×" : "✓") : chaletAnchors[id].color ? "✦" : "·";
      ctx.mark("anchor-" + id, (selected ? "Clip " : "Preview ") + chaletAnchors[id].name,
        add(p, [0, .12, 0]), () => choose(id), {kind: "dot", symbol});
    }
    if (preview) {
      const p=preview.points[20];
      const grip=add(p,[0,.15,.02]);
      ring(m,grip,.101+.020*Math.sin(t*5),0xf1c58a,"xy",.015,1,22);
      if(preview.hits&&current()!=="wide"){
        const next=measure(current(),preview.id,!slack).points[20];
        gestureCue(m,grip,add(next,[0,.15,.02]),t,0xffd38d);
      }
      ctx.mark("tension",slack?"Pull taut":"Give slack",grip,changeTension,{kind:"dot",symbol:slack?"↑":"↓"});
    }
    if (segments.length || preview) ctx.control("undo", preview ? "Cancel" : "Undo", undo);
    const rearHidden=current()==="farcrest"&&!inView(add(chaletAnchors.mid.point,[0,.09,0]));
    if ((!visible||rearHidden)&&!preview) {
      const next=rearHidden?"mid":chaletLinks[current()].find(allowed);
      if(next){
        const goal=(view[next]??yaw+.95)+TAU*Math.round((yaw-(view[next]??yaw+.95))/TAU);
        const sign=Math.sign(yaw-goal)||1;
        const p=[Math.sin(yaw+.16*sign)*4.45,1.24,Math.cos(yaw+.16*sign)*4.45];
        const q=[Math.sin(yaw+.40*sign)*4.45,1.38,Math.cos(yaw+.40*sign)*4.45];
        if(current()!=="wide"||turnAge>4)gestureCue(m,p,q,t,0xffd396);
        ctx.mark("look","Show next hooks",q,()=>lookToward(goal),{kind:"dot",symbol:sign<0?"‹":"›"});
      }
    }
  }

  return {reset, setup: buildChalet, draw, camera, gesture};
}
