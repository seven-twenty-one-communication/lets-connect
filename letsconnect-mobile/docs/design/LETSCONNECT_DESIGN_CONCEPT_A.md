# LetsConnect Design Concept A - Youthful Social

## Identity
Friendly, energetic and creator-led. Designed to feel expressive without becoming noisy.

## Palette
- Canvas: warm `#FFF9F5`
- Surface: `#FFFFFF`
- Primary: coral pink `#FF6B9E`
- Secondary: violet `#6C63FF`
- Online: mint `#20C997`
- Ink: `#17152A`

## Typography
- System rounded/medium hierarchy for broad Android and iOS compatibility.
- Screen titles 20–24 px, semibold to bold.
- Short supporting text and clear call-to-action labels.

## Components
- 20–24 px cards and bottom sheets.
- Pill category filters.
- Large circular avatars.
- Floating rounded wallet pill.
- Prominent full-width call button.

## Navigation
Five-item bottom tab bar with expressive first letter icons and active coral state.

## Key screens
- Home uses category chips and recommended expert cards.
- Profile uses a warm bottom sheet with bio, rate and call action.
- Calling uses a soft violet full-screen state.
- Wallet uses mint/pink product accents and clear balance cards.
- Expert registration uses friendly step numbers and progress.

## Screen and interaction direction

- **Authentication:** friendly welcome illustration made from original abstract shapes; single mobile-number field, clear OTP boxes, then short name/avatar/preferences steps with a visible progress indicator.
- **Discovery:** a prominent "Who do you want to talk to?" prompt, horizontally scrollable topic chips, and expressive stacked expert cards. Each card puts avatar, online state, languages, interest, and ₹/min on one scan line. A visible search entry and filter sheet stay secondary to the recommended list.
- **Expert profile:** warm full-height profile sheet with a large predefined avatar, short bio, language and interest chips, explicit availability, rate, and separate "Voice call" and "Chat" actions. Safety actions sit in an overflow menu.
- **Chat:** lively but restrained conversation list, soft incoming/outgoing bubbles, and a clear empty state.
- **Calling:** outgoing screen with avatar and ringing status, followed by a violet active-call screen with high-contrast mute, speaker, and end controls. End screen confirms the call ended; mock billing is only associated with connected duration.
- **Wallet:** coral balance card, neutral amount rows, distinct payment method and processing/success/failure states, and a readable transaction timeline.
- **Expert registration:** friendly one-step-at-a-time form, avatar presets, bio and preference selections, availability, rate entry without invented platform limits, terms, then pending/changes-requested/approved/rejected states. Approval keeps the expert offline.
- **Expert dashboard and settings:** the same app navigation; welcoming earnings summary, obvious online toggle only after approval, and familiar list rows for profile, privacy, notifications, support, legal links, logout, and account deletion.

## Component direction

Primary buttons use filled coral with white text; secondary buttons use white surfaces and coral outlines; destructive actions use a separate red treatment. Icons are simple rounded-line symbols, never letter placeholders in final production UI. Cards use soft elevation sparingly, category chips use rounded pills, and status is communicated with both text and a green indicator.

## Navigation

Keep the five destinations—Home, Chats, Wallet, Expert, Profile—visible in a friendly bottom bar. The main discovery CTA remains visually dominant but not floating over content.
