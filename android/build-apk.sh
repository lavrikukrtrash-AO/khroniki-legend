#!/bin/bash
# Build, zipalign and sign the release APK with the existing release keystore (offline-chatbot). Passwords are never echoed.
set -euo pipefail
source /home/box/opt/android-env.sh
ROOT="$(cd "$(dirname "$0")" && pwd)"; cd "$ROOT"
python3 gen-icon.py
# embedded Gemini key: generated from the environment, masked, never printed; the generated file is removed afterwards
EMB="$ROOT/app/src/main/java/ua/lavrik/darkquest/Embedded.java"; EMB2="$ROOT/app/src/main/java/ua/lavrik/darkquest/EmbeddedOr.java"
trap 'rm -f "$EMB" "$EMB2"' EXIT
python3 gen-embedded.py
(cd .. && ./build.sh)
./gradlew :app:assembleRelease --no-daemon -q
UNSIGNED="$ROOT/app/build/outputs/apk/release/MorILadan-release-unsigned.apk"
[ -f "$UNSIGNED" ] || UNSIGNED="$(ls -1t "$ROOT"/app/build/outputs/apk/release/*.apk | head -1)"
KSDIR=/workspace/offline-chatbot/android/keystore-info
INFO="$KSDIR/signing.txt"; KS="$KSDIR/lisa.jks"
storePass=$(awk -F= '/^storePassword=/{print substr($0,index($0,"=")+1)}' "$INFO")
keyPass=$(awk -F= '/^keyPassword=/{print substr($0,index($0,"=")+1)}' "$INFO")
alias=$(awk -F= '/^alias=/{print $2}' "$INFO")
OUT="$ROOT/../release/Khroniki-Legend-v0.9.11.apk"; mkdir -p "$(dirname "$OUT")"
zipalign -f -p 4 "$UNSIGNED" "$OUT.aligned"
apksigner sign --v1-signing-enabled false --v2-signing-enabled true --v3-signing-enabled true --ks "$KS" --ks-key-alias "$alias" --ks-pass "pass:$storePass" --key-pass "pass:$keyPass" --out "$OUT" "$OUT.aligned"
unset storePass keyPass; rm -f "$OUT.aligned" "$OUT.idsig"
apksigner verify -v --print-certs "$OUT" | grep -iE 'SHA-256|Verified using' || true
aapt dump badging "$OUT" | grep -E "package:|application-label|sdkVersion|targetSdk|uses-permission|debuggable" || true
ls -l "$OUT"; sha256sum "$OUT"
