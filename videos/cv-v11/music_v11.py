# -*- coding: utf-8 -*-
"""Upbeat TikTok-style bed generated from code (no samples, no rights): kick / clap / hats / bass / pluck arp, drop at S2, impact at the dark switch, final hit.
   python music_v9.py <dur> <out.wav> <ignored> <ignored>"""
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt
SR = 48000
DUR, OUT = float(sys.argv[1]), sys.argv[2]
T2, T3, T4 = 3.8, 10.4, 16.0
N = int(DUR * SR); t = np.arange(N) / SR
rng = np.random.default_rng(5)
mix = np.zeros(N)
def add(x, t0, g=1.0):
    i = int(t0 * SR)
    if i >= N: return
    x = x[:N - i]; mix[i:i + len(x)] += x * g
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
BPM = 112; BEAT = 60 / BPM; S16 = BEAT / 4
def lp(x, f, o=2): return sosfilt(butter(o, f, 'lp', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'hp', fs=SR, output='sos'), x)
def bp(x, a, b): return sosfilt(butter(2, [a, b], 'bp', fs=SR, output='sos'), x)
def kick():
    u = np.arange(int(.32 * SR)) / SR
    return np.sin(2 * np.pi * (48 * u + 110 * (1 - np.exp(-u * 28)) / 28 * 0 + 95 * np.exp(-u * 22) / 22 * 1)) * np.exp(-u * 9) * .95 if False else np.sin(2 * np.pi * np.cumsum(46 + 120 * np.exp(-u * 30)) / SR) * np.exp(-u * 8)
def clap():
    u = np.arange(int(.2 * SR)) / SR
    n = bp(rng.standard_normal(len(u)), 900, 4200)
    return n * (np.exp(-u * 26) + .6 * np.exp(-((u - .012) * 90) ** 2)) * .55
def hat(open_=False):
    u = np.arange(int((.16 if open_ else .05) * SR)) / SR
    return hp(rng.standard_normal(len(u)), 7500) * np.exp(-u * (22 if open_ else 80)) * .22
def pluck(m, d=.28):
    u = np.arange(int(d * SR)) / SR; f = hz(m)
    w = np.sin(2 * np.pi * f * u) + .5 * np.sin(4 * np.pi * f * u) + .25 * np.sin(6 * np.pi * f * u)
    return w * np.exp(-u * 13) * np.minimum(1, u / .003) * .13
def bass(m, d):
    u = np.arange(int(d * SR)) / SR; f = hz(m)
    w = lp(2 * ((f * u) % 1) - 1, 260, 2) + .6 * np.sin(2 * np.pi * f * u)
    return w * np.minimum(1, u / .004) * np.exp(-u * 3.2) * .38
CH = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]   # Am F C G
BASS = [33, 29, 36, 31]
nb = int(DUR / BEAT) + 2
KK, CL = kick(), clap()
HT, HO = hat(), hat(True)
for b in range(nb):
    tb = b * BEAT
    if tb >= DUR: break
    full = tb >= T2
    add(KK, tb, 1.0 if full else .55)
    if full and b % 2 == 1: add(CL, tb)
    for s in range(4):
        ts = tb + s * S16
        if s % 2 == 0 or full: add(HT, ts + (S16 / 2 if s % 2 else 0) * 0, (1.0 if s % 2 == 0 else .55))
    if b % 4 == 3 and full: add(HO, tb + 2 * S16)
# bass + arp (chord changes each bar)
for bar in range(int(DUR / (4 * BEAT)) + 1):
    tb = bar * 4 * BEAT; ci = bar % 4
    if tb + 1 >= T2 - .01:
        for s in (0, 3, 6, 8, 11, 14):
            ts = tb + s * S16
            if ts < DUR and ts >= T2 - .01: add(bass(BASS[ci] + (12 if s in (6, 14) else 0), S16 * 3), ts)
    ch = CH[ci]
    for s in range(16):
        ts = tb + s * S16
        if ts >= DUR or ts < .0: continue
        vel = .6 if ts < T2 else 1.0
        if s % 2 == 0 or ts >= T3:
            m = ch[(s // 2) % 3] + 12 + (12 if (s % 8 == 6) else 0)
            add(pluck(m), ts, vel)
# risers + impacts
def riser(t0, t1):
    i0, i1 = int(t0 * SR), int(t1 * SR); L = i1 - i0
    n = hp(rng.standard_normal(L), 2500) * (np.linspace(0, 1, L) ** 2.2) * .16
    mix[i0:i1] += n
riser(T2 - 1.0, T2); riser(T3 - 1.2, T3); riser(T4 - 1.0, T4)
def boom(t0):
    u = np.arange(int(1.6 * SR)) / SR
    add(np.sin(2 * np.pi * (38 + 60 * np.exp(-u * 8)) * u) * np.exp(-u * 2.2) * .7, t0)
boom(T3); boom(T4)
fin = sum(a * np.sin(2 * np.pi * hz(m) * np.arange(int(2.6 * SR)) / SR) for m, a in ((57, .07), (64, .05), (69, .05), (72, .04)))
add(fin * np.exp(-np.arange(len(fin)) / SR / 1.0), DUR - 2.6 + .3)
IR = rng.standard_normal(int(1.1 * SR)) * np.exp(-np.arange(int(1.1 * SR)) / SR / .22); IR /= np.sqrt((IR ** 2).sum())
out = .86 * mix + .22 * fftconvolve(mix, IR)[:N]
out *= (1 - np.exp(-t / .04)) * np.clip((DUR - t) / 1.2, 0, 1)
out = np.tanh(out * 2.4) / np.tanh(2.4)
out /= np.abs(out).max() * 1.08
wavfile.write(OUT, SR, (out * 32767).astype(np.int16)); print('music ✓', DUR)
