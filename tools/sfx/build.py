"""Build Vanveer weapon and game sounds from the two free CC0 packs.

usage: python3 -I build.py <firearm_dir> <combat_dir> <out_dir>
Writes mono 44.1 kHz MP3s named sfx-<name>.mp3 (and sfx-<name>-2.mp3 ... for variants).
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from scipy import signal

SR = 48000
FIRE, COMBAT, OUT = (Path(p) for p in sys.argv[1:4])
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(7)


def load(path):
    raw = subprocess.run(
        ['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
        capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(np.float64)


def fire(gun, code):
    return load(FIRE / gun / f'{code}.wav')


def combat(name):
    hits = [p for p in COMBAT.rglob('*.wav') if p.name.startswith(name)]
    if not hits:
        raise SystemExit(f'missing combat sound {name}')
    x = load(sorted(hits)[0])
    # trim leading silence so the sound starts on the frame the weapon fires
    i = int(np.argmax(np.abs(x) > np.abs(x).max() * 0.05))
    return x[max(0, i - int(0.002 * SR)):]


def shots(x, n=3, min_gap=0.3):
    """onsets (samples) of the n loudest, most isolated transients"""
    env = np.abs(x)
    env = signal.convolve(env, np.ones(48) / 48, mode='same')
    peaks, _ = signal.find_peaks(env, height=env.max() * 0.35, distance=int(min_gap * SR))
    scored = []
    for p in peaks:
        before = env[max(0, p - int(0.12 * SR)):max(1, p - int(0.01 * SR))].max(initial=0)
        scored.append((env[p] - 1.5 * before, p))
    scored.sort(reverse=True)
    out = []
    for _, p in scored[:n]:
        thr = env[p] * 0.08
        o = p
        while o > 0 and env[o] > thr and p - o < int(0.03 * SR):
            o -= 1
        out.append(max(0, o - int(0.002 * SR)))
    return out


def cut(x, start, length, tail=0.55):
    n = int(length * SR)
    y = np.zeros(n)
    seg = x[start:start + n]
    y[:len(seg)] = seg
    fi = int(0.0015 * SR)
    y[:fi] *= np.linspace(0, 1, fi)
    k = int(n * tail)
    y[n - k:] *= np.exp(-np.linspace(0, 5, k))
    return y


def take(x, start_s, length, tail=0.55):
    return cut(x, int(start_s * SR), length, tail)


def first_onset(x):
    return shots(x, 1)[0]


def thump(f0, f1, dur, amp=1.0):
    t = np.arange(int(dur * SR)) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return amp * np.sin(ph) * np.exp(-t * (5 / dur))


def noise_band(dur, lo, hi, amp=1.0, attack=0.01, shape=3.0, sweep=None):
    n = int(dur * SR)
    w = rng.standard_normal(n)
    if sweep:  # time-varying band: process in blocks
        out = np.zeros(n)
        blk = 1024
        for i in range(0, n, blk):
            fr = i / n
            l = lo + (sweep[0] - lo) * fr
            h = hi + (sweep[1] - hi) * fr
            b, a = signal.butter(2, [max(20, l), min(SR / 2 - 100, h)], btype='band', fs=SR)
            out[i:i + blk] = signal.lfilter(b, a, w[max(0, i - 256):i + blk])[-len(w[i:i + blk]):]
        w = out
    else:
        b, a = signal.butter(2, [lo, hi], btype='band', fs=SR)
        w = signal.lfilter(b, a, w)
    t = np.arange(n) / n
    env = np.minimum(1, t * dur / max(attack, 1e-4)) * (1 - t) ** shape
    w = w / (np.abs(w).max() + 1e-9)
    return amp * w * env


def twang(f0, dur, amp=1.0, bright=0.5):
    """plucked string (Karplus-Strong)"""
    n = int(dur * SR)
    p = int(SR / f0)
    buf = rng.uniform(-1, 1, p)
    out = np.zeros(n)
    for i in range(n):
        out[i] = buf[i % p]
        nxt = buf[(i + 1) % p]
        buf[i % p] = 0.996 * ((1 - bright) * buf[i % p] + bright * nxt) if bright < 1 else buf[i % p]
        buf[i % p] = 0.5 * (out[i] + nxt) * 0.995
    return amp * out / (np.abs(out).max() + 1e-9)


def pitch(x, ratio):
    """ratio < 1 lowers the pitch (and lengthens)"""
    return signal.resample(x, int(len(x) / ratio))


def mix(length, *parts):
    n = int(length * SR)
    y = np.zeros(n)
    for item in parts:
        if isinstance(item, tuple):
            sig, at, g = item
        else:
            sig, at, g = item, 0.0, 1.0
        o = int(at * SR)
        m = min(len(sig), n - o)
        if m > 0:
            y[o:o + m] += g * sig[:m]
    return y


def hp(x, f):
    b, a = signal.butter(2, f, btype='high', fs=SR)
    return signal.lfilter(b, a, x)


def lp(x, f):
    b, a = signal.butter(2, f, btype='low', fs=SR)
    return signal.lfilter(b, a, x)


def norm(x, peak=0.89):
    return x * (peak / (np.abs(x).max() + 1e-9))


def master(x, drive=1.6, length=None, tail=0.4):
    x = hp(x, 32)
    x = norm(x, 1.0)
    x = np.tanh(drive * x) / np.tanh(drive)
    if length:
        x = cut(x, 0, length, tail)
    n = int(0.004 * SR)
    x[-n:] *= np.linspace(1, 0, n)
    return norm(x)


made = {}


def save(name, x):
    path = OUT / f'sfx-{name}.mp3'
    pcm = (np.clip(x, -1, 1) * 32767).astype('<i2').tobytes()
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-',
                    '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-q:a', '3', str(path)], input=pcm, check=True)
    made[name] = round(len(x) / SR, 3)


def gun(name, srcs, length, sub=(120, 48, 0.09, 0.5), drive=1.6, tail=0.5, low=None):
    """srcs: list of (gun_folder, file_code); one variant per isolated shot found across them"""
    takes = []
    for folder, code in srcs:
        x = fire(folder, code)
        for o in shots(x, 3):
            takes.append(cut(x, o, length + 0.05, tail))
    takes = takes[:3]
    for i, t in enumerate(takes):
        if low:
            t = t + low * lp(t, 180)
        parts = [t]
        if sub:
            parts.append((thump(sub[0] * (1 + 0.04 * i), sub[1], sub[2]), 0.0, sub[3]))
        y = master(mix(length, *parts), drive, length, tail)
        save(name if i == 0 else f'{name}-{i + 1}', y)


# ---------------------------------------------------------------- guns (real recordings)
gun('pistol', [('Walther PPQ', 'X_39P'), ('1911', 'A_42P')], 0.5, sub=(140, 55, 0.07, 0.35))
gun('smg', [('Carl Gustav M45', 'G_31P'), ('PPSh', 'P_30P')], 0.2, sub=(150, 60, 0.05, 0.3), tail=0.7)
gun('rifle', [('AR-15', 'D_32P')], 0.32, sub=(130, 50, 0.06, 0.35), tail=0.65)
gun('akm', [('AK-47', 'C_28P')], 0.36, sub=(115, 45, 0.07, 0.45), tail=0.6)
gun('shotgun', [('Nova', 'O_21P'), ('Model 12', 'K_22P')], 0.85, sub=(95, 38, 0.14, 0.7), drive=2.0, low=0.6)
gun('sniper', [('Mosin Nagant', 'M_21P'), ('Tikka', 'W_29P')], 1.5, sub=(85, 32, 0.2, 0.8), drive=2.2, tail=0.75, low=0.8)

# ---------------------------------------------------------------- explosions
lfe = combat('low_frequency_explosion_000')
crunch = combat('explosion_crunch_004')
crunch2 = combat('explosion_crunch_001')
blast = combat('BlastImpact_01')
save('boom', master(mix(2.0, (lfe, 0, 1.0), (crunch, 0.0, 0.8), (thump(70, 28, 0.35), 0, 0.8)), 2.2, 2.0, 0.7))
save('boom-2', master(mix(2.0, (lfe, 0, 0.9), (crunch2, 0.0, 0.9), (blast, 0, 0.4), (thump(64, 26, 0.35), 0, 0.8)), 2.2, 2.0, 0.7))

# ---------------------------------------------------------------- launchers
m12 = fire('Model 12', 'K_17P')
o = first_onset(m12)
tube = pitch(cut(m12, o, 0.5, 0.6), 0.62)
motor = noise_band(1.0, 500, 2400, 0.55, attack=0.06, shape=1.6, sweep=(260, 900))
save('rocket', master(mix(1.0, (tube, 0, 0.9), (thump(90, 34, 0.22), 0, 0.9), (motor, 0.04, 0.7)), 1.8, 1.0, 0.6))

moss = fire('Mossberg', 'N_26P')
o = first_onset(moss)
mort = pitch(cut(moss, o, 0.45, 0.6), 0.5)
save('mortar', master(mix(0.8, (mort, 0, 0.8), (thump(150, 55, 0.18), 0, 1.0), (noise_band(0.5, 200, 900, 0.25, attack=0.02, shape=2), 0.05, 1)), 2.0, 0.8, 0.6))

hshot = combat('HeavyShot_02')
save('horncannon', master(mix(0.38, (hshot, 0, 0.9), (pitch(cut(fire('Nova', 'O_17P'), first_onset(fire('Nova', 'O_17P')), 0.35, 0.6), 0.8), 0, 0.6), (thump(110, 45, 0.1), 0, 0.6)), 1.8, 0.38, 0.6))

# ---------------------------------------------------------------- energy
lr = combat('Laser Rifle 2')
zap = combat('HeavyZap')
save('rail', master(mix(0.8, (lr, 0, 0.9), (zap, 0.0, 0.6), (thump(200, 60, 0.12), 0, 0.5)), 1.6, 0.8, 0.6))

sl = combat('slime_000')
lp1 = combat('Laser Pistol 3')
save('stinger', master(mix(0.32, (lp1, 0, 0.7), (pitch(sl, 1.4), 0.0, 0.8)), 1.5, 0.32, 0.6))

# ---------------------------------------------------------------- hero weapons
heavy = combat('impact_punch_heavy_000')
earth = combat('Earth Spell Impact 1')
swing = noise_band(0.28, 180, 900, 0.7, attack=0.12, shape=1.2, sweep=(120, 500))
save('gada', master(mix(0.6, (swing, 0, 0.8), (earth, 0.05, 0.6), (heavy, 0.04, 0.9), (thump(95, 40, 0.15), 0.05, 0.6)), 1.8, 0.6, 0.6))

wind = combat('Wind Spell Impact 3')
ring = mix(0.5, *[(np.sin(2 * np.pi * f * np.arange(int(0.5 * SR)) / SR) * np.exp(-np.arange(int(0.5 * SR)) / SR * 9), 0, a)
                 for f, a in ((1320, 0.25), (1975, 0.15), (2637, 0.08))])
slice_ = combat('knife_slice_')
save('chakra', master(mix(0.5, (slice_, 0, 0.7), (wind, 0.0, 0.5), (ring, 0.01, 0.6)), 1.4, 0.5, 0.6))

wind5 = combat('Wind Spell Impact 5')
crack = cut(fire('AR-15', 'D_32P'), first_onset(fire('AR-15', 'D_32P')), 0.3, 0.7)
save('trishul', master(mix(0.75, (wind5, 0, 0.8), (pitch(crack, 0.85), 0.02, 0.55), (thump(120, 45, 0.12), 0.02, 0.5)), 1.7, 0.75, 0.6))

s1, s2 = combat('knife_slice_'), combat('knife_slice2')
save('katar', master(mix(0.34, (s1, 0, 0.9), (s2, 0.05, 0.7)), 1.5, 0.34, 0.6))

tw = twang(98, 0.45, 1.0, 0.5)
air = noise_band(0.3, 1500, 6000, 0.35, attack=0.005, shape=3)
save('warbow', master(mix(0.45, (tw, 0, 0.8), (air, 0.01, 0.6), (thump(160, 70, 0.05), 0, 0.4)), 1.4, 0.45, 0.6))

# ---------------------------------------------------------------- feedback and pickups
save('hit', master(mix(0.12, (combat('SmallImpact_01'), 0, 0.8), (thump(900, 600, 0.04), 0, 0.25)), 1.3, 0.12, 0.6))
save('pickup', master(combat('Retro Charge StereoUP 01'), 1.2, 0.45, 0.6))
save('health', master(combat('Healing Spell Impact 4'), 1.2, 0.8, 0.6))
save('ignite', master(mix(0.5, (combat('Fire Spell Impact 2'), 0, 0.7), (noise_band(0.4, 300, 2500, 0.4, attack=0.03, shape=2), 0, 1)), 1.3, 0.5, 0.6))
save('punch', master(mix(0.45, (combat('impact_punch_heavy_002'), 0, 1.0), (thump(110, 45, 0.08), 0, 0.5)), 1.8, 0.45, 0.6))

print(json.dumps(made, indent=0))
