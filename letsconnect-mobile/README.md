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

The Android project uses React Native 0.75.4 and requires the Android SDK to be configured through `ANDROID_HOME` or `android/local.properties`. Create an ignored `letsconnect-mobile/.env` file with `REACT_APP_API_BASE_URL`; use `http://10.0.2.2:8080/api/v1` for the Android emulator or your development machine's LAN address for a physical device. No iOS native project is included yet.

## Current mobile flows

- Phone OTP sign-in and saved-session restoration
- Topic-filtered discovery of available, verified listeners
- Profile display-name editing and wallet balance
- Explicit per-minute price confirmation before requesting a private audio call
- Agora audio-call controls, call-state polling, and block/report actions

The client uses original LetsConnect branding and does not reproduce Connecto's listing artwork or exact screens. Voice rooms and one-to-one text chat remain deferred because their actual in-app flows have not been verified. Avatar generation and language filtering are also not implemented; existing avatar URLs and listener language labels are displayed where available.

The backend currently bills only after the caller reports that Agora joined the remote participant. This is not a trusted provider callback, and audio-interruption billing is not implemented; do not treat the call economy as production-ready. OTP, Agora credentials, and payment integrations still require production providers and configuration.
