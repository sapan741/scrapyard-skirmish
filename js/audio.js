import { store, clamp } from './util.js';
import { G, cam } from './state.js';

// Procedural audio engine: layered synthesis, stereo panning, distance colouring and reverb.
// No audio files are loaded, so nothing needs licensing and the game stays tiny.

// Per-weapon voice: crack (transient), body (filtered noise), thump (pitched low end), tail (echo).
const GUNS = {
  pistol: { crack: [5200, 0.35, 0.03], body: [2600, 0.5, 0.09], thump: [220, 70, 0.35, 0.08], tail: [900, 0.12, 0.35], mech: 0 },
  smg: { crack: [6000, 0.25, 0.02], body: [3200, 0.32, 0.05], thump: [260, 90, 0.18, 0.05], tail: [1100, 0.06, 0.2], mech: 0.05 },
  rifle: { crack: [5000, 0.35, 0.025], body: [2200, 0.45, 0.08], thump: [170, 55, 0.4, 0.09], tail: [800, 0.1, 0.4], mech: 0.06 },
  shotgun: { crack: [4200, 0.45, 0.04], body: [1300, 0.75, 0.2], thump: [120, 40, 0.7, 0.2], tail: [600, 0.18, 0.7], mech: 0 },
  sniper: { crack: [6500, 0.6, 0.04], body: [1700, 0.8, 0.22], thump: [110, 35, 0.75, 0.25], tail: [500, 0.25, 1.1], mech: 0 },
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
    const p = 1 + (Math.random() - 0.5) * 0.12;
    const out = this.out(pan, 0.35 + far * 0.6);
    const crackVol = def.crack[1] * v * (1 - far * 0.8);
    if (crackVol > 0.01) this.noiseHit(out, 'highpass', def.crack[0] * p, crackVol, def.crack[2], t, 0.7);
    this.noiseHit(out, 'lowpass', def.body[0] * p * (1 - far * 0.5), def.body[1] * v, def.body[2], t, 0.9, def.body[0] * 0.35);
    this.tone(out, 'sine', def.thump[0] * p, def.thump[1], def.thump[2] * v, def.thump[3], t);
    this.noiseHit(out, 'bandpass', def.tail[0] * p, def.tail[1] * v * (1 + far), def.tail[2], t + 0.01, 0.6);
    if (def.mech) this.tone(out, 'square', 2400 * p, 1800, def.mech * v, 0.018, t + 0.03);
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
  play(name, vol = 1, x = null) {
    if (!this.ac || this.muted || vol <= 0.02) return;
    if (G.sndBudget <= 0) return;
    G.sndBudget--;
    const v = clamp(vol, 0, 1);
    const pan = x == null ? 0 : clamp((x - cam.x) / 700, -0.9, 0.9);
    const far = x == null ? 0 : clamp(Math.abs(x - cam.x) / 1400, 0, 1);
    const t = this.ac.currentTime;
    try {
      switch (name) {
        case 'pistol': this.gun(GUNS.pistol, v, pan, far); break;
        case 'smg': this.gun(GUNS.smg, v, pan, far); break;
        case 'rifle': this.gun(GUNS.rifle, v, pan, far); break;
        case 'shotgun': this.gun(GUNS.shotgun, v, pan, far); break;
        case 'sniper': this.gun(GUNS.sniper, v, pan, far); break;
        case 'rocket': {
          const o = this.out(pan, 0.4);
          this.noiseHit(o, 'bandpass', 900, 0.6 * v, 0.6, t, 0.6, 260);
          this.tone(o, 'sawtooth', 140, 50, 0.18 * v, 0.45, t);
          this.noiseHit(o, 'lowpass', 400, 0.4 * v, 0.9, t + 0.05, 0.5);
          break;
        }
        case 'flame': {
          const o = this.out(pan, 0.15);
          this.noiseHit(o, 'bandpass', 450 + Math.random() * 200, 0.18 * v, 0.12, t, 0.5);
          break;
        }
        case 'rail': {
          const o = this.out(pan, 0.5);
          this.tone(o, 'sawtooth', 2400, 180, 0.22 * v, 0.4, t);
          this.tone(o, 'sine', 900, 3200, 0.12 * v, 0.12, t);
          this.noiseHit(o, 'highpass', 5000, 0.3 * v, 0.18, t, 0.7);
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
        case 'headshot': {
          const o = this.out(pan, 0.3);
          this.tone(o, 'sine', 2600, 2500, 0.16 * v, 0.25, t);
          this.tone(o, 'triangle', 3900, 3800, 0.06 * v, 0.18, t);
          break;
        }
        case 'hurt': {
          const o = this.out(0, 0);
          this.noiseHit(o, 'lowpass', 600, 0.28 * v, 0.09, t, 1.2);
          this.tone(o, 'sine', 160, 90, 0.18 * v, 0.12, t);
          break;
        }
        case 'kill': {
          const o = this.out(0, 0.4);
          this.tone(o, 'triangle', 880, 880, 0.16 * v, 0.09, t);
          this.tone(o, 'triangle', 1320, 1320, 0.16 * v, 0.12, t + 0.08);
          this.tone(o, 'sine', 1760, 1760, 0.1 * v, 0.25, t + 0.16);
          break;
        }
        case 'death': {
          const o = this.out(pan, 0.4);
          this.noiseHit(o, 'lowpass', 700, 0.4 * v, 0.3, t, 0.8, 200);
          this.tone(o, 'sawtooth', 220, 55, 0.15 * v, 0.35, t);
          break;
        }
        case 'throw': { const o = this.out(pan, 0.1); this.noiseHit(o, 'bandpass', 1400, 0.22 * v, 0.14, t, 1.5, 700); break; }
        case 'bounce': { const o = this.out(pan, 0.15); this.tone(o, 'triangle', 420, 300, 0.12 * v, 0.05, t); this.noiseHit(o, 'bandpass', 1200, 0.08 * v, 0.03, t, 2); break; }
        case 'beep': { const o = this.out(pan, 0.2); this.tone(o, 'square', 1800, 1800, 0.12 * v, 0.07, t); this.tone(o, 'square', 1800, 1800, 0.12 * v, 0.07, t + 0.12); break; }
        case 'gas': { const o = this.out(pan, 0.4); this.noiseHit(o, 'highpass', 2200, 0.3 * v, 1.0, t, 0.5); break; }
        case 'punch': { const o = this.out(pan, 0.2); this.tone(o, 'sine', 120, 45, 0.6 * v, 0.16, t); this.noiseHit(o, 'lowpass', 1400, 0.5 * v, 0.1, t, 1); this.noiseHit(o, 'highpass', 3500, 0.15 * v, 0.03, t, 0.7); break; }
        case 'melee': { const o = this.out(pan, 0.1); this.noiseHit(o, 'bandpass', 2600, 0.3 * v, 0.09, t, 1.5, 900); this.tone(o, 'sine', 140, 70, 0.15 * v, 0.08, t + 0.05); break; }
        case 'spawn': { const o = this.out(pan, 0.4); this.tone(o, 'sine', 300, 900, 0.1 * v, 0.25, t); this.noiseHit(o, 'bandpass', 3000, 0.06 * v, 0.2, t, 1, 800); break; }
        case 'ignite': { const o = this.out(pan, 0.2); this.noiseHit(o, 'bandpass', 700, 0.3 * v, 0.2, t, 0.8, 1400); this.tone(o, 'sawtooth', 100, 60, 0.08 * v, 0.12, t); break; }
        case 'pad': { const o = this.out(pan, 0.3); this.tone(o, 'triangle', 220, 880, 0.2 * v, 0.22, t); this.noiseHit(o, 'highpass', 2000, 0.12 * v, 0.15, t, 0.7); break; }
        case 'wave': { const o = this.out(0, 0.4); this.tone(o, 'triangle', 440, 440, 0.18 * v, 0.15, t); this.tone(o, 'triangle', 660, 660, 0.18 * v, 0.28, t + 0.15); break; }
        case 'ui': { const o = this.out(0, 0); this.tone(o, 'triangle', 700, 950, 0.08 * v, 0.05, t); break; }
        default: break;
      }
    } catch (e) {
      /* audio is best-effort */
    }
  },
};
