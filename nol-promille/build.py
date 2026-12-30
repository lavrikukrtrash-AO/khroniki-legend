"""Собирает игру в один файл: python3 build.py -> index.html"""
import base64, glob, json, os
R = os.path.dirname(os.path.abspath(__file__)) + '/'
img = {os.path.basename(f)[:-5]: 'data:image/webp;base64,' + base64.b64encode(open(f, 'rb').read()).decode() for f in sorted(glob.glob(R + 'assets/*.webp'))}
data = json.dumps(dict(atlas=json.load(open(R + 'assets/atlas.json')), img=img), ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
code = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(R + 'src/*.js')))
assert '</script' not in code
h = open(R + 'src/template.html', encoding='utf-8').read().replace('/*DATA*/null', data).replace('/*CODE*/', code)
open(R + 'index.html', 'w', encoding='utf-8').write(h)
print('index.html', len(h.encode()) // 1024, 'KB')
