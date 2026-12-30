"""Contact sheet of faces: python3 sheet.py iskra,teta [scale] -> scratch png"""
import sys
from chars2 import *
S = '/tmp/claude-0/s/540983009601/scratchpad/'
names = sys.argv[1].split(','); sc = int(sys.argv[2]) if len(sys.argv) > 2 else 2
rows = [list(FACE[n]) for n in names]
cw, ch, x0, y0 = 144, 150, 48, 0
dr = int(sys.argv[3]) if len(sys.argv) > 3 else -1
n = max(map(len, rows))
o = Image.new('RGBA', (cw * n, ch * len(names)))
for j, nm in enumerate(names):
    for i, x in enumerate(rows[j]):
        DR[0] = max(0, dr) if dr >= -1 else 0
        o.paste(CAST[nm](x).img().crop((x0, y0, x0 + cw, y0 + ch)), (i * cw, j * ch))
show(o, sc, S + 'faces.png')
