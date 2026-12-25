# -*- coding: utf-8 -*-
"""build → render video → music → mix (reuses the skill's mixer) → mux → cover → QA.   python3 render_v11.py"""
import json, os, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
SKILL = Path.home() / '.claude' / 'skills' / 'shatwi-motion' / 'scripts'
NAME = 'cv-2027-v11'
env = dict(os.environ, NO_PROXY='localhost,127.0.0.1', no_proxy='localhost,127.0.0.1', npm_config_noproxy='localhost,127.0.0.1')
def run(cmd, cwd=None): subprocess.run(cmd, cwd=cwd, check=True, env=env)

run([sys.executable, 'build_v11.py'], cwd=HERE / 'hf')
sfx = json.load(open(HERE / 'hf' / 'sfx.json'))
dur = sfx['dur']
(HERE / 'work').mkdir(exist_ok=True); (HERE / 'out').mkdir(exist_ok=True)
if '--remix' not in sys.argv:
    run(['npx', '--yes', 'hyperframes@0.9.23', 'render', '-o', str(HERE / 'work' / 'video.mp4'), '--quality', 'delivery', '--quiet'], cwd=HERE / 'hf')
# scene times are printed by the builder; read them back for the music cues
import re
t = subprocess.run([sys.executable, 'build_v11.py'], cwd=HERE / 'hf', capture_output=True, text=True).stdout
T = [float(x) for x in re.search(r'scenes at \[(.*?)\]', t).group(1).split(',')]
run([sys.executable, str(HERE / 'music_v11.py'), str(dur), str(HERE / 'work' / 'music.wav'), str(T[4]-3.2), str(T[5])])
run([sys.executable, str(SKILL / 'mix.py'), str(HERE)])
final = HERE / 'out' / f'{NAME}.mp4'
run(['ffmpeg', '-y', '-v', 'error', '-i', str(HERE / 'work' / 'video.mp4'), '-i', str(HERE / 'work' / 'mix.wav'), '-map', '0:v', '-map', '1:a',
     '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-map_metadata', '-1', '-movflags', '+faststart', str(final)])
run(['ffmpeg', '-y', '-v', 'error', '-ss', '3.4', '-i', str(final), '-frames:v', '1', '-q:v', '2', str(HERE / 'out' / f'{NAME}-cover.jpg')])
print('✅', final)
subprocess.run([sys.executable, str(SKILL / 'qa.py'), str(final)])
