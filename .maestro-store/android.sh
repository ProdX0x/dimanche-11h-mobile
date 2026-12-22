#!/usr/bin/env bash
# Lancé par .github/workflows/store-captures-android.yml dans l'émulateur déjà démarré.
set -u
APP=com.prodx0x.lovecontact.app
adb root >/dev/null; sleep 3; adb wait-for-device
adb shell settings put global hide_error_dialogs 1
adb install -r android/app/build/outputs/apk/release/app-release.apk
demo() { adb shell am broadcast -a com.android.systemui.demo -e command "$@" >/dev/null; }
statusbar() {
  adb shell settings put global sysui_demo_allowed 1
  demo enter; demo clock -e hhmm 0941; demo battery -e level 100 -e plugged false
  demo network -e wifi show -e level 4 -e mobile show -e level 4 -e datatype none; demo notifications -e visible false
}
mkdir -p /tmp/play
for SET in "fr fr-FR Europe/Paris" "en en-US America/New_York" "es es-MX America/Mexico_City" "ja ja-JP Asia/Tokyo" "ko ko-KR Asia/Seoul"; do
  set -- $SET; L=$1; LOC=$2; ZONE=$3
  echo "::group::$L ($LOC, $ZONE)"
  # Langue et fuseau du téléphone, puis redémarrage de l'interface pour les appliquer partout.
  adb shell setprop persist.sys.locale "$LOC"
  adb shell setprop persist.sys.timezone "$ZONE"
  adb shell setprop ctl.restart zygote
  sleep 10; adb wait-for-device
  until [ "$(adb shell getprop sys.boot_completed | tr -d '\r')" = 1 ]; do sleep 3; done
  sleep 20
  adb shell settings put global hide_error_dialogs 1
  adb shell input keyevent 82 || true
  adb shell cmd alarm set-timezone "$ZONE"; adb shell service call alarm 3 s16 "$ZONE" >/dev/null 2>&1 || true
  sleep 3
  statusbar
  echo "locale=$(adb shell getprop persist.sys.locale) tz=$(adb shell getprop persist.sys.timezone) date=$(adb shell date)"
  adb shell pm grant $APP android.permission.POST_NOTIFICATIONS || true
  OUT=/tmp/out-$L
  maestro test -e APP_ID=$APP .maestro-store/captures.yaml --test-output-dir "$OUT" \
    || { sleep 15; maestro test -e APP_ID=$APP .maestro-store/captures.yaml --test-output-dir "$OUT"; } \
    || echo "::warning::captures $L incomplètes"
  mkdir -p /tmp/play/$L
  find "$OUT" -name '[1-6]-*.png' -exec cp {} /tmp/play/$L/ \;
  ls -la /tmp/play/$L
  echo "::endgroup::"
done
