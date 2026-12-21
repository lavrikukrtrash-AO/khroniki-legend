#!/usr/bin/env python3
"""Build fonts/pixel_cyr.woff2 and fonts/pixel_lat.woff2 (family 'DQPixel') from Pixelify Sans.

Source: https://raw.githubusercontent.com/google/fonts/main/ofl/pixelifysans/PixelifySans%5Bwght%5D.ttf
(SIL OFL 1.1, no Reserved Font Name; see fonts/OFL-PixelifySans.txt).
Usage: python3 tools/make_pixel_font.py path/to/PixelifySans[wght].ttf   (needs: pip install fonttools brotli)

Fixes over upstream 1.000 (the editor showed «Ќак», «Ќожа»):
  - U+041A К and U+040C Ќ point at each other's outlines -> swapped back;
  - Cyrillic О (U+041E), П (U+041F) and І (U+0406) have no glyph -> mapped to the identical Latin O, Greek Π and Latin I.
"""
import sys, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools import subset

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CYR = 'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'
LAT = ('U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,'
       'U+2212,U+2215,U+FEFF,U+FFFD')


def ranges(s):
    out = []
    for part in s.split(','):
        a, _, b = part.replace('U+', '').partition('-')
        out.extend(range(int(a, 16), int(b or a, 16) + 1))
    return out


def fixed(src):
    f = TTFont(src)
    if 'fvar' in f:
        f = instancer.instantiateVariableFont(f, {'wght': 400})
    for t in f['cmap'].tables:
        if not t.isUnicode():
            continue
        m = t.cmap
        if m.get(0x41A) == 'uni041A' and m.get(0x40C) == 'uni040C':
            m[0x41A], m[0x40C] = 'uni040C', 'uni041A'
        for cp, gl in ((0x41E, 'O'), (0x41F, 'Pi'), (0x406, 'I')):
            if cp not in m and gl in f.getGlyphOrder():
                m[cp] = gl
    for rec in f['name'].names:
        if rec.nameID in (1, 4, 16):
            rec.string = 'DQPixel'
        elif rec.nameID == 6:
            rec.string = 'DQPixel-Regular'
    return f


def build(src):
    for rng, out in ((CYR, 'fonts/pixel_cyr.woff2'), (LAT, 'fonts/pixel_lat.woff2')):
        f = fixed(src)
        opt = subset.Options()
        opt.flavor = 'woff2'
        opt.layout_features = ['*']
        opt.name_IDs = ['*']
        opt.notdef_outline = True
        s = subset.Subsetter(opt)
        s.populate(unicodes=ranges(rng))
        s.subset(f)
        f.flavor = 'woff2'
        f.save(os.path.join(ROOT, out))
        print(out, os.path.getsize(os.path.join(ROOT, out)), 'bytes,', len(f.getBestCmap()), 'chars')


if __name__ == '__main__':
    build(sys.argv[1])
