# -*- coding: utf-8 -*-
"""Refined ambient bed, generated from code (no samples, no rights issues): soft felt-piano arpeggio + warm pad + sub,
a swell into the closing scene and a low impact on the logo.   python music_v3.py <dur> <out.wav> <t_end_scene> <t_logo>"""
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt

SR = 48000
DUR, OUT, T5, T6 = float(sys.argv[1]), sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
T2, T3, T4 = 2.8, 10.0, 13.6
N = int(DUR * SR); t = np.arange(N) / SR
rng = np.random.default_rng(11)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
BEAT = 60 / 72; BAR = 4 * BEAT; STEP = BEAT / 2
CH = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]      # Am  F  C  G
mix = np.zeros(N)


def add(sig, t0):
    i = int(t0 * SR)
    if 0 <= i < N: mix[i:i + len(sig)] += sig[:N - i]


def sm(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


nb = int(DUR / BAR) + 2
for b in range(nb):
    r, th, fi = CH[b % 4]; t0 = b * BAR
    # warm pad (slow attack/release) + sub
    L = BAR + 1.3; tt = np.arange(int(L * SR)) / SR
    env = sm(tt / 1.1) * (1 - sm((tt - BAR) / 1.3))
    pad = np.zeros_like(tt)
    for m, a in ((r - 12, .030), (th - 12, .024), (fi - 12, .024), (r, .018), (th, .016), (fi, .016)):
        f = hz(m)
        pad += a * (np.sin(2 * np.pi * f * tt) + .5 * np.sin(2 * np.pi * f * 1.0025 * tt) + .25 * np.sin(2 * np.pi * f * .9975 * tt))
    add(pad * env, t0)
    sub = np.sin(2 * np.pi * hz(r - 24) * tt) * env * .11
    add(sub, t0)
    # felt-piano arpeggio, density follows the story
    tones = [r, th, fi, r + 12, th + 12, fi + 12]
    pat = [0, 2, 3, 2, 4, 3, 2, 1]
    for k in range(8):
        ts = t0 + k * STEP
        if ts >= DUR - .5: continue
        if ts < T2: on = k in (0, 4); vel = .55
        elif ts < T3: on = k in (0, 2, 4, 6); vel = .8
        elif ts < T4: on = True; vel = 1.0
        elif ts < T5: on = k in (0, 2, 4, 6); vel = .72
        elif ts < T6: on = True; vel = 1.05
        else: on = k in (0, 4); vel = .6
        if not on: continue
        ts += rng.uniform(-.008, .008)
        m = tones[pat[k]] + (12 if ts > T5 and k % 2 == 0 else 0)
        f = hz(m + 12); u = np.arange(int(2.2 * SR)) / SR
        v = (np.sin(2 * np.pi * f * u) + .42 * np.sin(4 * np.pi * f * u) + .18 * np.sin(6 * np.pi * f * u) + .07 * np.sin(8 * np.pi * f * u))
        v *= np.exp(-u * 2.8) * np.minimum(1, u / .004) * .085 * vel * rng.uniform(.85, 1.0)
        add(v, ts)

# swell into the closing scene
a, b_ = T5 + 2.4, T6
m = (t >= a) & (t < b_)
noise = sosfilt(butter(4, 1800, 'hp', fs=SR, output='sos'), rng.standard_normal(N))
sw = np.zeros(N); sw[m] = ((t[m] - a) / (b_ - a)) ** 2.2
mix += noise * sw * .045
# low impact on the logo + a bright, soft bell
u = np.arange(int(3.5 * SR)) / SR
add(np.sin(2 * np.pi * (46 + 40 * np.exp(-u * 9)) * u) * np.exp(-u * 1.6) * .30, T6 + .05)
bell = sum(np.sin(2 * np.pi * hz(mm) * u) * g for mm, g in ((81, .05), (88, .03), (93, .02))) * np.exp(-u * 1.5)
add(bell, T6 + .95)
# final chord (Am add9 → open) holds under the logo and call to action
L = DUR - T6 + 1.0; tt = np.arange(int(L * SR)) / SR; env = sm(tt / 1.4)
fin = sum(a_ * np.sin(2 * np.pi * hz(m_) * tt) for m_, a_ in ((45, .05), (57, .04), (64, .03), (69, .03), (71, .02)))
add(fin * env, T6)

# space: synthetic reverb tail
IR = rng.standard_normal(int(2.6 * SR)) * np.exp(-np.arange(int(2.6 * SR)) / SR / .6)
IR /= np.sqrt((IR ** 2).sum())
wet = fftconvolve(mix, IR)[:N]
out = .78 * mix + .55 * wet
out *= sm(t / 1.2) * (1 - sm((t - (DUR - 2.4)) / 2.4))
out /= np.abs(out).max() * 1.08
wavfile.write(OUT, SR, (out * 32767).astype(np.int16))
print('music ✓', DUR)
