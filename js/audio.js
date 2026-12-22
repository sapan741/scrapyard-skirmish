import { store, clamp } from './util.js';
import { G, cam } from './state.js';

// Procedural audio engine: layered synthesis, stereo panning, distance colouring and reverb.
// No audio files are loaded, so nothing needs licensing and the game stays tiny.

// Per-weapon voices. Each gun is a layered recipe:
//   crack  [hp freq, vol, dur]        supersonic snap at the muzzle
//   body   [lp freq, vol, dur, sweep] the main blast
//   thump  [f0, f1, vol, dur]         low-end punch felt in the chest
//   ring   [freq, vol, dur]           metallic resonance of the action
//   tail   [bp freq, vol, dur]        outdoor slap-back
//   echo   [[delay, vol], ...]        distant reflections off the terrain
//   mech   [[delay, freq, vol, dur]]  bolt, slide or pump movement after the shot
const GUNS = {
  pistol: {
    crack: [4800, 0.42, 0.028], body: [2900, 0.55, 0.075, 900], thump: [240, 80, 0.32, 0.07],
    ring: [3100, 0.05, 0.06], tail: [1000, 0.12, 0.3], echo: [[0.16, 0.05]],
    mech: [[0.045, 3400, 0.07, 0.015], [0.075, 2600, 0.05, 0.012]],
  },
  smg: {
    crack: [6800, 0.3, 0.016], body: [3600, 0.42, 0.045, 1400], thump: [280, 110, 0.24, 0.04],
    ring: [4200, 0.035, 0.03], tail: [1400, 0.05, 0.14], echo: [],
    mech: [[0.022, 1900, 0.06, 0.012]],
  },
  rifle: {
    crack: [5600, 0.5, 0.022], body: [2100, 0.5, 0.09, 600], thump: [160, 50, 0.45, 0.1],
    ring: [2300, 0.04, 0.05], tail: [750, 0.13, 0.45], echo: [[0.22, 0.05]],
    mech: [[0.035, 2200, 0.05, 0.014]],
  },
  shotgun: {
    crack: [3600, 0.4, 0.045], body: [1100, 0.85, 0.24, 300], thump: [105, 36, 0.8, 0.24],
    ring: [1600, 0.03, 0.08], tail: [520, 0.2, 0.8], echo: [[0.24, 0.08], [0.5, 0.04]],
    // pump: back then forward
    mech: [[0.36, 900, 0.18, 0.05], [0.37, 2600, 0.1, 0.03], [0.5, 1200, 0.2, 0.05], [0.51, 3000, 0.12, 0.03]],
  },
  // AKM: a deeper, rougher bark than the rifle, with a heavier bolt
  akm: {
    crack: [4600, 0.55, 0.026], body: [1700, 0.6, 0.11, 480], thump: [130, 42, 0.55, 0.12],
    ring: [2000, 0.04, 0.06], tail: [640, 0.16, 0.55], echo: [[0.22, 0.06]],
    mech: [[0.04, 1800, 0.07, 0.018]],
  },
  sniper: {
    crack: [7200, 0.75, 0.035], body: [1500, 0.9, 0.26, 250], thump: [90, 30, 0.9, 0.32],
    ring: [1900, 0.04, 0.12], tail: [420, 0.3, 1.3], echo: [[0.3, 0.12], [0.62, 0.07], [1.0, 0.04]],
    // bolt cycle: lift, pull back, push forward, lock
    mech: [[0.55, 1500, 0.12, 0.03], [0.65, 800, 0.14, 0.06], [0.82, 1000, 0.14, 0.06], [0.9, 2400, 0.1, 0.025]],
  },
};
export const Snd = {
  ac: null,
  master: null,
  comp: null,
  verb: null,
  verbSend: null,
  noise: null,
  jet: null,
  amb: null,
  // the player's own sound setting, and a mute the game portal asks for (it wins while set)
  userMuted: store.get('muted', false),
  platformMuted: false,
  get muted() { return this.userMuted || this.platformMuted; },
  birdT: 2,
  brand: {},
  brandRaw: null,
  warcallDone: false,

  // the War Call: the game's signature sound (full on first tap, short at match start, victory on a win)
  preloadBrand() {
    if (this.brandRaw || typeof fetch === 'undefined') return;
    this.brandRaw = {};
    for (const k of ['full', 'short', 'victory']) {
      this.brandRaw[k] = fetch(`assets/audio/warcall-${k}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
    }
  },
  async brandPlay(k, gain = 1) {
    if (!this.ac || this.muted) return;
    this.preloadBrand();
    if (!this.brand[k]) {
      const raw = await this.brandRaw[k];
      if (!raw) return;
      try { this.brand[k] = await this.ac.decodeAudioData(raw.slice(0)); } catch (e) { return; }
    }
    const src = this.ac.createBufferSource();
    const g = this.ac.createGain();
    g.gain.value = gain;
    src.buffer = this.brand[k];
    src.connect(g);
    g.connect(this.master);
    src.start();
  },
  // recorded game sounds (assets/audio/sfx-<name>.mp3): fetched on the first tap, decoded once
  sfx: {},
  sfxRaw: {},
  live: {},
  // recorded effects that replace a synthesized one once loaded (the synth stays as the fallback); value = mix level
  REC: {
    pistol: 0.85, smg: 0.6, rifle: 0.8, akm: 0.85, shotgun: 1, boom: 1, headshot: 0.8, death: 0.8,
    hurt: 0.6, reload: 0.6, punch: 0.85, land: 0.55, throw: 0.55,
    sniper: 1, rocket: 0.9, mortar: 0.85, rail: 0.75, hit: 0.5, pickup: 0.6, health: 0.6, ignite: 0.5, whiz: 0.55,
    gada: 0.8, chakra: 0.7, trishul: 0.8, katar: 0.7, warbow: 0.75, stinger: 0.55, horncannon: 0.6,
  },
  // extra takes (sfx-<name>-2.mp3 ...) that rotate so rapid fire never repeats one clip
  VARIANTS: { pistol: 3, smg: 3, rifle: 2, akm: 3, shotgun: 3 },
  loadSfx(name) {
    if (!this.sfxRaw[name] && this.ac && typeof fetch !== 'undefined') {
      this.sfxRaw[name] = fetch(`assets/audio/sfx-${name}.mp3`)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then(async (raw) => { if (raw && !this.sfx[name]) { try { this.sfx[name] = await this.ac.decodeAudioData(raw); } catch (e) { /* skip */ } } })
        .catch(() => null);
    }
    return this.sfxRaw[name];
  },
  preloadSfx() {
    if (!this.ac) return;
    const heroes = ['tiger', 'bear', 'rhino', 'dragon', 'elephant', 'langur', 'scorpion', 'centaur'].map((h) => `hero-${h}`);
    for (const n of [...Object.keys(this.REC), ...heroes, 'kill', 'wave', 'fall', 'melee', 'start', 'dragonfire']) this.loadSfx(n);
    for (const [n, k] of Object.entries(this.VARIANTS)) for (let i = 2; i <= k; i++) this.loadSfx(`${n}-${i}`);
  },
  // play a recorded effect in the world: panned, darker and quieter with distance, slight pitch variation
  playRec(name, v, pan, far) {
    let buf = this.sfx[name];
    if (!buf) return false;
    const k = this.VARIANTS[name];
    if (k) {
      const pick = 1 + Math.floor(Math.random() * k);
      if (pick > 1 && this.sfx[`${name}-${pick}`]) buf = this.sfx[`${name}-${pick}`];
    }
    const ac = this.ac;
    const now = ac.currentTime;
    const live = (this.live[name] = (this.live[name] || []).filter((e) => e > now));
    if (live.length >= 5) return true;
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 1 + (Math.random() - 0.5) * 0.08;
    const o = this.out(pan, 0.06 + far * 0.4);
    let dest = o;
    if (far > 0.05) {
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 16000 * Math.pow(0.15, far);
      f.connect(o);
      dest = f;
    }
    const g = ac.createGain();
    g.gain.value = v * this.REC[name] * (1 - far * 0.35);
    src.connect(g);
    g.connect(dest);
    src.start();
    live.push(now + buf.duration);
    return true;
  },
  // flame weapons fire every few hundredths of a second: each shot plays a short slice of the
  // recorded roar from a random point, and the overlapping slices blend into one steady roar
  grain(name, v, pan, far) {
    const buf = this.sfx[name];
    if (!buf) return false;
    const ac = this.ac;
    const now = ac.currentTime;
    const live = (this.live[name] = (this.live[name] || []).filter((e) => e > now));
    if (live.length >= 4) return true;
    const dur = 0.16;
    const src = ac.createBufferSource();
    src.buffer = buf;
    const g = ac.createGain();
    const peak = v * 0.5 * (1 - far * 0.4);
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.04);
    g.gain.setValueAtTime(peak, now + dur - 0.05);
    g.gain.linearRampToValueAtTime(0, now + dur);
    src.connect(g);
    g.connect(this.out(pan, 0.1 + far * 0.3));
    src.start(now, Math.random() * Math.max(0, buf.duration - dur));
    src.stop(now + dur + 0.01);
    live.push(now + dur);
    return true;
  },
  async sample(name, gain = 1) {
    if (!this.ac || this.muted || gain <= 0.01) return;
    if (!this.sfx[name]) await this.loadSfx(name);
    if (!this.sfx[name]) return;
    const src = this.ac.createBufferSource();
    const g = this.ac.createGain();
    g.gain.value = Math.min(1.2, gain);
    src.buffer = this.sfx[name];
    src.connect(g);
    g.connect(this.master);
    src.start();
  },
  // full War Call once per session, with a vibration on the drum hit and the roar (phones that support it)
  warcall() {
    if (this.warcallDone) return false;
    this.warcallDone = true;
    this.brandPlay('full', 1.1);
    try { if (!this.muted && navigator.vibrate) navigator.vibrate([0, 300, 45, 660, 160]); } catch (e) { /* not supported */ }
    return true;
  },

  init() {
    if (this.ac) {
      if (this.ac.state === 'suspended') this.ac.resume().catch(() => {});
      return;
    }
    try {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!AC) return;
      const ac = new AC();
      this.ac = ac;
      this.comp = ac.createDynamicsCompressor();
      this.comp.threshold.value = -14;
      this.comp.knee.value = 12;
      this.comp.ratio.value = 4;
      this.comp.attack.value = 0.003;
      this.comp.release.value = 0.18;
      this.master = ac.createGain();
      this.master.gain.value = this.muted ? 0 : 0.7;
      this.comp.connect(this.master);
      this.master.connect(ac.destination);

      const len = ac.sampleRate * 2;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;

      // reverb from a decaying stereo noise impulse
      const il = Math.floor(ac.sampleRate * 1.4);
      const ir = ac.createBuffer(2, il, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        for (let i = 0; i < il; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / il, 3.2);
      }
      this.verb = ac.createConvolver();
      this.verb.buffer = ir;
      this.verbSend = ac.createGain();
      this.verbSend.gain.value = 0.22;
      this.verbSend.connect(this.verb);
      this.verb.connect(this.comp);

      this.buildJet();
      this.buildAmbience();
    } catch (e) {
      this.ac = null;
    }
  },

  buildJet() {
    const ac = this.ac;
    const src = ac.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 700;
    bp.Q.value = 0.9;
    const low = ac.createOscillator();
    low.type = 'sawtooth';
    low.frequency.value = 55;
    const lowF = ac.createBiquadFilter();
    lowF.type = 'lowpass';
    lowF.frequency.value = 180;
    const lowG = ac.createGain();
    lowG.gain.value = 0.25;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(bp);
    bp.connect(g);
    low.connect(lowF);
    lowF.connect(lowG);
    lowG.connect(g);
    g.connect(this.comp);
    src.start();
    low.start();
    this.jet = { g, bp, low };
  },

  buildAmbience() {
    const ac = this.ac;
    const src = ac.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(lp);
    lp.connect(g);
    g.connect(this.comp);
    src.start();
    const lfo = ac.createOscillator();
    lfo.frequency.value = 0.08;
    const lfoG = ac.createGain();
    lfoG.gain.value = 160;
    lfo.connect(lfoG);
    lfoG.connect(lp.frequency);
    lfo.start();
    this.amb = { g };
  },

  setMuted(m) {
    this.userMuted = m;
    store.set('muted', m);
    this.applyMute();
  },

  setPlatformMuted(m) {
    this.platformMuted = !!m;
    this.applyMute();
  },

  applyMute() {
    if (this.master) this.master.gain.setTargetAtTime(this.muted ? 0 : 0.7, this.ac.currentTime, 0.02);
    if (this.muted && typeof speechSynthesis !== 'undefined') { try { speechSynthesis.cancel(); } catch (e) { /* not supported */ } }
  },

  setJet(level) {
    if (!this.jet) return;
    const k = typeof level === 'number' ? level : level ? 1 : 0;
    const t = this.ac.currentTime;
    this.jet.g.gain.setTargetAtTime(!this.muted ? 0.2 * k : 0, t, 0.04);
    this.jet.bp.frequency.setTargetAtTime(450 + 900 * k, t, 0.06);
    this.jet.low.frequency.setTargetAtTime(45 + 25 * k, t, 0.1);
  },

  // Wind and a few background sounds while a match is running, chosen by the map:
  // village koels and sparrows, a hawk over the fort, drips and pigeons in the stepwell,
  // crows, a station chime and a distant train horn at the rail yard.
  setAmbience(on, dt = 0) {
    if (!this.amb) return;
    const kind = (G.map && G.map.ambience) || '';
    const wind = { fort: 0.08, stepwell: 0.03, village: 0.045, rail: 0.035, jungle: 0.07, caves: 0.075, city: 0.065 }[kind] ?? 0.05;
    this.amb.g.gain.setTargetAtTime(on && !this.muted ? wind : 0, this.ac.currentTime, 0.5);
    if (!on || this.muted) return;
    const T = this.ambT || (this.ambT = { a: 2, b: 8 });
    T.a -= dt;
    T.b -= dt;
    const pan = () => (Math.random() - 0.5) * 1.6;
    try {
      if (T.a <= 0) {
        if (kind === 'village') { T.a = 3 + Math.random() * 5; if (Math.random() < 0.45) this.koel(pan()); else this.bird(pan()); }
        else if (kind === 'fort') { T.a = 5 + Math.random() * 8; if (Math.random() < 0.4) this.hawk(pan()); else this.bird(pan()); }
        else if (kind === 'stepwell') { T.a = 1.2 + Math.random() * 3; this.drip(pan()); }
        else if (kind === 'rail') { T.a = 4 + Math.random() * 6; this.crow(pan()); }
        else if (kind === 'jungle') { T.a = 1.5 + Math.random() * 3.5; const r = Math.random(); if (r < 0.3) this.koel(pan()); else if (r < 0.4) this.hawk(pan()); else this.bird(pan()); }
        else if (kind === 'caves') { T.a = 1.5 + Math.random() * 3; if (Math.random() < 0.6) this.drip(pan()); else this.bird(pan()); }
        else { T.a = 3 + Math.random() * 6; this.bird(pan()); }
      }
      if (T.b <= 0) {
        if (kind === 'stepwell') { T.b = 9 + Math.random() * 10; this.pigeon(pan()); }
        else if (kind === 'rail') { T.b = 22 + Math.random() * 25; if (Math.random() < 0.5) this.chime(); else this.horn(pan()); }
        else T.b = 30;
      }
    } catch (e) { /* ambience is optional */ }
  },

  // a koel: a rising two-note call, repeated a little higher each time
  koel(pan) {
    const t = this.ac.currentTime;
    const out = this.out(pan, 0.5);
    const n = 2 + ((Math.random() * 2) | 0);
    for (let i = 0; i < n; i++) {
      const st = t + i * 0.62;
      const b = 640 + i * 70;
      this.tone(out, 'sine', b, b * 1.35, 0.045, 0.2, st);
      this.tone(out, 'sine', b * 1.3, b * 1.62, 0.05, 0.3, st + 0.22);
    }
  },
  // a kite or hawk circling high: a long falling whistle
  hawk(pan) {
    const t = this.ac.currentTime;
    const out = this.out(pan, 0.6);
    this.tone(out, 'sine', 2900, 2500, 0.03, 0.12, t);
    this.tone(out, 'sine', 2600, 1700, 0.035, 0.7, t + 0.13);
  },
  drip(pan) {
    const t = this.ac.currentTime;
    const out = this.out(pan, 0.9);
    const f = 900 + Math.random() * 700;
    this.tone(out, 'sine', f, f * 0.45, 0.05, 0.07, t);
    if (Math.random() < 0.4) this.tone(out, 'sine', f * 1.3, f * 0.6, 0.03, 0.05, t + 0.09);
  },
  pigeon(pan) {
    const t = this.ac.currentTime;
    const out = this.out(pan, 0.5);
    this.tone(out, 'sine', 430, 400, 0.05, 0.22, t);
    this.tone(out, 'sine', 470, 360, 0.06, 0.4, t + 0.26);
    this.tone(out, 'sine', 410, 380, 0.04, 0.22, t + 0.75);
  },
  crow(pan) {
    const t = this.ac.currentTime;
    const out = this.out(pan, 0.35);
    const n = 1 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const st = t + i * 0.34;
      this.tone(out, 'sawtooth', 640, 520, 0.02, 0.2, st);
      this.noiseHit(out, 'bandpass', 1300, 0.04, 0.2, st, 2.5);
    }
  },
  // a station chime: three soft bell notes
  chime() {
    const t = this.ac.currentTime;
    const out = this.out(0, 0.7);
    [[784, 0], [659, 0.42], [523, 0.84]].forEach(([f, d]) => {
      this.tone(out, 'sine', f, f * 0.995, 0.045, 1.1, t + d);
      this.tone(out, 'sine', f * 2.76, f * 2.7, 0.01, 0.4, t + d);
    });
  },
  // a distant two-tone train horn with a soft swell
  horn(pan) {
    const ac = this.ac;
    const t = ac.currentTime;
    const out = this.out(pan, 0.7);
    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 900;
    lp.connect(out);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.03, t + 0.25);
    g.gain.setValueAtTime(0.03, t + 1.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
    g.connect(lp);
    for (const f of [233, 294]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.connect(g);
      o.start(t);
      o.stop(t + 1.9);
    }
  },

  silence() {
    this.setJet(0);
    this.setAmbience(false);
  },

  // ---------- building blocks ----------
  out(pan, wet) {
    const ac = this.ac;
    const g = ac.createGain();
    let node = g;
    if (ac.createStereoPanner) {
      const p = ac.createStereoPanner();
      p.pan.value = clamp(pan, -1, 1);
      g.connect(p);
      node = p;
    }
    node.connect(this.comp);
    if (wet > 0) {
      const s = ac.createGain();
      s.gain.value = wet;
      node.connect(s);
      s.connect(this.verbSend);
    }
    return g;
  },

  noiseHit(dest, type, freq, vol, dur, t, q = 0.8, sweepTo = null) {
    const ac = this.ac;
    const src = ac.createBufferSource();
    src.buffer = this.noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, t);
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    f.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t, Math.random() * 1.5, dur + 0.05);
  },

  tone(dest, wave, f0, f1, vol, dur, t) {
    const ac = this.ac;
    const o = ac.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t);
    o.stop(t + dur + 0.03);
  },

  gun(def, v, pan, far) {
    const t = this.ac.currentTime;
    const p = 1 + (Math.random() - 0.5) * 0.1;
    const out = this.out(pan, 0.3 + far * 0.6);
    const near = 1 - far * 0.8;
    const c = def.crack;
    if (c[1] * v * near > 0.01) this.noiseHit(out, 'highpass', c[0] * p, c[1] * v * near, c[2], t, 0.7);
    const b = def.body;
    this.noiseHit(out, 'lowpass', b[0] * p * (1 - far * 0.55), b[1] * v, b[2], t, 0.9, b[3]);
    const th = def.thump;
    this.tone(out, 'sine', th[0] * p, th[1], th[2] * v, th[3], t);
    this.tone(out, 'triangle', th[0] * p * 0.5, th[1] * 0.5, th[2] * v * 0.4, th[3] * 1.2, t);
    const r = def.ring;
    if (r && near > 0.3) this.tone(out, 'triangle', r[0] * p, r[0] * p * 0.97, r[1] * v, r[2], t + 0.004);
    const tl = def.tail;
    this.noiseHit(out, 'bandpass', tl[0] * p, tl[1] * v * (1 + far), tl[2], t + 0.012, 0.6);
    for (const [d, ev] of def.echo) this.noiseHit(out, 'bandpass', tl[0] * 0.8, ev * v * (1 + far), tl[2] * 0.7, t + d, 0.5);
    // mechanical action is close-range detail: only audible near the listener
    if (near > 0.6) {
      for (const [d, f, mv, md] of def.mech) {
        this.noiseHit(out, 'bandpass', f, mv * v * near, md, t + d, 3);
        this.tone(out, 'square', f * 0.9, f * 0.7, mv * v * near * 0.25, md, t + d);
      }
    }
  },

  // Bullet-connect sounds, one character per weapon.
  impact(key, v, pan, far) {
    const t = this.ac.currentTime;
    const o = this.out(pan, 0.12);
    const n = 1 - far * 0.6;
    switch (key) {
      case 'pistol': // firm slap with a tick
        this.noiseHit(o, 'lowpass', 1100, 0.8 * v, 0.06, t, 1);
        this.tone(o, 'sine', 200, 90, 0.35 * v, 0.06, t);
        this.tone(o, 'triangle', 1700, 1300, 0.25 * v * n, 0.035, t);
        break;
      case 'smg': // light, fast ticks
        this.noiseHit(o, 'bandpass', 1500, 0.65 * v, 0.04, t, 1.2);
        this.tone(o, 'sine', 230, 110, 0.25 * v, 0.045, t);
        this.tone(o, 'square', 2400, 2000, 0.1 * v * n, 0.02, t);
        break;
      case 'assault': // solid thud with a sharp edge
      case 'akm':
        this.noiseHit(o, 'lowpass', 800, 0.4 * v, 0.08, t, 1);
        this.tone(o, 'sine', 210, 90, 0.3 * v, 0.07, t);
        this.noiseHit(o, 'highpass', 3500, 0.08 * v * n, 0.02, t, 0.8);
        break;
      case 'shotgun': // heavy body blow made of a few pellet thumps
        this.tone(o, 'sine', 150, 50, 0.55 * v, 0.14, t);
        this.noiseHit(o, 'lowpass', 600, 0.5 * v, 0.12, t, 0.8);
        for (let i = 0; i < 3; i++) this.noiseHit(o, 'bandpass', 1200 + Math.random() * 800, 0.14 * v, 0.03, t + 0.008 + i * 0.012, 2);
        break;
      case 'sniper': // deep punch and a ringing smack
        this.tone(o, 'sine', 120, 38, 0.75 * v, 0.22, t);
        this.noiseHit(o, 'lowpass', 700, 0.55 * v, 0.16, t, 0.9);
        this.tone(o, 'triangle', 2900, 2700, 0.1 * v * n, 0.2, t + 0.01);
        break;
      case 'flamer': // sizzle
        this.noiseHit(o, 'highpass', 4200, 0.3 * v, 0.12, t, 0.6);
        this.noiseHit(o, 'bandpass', 900, 0.2 * v, 0.08, t, 1.5);
        break;
      case 'rail': // electric zap through the body
        this.tone(o, 'sawtooth', 1800, 300, 0.16 * v, 0.12, t);
        this.noiseHit(o, 'bandpass', 4500, 0.2 * v, 0.08, t, 3, 1500);
        this.tone(o, 'sine', 160, 60, 0.3 * v, 0.1, t);
        break;
      case 'rocket':
      case 'frag':
      case 'prox': // blast damage: low body hit, the explosion carries the rest
        this.tone(o, 'sine', 110, 45, 0.4 * v, 0.12, t);
        this.noiseHit(o, 'lowpass', 500, 0.3 * v, 0.1, t, 0.8);
        break;
      default: // melee, gas, falls and anything else
        this.noiseHit(o, 'lowpass', 900, 0.22 * v, 0.05, t, 1);
        this.tone(o, 'triangle', 1900, 1500, 0.1 * v, 0.04, t);
    }
  },

  bird(pan) {
    const t = this.ac.currentTime;
    const out = this.out(pan, 0.4);
    const base = 2200 + Math.random() * 1600;
    const n = 2 + ((Math.random() * 3) | 0);
    for (let i = 0; i < n; i++) {
      const st = t + i * (0.11 + Math.random() * 0.06);
      this.tone(out, 'sine', base, base * (1.25 + Math.random() * 0.3), 0.03, 0.08, st);
    }
  },

  // name, volume 0..1, optional world x for stereo position and distance colouring
  // Short spoken callout ("Nice shot!") using the device voice, when one is available.
  say(text) {
    if (this.muted || typeof speechSynthesis === 'undefined' || typeof SpeechSynthesisUtterance === 'undefined') return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      const voice = speechSynthesis.getVoices().find((vc) => /^en(-|_)/i.test(vc.lang));
      if (voice) u.voice = voice;
      u.lang = 'en-US';
      u.rate = 1.15;
      u.pitch = 0.85;
      u.volume = 1;
      speechSynthesis.speak(u);
    } catch (e) { /* voice is optional */ }
  },

  play(name, vol = 1, x = null) {
    if (!this.ac || this.muted || vol <= 0.02) return;
    if (G.sndBudget <= 0) return;
    G.sndBudget--;
    const v = clamp(vol, 0, 1);
    const pan = x == null ? 0 : clamp((x - cam.x) / 700, -0.9, 0.9);
    const far = x == null ? 0 : clamp(Math.abs(x - cam.x) / 1400, 0, 1);
    const t = this.ac.currentTime;
    try {
      if (name.startsWith('hit:')) {
        if (name !== 'hit:flamer' && this.playRec('hit', v, pan, far)) return;
        this.impact(name.slice(4), v, pan, far);
        return;
      }
      if (this.REC[name] && this.playRec(name, v, pan, far)) return;
      if ((name === 'flame' || name === 'dragonfire') && this.grain('dragonfire', v, pan, far)) return;
      switch (name) {
        case 'pistol': this.gun(GUNS.pistol, v, pan, far); break;
        case 'smg': this.gun(GUNS.smg, v, pan, far); break;
        case 'rifle': this.gun(GUNS.rifle, v, pan, far); break;
        case 'akm': this.gun(GUNS.akm, v, pan, far); break;
        case 'shotgun': this.gun(GUNS.shotgun, v, pan, far); break;
        case 'sniper': this.gun(GUNS.sniper, v, pan, far); break;
        case 'rocket': {
          // launch: tube thump, ignition crack, then the motor hiss pulling away
          const o = this.out(pan, 0.45);
          this.tone(o, 'sine', 95, 38, 0.8 * v, 0.3, t);
          this.noiseHit(o, 'highpass', 3000, 0.3 * v * (1 - far), 0.04, t, 0.7);
          this.noiseHit(o, 'lowpass', 900, 0.55 * v, 0.2, t, 0.8, 200);
          this.noiseHit(o, 'bandpass', 1400, 0.4 * v, 0.9, t + 0.05, 0.9, 380);
          this.noiseHit(o, 'highpass', 4500, 0.12 * v, 0.7, t + 0.08, 0.5);
          this.tone(o, 'sawtooth', 180, 70, 0.06 * v, 0.8, t + 0.05);
          break;
        }
        case 'flame': {
          // continuous roar built from overlapping short bursts: low rumble, mid flutter, gas hiss
          const o = this.out(pan, 0.15);
          this.noiseHit(o, 'lowpass', 260 + Math.random() * 80, 0.28 * v, 0.14, t, 0.7);
          this.noiseHit(o, 'bandpass', 700 + Math.random() * 300, 0.12 * v, 0.09, t, 0.9);
          this.noiseHit(o, 'highpass', 5200, 0.04 * v, 0.06, t, 0.5);
          if (Math.random() < 0.2) this.noiseHit(o, 'bandpass', 2400, 0.08 * v, 0.02, t + Math.random() * 0.03, 4);
          break;
        }
        case 'rail': {
          // capacitor dump: electric snap, magnetic sweep down, metallic ring and crackle
          const o = this.out(pan, 0.55);
          this.noiseHit(o, 'highpass', 6000, 0.45 * v, 0.05, t, 0.8);
          this.tone(o, 'square', 3200, 140, 0.16 * v, 0.32, t);
          this.tone(o, 'sawtooth', 1600, 90, 0.14 * v, 0.45, t + 0.01);
          this.tone(o, 'sine', 120, 40, 0.6 * v, 0.3, t);
          this.tone(o, 'triangle', 5200, 5000, 0.06 * v, 0.5, t + 0.02);
          for (let i = 0; i < 5; i++) this.noiseHit(o, 'bandpass', 3000 + Math.random() * 3000, 0.07 * v, 0.02, t + 0.04 + Math.random() * 0.3, 5);
          // recharge whine
          if (far < 0.4) this.tone(o, 'sine', 300, 2400, 0.04 * v, 0.7, t + 0.25);
          break;
        }
        case 'boom': {
          const o = this.out(pan, 0.7);
          this.noiseHit(o, 'highpass', 3000, 0.5 * v * (1 - far), 0.05, t, 0.7);
          this.tone(o, 'sine', 70, 28, 0.95 * v, 1.0, t);
          this.noiseHit(o, 'lowpass', 900, 1.0 * v, 1.3, t, 0.7, 70);
          for (let i = 0; i < 5; i++) this.noiseHit(o, 'bandpass', 1800 + Math.random() * 2000, 0.12 * v, 0.06, t + 0.15 + Math.random() * 0.5, 2);
          break;
        }
        case 'whiz': { const o = this.out(pan, 0); this.noiseHit(o, 'bandpass', 4200, 0.22 * v, 0.14, t, 6, 1600); break; }
        case 'shell': {
          const o = this.out(pan, 0.1);
          const d = 0.28 + Math.random() * 0.12;
          this.tone(o, 'triangle', 3600 + Math.random() * 800, 3200, 0.05 * v, 0.05, t + d);
          this.tone(o, 'triangle', 4200, 3900, 0.03 * v, 0.04, t + d + 0.07);
          break;
        }
        case 'step': {
          const o = this.out(pan, 0);
          this.noiseHit(o, 'lowpass', 520 + Math.random() * 200, 0.16 * v, 0.07, t, 0.8);
          this.noiseHit(o, 'highpass', 2500, 0.04 * v, 0.03, t, 0.6);
          break;
        }
        case 'land': {
          const o = this.out(pan, 0.1);
          this.noiseHit(o, 'lowpass', 380, 0.35 * v, 0.14, t, 0.8);
          this.tone(o, 'sine', 110, 50, 0.2 * v, 0.12, t);
          break;
        }
        case 'click': { const o = this.out(pan, 0); this.tone(o, 'square', 1500, 1100, 0.08 * v, 0.025, t); break; }
        case 'reload': {
          const o = this.out(pan, 0.1);
          this.noiseHit(o, 'bandpass', 2200, 0.16 * v, 0.06, t, 2);
          this.tone(o, 'square', 900, 650, 0.05 * v, 0.03, t + 0.02);
          this.noiseHit(o, 'bandpass', 1600, 0.22 * v, 0.05, t + 0.45, 2.5);
          this.tone(o, 'square', 1300, 900, 0.07 * v, 0.03, t + 0.46);
          this.noiseHit(o, 'bandpass', 2800, 0.2 * v, 0.07, t + 0.72, 1.6);
          this.tone(o, 'square', 700, 500, 0.06 * v, 0.04, t + 0.78);
          break;
        }
        case 'swap': {
          const o = this.out(pan, 0);
          this.noiseHit(o, 'bandpass', 1800, 0.12 * v, 0.05, t, 2);
          this.tone(o, 'square', 1100, 800, 0.05 * v, 0.03, t + 0.06);
          break;
        }
        case 'pickup': {
          const o = this.out(pan, 0.2);
          this.tone(o, 'triangle', 660, 990, 0.14 * v, 0.1, t);
          this.tone(o, 'triangle', 990, 1480, 0.12 * v, 0.14, t + 0.08);
          this.noiseHit(o, 'bandpass', 2200, 0.08 * v, 0.06, t, 2);
          break;
        }
        case 'health': {
          const o = this.out(pan, 0.3);
          this.tone(o, 'sine', 520, 780, 0.15 * v, 0.2, t);
          this.tone(o, 'sine', 780, 1040, 0.12 * v, 0.25, t + 0.12);
          break;
        }
        case 'hit': {
          const o = this.out(pan, 0);
          this.noiseHit(o, 'lowpass', 900, 0.22 * v, 0.05, t, 1);
          this.tone(o, 'triangle', 1900, 1500, 0.1 * v, 0.04, t);
          break;
        }
        case 'tick': {
          // hit marker: a tiny bright click, dry and centred
          const o = this.out(0, 0);
          this.tone(o, 'square', 3200, 2600, 0.16 * v, 0.025, t);
          this.noiseHit(o, 'highpass', 6000, 0.2 * v, 0.018, t, 0.7);
          break;
        }
        case 'heart': {
          // low heartbeat: lub-dub
          const o = this.out(0, 0);
          this.tone(o, 'sine', 70, 42, 0.5 * v, 0.12, t);
          this.tone(o, 'sine', 62, 38, 0.36 * v, 0.11, t + 0.17);
          break;
        }
        case 'headshot': {
          const o = this.out(pan, 0.3);
          this.noiseHit(o, 'highpass', 5000, 0.25 * v, 0.02, t, 0.7);
          this.tone(o, 'sine', 2600, 2500, 0.34 * v, 0.25, t);
          this.tone(o, 'triangle', 3900, 3800, 0.14 * v, 0.18, t);
          break;
        }
        case 'hurt': {
          const o = this.out(0, 0);
          this.noiseHit(o, 'lowpass', 600, 0.5 * v, 0.09, t, 1.2);
          this.tone(o, 'sine', 160, 90, 0.35 * v, 0.12, t);
          break;
        }
        case 'kill': {
          // kill confirm: a punchy bass hit, a snap, then a bright rising three-note ding
          const o = this.out(0, 0.45);
          this.tone(o, 'sine', 180, 55, 0.6 * v, 0.14, t);
          this.noiseHit(o, 'lowpass', 900, 0.35 * v, 0.06, t, 1);
          this.noiseHit(o, 'highpass', 5000, 0.2 * v, 0.03, t, 0.7);
          this.tone(o, 'square', 1046, 1046, 0.12 * v, 0.06, t + 0.03);
          this.tone(o, 'triangle', 1568, 1568, 0.3 * v, 0.08, t + 0.09);
          this.tone(o, 'triangle', 2093, 2093, 0.34 * v, 0.22, t + 0.16);
          this.tone(o, 'sine', 4186, 4186, 0.07 * v, 0.18, t + 0.16);
          break;
        }
        case 'death': {
          const o = this.out(pan, 0.4);
          this.tone(o, 'sine', 140, 40, 0.6 * v, 0.3, t);
          this.noiseHit(o, 'lowpass', 700, 0.8 * v, 0.3, t, 0.8, 200);
          this.tone(o, 'sawtooth', 220, 55, 0.25 * v, 0.35, t);
          break;
        }
        case 'throw': { const o = this.out(pan, 0.1); this.noiseHit(o, 'bandpass', 1400, 0.6 * v, 0.14, t, 1.5, 700); this.tone(o, 'square', 2600, 2400, 0.06 * v, 0.02, t); break; }
        case 'bounce': { const o = this.out(pan, 0.15); this.tone(o, 'triangle', 420, 300, 0.12 * v, 0.05, t); this.noiseHit(o, 'bandpass', 1200, 0.08 * v, 0.03, t, 2); break; }
        case 'beep': { const o = this.out(pan, 0.2); this.tone(o, 'square', 1800, 1800, 0.12 * v, 0.07, t); this.tone(o, 'square', 1800, 1800, 0.12 * v, 0.07, t + 0.12); break; }
        case 'gas': { const o = this.out(pan, 0.4); this.noiseHit(o, 'highpass', 2200, 0.3 * v, 1.0, t, 0.5); break; }
        case 'punch': {
          // fist connect: chest thump, skin slap, a little crunch
          const o = this.out(pan, 0.2);
          this.tone(o, 'sine', 130, 42, 0.7 * v, 0.17, t);
          this.noiseHit(o, 'bandpass', 950, 0.55 * v, 0.07, t, 1.2);
          this.noiseHit(o, 'lowpass', 1400, 0.45 * v, 0.1, t, 1);
          this.noiseHit(o, 'highpass', 3500, 0.2 * v, 0.025, t + 0.004, 0.7);
          this.noiseHit(o, 'bandpass', 2200, 0.12 * v, 0.04, t + 0.03, 3, 1200);
          break;
        }
        case 'melee': { const o = this.out(pan, 0.1); this.noiseHit(o, 'bandpass', 2600, 0.3 * v, 0.09, t, 1.5, 900); this.tone(o, 'sine', 140, 70, 0.15 * v, 0.08, t + 0.05); break; }
        case 'spawn': { const o = this.out(pan, 0.4); this.tone(o, 'sine', 300, 900, 0.1 * v, 0.25, t); this.noiseHit(o, 'bandpass', 3000, 0.06 * v, 0.2, t, 1, 800); break; }
        case 'ignite': { const o = this.out(pan, 0.2); this.noiseHit(o, 'bandpass', 700, 0.3 * v, 0.2, t, 0.8, 1400); this.tone(o, 'sawtooth', 100, 60, 0.08 * v, 0.12, t); break; }
        case 'pad': { const o = this.out(pan, 0.3); this.tone(o, 'triangle', 220, 880, 0.2 * v, 0.22, t); this.noiseHit(o, 'highpass', 2000, 0.12 * v, 0.15, t, 0.7); break; }
        case 'wave': { const o = this.out(0, 0.4); this.tone(o, 'triangle', 440, 440, 0.18 * v, 0.15, t); this.tone(o, 'triangle', 660, 660, 0.18 * v, 0.28, t + 0.15); break; }
        case 'ui': { const o = this.out(0, 0); this.tone(o, 'triangle', 700, 950, 0.08 * v, 0.05, t); break; }
        case 'gada': {
          const o = this.out(pan, 0.25);
          this.noiseHit(o, 'bandpass', 620, 0.48 * v, 0.14, t, 1.1, 240);
          this.tone(o, 'sine', 160, 58, 0.55 * v, 0.16, t);
          break;
        }
        case 'chakra': {
          const o = this.out(pan, 0.22);
          this.tone(o, 'triangle', 720, 1280, 0.2 * v, 0.16, t);
          this.noiseHit(o, 'bandpass', 2400, 0.22 * v, 0.14, t, 2.2, 3400);
          break;
        }
        case 'trishul': {
          const o = this.out(pan, 0.28);
          this.noiseHit(o, 'bandpass', 1800, 0.36 * v, 0.16, t, 1.4, 900);
          this.tone(o, 'sawtooth', 520, 190, 0.24 * v, 0.18, t);
          break;
        }
        case 'slam': {
          const o = this.out(pan, 0.4);
          this.tone(o, 'sine', 120, 36, 0.72 * v, 0.28, t);
          this.noiseHit(o, 'lowpass', 780, 0.65 * v, 0.22, t, 0.9, 180);
          break;
        }
        case 'brace': {
          const o = this.out(pan, 0.3);
          this.tone(o, 'triangle', 260, 440, 0.25 * v, 0.22, t);
          this.tone(o, 'sine', 130, 160, 0.32 * v, 0.26, t);
          break;
        }
        case 'leap': {
          const o = this.out(pan, 0.15);
          this.noiseHit(o, 'bandpass', 950, 0.32 * v, 0.14, t, 1.3, 1900);
          this.tone(o, 'triangle', 240, 540, 0.16 * v, 0.13, t);
          break;
        }
        case 'katar': {
          const o = this.out(pan, 0.18);
          this.noiseHit(o, 'highpass', 2600, 0.28 * v, 0.08, t, 1.5, 4200);
          this.tone(o, 'triangle', 920, 420, 0.16 * v, 0.08, t);
          break;
        }
        case 'mortar': {
          const o = this.out(pan, 0.35);
          this.tone(o, 'sine', 140, 44, 0.62 * v, 0.24, t);
          this.noiseHit(o, 'lowpass', 620, 0.55 * v, 0.18, t, 0.8, 220);
          break;
        }
        case 'dragonfire': {
          const o = this.out(pan, 0.15);
          this.noiseHit(o, 'bandpass', 680, 0.24 * v, 0.11, t, 0.7, 1300);
          break;
        }
        case 'stinger': {
          const o = this.out(pan, 0.15);
          this.tone(o, 'sawtooth', 1200, 620, 0.14 * v, 0.07, t);
          this.noiseHit(o, 'highpass', 3200, 0.16 * v, 0.05, t, 1.6);
          break;
        }
        case 'warbow': {
          const o = this.out(pan, 0.2);
          this.tone(o, 'triangle', 460, 210, 0.22 * v, 0.13, t);
          this.noiseHit(o, 'bandpass', 1800, 0.2 * v, 0.09, t, 1.4, 900);
          break;
        }
        case 'horncannon': {
          const o = this.out(pan, 0.25);
          this.tone(o, 'sawtooth', 240, 90, 0.24 * v, 0.1, t);
          this.noiseHit(o, 'lowpass', 1400, 0.38 * v, 0.09, t, 1.0);
          break;
        }
        case 'pounce': {
          const o = this.out(pan, 0.25);
          this.noiseHit(o, 'bandpass', 1600, 0.38 * v, 0.16, t, 1.4, 700);
          this.tone(o, 'sawtooth', 320, 680, 0.2 * v, 0.14, t);
          break;
        }
        case 'stampede': {
          const o = this.out(pan, 0.4);
          this.tone(o, 'sawtooth', 190, 440, 0.3 * v, 0.26, t);
          this.tone(o, 'sine', 95, 42, 0.65 * v, 0.32, t + 0.05);
          this.noiseHit(o, 'lowpass', 600, 0.45 * v, 0.24, t, 0.8);
          break;
        }
        case 'swoop': {
          const o = this.out(pan, 0.3);
          this.noiseHit(o, 'bandpass', 900, 0.42 * v, 0.22, t, 0.8, 1700);
          this.tone(o, 'sawtooth', 420, 150, 0.26 * v, 0.22, t);
          break;
        }
        case 'snare': {
          const o = this.out(pan, 0.2);
          this.tone(o, 'square', 820, 320, 0.18 * v, 0.09, t);
          this.noiseHit(o, 'highpass', 2400, 0.22 * v, 0.08, t, 1.2);
          break;
        }
        case 'warhorn': {
          const o = this.out(pan, 0.45);
          this.tone(o, 'sawtooth', 220, 330, 0.3 * v, 0.36, t);
          this.tone(o, 'triangle', 440, 494, 0.22 * v, 0.32, t + 0.05);
          break;
        }
        case 'bulwark': {
          const o = this.out(pan, 0.3);
          this.tone(o, 'triangle', 320, 520, 0.26 * v, 0.18, t);
          this.noiseHit(o, 'bandpass', 1900, 0.28 * v, 0.14, t, 2.5);
          break;
        }
        default: break;
      }
    } catch (e) {
      /* audio is best-effort */
    }
  },
};
