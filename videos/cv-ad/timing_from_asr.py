# -*- coding: utf-8 -*-
"""Recorded voice → voice/timing.json. Maps Whisper word timestamps (voice/asr-words.json) onto the spec's caption
words in order. A caption word marked ~n takes n timed slots (one spoken word is split evenly). Caption words after
the recording ends (text on screen that is not spoken) get reading-pace slots after the voice."""
import json, os
H = os.path.dirname(os.path.abspath(__file__))
spec = json.load(open(os.path.join(H, 'hf', 'spec.json'), encoding='utf8'))
asr = json.load(open(os.path.join(H, 'voice', 'asr-words.json'), encoding='utf8'))
k = 0; blocks = {}; t_end = asr[-1]['b']
for bt in spec['beats']:
    ws = []
    for raw in bt['say'].split():
        if raw == '|': continue
        w = raw.replace('*', ''); n = 1
        if '~' in w: w, n = w.rsplit('~', 1); n = int(n)
        if k < len(asr):
            src = asr[k]; k += 1
            if n == 2 and w == 'NA·RESUME':                         # spoken as two words
                src2 = asr[k]; k += 1
                ws += [{'w': w, 'a': src['a'], 'b': src['b']}, {'w': w, 'a': src2['a'], 'b': src2['b']}]
                continue
            d = (src['b'] - src['a']) / n
            ws += [{'w': w, 'a': round(src['a'] + d * j, 3), 'b': round(src['a'] + d * (j + 1), 3)} for j in range(n)]
        else:                                                       # not in the recording: silent caption
            t = max(t_end + .2, ws[-1]['b'] + .05 if ws else t_end + .2)
            ws += [{'w': w, 'a': round(t + .4 * j, 3), 'b': round(t + .4 * (j + 1), 3)} for j in range(n)]
            t_end = ws[-1]['b']
    blocks[bt['id']] = {'a': ws[0]['a'], 'b': ws[-1]['b'], 'words': ws}
    print(f"{bt['id']:9s} {ws[0]['a']:6.2f} → {ws[-1]['b']:6.2f}  " + ' '.join(x['w'] for x in ws))
assert k == len(asr), f'used {k} of {len(asr)} spoken words'
json.dump({'blocks': blocks}, open(os.path.join(H, 'voice', 'timing.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1)
print('timing ✓')
