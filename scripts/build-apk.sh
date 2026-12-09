#!/usr/bin/env bash
set -euo pipefail

# Fail closed: this project contains server-rendered/dynamic Next.js routes.
# Copying .next/static into Capacitor does not produce a functional app, and a
# ZIP placeholder (or unsigned/debug APK) must never be published as a release.
echo "Android APK builds are not ready: a supported Capacitor packaging and signing pipeline has not been configured." >&2
echo "No APK was created or modified. Use the web app until a verified release is available." >&2
exit 1
