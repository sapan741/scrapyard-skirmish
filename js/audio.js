import { store, clamp } from './util.js';
import { G, cam } from './state.js';

// Procedural audio engine: layered synthesis, stereo panning, distance colouring and reverb.
// No audio files are loaded, so nothing needs licensing and the game stays tiny.

// Per-weapon voices: bowstring twangs, arrow whooshes, sling snaps and stone bursts.
const GUNS = {
  pistol: {
    // Gulel: elastic leather snap + pebble zip
    snap: [1600, 0.24, 0.03, 700], twang: ['triangle', 460, 210, 0.3, 0.09],
    whoosh: [2200, 0.22, 0.08, 900], thump: [180, 95, 0.18, 0.045], echo: [],
  },
  smg: {
    // Baan Varsha: crisp rapid shortbow thwip
    snap: [2400, 0.18, 0.02, 1100], twang: ['triangle', 340, 180, 0.28, 0.07],
    whoosh: [2600, 0.26, 0.09, 1200], thump: [210, 120, 0.16, 0.04], echo: [],
  },
  rifle: {
    // Dhanush: taut war-bow twang + clean arrow whoosh
    snap: [2000, 0.24, 0.03, 950], twang: ['triangle', 260, 130, 0.42, 0.15],
    whoosh: [2000, 0.36, 0.14, 750], thump: [190, 82, 0.3, 0.08], echo: [[0.14, 0.04]],
  },
  shotgun: {
    // Shila Varsha: heavy timber crack + roaring stone-scatter burst
    snap: [1400, 0.42, 0.045, 500], twang: ['sawtooth', 165, 62, 0.38, 0.16],
    whoosh: [1100, 0.62, 0.24, 340], thump: [130, 46, 0.68, 0.18], echo: [[0.18, 0.07]],
  },
  akm: {
    // Vajra Dhanush: heavy steel-limb twack + deep arrow punch
    snap: [2200, 0.28, 0.035, 850], twang: ['sawtooth', 220, 98, 0.26, 0.16],
    whoosh: [1800, 0.42, 0.16, 620], thump: [175, 68, 0.42, 0.1], echo: [[0.16, 0.05]],
  },
  sniper: {
    // Maha Dhanush: massive deep great-bow boom-twang + supersonic arrow whistle
    snap: [3200, 0.35, 0.04, 1200], twang: ['triangle', 290, 92, 0.55, 0.26],
    whoosh: [3400, 0.48, 0.28, 900], thump: [145, 42, 0.72, 0.22], echo: [[0.22, 0.09]],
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
  muted: store.get('muted', false),
  birdT: 2,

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
    this.muted = m;
    store.set('muted', m);
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.7, this.ac.currentTime, 0.02);
  },

  setJet(level) {
    if (!this.jet) return;
    const k = typeof level === 'number' ? level : level ? 1 : 0;
    const t = this.ac.currentTime;
    this.jet.g.gain.setTargetAtTime(!this.muted ? 0.2 * k : 0, t, 0.04);
    this.jet.bp.frequency.setTargetAtTime(450 + 900 * k, t, 0.06);
    this.jet.low.frequency.setTargetAtTime(45 + 25 * k, t, 0.1);
  },

  // Wind and birds while a match is running.
  setAmbience(on, dt = 0) {
    if (!this.amb) return;
    this.amb.g.gain.setTargetAtTime(on && !this.muted ? 0.05 : 0, this.ac.currentTime, 0.5);
    if (!on || this.muted) return;
    this.birdT -= dt;
    if (this.birdT <= 0) {
      this.birdT = 3 + Math.random() * 6;
      try { this.bird((Math.random() - 0.5) * 1.6); } catch (e) { /* ignore */ }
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
    const p = 1 + (Math.random() - 0.5) * 0.08;
    const out = this.out(pan, 0.3 + far * 0.55);
    const near = 1 - far * 0.75;
    const sn = def.snap;
    if (sn[1] * v * near > 0.01) this.noiseHit(out, 'bandpass', sn[0] * p, sn[1] * v * near, sn[2], t, 1.3, sn[3]);
    const tw = def.twang;
    this.tone(out, tw[0], tw[1] * p, tw[2], tw[3] * v, tw[4], t);
    const wh = def.whoosh;
    this.noiseHit(out, 'bandpass', wh[0] * p * (1 - far * 0.45), wh[1] * v, wh[2], t + 0.008, 1.1, wh[3]);
    const th = def.thump;
    this.tone(out, 'sine', th[0] * p, th[1], th[2] * v, th[3], t);
    for (const [d, ev] of def.echo) this.noiseHit(out, 'bandpass', wh[0] * 0.65, ev * v * (1 + far), wh[2] * 0.8, t + d, 0.7, wh[3] * 0.7);
  },

  // Projectile-connect sounds, tailored per weapon.
  impact(key, v, pan, far) {
    const t = this.ac.currentTime;
    const o = this.out(pan, 0.15);
    const n = 1 - far * 0.6;
    switch (key) {
      case 'pistol': // Gulel stone crack
        this.noiseHit(o, 'bandpass', 1500, 0.75 * v, 0.05, t, 1.5, 650);
        this.tone(o, 'sine', 220, 95, 0.4 * v, 0.06, t);
        this.tone(o, 'triangle', 1400, 900, 0.22 * v * n, 0.035, t);
        break;
      case 'smg': // Baan Varsha quick arrow thunk
        this.noiseHit(o, 'bandpass', 1800, 0.55 * v, 0.04, t, 1.4, 800);
        this.tone(o, 'sine', 240, 110, 0.3 * v, 0.05, t);
        break;
      case 'assault': // Dhanush / Vajra Dhanush solid arrow thunk
      case 'akm':
        this.noiseHit(o, 'lowpass', 950, 0.52 * v, 0.08, t, 1.0);
        this.tone(o, 'sine', 210, 82, 0.42 * v, 0.085, t);
        this.noiseHit(o, 'bandpass', 2600, 0.18 * v * n, 0.03, t, 1.6, 1200);
        break;
      case 'shotgun': // Shila Varsha heavy stone smash
        this.tone(o, 'sine', 155, 48, 0.65 * v, 0.15, t);
        this.noiseHit(o, 'lowpass', 750, 0.6 * v, 0.12, t, 0.8);
        for (let i = 0; i < 3; i++) this.noiseHit(o, 'bandpass', 1100 + Math.random() * 800, 0.18 * v, 0.035, t + 0.008 + i * 0.012, 2);
        break;
      case 'sniper': // Maha Dhanush thunderous pierce + golden ring
        this.tone(o, 'sine', 125, 34, 0.85 * v, 0.24, t);
        this.noiseHit(o, 'lowpass', 850, 0.65 * v, 0.16, t, 0.9);
        this.tone(o, 'triangle', 2200, 1800, 0.18 * v * n, 0.22, t + 0.01);
        break;
      case 'trishul': // Trishul heavy trident pierce
        this.tone(o, 'sine', 140, 42, 0.72 * v, 0.2, t);
        this.tone(o, 'triangle', 1600, 1300, 0.22 * v * n, 0.18, t);
        this.noiseHit(o, 'bandpass', 2400, 0.35 * v, 0.08, t, 1.5, 900);
        break;
      case 'chakra': // Chakra metallic slice ring
        this.tone(o, 'triangle', 1900, 1550, 0.26 * v, 0.14, t);
        this.noiseHit(o, 'highpass', 3200, 0.25 * v, 0.06, t, 1.2);
        this.tone(o, 'sine', 190, 75, 0.35 * v, 0.09, t);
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
        this.tone(o, 'sine', 110, 45, 0.45 * v, 0.13, t);
        this.noiseHit(o, 'lowpass', 500, 0.35 * v, 0.1, t, 0.8);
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
      if (name.startsWith('hit:')) { this.impact(name.slice(4), v, pan, far); return; }
      switch (name) {
        case 'pistol': this.gun(GUNS.pistol, v, pan, far); break;
        case 'smg': this.gun(GUNS.smg, v, pan, far); break;
        case 'rifle': this.gun(GUNS.rifle, v, pan, far); break;
        case 'akm': this.gun(GUNS.akm, v, pan, far); break;
        case 'shotgun': this.gun(GUNS.shotgun, v, pan, far); break;
        case 'sniper': this.gun(GUNS.sniper, v, pan, far); break;
        case 'rocket': {
          // Agni Baan: bow twang + blazing fire arrow whoosh
          const o = this.out(pan, 0.45);
          this.tone(o, 'triangle', 260, 95, 0.45 * v, 0.18, t);
          this.noiseHit(o, 'bandpass', 1400, 0.42 * v, 0.6, t + 0.02, 0.9, 420);
          this.noiseHit(o, 'highpass', 3600, 0.14 * v, 0.45, t + 0.04, 0.6);
          break;
        }
        case 'chakra': {
          const o = this.out(pan, 0.35);
          this.tone(o, 'triangle', 1200, 1650, 0.2 * v, 0.18, t);
          this.tone(o, 'sine', 2400, 2100, 0.1 * v, 0.22, t + 0.03);
          this.noiseHit(o, 'bandpass', 2400, 0.22 * v, 0.16, t, 2, 1100);
          break;
        }
        case 'trishul': {
          const o = this.out(pan, 0.35);
          this.noiseHit(o, 'bandpass', 1800, 0.38 * v, 0.18, t, 1.4, 700);
          this.tone(o, 'triangle', 520, 280, 0.22 * v, 0.2, t);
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
          // Gada impact: earth-shaking bass thud with resonant golden gong ring
          const o = this.out(pan, 0.4);
          this.tone(o, 'sine', 120, 32, 0.95 * v, 0.28, t);
          this.tone(o, 'triangle', 520, 390, 0.28 * v, 0.35, t);
          this.tone(o, 'sine', 780, 640, 0.14 * v, 0.32, t + 0.01);
          this.noiseHit(o, 'lowpass', 1050, 0.65 * v, 0.14, t, 0.9);
          break;
        }
        case 'gada': {
          const o = this.out(pan, 0.35);
          this.noiseHit(o, 'bandpass', 1100, 0.48 * v, 0.16, t, 1.1, 420);
          this.tone(o, 'sine', 165, 52, 0.55 * v, 0.22, t);
          this.tone(o, 'triangle', 460, 320, 0.22 * v, 0.24, t + 0.01);
          break;
        }
        case 'melee': { const o = this.out(pan, 0.15); this.noiseHit(o, 'bandpass', 2000, 0.42 * v, 0.14, t, 1.2, 650); this.tone(o, 'triangle', 180, 75, 0.22 * v, 0.12, t + 0.04); break; }
        case 'spawn': { const o = this.out(pan, 0.4); this.tone(o, 'sine', 300, 900, 0.1 * v, 0.25, t); this.noiseHit(o, 'bandpass', 3000, 0.06 * v, 0.2, t, 1, 800); break; }
        case 'ignite': { const o = this.out(pan, 0.2); this.noiseHit(o, 'bandpass', 700, 0.3 * v, 0.2, t, 0.8, 1400); this.tone(o, 'sawtooth', 100, 60, 0.08 * v, 0.12, t); break; }
        case 'pad': { const o = this.out(pan, 0.3); this.tone(o, 'triangle', 220, 880, 0.2 * v, 0.22, t); this.noiseHit(o, 'highpass', 2000, 0.12 * v, 0.15, t, 0.7); break; }
        case 'wave': { const o = this.out(0, 0.4); this.tone(o, 'triangle', 440, 440, 0.18 * v, 0.15, t); this.tone(o, 'triangle', 660, 660, 0.18 * v, 0.28, t + 0.15); break; }
        case 'shankh': {
          const o = this.out(0, 0.55);
          this.tone(o, 'triangle', 220, 262, 0.24 * v, 0.9, t);
          this.tone(o, 'sine', 440, 524, 0.12 * v, 0.85, t + 0.04);
          this.noiseHit(o, 'bandpass', 620, 0.08 * v, 0.7, t, 2.5);
          break;
        }
        case 'ui': { const o = this.out(0, 0); this.tone(o, 'triangle', 700, 950, 0.08 * v, 0.05, t); break; }
        default: break;
      }
    } catch (e) {
      /* audio is best-effort */
    }
  },
};
