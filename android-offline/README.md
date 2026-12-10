# CODEEX Studio Offline for Android

This is a **separate copy**, not a modification or deployment of the existing website or its Android project. It uses the copied ClassBoard viewer inside an Android Capacitor WebView with a locally bundled React app, PDF.js worker, fonts and PDF CMaps. It does not use a hosted URL, Supabase, login or cloud storage. Android 7.0 (API 24) or later is required. The application ID is `com.classboard.offline`, so this installs separately from `com.classboard.app` and does not upgrade or replace it.

## What works in the offline copy

- Blank boards; local PDF selection, drawing, erasing, shapes, pen options, three-finger zoom and PDF export.
- The latest board (including the original PDF bytes and annotations) is saved in local IndexedDB and restored on launch. Only **one** board is retained; opening a different PDF or choosing New board replaces it after confirmation.
- Export uses the same drawing components as the board. Annotations are flattened into bounded-resolution images (not editable PDF objects); underlying imported PDF pages remain intact. Marks outside the page are clipped, and the app warns when it detects them. Check your exported file.
- Export uses the Android share sheet. Choose an app or a storage destination to keep the exported PDF; opening the sheet alone is not proof that the file was saved. In the browser preview it downloads a PDF.
- Local autosave is best effort: a crash, interrupted write, storage pressure, app data deletion or uninstall can lose work. Export a backup and verify it. If saving fails the app shows an error. PDFs are limited to 50 MB.

The Android debug build is checked by GitHub Actions; it has **not** been installed or tested on a device. Android file selection, the share sheet, full-screen behavior, stylus/touch gestures, local storage and PDF handling must be verified on actual supported devices in airplane mode before any release. It is not a verified production APK.

## Build the web bundle and test

Requires Node 22.12+ and Corepack with current signing keys:

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm test
corepack pnpm build
```

Browser export regressions require a locally installed Chromium binary and its system libraries. Run `BROWSER_EXECUTABLE_PATH=/path/to/chromium corepack pnpm test:browser`; the test starts a local Vite server and blocks external requests. It exercises stroke joins, all pen types, image embedding, PDF page rotation and crop, error handling and the clipping warning.

`dist/` contains all web runtime files, including the local PDF worker, CMaps and standard fonts. `corepack pnpm dev` starts a browser preview; the production bundle is the one copied into Android by `android:sync`. Dependency installation and Android SDK/Gradle setup need internet, but the installed app is designed to run without it.

## Android debug build

Install JDK 21, Android SDK platform 36 and build-tools 36.0.0, set `ANDROID_HOME`, then run:

```bash
corepack pnpm android:debug
```

This builds the web bundle, runs Capacitor sync, and builds `android/app/build/outputs/apk/debug/app-debug.apk`. A debug APK is for testing only. Open it on a test device and run the checks above with airplane mode enabled. The copy never contacts the production site; browser preview and the WebView locally serve bundled assets.

## Signed release (not yet verified)

Use a trusted signing key from your secure build environment. Do not commit the keystore or credentials. Configure `ANDROID_OFFLINE_KEYSTORE_PATH` (absolute path), `ANDROID_OFFLINE_KEYSTORE_PASSWORD`, `ANDROID_OFFLINE_KEY_ALIAS`, and `ANDROID_OFFLINE_KEY_PASSWORD`, then run `corepack pnpm android:release`. This builds a signed APK and AAB under `android/app/build/outputs/` and verifies the APK signature; it does not publish them. Choose a unique increasing Android `versionCode` for every release. Verify the signing certificate, test upgrade/install/restore/export on devices, and complete Play policy/privacy review before distributing. Reuse the original key only if intentionally updating an app with the same package ID; this copy uses a new ID.

The app has no remote Capacitor server configured. The standard Capacitor template's Android `INTERNET` permission is retained; its necessity for this build has not been device-tested. The bundled page's content security policy restricts connections to its own origin and blob URLs, but this is not a substitute for a native security audit. `allowBackup` and cleartext traffic are disabled. For privacy, PDF and annotations remain in app-local storage unless the user exports/shares them.

## Source and notices

This folder contains copies of the current viewer, annotation shapes, PDF importer/exporter, styling and logo. It is intentionally independent; edits here do not update the web app. See `LICENSE` and `THIRD_PARTY_NOTICES.md` for the copied project, and the installed dependencies' licenses for third-party components.

## GitHub draft release workflow

After merging the workflow into the default branch, configure an `offline-android-release` environment in GitHub repository settings. Enable required reviewers or other protections for it. Add the following **environment secrets** there (never put them in the repository, workflow file, logs, or chat):

- `ANDROID_OFFLINE_KEYSTORE_BASE64`: the base64 encoding of the binary signing keystore, without added log output.
- `ANDROID_OFFLINE_KEYSTORE_PASSWORD`, `ANDROID_OFFLINE_KEY_ALIAS`, and `ANDROID_OFFLINE_KEY_PASSWORD`.

Restrict who can modify the default branch and run/approve this workflow: it runs the checked-in build with the signing secrets. Use the same securely backed-up key for future updates. Set a new Android `versionName` and increase `versionCode` in `android/app/build.gradle` for each release. Once the code and tests are reviewed and merged, use Actions → **Prepare offline Android draft release** on the default branch. Supply a new tag matching the version name exactly, such as `offline-v1.0`, and choose whether it is a pre-release.

The workflow tests and audits dependencies, builds the signed APK and AAB, verifies their signatures, and creates a **draft**, not a public release. It will not overwrite an existing tag. Inspect the draft, signing certificate and checksums; test install, update, sharing, export and airplane mode on supported devices before publishing. If draft creation fails after the tag is created, review the tag and draft manually before cleaning up or retrying; the workflow intentionally will not reuse an existing tag. The draft-release automation has not yet been run using a real signing key.
