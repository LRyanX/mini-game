"use strict";

const $ = selector => document.querySelector(selector);
const root = $("#game"), targets = $("#targets"), controls = $("#controls");
const hint = $("#hint"), meter = $("#meter"), outcome = $("#outcome");
const sound = $("#sound"), help = $("#help");
const marks = new Map(), buttons = new Map();
const confetti = [];
let audio, mix, noise, game, done = false, muted = false, vp, renderer, revealTimer;
let markSeen, controlSeen, hintTimer;
let lights = [];
function showHint(duration) {
  clearTimeout(hintTimer);
  root.dataset.hint = "visible";
  if (duration) hintTimer = setTimeout(hideHint, duration);
}
function hideHint() {
  clearTimeout(hintTimer);
  delete root.dataset.hint;
  help.setAttribute("aria-expanded", "false");
}
help.addEventListener("click", () => {
  if (help.getAttribute("aria-expanded") === "true") { hideHint(); return; }
  help.setAttribute("aria-expanded", "true");
  showHint();
});
root.style.setProperty("--accent", GAME.accent);
if (GAME.presentation) root.dataset.presentation=GAME.presentation;
try { muted = localStorage.getItem("sound:" + GAME.title) === "off"; } catch {}
sound.setAttribute("aria-pressed", String(!muted));

function activate() {
  if (muted) return;
  if (!audio) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    audio = new Audio();
    mix = createFoley(audio);
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0);
    let sample = 0;
    for (let i = 0; i < data.length; i++) {
      sample = .38 * sample + .62 * (Math.random() * 2 - 1);
      data[i] = sample;
    }
  }
  if (audio.state !== "running") audio.resume().catch(() => {});
}

function cue(freq = 440, duration = .25, texture = "bell", intensity = 1, delay = 0, pan = 0) {
  if (muted || !audio) return;
  const t = audio.currentTime + delay;
  const oscillator = audio.createOscillator(), envelope = audio.createGain();
  oscillator.type = texture === "bell" ? "sine" : "triangle";
  oscillator.frequency.setValueAtTime(freq, t);
  if (texture !== "bell") oscillator.frequency.exponentialRampToValueAtTime(freq * .56, t + duration);
  envelope.gain.setValueAtTime(.0001, t);
  envelope.gain.exponentialRampToValueAtTime(.055 * intensity, t + .019);
  envelope.gain.exponentialRampToValueAtTime(.0001, t + duration);
  let output = audio.destination;
  if (pan && audio.createStereoPanner) {
    output = audio.createStereoPanner();
    output.pan.value = clamp(pan, -.8, .8);
    output.connect(audio.destination);
  }
  oscillator.connect(envelope).connect(output);
  oscillator.start(t);
  oscillator.stop(t + duration + .01);
  if (texture === "bell") return;
  const dust = audio.createBufferSource(), filter = audio.createBiquadFilter(), body = audio.createGain();
  dust.buffer = noise;
  filter.type = "bandpass";
  filter.frequency.value = { water: 1120, felt: 240, paper: 1960, stone: 650, wood: 880 }[texture] || 800;
  filter.Q.value = .72;
  body.gain.setValueAtTime(.0001, t);
  body.gain.exponentialRampToValueAtTime(.15 * intensity, t + .035);
  body.gain.exponentialRampToValueAtTime(.0001, t + duration);
  dust.connect(filter).connect(body).connect(output);
  dust.start(t, Math.random() * .8);
  dust.stop(t + duration + .01);
}

function position(button, point) {
  if (!vp) return;
  const p = transform(vp, point);
  const w = canvas.clientWidth, h = canvas.clientHeight;
  const x = w * (.5 + .5 * p[0] / p[3]), y = h * (.5 - .5 * p[1] / p[3]);
  button.hidden = done || p[3] <= 0 || x < 13 || x > w - 13 || y < 110 || y > h - 18;
  button.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) translate(-50%,-50%)";
}

function interact(element, hold) {
  element.addEventListener("click", () => {
    if (done || element.suppressClick) return;
    activate();
    if (element.held) return;
    element.action();
  });
  if (!hold) return;
  let pointer, started, keyStarted;
  element.addEventListener("keydown", event => {
    if (![" ", "Enter"].includes(event.key)) return;
    event.preventDefault();
    if (event.repeat || keyStarted !== undefined || done) return;
    activate();
    keyStarted = performance.now();
    element.held(0, "start");
  });
  element.addEventListener("keyup", event => {
    if (![" ", "Enter"].includes(event.key) || keyStarted === undefined) return;
    event.preventDefault();
    const duration = (performance.now() - keyStarted) / 1000;
    keyStarted = undefined;
    element.held(duration, "end");
  });
  element.addEventListener("blur", () => {
    if (keyStarted === undefined) return;
    keyStarted = undefined;
    element.held(0, "cancel");
  });
  element.addEventListener("pointerdown", event => {
    if (element.disabled || done || pointer !== undefined) return;
    activate();
    pointer = event.pointerId;
    started = performance.now();
    element.setPointerCapture(pointer);
    element.held(0, "start");
  });
  function end(event) {
    if (event.pointerId !== pointer) return;
    pointer = undefined;
    const duration = (performance.now() - started) / 1000;
    element.suppressClick = true;
    setTimeout(() => { element.suppressClick = false; }, 40);
    element.held(duration, event.type === "pointerup" ? "end" : "cancel");
  }
  element.addEventListener("pointerup", end);
  element.addEventListener("pointercancel", end);
  element.addEventListener("lostpointercapture", end);
}

const ctx = {
  cue,
  foley(name, options) {
    if (!muted) mix?.play(name, options);
  },
  texture(name, options) {
    if (!muted) mix?.sustain(name, options);
  },
  stopTexture(name, tail) {
    mix?.stop(name, tail);
  },
  stage(index,total,label) {
    meter.style.setProperty("--segment",100/total+"%");
    meter.setAttribute("aria-label","Stage "+index+" of "+total+" · "+label);
  },
  ui(message, progress) {
    if (hint.textContent !== message) {
      hint.textContent = message;
      if (help.getAttribute("aria-expanded") !== "true") showHint(4200);
    }
    const amount = clamp(progress, 0, 1);
    $("#fill").style.transform = "scaleX(" + amount + ")";
    meter.setAttribute("aria-valuenow", String(Math.round(amount * 100)));
  },
  mark(id, label, point, action, options = {}) {
    markSeen.add(id);
    let b = marks.get(id);
    if (!b) {
      b = document.createElement("button");
      b.type = "button";
      b.className = "marker";
      targets.append(b);
      marks.set(id, b);
      interact(b, options.hold);
    }
    b.point = point;
    b.action = action;
    b.held = options.hold;
    b.disabled = !!options.disabled;
    b.dataset.kind = options.kind || "label";
    b.dataset.symbol = options.symbol || "•";
    if (b.getAttribute("aria-label") !== label) {
      b.setAttribute("aria-label", label);
    }
    const caption = options.caption ?? label;
    if (b.textContent !== caption) b.textContent = caption;
  },
  control(id, label, action, options = {}) {
    controlSeen.add(id);
    let b = buttons.get(id);
    if (!b) {
      b = document.createElement("button");
      b.type = "button";
      b.className = "control";
      controls.append(b);
      buttons.set(id, b);
      interact(b, options.hold);
    }
    b.action = action;
    b.held = options.hold;
    b.disabled = !!options.disabled;
    b.dataset.kind = options.kind || "label";
    if (b.textContent !== label) b.textContent = label;
  },
  light(point, color, strength) {
    if (strength <= .01) return;
    lights.push({point, rgb: rgb(color), strength});
  },
  sparkle(point, color = 0xffda91, count = 14) {
    if (reduced) return;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU, r = Math.random() * 1.1 + .18;
      confetti.push({ p: [...point], v: [Math.cos(a) * r, 1.5 + Math.random() * 2, Math.sin(a) * r], life: .5 + Math.random(), color });
    }
  },
  finish(title, message, point) {
    if (done) return;
    done = true;
    ctx.ui("Round complete", 1);
    const quiet = GAME.finishStyle === "quiet";
    if (point && !quiet) ctx.sparkle(point, 0xffdd99, 25);
    const motif = quiet ? [392, 587.33] : [392, 493.88, 587.33, 783.99];
    if (!quiet) motif.forEach((frequency, i) => cue(frequency, .90, "bell", .53, i * .12));
    $("#ending").textContent = title;
    $("#result").textContent = message;
    controls.hidden = true;
    root.dataset.won = "true";
    hideHint();
    revealTimer = setTimeout(() => {
      outcome.hidden = false;
      $("#replay").focus({ preventScroll: true });
    }, reduced ? 0 : (GAME.finishDelay ?? 890));
  }
};

// A short in-world motion cue stays beside the object it describes.
function gestureCue(m, from, to, time, tint=0xffd48b) {
  const blink=.45+.55*Math.sin(time*3.6)**2;
  const phase=reduced?.65:(time*.68)%1;
  for(const fraction of [.04,.27,.50,.73,.96]){
    const p=lerpPoint(from,to,fraction);
    m.sphere(p,[.031,.031,.031],tint,1,8,5);
  }
  const tip=lerpPoint(from,to,phase);
  m.sphere(tip,[.055+blink*.020,.058,.055+blink*.020],tint,1,11,7);
}

function ring(m, point, radius, color, plane = "xz", width = .019, material = 1, steps = 36) {
  const xy = plane === "xy", sides = 6;
  const sample = (i, j) => {
    const a=i*TAU/steps,b=j*TAU/sides;
    const across=Math.cos(b),out=Math.sin(b),distance=radius+width*across;
    const offset=xy?[Math.cos(a)*distance,Math.sin(a)*distance,out*width]:[Math.cos(a)*distance,out*width,Math.sin(a)*distance];
    const normal=xy?[Math.cos(a)*across,Math.sin(a)*across,out]:[Math.cos(a)*across,out,Math.sin(a)*across];
    return {position:add(point,offset),normal};
  };
  const section=i=>Array.from({length:sides+1},(_,j)=>sample(i,j));
  const triangle=(a,b,c)=>m.smooth(a.position,b.position,c.position,p=>p===a.position?a.normal:p===b.position?b.normal:c.normal,color,material);
  let previous=section(0);
  for(let i=1;i<=steps;i++){
    const next=section(i);
    for(let j=0;j<sides;j++){
      const [a,b,c,d]=[previous[j],previous[j+1],next[j+1],next[j]];
      if(xy){ triangle(a,c,b); triangle(a,d,c); }
      else{ triangle(a,b,c); triangle(a,c,d); }
    }
    previous=next;
  }
}

function star(m, point, r, color, plane = "xy", material = 4) {
  const [x,y,z] = point;
  const top = plane === "xy" ? [x,y,z+.06] : [x,y+.07,z];
  const edge = i => {
    const a = Math.PI / 2 + TAU * i / 10, b = r * (i % 2 ? .43 : 1);
    return plane === "xy" ? [x+Math.cos(a)*b,y+Math.sin(a)*b,z] : [x+Math.cos(a)*b,y,z+Math.sin(a)*b];
  };
  for (let i=0; i<10; i++) m.tri(top, edge(i), edge(i+1), color, material);
}

function plankTop(m, color, y, width = 8, depth = 8) {
  m.box(0,y-.21,0,width,.42,depth,color,0,5);
  for (let x = -width/2 + .54; x < width/2; x += .54)
    m.box(x,y+.001,0,.012,.009,depth,0x31211e,0,5);
}

sound.addEventListener("click", () => {
  muted = !muted;
  sound.setAttribute("aria-pressed", String(!muted));
  try { localStorage.setItem("sound:" + GAME.title, muted ? "off" : "on"); } catch {}
  if (muted && audio) {
    mix?.clear();
    audio.suspend().catch(() => {});
  }
  if (!muted) activate();
});

let trackedPointer;
function surfacePoint(e) {
  const bounds = canvas.getBoundingClientRect();
  return [e.clientX-bounds.left,e.clientY-bounds.top];
}
canvas.addEventListener("pointerdown", e => {
  if (done || !game.gesture || trackedPointer !== undefined) return;
  activate();
  trackedPointer = e.pointerId;
  canvas.setPointerCapture(e.pointerId);
  game.gesture("down", surfacePoint(e), project);
});
for (const type of ["pointermove", "pointerup", "pointercancel", "lostpointercapture"]) {
  canvas.addEventListener(type, e => {
    if (e.pointerId !== trackedPointer || !game.gesture) return;
    if (type !== "pointermove") trackedPointer = undefined;
    game.gesture(type === "pointermove" ? "move" : "end", surfacePoint(e), project);
  });
}

function project(point) {
  const p = transform(vp, point);
  return [canvas.clientWidth * (.5 + .5*p[0]/p[3]),canvas.clientHeight * (.5 - .5*p[1]/p[3])];
}

function restart() {
  done = false;
  clearTimeout(revealTimer);
  delete root.dataset.won;
  hideHint();
  hint.textContent = "";
  outcome.hidden = true;
  controls.hidden = false;
  confetti.length = 0;
  mix?.clear();
  for (const b of [...marks.values(), ...buttons.values()]) b.remove();
  marks.clear();
  buttons.clear();
  game.reset();
}
$("#replay").addEventListener("click", () => { activate(); restart(); });

let last = 0;
function frame(time) {
  time *= .001;
  const dt = last ? clamp(time - last, 0, .08) : 0;
  last = time;
  markSeen = new Set();
  controlSeen = new Set();
  const moving = new Mesh();
  lights = [];
  game.tick?.(dt,time);
  game.draw(moving,time,dt);
  for (let i = confetti.length - 1; i >= 0; i--) {
    const particle = confetti[i];
    particle.life -= dt;
    if (particle.life < 0) { confetti.splice(i,1); continue; }
    particle.v[1] -= 3.5 * dt;
    particle.p = add(particle.p, scale(particle.v, dt));
    moving.gem(...particle.p,.048,.073,.048,particle.color,4,time*3,1);
  }
  const {eye, at, fov} = game.camera?.() || GAME.camera;
  const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
  const lens = 2 * Math.atan(Math.tan(fov/2) * Math.max(1, .47/aspect));
  vp = multiply(perspective(lens,aspect,.12,100),look(eye,at));
  lights.sort((a,b)=>b.strength-a.strength);
  renderer(eye,vp,{x:0,y:0,z:0},time,moving,at,lights);
  for (const [id,b] of marks) {
    if (markSeen.has(id)) position(b,b.point);
    else { b.remove(); marks.delete(id); }
  }
  for (const [id,b] of buttons) {
    if (controlSeen.has(id)) continue;
    b.remove();
    buttons.delete(id);
  }
  requestAnimationFrame(frame);
}

if (gl) {
  try {
    game = makeGame(ctx);
    restart();
    const stage = new Mesh();
    game.setup(stage);
    renderer = createRenderer(stage);
    requestAnimationFrame(frame);
  } catch (error) {
    $("#failure").textContent = "This scene could not start. Reload to try again.";
    $("#failure").hidden = false;
    console.error(error);
  }
} else $("#failure").hidden = false;
