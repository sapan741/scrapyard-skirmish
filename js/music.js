// Background music, composed and synthesised in code (no audio files): a relaxed lobby
// theme and a driving battle theme. A small look-ahead scheduler queues notes on the
// Web Audio clock so timing stays steady even when frames drop.
import { Snd } from './audio.js';
import { store } from './util.js';

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note to Hz

// Chords as MIDI notes, one per bar.
const TRACKS = {
  lobby: {
    bpm: 92,
    level: 0.85,
    // Am7 - Fmaj7 - Cmaj7 - G6
    chords: [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 64]],
    bass: [45, 41, 36, 43],
    drums: { kick: [0, 10], snare: [], hat: [], shaker: [2, 6, 10, 14] },
    pad: true,
    pluck: [0, 3, 6, 8, 11, 14],
    lead: [
      [76, 0, 3], [74, 3, 1], [72, 4, 4], [69, 10, 2], [72, 12, 4],
      [72, 16, 3], [74, 19, 1], [76, 20, 6], [79, 28, 4],
      [79, 32, 3], [77, 35, 1], [76, 36, 4], [72, 42, 2], [74, 44, 4],
      [74, 48, 6], [71, 54, 2], [74, 56, 8],
    ],
  },
  battle: {
    bpm: 128,
    level: 0.75,
    // Am - F - C - G, a driving minor loop
    chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]],
    bass: [45, 41, 48, 43],
    drums: { kick: [0, 6, 8, 11], snare: [4, 12], hat: [0, 2, 4, 6, 8, 10, 12, 14], openHat: [14] },
    pad: false,
    arp: [0, 1, 2, 1, 0, 2, 1, 2],
    lead: [
      [69, 0, 2], [72, 2, 2], [76, 4, 3], [74, 7, 1], [72, 8, 4], [69, 12, 4],
      [72, 16, 2], [77, 18, 2], [76, 20, 4], [72, 24, 4], [69, 28, 4],
      [67, 32, 2], [72, 34, 2], [76, 36, 3], [79, 39, 1], [76, 40, 4], [72, 44, 4],
      [74, 48, 2], [71, 50, 2], [67, 52, 4], [71, 56, 3], [74, 59, 5],
    ],
    leadEvery: 2, // lead plays on alternate loops so it doesn't get tiring
  },
};

// A match is played without music so the weapons stand out ('battle' is silent). For the last
// minute a recorded dhol track (ElevenLabs) loops in; if it has not loaded yet, that minute is silent too.
const RECORDED = { final: 'assets/audio/music-final.mp3' };
const REC_LEVEL = { final: 0.7 }; // kept low so the music sits under the gunfire
const SILENT = new Set(['battle', 'final']);

// The Vanveer theme: a 24 second recorded track that plays from the loading screen and runs on
// into the lobby once. It uses a plain audio element so it can start before the first tap where
// the platform allows that (the Android app); browsers that block it skip it and keep the War Call.
export const Theme = {
  el: null,
  active: false,
  done: false,
  played: false,
  onEnd: null,

  start() {
    if (this.el || this.done || Snd.muted || Music.vol <= 0 || typeof Audio === 'undefined') return;
    const el = new Audio('assets/audio/theme-loading.mp3');
    el.volume = Math.min(1, Music.vol * 1.25);
    el.addEventListener('ended', () => this.stop(true));
    el.addEventListener('playing', () => { this.played = true; });
    this.el = el;
    let p;
    try { p = el.play(); } catch (e) { this.stop(); return; }
    this.active = true;
    if (p && p.then) p.catch(() => this.stop()); // autoplay blocked: behave as if it never started
  },

  // fade out over about half a second (or at once when it ran to the end)
  stop(ended) {
    const el = this.el;
    const was = this.active;
    this.el = null;
    this.active = false;
    this.done = true;
    if (el && !ended) {
      let v = el.volume;
      const t = setInterval(() => {
        v -= 0.08;
        if (v <= 0) { clearInterval(t); try { el.pause(); } catch (e) { /* gone */ } } else el.volume = v;
      }, 40);
    }
    if (was && this.onEnd) this.onEnd();
  },

  setVolume(v) {
    if (!this.el) return;
    if (v <= 0) this.stop(); else this.el.volume = Math.min(1, v * 1.25);
  },
};

export const Music = {
  out: null,
  bufs: {},
  loading: {},
  src: null,
  track: null,
  want: null,
  vol: store.get('musicVol', 0.6),
  step: 0,
  loop: 0,
  next: 0,
  timer: 0,
  duck: 1,

  ensure() {
    const ac = Snd.ac;
    if (!ac || this.out) return !!this.out;
    this.out = ac.createGain();
    this.out.gain.value = 0;
    // gentle lowpass so the music sits under the sound effects
    this.tone = ac.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.frequency.value = 9000;
    this.out.connect(this.tone);
    this.tone.connect(Snd.master || ac.destination);
    return true;
  },

  // fetch and decode the recorded tracks once, after the first tap unlocks audio
  preload() {
    const ac = Snd.ac;
    if (!ac || typeof fetch === 'undefined') return;
    for (const [k, url] of Object.entries(RECORDED)) {
      if (this.loading[k]) continue;
      this.loading[k] = fetch(url)
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .then((raw) => (raw ? ac.decodeAudioData(raw) : null))
        .then((b) => { if (b) this.bufs[k] = b; })
        .catch(() => null);
    }
  },

  stopRec() {
    if (this.src) { try { this.src.stop(Snd.ac.currentTime + 0.6); } catch (e) { /* already stopped */ } this.src = null; }
  },

  // name: 'lobby' | 'battle' | 'final' | null
  play(name) {
    this.want = name;
    if (Theme.active) {
      if (name === 'lobby') return; // the theme is still playing; the lobby music follows it
      Theme.stop(); // leaving the lobby (a match, training) cuts the theme short
    }
    if (!this.ensure()) return;
    if (name === this.track) { this.applyLevel(); return; }
    this.preload();
    const ac = Snd.ac;
    const t = ac.currentTime;
    this.out.gain.cancelScheduledValues(t);
    this.out.gain.setTargetAtTime(0, t, 0.25);
    clearInterval(this.timer);
    this.stopRec();
    this.track = null;
    if (!name) return;
    setTimeout(() => {
      if (this.want !== name) return;
      const buf = this.bufs[name];
      if (buf) {
        // recorded track: one looping source, faded in by applyLevel
        this.track = name;
        const src = ac.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        src.connect(this.out);
        src.start();
        this.src = src;
        this.applyLevel();
        return;
      }
      if (SILENT.has(name)) { this.track = name; return; } // no synthesised music during a match
      this.track = name;
      this.step = 0;
      this.loop = 0;
      this.next = Snd.ac.currentTime + 0.1;
      this.applyLevel();
      clearInterval(this.timer);
      this.timer = setInterval(() => this.schedule(), 25);
    }, 700);
  },

  // keep the music where the player left it after the audio context first unlocks
  resume() { if (this.want && this.track !== this.want) this.play(this.want); },

  setVolume(v) {
    this.vol = v;
    store.set('musicVol', v);
    Theme.setVolume(v);
    this.applyLevel();
  },

  setDuck(k) { this.duck = k; this.applyLevel(); },

  applyLevel() {
    if (!this.out || !Snd.ac) return;
    const tr = TRACKS[this.track];
    const lv = this.src ? REC_LEVEL[this.track] || 0.6 : tr ? tr.level : 0;
    const level = lv * this.vol * this.duck * 0.5;
    this.out.gain.setTargetAtTime(level, Snd.ac.currentTime, 0.4);
  },

  schedule() {
    const ac = Snd.ac;
    const tr = TRACKS[this.track];
    if (!ac || !tr) return;
    if (ac.state !== 'running') return;
    if (this.vol <= 0) { this.next = ac.currentTime + 0.05; return; } // muted: build no notes
    const sixteenth = 60 / tr.bpm / 4;
    // skip ahead if the tab was asleep, rather than firing a burst of old notes
    if (this.next < ac.currentTime - 0.2) this.next = ac.currentTime + 0.05;
    while (this.next < ac.currentTime + 0.12) {
      this.playStep(tr, this.step, this.next, sixteenth);
      this.next += sixteenth;
      this.step = (this.step + 1) % 64;
      if (this.step === 0) this.loop++;
    }
  },

  playStep(tr, step, t, dur) {
    const bar = Math.floor(step / 16);
    const s = step % 16;
    const chord = tr.chords[bar];
    const d = tr.drums;
    if (d.kick.includes(s)) this.kick(t, tr.pad ? 0.5 : 0.9);
    if (d.snare.includes(s)) this.snare(t);
    if (d.hat.includes(s)) this.hat(t, s % 4 === 2 ? 0.12 : 0.07, 0.03);
    if (d.openHat && d.openHat.includes(s)) this.hat(t, 0.08, 0.14);
    if (d.shaker && d.shaker.includes(s)) this.hat(t, 0.05, 0.05);
    // bass
    if (tr.pad) {
      if (s === 0 || s === 10) this.bass(NOTE(tr.bass[bar]), t, dur * (s === 0 ? 9 : 5), 0.22);
    } else if (s % 2 === 0) {
      const oct = s === 6 || s === 14 ? 12 : 0;
      this.bass(NOTE(tr.bass[bar] + oct), t, dur * 1.6, 0.26);
    }
    if (tr.pad && s === 0) for (const n of chord) this.pad(NOTE(n), t, dur * 16);
    if (tr.pluck && tr.pluck.includes(s)) this.pluck(NOTE(chord[(s / 3 | 0) % chord.length] + 12), t, 0.06);
    if (tr.arp) this.pluck(NOTE(chord[tr.arp[s % tr.arp.length]] + 12), t, s % 4 === 0 ? 0.07 : 0.045);
    if (tr.lead && (!tr.leadEvery || this.loop % tr.leadEvery === 1)) {
      for (const [n, at, len] of tr.lead) if (at === step) this.lead(NOTE(n), t, dur * len, tr.pad ? 0.07 : 0.06);
    }
  },

  // ---------- instruments ----------
  env(g, t, a, peak, dur) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  },

  osc(type, f, t, dur, peak, attack = 0.005, filter = null) {
    const ac = Snd.ac;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    const g = ac.createGain();
    this.env(g, t, attack, peak, dur);
    if (filter) {
      const fl = ac.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.setValueAtTime(filter, t);
      o.connect(fl);
      fl.connect(g);
    } else o.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + dur + 0.05);
    return o;
  },

  kick(t, v) {
    const ac = Snd.ac;
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(130, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    const g = ac.createGain();
    this.env(g, t, 0.004, 0.9 * v, 0.24);
    o.connect(g);
    g.connect(this.out);
    o.start(t);
    o.stop(t + 0.3);
  },

  noise(t, type, freq, v, dur, q = 0.8) {
    const ac = Snd.ac;
    if (!Snd.noise) return;
    const src = ac.createBufferSource();
    src.buffer = Snd.noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ac.createGain();
    this.env(g, t, 0.002, v, dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.out);
    src.start(t, Math.random(), dur + 0.05);
  },

  snare(t) {
    this.noise(t, 'bandpass', 1900, 0.38, 0.16, 0.7);
    this.osc('triangle', 190, t, 0.08, 0.2);
  },

  hat(t, v, dur) { this.noise(t, 'highpass', 8000, v, dur, 0.5); },

  bass(f, t, dur, v) {
    this.osc('sawtooth', f, t, dur, v, 0.008, 420);
    this.osc('sine', f / 2, t, dur, v * 0.8, 0.008);
  },

  pad(f, t, dur) {
    this.osc('sawtooth', f * 1.003, t, dur, 0.035, 0.6, 1400);
    this.osc('sawtooth', f * 0.997, t, dur, 0.035, 0.6, 1400);
  },

  pluck(f, t, v) { this.osc('triangle', f, t, 0.22, v, 0.003, 3200); },

  lead(f, t, dur, v) {
    this.osc('square', f, t, dur, v, 0.02, 2600);
    this.osc('sine', f * 2, t, dur * 0.8, v * 0.35, 0.02);
  },
};
