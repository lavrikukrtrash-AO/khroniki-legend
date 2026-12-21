#!/bin/bash
# Prints only FOUND / NOT FOUND (never a key). Checks the Gemini key and the OpenRouter key: full key, first/last 16 chars, reversed, base64.
# Scans the unzipped APK (all files incl. dex strings, assets, resources) and the project tree.
APK=$1; [ -z "$APK" ] && APK=/workspace/dnd-quest/release/Khroniki-Legend-v0.6.2.apk
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
unzip -q -o "$APK" -d "$TMP/apk" 2>/dev/null
for f in "$TMP"/apk/*.dex; do strings -a -n 6 "$f" > "$f.strings" 2>/dev/null; done
scan_one() { # label envvar
  local KEY P hit
  KEY="$(printf '%s' "${!2}" | tr -d '[:space:]')"
  [ -n "$KEY" ] || { echo "$1: no key in env"; return; }
  P="$TMP/patterns_$1"
  { printf '%s\n' "$KEY"; printf '%s' "$KEY" | cut -c1-16; echo; printf '%s' "$KEY" | tail -c 16; echo; printf '%s' "$KEY" | rev; printf '%s' "$KEY" | base64 -w0; echo; } > "$P"
  grep -v "^$" "$P" > "$P.2" && mv "$P.2" "$P"
  chk() { if grep -rqaF -f "$P" "$1" 2>/dev/null; then echo "$2 [$3]: FOUND"; else echo "$2 [$3]: NOT FOUND"; fi; }
  chk "$TMP/apk" "APK $(basename "$APK") (all entries + dex strings)" "$1"
  for d in src tests design tools previews android/app/src android/gen-embedded.py android/build-apk.sh index.html PROGRESS.md build.sh .gitignore android/.gitignore; do
    [ -e "/workspace/dnd-quest/$d" ] && chk "/workspace/dnd-quest/$d" "project/$d" "$1"
  done
}
scan_one gemini GEMINI_API_KEY
scan_one openrouter OPENROUTER_API_KEY
for g in Embedded EmbeddedOr; do
  if [ -e "/workspace/dnd-quest/android/app/src/main/java/ua/lavrik/darkquest/$g.java" ]; then echo "$g.java left in tree: YES"; else echo "$g.java left in tree: no"; fi
done
