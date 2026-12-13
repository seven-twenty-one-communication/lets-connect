# LetsConnect Navigation Flow

## Entry and authentication

```text
Splash
  ├─ saved session → Home
  └─ no session → Welcome → Onboarding → Mobile number → OTP
       ├─ invalid/expired code → OTP error and retry
       └─ valid simulated code → Display name → Avatar → Interests → Languages → Home
```

Returning users retain their session and skip onboarding. The prototype OTP is simulated; no provider is contacted.

## Main app navigation

```text
Home / Discover  ↔  Chats  ↔  Wallet  ↔  Expert  ↔  Profile
```

The five destinations are available from the bottom navigation. Home prioritizes the shortest product journey:

```text
Discover → Expert profile → Confirm rate and balance → Outgoing call
         → Connected call → Call summary → Discover
```

Opening a profile preserves the discovery state. Chat from a profile opens or creates a conversation without starting a call.

## Calling overlay

```text
Profile / Incoming notification
  ├─ insufficient balance → Wallet top-up → return to call confirmation
  └─ call confirmation → Outgoing (not billed)
       ├─ rejected / missed / network failure → terminal status (not billed)
       └─ accepted → Active call (connected duration only)
            → End call → Call summary → history / profile / discovery
```

Incoming call actions are accept or reject. Mute and speaker controls are available only in the active-call state. Network loss can enter a reconnecting state before the call ends. No recording is enabled by default.

## Wallet flow

```text
Wallet → Add money → Select amount → Select payment method → Processing
       ├─ success → updated mock balance + transaction history
       └─ failure → retry or cancel without balance change
```

Transactions are labeled as mock data. Call charges represent connected call duration only; no platform commission, payment pricing, or payout rule is assumed.

## Expert capability flow

```text
Expert tab
  ├─ no application → information → application steps → terms → submit
  └─ application exists → pending / changes requested / approved / rejected
       └─ approved → dashboard → explicit online toggle → incoming call
```

Expert onboarding uses the existing account. An approved expert remains offline until they opt in. Changes-requested and rejected states offer an edit/resubmit path in the prototype.

## Profile, safety, and settings

Profile → Edit profile / Preferences / Notifications / Privacy / Blocked users /
Help and support / Terms / Privacy policy / Account deletion / Log out.

Report, block, logout, and deletion require confirmation. Destructive or account-level actions must not happen from a single accidental tap.

## Navigation implementation boundary

The review prototype can use local state and modal overlays. After a concept is selected, implement the same flow as typed React Navigation auth/app stacks with a root call navigator. Preserve Android back behavior and modal return destinations.
