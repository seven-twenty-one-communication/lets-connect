# LetsConnect Mobile (React Native + TypeScript)

This is the official mobile client for **LetsConnect**, built with React Native and TypeScript.

## 🚀 Setup & Development

```bash
# 1. Install dependencies
npm install

# 2. Run Metro bundler
npm start

# 3. Launch on Android emulator or connected device
npm run android
```

### Android Studio preview

Open `letsconnect-mobile/android` in Android Studio, not the parent repository folder.
Android Studio will recognize `android/settings.gradle` and the existing React Native app module.
Use a Medium Phone emulator or a physical Android device, then run the `app` configuration.

For a Metro-backed preview, use two terminals:

```bash
# Terminal 1
npm start
```

```bash
# Terminal 2
npm run android
```

The Android project uses React Native 0.75.4 and requires the Android SDK to be configured through `ANDROID_HOME` or `android/local.properties`. Create an ignored `letsconnect-mobile/.env` file with `REACT_APP_API_BASE_URL`; use `http://10.0.2.2:8080/api/v1` for the Android emulator or your development machine's LAN address for a physical device. No iOS native project is included yet.

## Current mobile flows

- Phone OTP sign-in and saved-session restoration
- Topic-filtered discovery of available, verified listeners
- Profile display-name editing and wallet balance
- Explicit per-minute price confirmation before requesting a private audio call
- Agora audio-call controls, call-state polling, and block/report actions

The backend-connected LetsConnect flows are separate from the mock CallIn screen gallery below. Voice rooms and one-to-one chat are available as UI previews only and are not connected to production services. Some Stitch avatar URLs are inaccessible in the emulator, so the preview shows letter-avatar fallbacks.

The backend currently bills only after the caller reports that Agora joined the remote participant. This is not a trusted provider callback, and audio-interruption billing is not implemented; do not treat the call economy as production-ready. OTP, Agora credentials, and payment integrations still require production providers and configuration.

## CallIn UI preview

The debug build opens a screen gallery with direct access to all 20 mock CallIn screens. Release builds start at Login. Select a screen in the gallery to preview it; the screens do not call the backend or perform real authentication, calls, or payments.

The responsive emulator test profiles, screenshot coverage, fixes, and remaining visual-validation gaps are documented in [the responsive testing report](docs/testing/RESPONSIVE_TESTING_REPORT.md). Product and design documentation is available in `docs/design/`.
