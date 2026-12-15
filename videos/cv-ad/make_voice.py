# -*- coding: utf-8 -*-
"""Arabic voice-over for the ad with Piper TTS (offline), plus word timing for the captions.

  python3 make_voice.py <piper-model.onnx> [length_scale]

Reads hf/spec.json, speaks each caption chunk (between |) on its own, lays the chunks out on one track
and writes voice/voice.wav + voice/timing.json (the format build.py reads). Word timings inside a chunk
are spread by word length, so the karaoke caption and every scene marker follow the real voice.
"""
import json, os, subprocess, sys, tempfile
import numpy as np
from scipy.io import wavfile

HERE = os.path.dirname(os.path.abspath(__file__))
MODEL = sys.argv[1]
LS = sys.argv[2] if len(sys.argv) > 2 else '0.9'
SR = 48000

# how the voice should say words that are written in Latin letters on screen
SAY = {'ATS': 'إي تي إس', 'LinkedIn': 'لينكد إن', 'NA·RESUME': 'إن إيه ريزيوم'}
# spoken line for a beat when it should differ from its caption (one entry per caption chunk)
OVERRIDE = {'hook': ['سيرتك الذاتية، تنرفض قبل ما تنقرى؟']}
# a beat stays on screen at least this long, so its animation can finish
MIN = {'cover': 2.4, 'ats': 3.4, 'cvbuild': 2.6, 'flip': 2.6, 'profile': 3.4, 'letter': 3.0,
       'folder': 3.4, 'brand': 3.2, 'cta': 2.6}
GAP_CHUNK, GAP_BEAT, LEAD, TAIL = 0.06, 0.2, 0.25, 0.0

spec = json.load(open(os.path.join(HERE, 'hf', 'spec.json'), encoding='utf8'))


def chunks(say):
    out, cur = [], []
    for raw in say.split():
        if raw == '|':
            out.append(cur); cur = []; continue
        raw = raw.replace('*', ''); n = 1
        if '~' in raw: raw, n = raw.rsplit('~', 1); n = int(n)
        cur.append((raw, n))
    out.append(cur)
    return [c for c in out if c]


def tts(text):
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'a.wav'); w2 = os.path.join(d, 'b.wav')
        subprocess.run([sys.executable, '-m', 'piper', '-m', MODEL, '-f', w, '--length-scale', LS,
                        '--noise-scale', '0.6', '--noise-w-scale', '0.7'],
                       input=text, text=True, check=True, capture_output=True)
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', w, '-ac', '1', '-ar', str(SR), w2], check=True)
        sr, x = wavfile.read(w2)
    x = x.astype(np.float32) / 32768
    env = np.abs(x) > 0.012                       # trim leading/trailing silence
    idx = np.flatnonzero(env)
    if len(idx): x = x[max(0, idx[0] - 240): idx[-1] + 480]
    return x


track, blocks, t = [], {}, LEAD
track.append(np.zeros(int(LEAD * SR), np.float32))
for bt in spec['beats']:
    cs = chunks(bt['say'])
    spoken = OVERRIDE.get(bt['id']) or [' '.join(SAY.get(w, w) for w, _ in c) for c in cs]
    if len(spoken) != len(cs):                    # an override may be one line for the whole beat
        spoken, cs = [' '.join(spoken)], [[w for c in cs for w in c]]
    a0, words = t, []
    for c, line in zip(cs, spoken):
        x = tts(line); d = len(x) / SR
        track.append(x);
        wts = [max(2, len(w)) for w, n in c]; tot = sum(wts); u = t
        for (w, n), k in zip(c, wts):
            dd = d * k / tot
            for j in range(n):                    # word~n covers n timed words
                words.append({'w': w, 'a': round(u + dd * j / n, 3), 'b': round(u + dd * (j + 1) / n, 3)})
            u += dd
        t += d
        track.append(np.zeros(int(GAP_CHUNK * SR), np.float32)); t += GAP_CHUNK
    t -= GAP_CHUNK
    track.pop()
    # hold the scene until its animation is done
    need = MIN.get(bt['scene']['kind'], 2.4) - (t - a0)
    pad = max(GAP_BEAT, need + GAP_BEAT)
    blocks[bt['id']] = {'a': round(a0, 3), 'b': round(t, 3), 'words': words}
    track.append(np.zeros(int(pad * SR), np.float32)); t += pad
    print(f"{bt['id']:9s} {a0:6.2f} → {t - pad:6.2f}  «{' | '.join(spoken)}»")

os.makedirs(os.path.join(HERE, 'voice'), exist_ok=True)
v = np.concatenate(track)
v = v / max(1e-6, np.abs(v).max()) * 0.9
wavfile.write(os.path.join(HERE, 'voice', 'voice.wav'), SR, (v * 32767).astype(np.int16))
json.dump({'blocks': blocks}, open(os.path.join(HERE, 'voice', 'timing.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print(f'voice ✓ {len(v) / SR:.2f}s → voice/voice.wav + voice/timing.json')
