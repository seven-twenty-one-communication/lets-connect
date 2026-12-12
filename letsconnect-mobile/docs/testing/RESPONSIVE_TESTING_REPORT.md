# CallIn Responsive Testing Report

**Status: device and emulator testing NOT PERFORMED for this revision.**

This report replaces an earlier version that claimed 100 emulator captures and a passing type-check. No screenshots exist in the repository to support the capture claim, and the type-check was failing at the time. Those claims are removed.

## Verified (automated, this revision)

| Check | Result |
|---|---|
| `npx tsc --noEmit` | Verified: 0 errors |
| `jest` (identity + avatar privacy unit tests) | Verified: 2 suites, 11 tests pass |
| `eslint src App.tsx __tests__` | Verified: 0 errors (warnings remain, mostly inline styles) |
| `gradlew app:assembleDebug` | Verified: BUILD SUCCESSFUL |

## Device / emulator testing (2026-12-11)

Single emulator: AVD `Medium_Phone_API_37.0` (Android API 37, debug build, Metro). Tablet profile simulated with `adb shell wm size 2560x1600` + `wm density 280` (about 914 x 571 dp); display settings were reset afterwards (verified 1080x2400 / 420 dpi). Only the screens listed below were opened; screenshots are in `docs/testing/screenshots/`.

| Device | Resolution / density | Orientation | Screens | Result |
|---|---|---|---|---|
| Emulator phone | 1080x2400 @ 420 dpi | Portrait | Gallery, Login, Incoming Call | VERIFIED visually: bundled fonts, Material icons, login gradient render; no clipping seen |
| Emulator phone | 1080x2400 @ 420 dpi | Portrait | Explore | VERIFIED error state only ("Network Error": backend not running) |
| Emulator "tablet" | 2560x1600 @ 280 dpi | Landscape-size | Gallery, Login, Incoming Call | VERIFIED visually: content width capped and centred; call screen centred |
| Small phone, large phone, foldable | - | Both | All | NOT TESTED |
| Phone | - | Landscape | All | NOT TESTED |
| Tablet | - | Portrait | All | NOT TESTED |
| All other screens (about 17) on every profile | - | - | - | NOT TESTED |
| Real physical device | - | - | - | NOT TESTED |

No pixel-level comparison against the Stitch HTML was done; fidelity statements above are visual impressions only.

Found during testing and fixed: a JSX whitespace string in `App.tsx` crashed the app at launch ("Text strings must be rendered within a Text component"); a white window flash before the JS bundle loaded (added `windowBackground`).

## Known issues / limitations

- Screens that use responsive helpers (`useResponsive`) are source-reviewed only.
- Call screens (outgoing, incoming, active, random matching) are not scrollable, so landscape on small heights may clip controls. Not verified.
- No `maxFontSizeMultiplier` on most text; large Android font scaling is untested.
- Fonts: Outfit, Plus Jakarta Sans and JetBrains Mono (static OFL TTFs) are bundled in `android/app/src/main/assets/fonts`. iOS font linking was not done (Android only). Some inline-styled text (e.g. the app startup error view) still uses the system font.
- Icons: `react-native-vector-icons` MaterialIcons replaces unicode glyphs in nav, call controls, headers and chevrons. Stitch uses Material Symbols Outlined, so shapes are close but not identical. Decorative waveform glyphs remain text.
- Gradients: `react-native-linear-gradient` is used for the login CTA and match hero.
- Wallet 3-column grid, call-screen landscape scrolling and `maxFontSizeMultiplier` are still open.
- Photo privacy is frontend-defensive only (device-level "hide photos" toggle and optional `photoHidden` flags). The backend returns `avatarUrl` unconditionally and pushes `senderAvatar` in chat WebSocket events, so real enforcement requires backend changes.

## Not tested

Keyboard overlap on device, gesture vs three-button navigation, display-size scaling, cutouts, edge-to-edge, tablet multi-column layouts, foldable posture changes.
