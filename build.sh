#!/bin/bash
# Build single-file offline index.html from src/ (+ embedded fonts) and tests/core_bundle.cjs for node tests.
set -e
cd "$(dirname "$0")"
python3 - <<'PY'
import glob, os, base64
S='src'
core=sorted(glob.glob(S+'/a*.js')); ui=sorted(glob.glob(S+'/b*.js'))+sorted(glob.glob(S+'/c*.js'))
js_core=''.join(open(f).read()+'\n' for f in core)
os.makedirs('tests',exist_ok=True)
open('tests/core_bundle.cjs','w').write(js_core+'\nif(typeof module!=="undefined")module.exports=G;\n')
if os.path.exists(S+'/template.html'):
    js=js_core+''.join(open(f).read()+'\n' for f in ui)
    fonts=''
    for fam,fn,w,sty in [('DQTitle','fonts/title.woff',700,'normal'),('DQBody','fonts/body.woff',400,'normal'),('DQBody','fonts/bodyb.woff',700,'normal'),('DQBody','fonts/bodyi.woff',400,'italic')]:
        if os.path.exists(fn):
            b=base64.b64encode(open(fn,'rb').read()).decode()
            fonts+="@font-face{font-family:'%s';src:url(data:font/woff;base64,%s) format('woff');font-weight:%d;font-style:%s;font-display:block}\n"%(fam,b,w,sty)
    # v0.6.2.2: pixel font for the appearance editor (Pixelify Sans, SIL OFL 1.1, see fonts/OFL-PixelifySans.txt)
    for fn,rng in [('fonts/pixel_cyr.woff2','U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116'),('fonts/pixel_lat.woff2','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD')]:
        if os.path.exists(fn):
            b=base64.b64encode(open(fn,'rb').read()).decode()
            fonts+="@font-face{font-family:'DQPixel';src:url(data:font/woff2;base64,%s) format('woff2');font-weight:400;font-style:normal;font-display:block;unicode-range:%s}\n"%(b,rng)
    html=open(S+'/template.html').read().replace('/*FONTS*/',fonts,1).replace('/*SCRIPT*/',js.replace(chr(60)+'/script',chr(60)+chr(92)+'/script'),1)
    open('index.html','w').write(html)
    print('index.html', round(len(html.encode())/1e6,2),'MB')
print('bundle ok')
PY
