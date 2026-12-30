#!/bin/bash
# Prueba la app y sus widgets en un móvil Android virtual: bash tools/movil-virtual.sh [versión de Android, 26 a 36]
# Hace falta el SDK de Android (ANDROID_HOME). Si ya hay un móvil virtual encendido, usa ese.
# Sin aceleración (sin /dev/kvm) va muy lento: LENTO=4 alarga las esperas.
# Además, sin aceleración el emulador 37.4 calcula mal la instrucción PHADDD y el navegador interno se cierra al arrancar: usa una máquina con /dev/kvm.
set -euo pipefail
API="${1:-35}"; R="$(cd "$(dirname "$0")/.." && pwd)"; F="$R/movil-pruebas"; mkdir -p "$F"
P=app.vektra.plan.pruebas; A="$R/android/app/build/outputs/apk"
export ANDROID_AVD_HOME="${ANDROID_AVD_HOME:-$HOME/.android/avd}"; mkdir -p "$ANDROID_AVD_HOME" # que quien crea el móvil y quien lo enciende miren en el mismo sitio
export PATH="$ANDROID_HOME/platform-tools:$ANDROID_HOME/emulator:$ANDROID_HOME/cmdline-tools/latest/bin:$PATH"
if ! adb devices | grep -q "device$"; then
  [ -e /dev/kvm ] && sudo chmod 666 /dev/kvm 2>/dev/null || true
  I="system-images;android-$API;default;x86_64"; set +o pipefail; yes | sdkmanager "$I" emulator platform-tools > /dev/null; set -o pipefail
  echo no | avdmanager create avd -f -n vektra -k "$I" -d pixel_5 > /dev/null
  [ -w /dev/kvm ] && echo "Móvil virtual con aceleración" || echo "Móvil virtual SIN aceleración: irá muy lento"
  nohup emulator -avd vektra -no-window -no-audio -no-boot-anim -no-snapshot -no-metrics -gpu swiftshader_indirect > "$F/emulador.txt" 2>&1 & E=$!
fi
listo=; for i in $(seq 1 180); do
  if [ "$(timeout 20 adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ]; then listo=1; break; fi
  if [ -n "${E:-}" ] && ! kill -0 "$E" 2>/dev/null; then break; fi
  sleep 5
done
[ -n "$listo" ] || { echo "El móvil virtual no ha arrancado:"; tail -n 40 "$F/emulador.txt" 2>/dev/null || true; exit 1; }
adb shell input keyevent 82 || true
adb install -r "$A/debug/app-debug.apk"; adb install -r "$A/androidTest/debug/app-debug-androidTest.apk"
adb shell appwidget grantbind --package $P --user 0
adb logcat -c || true
adb shell am instrument -w -e lento "${LENTO:-1}" $P.test/app.vektra.plan.Pruebas | tee "$F/resultado.txt"
adb logcat -d -s VektraPruebas:V AndroidRuntime:E > "$F/registro.txt" || true
adb pull "/sdcard/Android/data/$P/files/widgets.png" "$F/" || true
grep -q "TODO BIEN" "$F/resultado.txt"
