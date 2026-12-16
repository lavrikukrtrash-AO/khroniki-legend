#!/usr/bin/env python3
"""Generates Embedded.java (GEMINI_API_KEY) and EmbeddedOr.java (OPENROUTER_API_KEY) from the environment.
Each key is XOR-masked with a fresh random pad on every build and split into chunks, so it never appears as a plain string in
the APK. The generated files are git-ignored and deleted by build-apk.sh after the build. Nothing is ever printed."""
import os, random, sys
from pathlib import Path

def gen(env, cls):
    key = (os.environ.get(env) or '').strip().encode('utf-8')
    out = Path(__file__).resolve().parent / ('app/src/main/java/ua/lavrik/darkquest/' + cls + '.java')
    n = len(key)
    rnd = random.SystemRandom()
    pad = [rnd.randrange(256) for _ in range(n)]
    cip = [(key[i] ^ pad[i] ^ ((i * 31 + 7) & 0xFF)) for i in range(n)]
    cut1, cut2 = n // 3, (2 * n) // 3
    chunks = [cip[:cut1], cip[cut1:cut2], cip[cut2:]]
    order = [2, 0, 1]
    pcut = n // 2
    pads = [pad[:pcut], pad[pcut:]]
    fmt = lambda a: '{' + ', '.join(str(x) for x in a) + '}'
    src = 'package ua.lavrik.darkquest;\n\n// GENERATED at build time (git-ignored, removed after the build). Do not edit.\nfinal class ' + cls + ' {\n'
    src += '    private static final int[] S0 = ' + fmt(chunks[order[0]]) + ';\n'
    src += '    private static final int[] S1 = ' + fmt(chunks[order[1]]) + ';\n'
    src += '    private static final int[] S2 = ' + fmt(chunks[order[2]]) + ';\n'
    src += '    private static final int[] P0 = ' + fmt(pads[0]) + ';\n'
    src += '    private static final int[] P1 = ' + fmt(pads[1]) + ';\n'
    src += '    private static final int[] ORDER = ' + fmt(order) + ';\n'
    src += '''    static String key() {
        int[][] s = {S0, S1, S2};
        int total = S0.length + S1.length + S2.length;
        if (total == 0) return "";
        int[] c = new int[total];
        int pos = 0;
        int[][] byIdx = new int[3][];
        for (int i = 0; i < 3; i++) byIdx[ORDER[i]] = s[i];
        for (int i = 0; i < 3; i++) for (int v : byIdx[i]) c[pos++] = v;
        byte[] out = new byte[total];
        for (int i = 0; i < total; i++) {
            int p = i < P0.length ? P0[i] : P1[i - P0.length];
            out[i] = (byte) (c[i] ^ p ^ ((i * 31 + 7) & 0xFF));
        }
        return new String(out, java.nio.charset.StandardCharsets.UTF_8);
    }
}
'''
    out.write_text(src)
    print(cls + ' chunk file written; has_key=' + str(n > 0), file=sys.stderr)

gen('GEMINI_API_KEY', 'Embedded')
gen('OPENROUTER_API_KEY', 'EmbeddedOr')
