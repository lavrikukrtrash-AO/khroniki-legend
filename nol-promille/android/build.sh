#!/usr/bin/env bash
# Собирает nol-promille.apk без Gradle.
#   ANDROID_BT  папка build-tools (aapt2, d8, zipalign, apksigner)
#   ANDROID_JAR путь к android.jar (platform 35)
#   KEYSTORE    файл ключа, KEYPASS — его пароль. Ключ хранится вне репозитория.
#   WORK        пустая папка для промежуточных файлов
#   bash android/build.sh куда-положить.apk
set -euo pipefail
OUT="$(realpath -m "$1")"; T="$(realpath -m "$WORK")"; cd "$(dirname "$0")"
VC=1; VN=1.0
mkdir -p "$T/assets" "$T/cls" "$T/dex" "$(dirname "$OUT")"; cp ../index.html ../fonts/LICENSE-*.txt "$T/assets/"
"$ANDROID_BT/aapt2" compile --dir res -o "$T/res.zip"
"$ANDROID_BT/aapt2" link -o "$T/a.apk" -I "$ANDROID_JAR" --manifest AndroidManifest.xml -A "$T/assets" --min-sdk-version 24 --target-sdk-version 35 --version-code $VC --version-name $VN "$T/res.zip"
javac --release 11 -Xlint:-options -cp "$ANDROID_JAR" -d "$T/cls" java/ua/lavrik/nolpromille/*.java
"$ANDROID_BT/d8" --release --min-api 24 --lib "$ANDROID_JAR" --output "$T/dex" "$T"/cls/ua/lavrik/nolpromille/*.class
(cd "$T/dex" && zip -q "$T/a.apk" classes.dex)
"$ANDROID_BT/zipalign" -f -p 4 "$T/a.apk" "$T/b.apk"
"$ANDROID_BT/apksigner" sign --v4-signing-enabled false --ks "$KEYSTORE" --ks-pass env:KEYPASS --out "$OUT" "$T/b.apk"
"$ANDROID_BT/apksigner" verify --min-sdk-version 24 "$OUT"; ls -l "$OUT"
