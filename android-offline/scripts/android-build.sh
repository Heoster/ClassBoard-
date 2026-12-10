#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mode="${1:---debug}"
if [[ "$mode" != '--debug' && "$mode" != '--release' ]] || [[ $# -gt 1 ]]; then
  echo "Usage: $0 [--debug|--release]" >&2; exit 2
fi
if ! command -v java >/dev/null 2>&1 || ! command -v javac >/dev/null 2>&1; then echo 'JDK 21 and Android SDK platform 36 are required.' >&2; exit 1; fi
java_version="$(java -XshowSettings:properties -version 2>&1 | sed -n 's/^[[:space:]]*java.specification.version = //p')"
if [[ ! "$java_version" =~ ^[0-9]+$ ]] || (( java_version < 21 )); then echo 'JDK 21 or newer is required.' >&2; exit 1; fi
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
if [[ -z "$sdk" || ! -d "$sdk/platforms/android-36" ]]; then echo 'Set ANDROID_HOME to an SDK with platform 36.' >&2; exit 1; fi
if [[ "$mode" == '--release' ]]; then
  for name in ANDROID_OFFLINE_KEYSTORE_PATH ANDROID_OFFLINE_KEYSTORE_PASSWORD ANDROID_OFFLINE_KEY_ALIAS ANDROID_OFFLINE_KEY_PASSWORD; do
    if [[ -z "${!name:-}" ]]; then echo "Offline release signing is not configured: $name is missing." >&2; exit 1; fi
  done
  if [[ "$ANDROID_OFFLINE_KEYSTORE_PATH" != /* || ! -f "$ANDROID_OFFLINE_KEYSTORE_PATH" ]]; then echo 'ANDROID_OFFLINE_KEYSTORE_PATH must be an absolute path to an existing keystore.' >&2; exit 1; fi
  if [[ ! -x "$sdk/build-tools/36.0.0/apksigner" ]]; then echo 'Install Android build-tools 36.0.0.' >&2; exit 1; fi
fi
corepack pnpm android:sync
if [[ "$mode" == '--release' ]]; then
  (cd android && ./gradlew --no-daemon :app:assembleRelease :app:bundleRelease)
  "$sdk/build-tools/36.0.0/apksigner" verify --verbose --print-certs android/app/build/outputs/apk/release/app-release.apk
  echo 'Signed output is under android/app/build/outputs/. It has not been device-tested or published.'
else
  (cd android && ./gradlew --no-daemon :app:assembleDebug)
  echo 'Debug APK: android/app/build/outputs/apk/debug/app-debug.apk (not for production release).'
fi
