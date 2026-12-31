#!/bin/bash
# v0.6.1.2+: every offline test suite (node + headless Chrome, mock master), from any folder.
# Usage: tools/run_all.sh          — everything (about 15–25 minutes)
#        tools/run_all.sh --quick  — node suites + validate + the two newest browser suites
# Needs: node 18+, `npm install` (puppeteer-core) and Chrome at /usr/bin/google-chrome.
# Live-model checks (qa_leakfuzz, qa_sandbox, eval_*) need real keys and network and are not run here.
cd "$(dirname "$0")/.." || exit 1
mkdir -p logs
QUICK=0; [ "$1" = "--quick" ] && QUICK=1
FAILS=0
run() { # name, timeout, command…
  local name="$1" t="$2"; shift 2
  timeout "$t" "$@" > "logs/run_$name.txt" 2>&1; local rc=$?
  local last; last="$(grep -E 'OK|FAILED|FAIL ' "logs/run_$name.txt" | tail -1)"
  if [ $rc -eq 0 ]; then echo "ok    $name  ${last}"; else echo "FAIL  $name  (exit $rc) ${last}"; FAILS=$((FAILS + 1)); fi
}
./build.sh > logs/run_build.txt 2>&1 || { echo "FAIL  build"; exit 1; }
for t in unit chain romance explicit v041 v05 v051 v052 v054 v055 v056 v057 v058 v060 v061 v0612 v0612b v062b v062c v062d v062e v063 v0631 v0632 v0633 v064 v0641 v0642 v065 v066 v067 v068 v0681 v069 v070 v080 v090 v091 v092 v093 v094 v095 v096 v097 v098 v099 v0910 v0911 v0912 v0913 v0914 v0915 v0916; do run "$t" 900 node "tests/$t.test.cjs"; done
run validate 300 node tests/validate.cjs
run qa_trade 300 node tests/qa_trade.cjs
if [ $QUICK -eq 1 ]; then
  run v061_browser 400 node tests/v061.browser.mjs
  run v062_browser 400 node tests/v062.browser.mjs
  run v062c_browser 400 node tests/v062c.browser.mjs
  run v062d_browser 400 node tests/v062d.browser.mjs
  run v063_browser 400 node tests/v063.browser.mjs
  run v0631_browser 300 node tests/v0631.browser.mjs
  run v0632_browser 300 node tests/v0632.browser.mjs
  run v0633_browser 300 node tests/v0633.browser.mjs
  run v064_browser 300 node tests/v064.browser.mjs
  run v065_browser 300 node tests/v065.browser.mjs
  run v066_browser 300 node tests/v066.browser.mjs
  run v0681_browser 300 node tests/v0681.browser.mjs
  run v069_browser 400 node tests/v069.browser.mjs
  run v070_browser 400 node tests/v070.browser.mjs
  run v080_browser 400 node tests/v080.browser.mjs
  run v090_browser 400 node tests/v090.browser.mjs
  run v091_browser 400 node tests/v091.browser.mjs
  run v092_browser 400 node tests/v092.browser.mjs
  run v093_browser 400 node tests/v093.browser.mjs
  run v094_browser 400 node tests/v094.browser.mjs
  run v095_browser 400 node tests/v095.browser.mjs
  run v096_browser 400 node tests/v096.browser.mjs
  run v097_browser 400 node tests/v097.browser.mjs
  run v098_browser 400 node tests/v098.browser.mjs
  run v099_browser 400 node tests/v099.browser.mjs
  run v0910_browser 400 node tests/v0910.browser.mjs
  run v0911_browser 400 node tests/v0911.browser.mjs
  run v0912_browser 400 node tests/v0912.browser.mjs
  run v0913_browser 400 node tests/v0913.browser.mjs
  run v0914_browser 400 node tests/v0914.browser.mjs
  run v0915_browser 400 node tests/v0915.browser.mjs
  run qa_xss 300 node tests/qa_xss.browser.mjs
else
  run qa_tagfuzz 900 node tests/qa_tagfuzz.cjs 40 120 7
  run playthrough 900 node tests/playthrough.test.cjs
  for b in v053 v054 v055 v056 v057 v058 v060 v061 v062 v062c v062d v063 v0631 v0632 v0633 v064 v065 v066 v067 v068 v0681 v069 v070 v080 v090 v091 v092 v093 v094 v095 v096 v097 v098 v099 v0910 v0911 v0912 v0913 v0914 v0915; do run "${b}_browser" 400 node "tests/$b.browser.mjs"; done
  run qa_xss 300 node tests/qa_xss.browser.mjs
  run previews 300 node tests/previews.mjs
  run smoke 900 node tests/smoke_v061.cjs 1200
fi
echo "---"; [ $FAILS -eq 0 ] && echo "ALL GREEN" || echo "$FAILS suite(s) failed — see logs/run_*.txt"
exit $FAILS
