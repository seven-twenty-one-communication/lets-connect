# CallIn Responsive Emulator Validation

## Result

All 20 debug-preview screens were opened and captured at five responsive viewport profiles (100 screen/profile captures total). A tablet Host Dashboard status-label wrapping issue found during screenshot review was fixed and recaptured. TypeScript validation and the Android debug build pass.

This is responsive viewport and rendering validation, not a production-readiness or pixel-perfect visual sign-off.

## Test environment and profiles

Testing used the existing `Medium_Phone_API_37.0` Android emulator (API 37) with the React Native CLI debug build and Metro. Android SDK command-line tools and additional AVDs were unavailable, so each profile was simulated on this single AVD by overriding its display size and density with `adb shell wm size` and `adb shell wm density`. The device settings were reset after testing.

| Profile | Emulator override | Approximate logical viewport |
|---|---:|---:|
| Small phone | 720 × 1280 px at 320 dpi | 360 × 640 dp |
| Standard phone | 1080 × 2400 px at 420 dpi | 411 × 914 dp |
| Large phone | 1440 × 3200 px at 480 dpi | 480 × 1067 dp |
| Tablet portrait | 1600 × 2560 px at 320 dpi | 800 × 1280 dp |
| Tablet landscape | 2560 × 1600 px at 320 dpi | 1280 × 800 dp |

These are emulator viewport overrides, not independent phone/tablet hardware tests. Foldables, cutouts, and separate three-button-navigation devices were not available.

## Screen coverage

Each screen was opened from the debug gallery, checked for its screen-specific visible text, and captured as a PNG in every profile.

| # | Screen | Small | Standard | Large | Tablet portrait | Tablet landscape |
|---:|---|:---:|:---:|:---:|:---:|:---:|
| 1 | Login | Pass | Pass | Pass | Pass | Pass |
| 2 | Explore Home | Pass | Pass | Pass | Pass | Pass |
| 3 | Person Profile | Pass | Pass | Pass | Pass | Pass |
| 4 | Random Voice Matching | Pass | Pass | Pass | Pass | Pass |
| 5 | Outgoing Call | Pass | Pass | Pass | Pass | Pass |
| 6 | Incoming Call | Pass | Pass | Pass | Pass | Pass |
| 7 | Active Voice Call | Pass | Pass | Pass | Pass | Pass |
| 8 | Recent Calls | Pass | Pass | Pass | Pass | Pass |
| 9 | Chats | Pass | Pass | Pass | Pass | Pass |
| 10 | Chat Conversation | Pass | Pass | Pass | Pass | Pass |
| 11 | Wallet Recharge | Pass | Pass | Pass | Pass | Pass |
| 12 | Voice Rooms | Pass | Pass | Pass | Pass | Pass |
| 13 | Live Voice Room | Pass | Pass | Pass | Pass | Pass |
| 14 | My Profile | Pass | Pass | Pass | Pass | Pass |
| 15 | Edit Profile | Pass | Pass | Pass | Pass | Pass |
| 16 | Settings & Safety | Pass | Pass | Pass | Pass | Pass |
| 17 | Become a Host | Pass | Pass | Pass | Pass | Pass |
| 18 | Host Dashboard | Pass | Pass | Pass | Pass | Pass |
| 19 | Host Earnings | Pass | Pass | Pass | Pass | Pass |
| 20 | Host Withdrawal | Pass | Pass | Pass | Pass | Pass |

The captures were reviewed as per-profile contact sheets and as full-size samples, including Explore, Wallet, and Host Dashboard at phone and tablet sizes. Android status and navigation bars remained visible. Keyboard checks on the small-phone profile confirmed the phone-number input and Edit Profile inputs could be focused; Edit Profile remained scrollable to **Save Changes** with the keyboard open. Login was also inspected at Android font scale 1.3.

## Fix made

On tablet-sized widths, the Host Dashboard's `Online` indicator wrapped because the shared header reserved only 40 dp for its right-hand content. The header now sizes that slot to its content, and the status label is constrained to one line. The fix was checked on small and large phones and tablet portrait and landscape; the standard-phone full capture set was also refreshed after the change.

## Validation commands

- `npm.cmd run type-check` — passed.
- `cd android; .\gradlew.bat app:assembleDebug --quiet` — passed.

## Known gaps

- A complete side-by-side or pixel-difference review of all 20 Stitch exports was not performed. Contact-sheet review is useful for layout inspection but does not establish exact visual parity. A prior browser capture of the static Explore reference clipped its content, so it was not treated as a reliable pixel baseline.
- Remote Stitch avatar URLs are not available in the emulator; the app displays its letter-avatar fallback instead of reference photos.
- Keyboard behavior was exercised on Login and Edit Profile at the small profile, not every form or orientation. Network/offline states, background/foreground transitions, and all navigation/action paths were not exhaustively tested.
- The five viewport profiles were simulated on one AVD; they do not replace testing on independent emulators or physical devices.

Screenshot PNGs and contact sheets are retained outside the repository in this session's `files/responsive-captures/` directory; they are not committed as large binary files.
