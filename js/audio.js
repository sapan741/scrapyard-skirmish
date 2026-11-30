import { store, clamp } from './util.js';
import { G } from './state.js';

// Procedural sound: no audio assets to load or license.
export const Snd = {
  ac: null,
  master: null,
  noise: null,
  jetGain: null,
  muted: store.get('muted', false),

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
      this.master = ac.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(ac.destination);
      const len = ac.sampleRate;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = buf;
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const f = ac.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = 800;
      f.Q.value = 0.8;
      this.jetGain = ac.createGain();
      this.jetGain.gain.value = 0;
      src.connect(f);
      f.connect(this.jetGain);
      this.jetGain.connect(this.master);
      src.start();
    } catch (e) {
      this.ac = null;
    }
  },

  setMuted(m) {
    this.muted = m;
    store.set('muted', m);
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  },

  setJet(level) {
    if (!this.jetGain) return;
    const k = typeof level === 'number' ? level : level ? 1 : 0;
    const t = this.ac.currentTime;
    this.jetGain.gain.setTargetAtTime(!this.muted ? 0.17 * k : 0, t, 0.04);
  },

  silence() {
    this.setJet(false);
  },

  burst(freq, dur, vol, type = 'lowpass', q = 1, delay = 0) {
    const ac = this.ac;
    const t = ac.currentTime + delay;
    const src = ac.createBufferSource();
    src.buffer = this.noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t, Math.random() * 0.5, dur + 0.05);
  },

  tone(f0, f1, dur, vol, wave = 'square', delay = 0) {
    const ac = this.ac;
    const t = ac.currentTime + delay;
    const o = ac.createOscillator();
    o.type = wave;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  },

  play(name, vol = 1) {
    if (!this.ac || this.muted || vol <= 0.02) return;
    if (G.sndBudget <= 0) return;
    G.sndBudget--;
    const v = clamp(vol, 0, 1);
    try {
      switch (name) {
        case 'pistol': this.burst(2600, 0.1, 0.5 * v); this.tone(380, 90, 0.07, 0.12 * v); break;
        case 'smg': this.burst(3200, 0.06, 0.35 * v); this.tone(300, 120, 0.04, 0.08 * v); break;
        case 'rifle': this.burst(2000, 0.1, 0.45 * v); this.tone(220, 70, 0.08, 0.14 * v); break;
        case 'shotgun': this.burst(1200, 0.28, 0.7 * v); this.tone(140, 40, 0.18, 0.25 * v); break;
        case 'sniper': this.burst(1600, 0.45, 0.8 * v); this.tone(180, 40, 0.3, 0.3 * v, 'sawtooth'); break;
        case 'rocket': this.burst(600, 0.5, 0.5 * v, 'bandpass', 0.7); this.tone(160, 60, 0.4, 0.15 * v, 'sawtooth'); break;
        case 'flame': this.burst(500, 0.08, 0.12 * v, 'bandpass', 0.5); break;
        case 'rail': this.tone(1800, 200, 0.35, 0.22 * v, 'sawtooth'); this.burst(4000, 0.15, 0.3 * v, 'highpass'); break;
        case 'boom': this.burst(320, 0.9, 1.0 * v); this.tone(90, 25, 0.7, 0.5 * v, 'sine'); break;
        case 'click': this.tone(1400, 900, 0.03, 0.15 * v); break;
        case 'reload': this.tone(700, 500, 0.05, 0.12 * v); this.tone(900, 700, 0.05, 0.12 * v, 'square', 0.18); break;
        case 'swap': this.tone(500, 800, 0.05, 0.1 * v); break;
        case 'pickup': this.tone(600, 1200, 0.12, 0.18 * v, 'triangle'); this.tone(900, 1600, 0.1, 0.12 * v, 'triangle', 0.08); break;
        case 'health': this.tone(500, 900, 0.18, 0.18 * v, 'sine'); break;
        case 'hit': this.tone(1700, 1300, 0.04, 0.14 * v, 'triangle'); break;
        case 'kill': this.tone(880, 880, 0.08, 0.2 * v, 'triangle'); this.tone(1320, 1320, 0.14, 0.2 * v, 'triangle', 0.08); break;
        case 'death': this.burst(900, 0.3, 0.4 * v); this.tone(300, 60, 0.3, 0.2 * v, 'sawtooth'); break;
        case 'throw': this.burst(1500, 0.12, 0.2 * v, 'bandpass', 1.5); break;
        case 'bounce': this.tone(260, 200, 0.04, 0.12 * v, 'triangle'); break;
        case 'beep': this.tone(1500, 1500, 0.08, 0.2 * v, 'square'); break;
        case 'gas': this.burst(2500, 0.8, 0.25 * v, 'highpass'); break;
        case 'melee': this.burst(2500, 0.08, 0.3 * v, 'bandpass', 2); break;
        case 'spawn': this.tone(300, 900, 0.2, 0.1 * v, 'sine'); break;
        case 'wave': this.tone(440, 440, 0.15, 0.2 * v, 'triangle'); this.tone(660, 660, 0.25, 0.2 * v, 'triangle', 0.15); break;
        case 'ignite': this.burst(700, 0.18, 0.25 * v, 'bandpass', 0.8); this.tone(120, 60, 0.12, 0.08 * v, 'sawtooth'); break;
        case 'pad': this.tone(220, 880, 0.22, 0.2 * v, 'triangle'); this.burst(2000, 0.15, 0.15 * v, 'highpass'); break;
        case 'ui': this.tone(700, 900, 0.05, 0.1 * v, 'triangle'); break;
        default: break;
      }
    } catch (e) {
      /* audio is best-effort */
    }
  },
};
