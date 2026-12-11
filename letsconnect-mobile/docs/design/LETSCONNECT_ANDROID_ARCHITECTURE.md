# LetsConnect Android Architecture

## Recommendation

Continue with the existing React Native CLI application and TypeScript. It already contains an Android native project, React Native 0.75.4, React 18.3.1, TypeScript, React Navigation dependencies, and reusable native project configuration. Do not scaffold a second app or replace this with a Kotlin-only project. Keep the approved design portable by using React Native components and isolate Android-specific behavior behind platform adapters.

The current app entry point intentionally loads `src/prototype/ConceptPreview.tsx`; production-facing code remains separate and must not be extended during design review. No backend, OTP provider, audio SDK, payment gateway, or admin system is required for this phase.

## Prototype architecture

- **Presentation:** a concept selector, shared screen primitives, and concept-specific layouts and tokens.
- **Navigation:** local prototype state is sufficient for review; move to typed React Navigation auth and app stacks only after a concept is selected.
- **Mock domain data:** typed fixtures for people, availability, rates, calls, wallet transactions, and expert application states. AsyncStorage may retain a prototype-only signed-in session.
- **Interactions:** local state machines for OTP, outgoing/active/ended calls, payment outcomes, and expert approval. These must never imply real money movement or real calls.
- **Platform:** use safe-area-aware layouts, Android back handling, keyboard avoidance, scalable text, and touch targets of at least 48 dp.

## Production structure after UI approval

```text
src/
  app/                 # app composition and providers
  navigation/          # typed auth, app, and call navigation
  features/
    auth/ discovery/ chat/ calls/ wallet/ expert/ profile/
  components/          # shared buttons, fields, cards, dialogs, states
  theme/               # semantic tokens and typography
  services/            # API, secure storage, audio, payments
  state/               # session and cross-feature state
  types/               # shared domain and navigation types
```

Keep feature screens independent of backend transport. Define typed service interfaces and inject mock implementations in prototype/development builds before adding production adapters. Preserve one account and model expert status as an approved capability on that account; approval must not automatically set the expert online.

## Android-specific considerations

- Handle system back predictably across onboarding, sheets, call states, and nested settings.
- Use Android runtime permissions only when a real microphone call is introduced; never request them merely to preview a screen.
- Test keyboard, safe-area, font scaling, narrow screens, and light/dark system bars on emulator and physical-device sizes.
- Keep call state resilient to app backgrounding, audio focus changes, and connectivity changes in the future production phase.

## Existing repository constraints

The repository includes backend-connected production modules and Agora-related dependencies, but the prototype entry point is isolated from them. Do not call those services from design mockups. There is no configured iOS native project in this checkout; shared React Native architecture can support future iOS work without making iOS part of this phase.
