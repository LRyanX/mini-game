"use strict";

// Download the small local clips while the scene opens. Decoding and playback
// wait for the first user gesture.
const foleyFiles = Object.fromEntries(Object.entries(GAME.foley).map(([name, spec]) => [
  name,
  Array.from({length: spec.takes ?? 1}, (_, i) => {
    const take = name + (i ? "-" + (i + 1) : "");
    return fetch("audio/" + take + ".wav").then(response => {
      if (!response.ok) throw new Error("Could not load " + take);
      return response.arrayBuffer();
    }).catch(error => {
      console.warn("Could not load ASMR take", take, error);
      return null;
    });
  })
]));

function createFoley(audio) {
  const levels = GAME.foley;
  const bank = new Map(), nextTake = new Map();
  const loading = Promise.all(Object.entries(foleyFiles).map(async ([name, downloads]) => {
    const takes = await Promise.all(downloads.map(async download => {
      try {
        const bytes = await download;
        return bytes ? await audio.decodeAudioData(bytes.slice(0)) : null;
      } catch (error) {
        console.warn("Could not decode ASMR clip", name, error);
        return null;
      }
    }));
    const loaded = takes.filter(Boolean);
    if (loaded.length) bank.set(name, loaded);
  }));

  const dry = audio.createGain(), room = audio.createGain(), limiter = audio.createDynamicsCompressor();
  dry.gain.value = .71;
  room.gain.value = .078;
  limiter.threshold.value = -14;
  limiter.knee.value = 13;
  limiter.ratio.value = 5;
  limiter.attack.value = .010;
  limiter.release.value = .19;
  dry.connect(limiter).connect(audio.destination);

  // Short, soft reflections keep a sense of distance behind the direct contact.
  const reflections = audio.createConvolver(), duration = .114;
  const response = audio.createBuffer(2, Math.ceil(audio.sampleRate * duration), audio.sampleRate);
  for (let side = 0; side < 2; side++) {
    const samples = response.getChannelData(side);
    const times = side ? [.021, .038, .060, .087] : [.017, .045, .069, .092];
    times.forEach((time, index) => {
      const offset = Math.round(time * audio.sampleRate);
      for (let i = 0; i < 20; i++) {
        samples[offset + i] = Math.sin(i * Math.PI / 19) * (index % 2 ? -.13 : .18) / (index + 1);
      }
    });
  }
  reflections.normalize = false;
  reflections.buffer = response;
  room.connect(reflections).connect(limiter);

  const sustained = new Map(), voices = new Set(), last = new Map();
  let generation = 0;
  const boundedPan = value => Math.min(.79, Math.max(-.79, value));
  function routes() {
    const gain = audio.createGain(), tone = audio.createBiquadFilter();
    const pan = audio.createStereoPanner?.();
    tone.type = "lowpass";
    tone.Q.value = .48;
    gain.connect(tone);
    if (pan) tone.connect(pan);
    const out = pan || tone;
    out.connect(dry);
    out.connect(room);
    return {gain, tone, pan, out};
  }

  function update(voice, name, options, start, fade) {
    const level = levels[name];
    voice.gain.gain.setTargetAtTime(Math.max(0, Math.min(.84, level.gain * options.amount)), start, fade);
    voice.tone.frequency.setTargetAtTime(options.softness || level.lowpass, start, fade);
    voice.pan?.pan.setTargetAtTime(boundedPan(options.pan), start, fade);
    voice.source.playbackRate.setTargetAtTime(Math.min(1.7, Math.max(.47, options.rate)), start, fade);
  }

  function start(name, options, loop = false) {
    if (!bank.has(name) || voices.size >= 12) return null;
    const source = audio.createBufferSource(), mix = routes();
    const takes = bank.get(name);
    const take = loop ? 0 : (nextTake.get(name) ?? 0);
    source.buffer = takes[take];
    if (!loop) nextTake.set(name, (take + 1) % takes.length);
    source.loop = loop;
    source.connect(mix.gain);
    const voice = {source, ...mix};
    voices.add(voice);
    const then = audio.currentTime + options.delay;
    mix.gain.gain.setValueAtTime(0, then);
    update(voice, name, options, then, loop ? .090 : .0032);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      mix.gain.disconnect();
      mix.tone.disconnect();
      if (mix.pan) mix.pan.disconnect();
    };
    const offset = loop && options.offset ? source.buffer.duration * options.offset : 0;
    source.start(then, offset);
    return voice;
  }

  function play(name, values = {}) {
    const options = {amount: 1, pan: 0, rate: 1, delay: 0, ...values};
    const now = audio.currentTime;
    const onset = now + options.delay;
    const side = options.pan < -.22 ? "L" : options.pan > .22 ? "R" : "C";
    const voiceKey = name + ":" + side;
    if (onset - (last.get(voiceKey) ?? -1) < .041) return;
    last.set(voiceKey, onset);
    if (bank.has(name)) { start(name, options); return; }
    const before = generation;
    loading.then(() => {
      if (before === generation && audio.currentTime - now < .25) start(name, options);
    });
  }

  function sustain(name, values = {}) {
    if (!bank.has(name)) return;
    const options = {amount: 1, pan: 0, rate: 1, delay: 0, ...values};
    const voice = sustained.get(name);
    if (voice) {
      const now = audio.currentTime;
      if (voice.lastUpdate === undefined || now - voice.lastUpdate > .047) {
        update(voice, name, options, now, .080);
        voice.lastUpdate = now;
      }
      return;
    }
    const next = start(name, options, true);
    if (next) sustained.set(name, next);
  }

  function stop(name, tail = .21) {
    const voice = sustained.get(name);
    if (!voice) return;
    sustained.delete(name);
    const now = audio.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(.0001, now, tail / 5);
    voice.source.stop(now + tail);
  }

  function clear() {
    generation++;
    sustained.clear();
    last.clear();
    nextTake.clear();
    const now = audio.currentTime;
    for (const voice of voices) {
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(.0001, now, .014);
      voice.source.stop(now + .08);
    }
  }
  return {play, sustain, stop, clear};
}
