# LetsConnect Design Concept C - Audio-First Social

## Identity
Live, rhythmic and voice-led. Discovery is organized around who is available now and why.

## Palette
- Canvas: deep navy `#09111F`
- Surface: `#142238`
- Primary: audio mint `#22D3A5`
- Secondary: indigo `#7C8CFF`
- Online: `#50E5B5`
- Ink: `#F7FAFF`

## Typography
- Bold, high-contrast system typography.
- Compact labels with clear online/live status.
- Large call and profile names.

## Components
- Live cards with waveform-like indicators.
- Audio rings and active presence.
- Strong call action.
- Dark bottom sheet and modal contrast.
- High-visibility touch targets.

## Navigation
Five-item bottom tab bar with a mint active state.

## Key screens
- Home defaults to live-now expert cards.
- Profile emphasizes rate, availability and one-tap call.
- Calling is the visual center: avatar, timer, mute, speaker and end call.
- Wallet supports fast top-ups and call-duration estimates.
- Expert setup uses live-state and earnings concepts.

## Screen and interaction direction

- **Authentication:** dark canvas with a bright audio-wave brand mark, high-contrast phone and OTP inputs, and a short onboarding sequence using illuminated selection chips.
- **Discovery:** an availability-first "Live now" rail with animated-style static waveform marks and explicit online labels, followed by topic filters and searchable people. Cards prioritize presence, languages, rate, and a strong profile/call affordance.
- **Expert profile:** dark immersive sheet with a large avatar/presence ring, short bio, language and interest tags, visible ₹/min, and a prominent voice-call action. Chat remains a separate secondary action; report/block stay accessible.
- **Chat:** dark, low-glare conversation view with strong contrast for message text and a distinct composer.
- **Calling:** full-screen audio stage with a subtle waveform/ring, large participant avatar, clear RINGING versus CONNECTED label, timer only after connection, large mute/speaker targets, and a high-contrast end button. Reconnecting and failed states replace—not obscure—the call status.
- **Wallet:** dark balance panel and bright, distinct top-up action. Show mock transaction, call-charge, and refund rows without implying platform fees or an undocumented rate-to-minutes conversion.
- **Expert registration:** voice-oriented but conventional wizard: progress, short bio, preset avatar, languages/interests, conversation preferences, rate, availability, terms, and explicit review status. Live toggle appears only in approved dashboard, defaults off.
- **Expert dashboard and settings:** a clear availability control, incoming-call alert, earnings/payout history, and settings using dark surfaces with legible labels and focus states.

## Component direction

Use bright mint as the primary action and status color, indigo for secondary voice surfaces, and reserve red for destructive/end-call actions. Icons can use simple waveform, microphone, speaker, search, wallet, and profile line symbols from a consistent set. Avoid relying on glow alone to signal state; pair every audio/presence treatment with text.

## Navigation

The five-item bottom bar is dark and compact, with a bright mint active state. A persistent visible availability state belongs only in the expert area; callers should see availability on each person card and profile.
