#!/usr/bin/env bash
# Compila o APK do WinDroid.
# Em máquinas x86_64 com Android SDK normal, basta: ./gradlew assembleDebug
# Neste ambiente (Linux arm64 sem build-tools nativos), o aapt2/zipalign do SDK
# rodam via qemu-x86_64 + sysroot em /opt/amd64-root.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export JAVA_HOME="${JAVA_HOME:-/usr/lib/jvm/java-17-openjdk-arm64}"
export ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$PATH"

VARIANT="${1:-debug}"
AAPT2_OVERRIDE=""
if [ -x "$ANDROID_HOME/build-tools/34.0.0/aapt2" ] && grep -q qemu-x86_64-static "$ANDROID_HOME/build-tools/34.0.0/aapt2" 2>/dev/null; then
  AAPT2_OVERRIDE="-Pandroid.aapt2FromMavenOverride=$ANDROID_HOME/build-tools/34.0.0/aapt2"
fi

cd "$ROOT/android"
./gradlew "assemble${VARIANT^}" --no-daemon \
  $AAPT2_OVERRIDE \
  -Dorg.gradle.jvmargs="-Xmx1200m -XX:MaxMetaspaceSize=384m"

echo "APK gerado em:"
find "$ROOT/android/app/build/outputs/apk" -name '*.apk' -exec ls -lh {} \;
