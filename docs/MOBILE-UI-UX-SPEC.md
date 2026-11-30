# Connecto — Mobile UI/UX Specification (React Native)

> **Purpose:** Complete mobile UI/UX blueprint for **Connecto** (React Native + TypeScript), inspired by proven social-audio and anonymous-support patterns from **Connecto Mobile** and **WispUp Mobile**, while establishing a distinct, original visual identity and superior dual-role experience.

---

## 1. Competitive Pattern Synthesis (Not a Clone)

| UX Dimension | Connecto Mobile Pattern | WispUp Mobile Pattern | **Our Connecto Original Design** |
| :--- | :--- | :--- | :--- |
| **Visual Theme** | Dark navy (`#0B132B`) + Royal Blue (`#4A7BF7`) | Minimalist light/calm distraction-free layout | **Midnight Violet (`#0B0F19`) + Electric Violet (`#7C3AED`) + Rose (`#EC4899`) + Amber Coins (`#F59E0B`)** |
| **Onboarding** | Phone OTP + Avatar + Language | Minimalist: Phone + Nickname only, zero friction | **2-Step Fast Onboarding:** Phone OTP → Pick 3D/Illustrated Avatar + Nickname + Spoken Languages |
| **Discovery** | Listener cards with voice sample, rate, online dot | Topic-based mood chips & conversation starters | **Hybrid Discovery:** Horizontal Mood/Topic Chips + Language Filter Pills + Live Listener Cards with Availability Dot & Transparent Rate Badge |
| **Privacy** | AI/3D avatars, no real photos/camera | Total anonymity, no follower counts or timelines | **Avatar-First Identity:** Expressive preset avatars, no public follower counts, zero camera/GPS required |
| **Calling Flow** | Direct 1-on-1 audio call via Agora | Text-first rooms transitioning to 1-on-1 | **Direct 1-on-1 Audio First:** Explicit price-confirmation sheet → Ringing → Connected Agora Audio → Post-call rating |
| **Role Model** | Separate Host vs User apps/flows | Peer-to-peer equal users | **One Account, Dual Mode:** Seamless toggle between Caller Mode & Listener Mode in one app |

---

## 2. Design System Tokens (`src/theme/colors.ts`)

### Color Palette
- **Background:** `#0B0F19` (Deep Midnight)
- **Surface / Card:** `#151D2F`
- **Surface Elevated / Input:** `#1E293B`
- **Primary Brand:** `#7C3AED` (Electric Violet)
- **Primary Soft / Active Tint:** `#A78BFA`
- **Secondary Accent:** `#EC4899` (Warm Rose — for highlights & live badges)
- **Coin / Earnings Gold:** `#F59E0B`
- **Status Online:** `#10B981` (Emerald)
- **Status Busy / End Call:** `#EF4444` (Coral Red)
- **Status Offline / Muted:** `#64748B`
- **Text Primary:** `#F8FAFC`
- **Text Secondary:** `#94A3B8`
- **Border:** `#334155`

### Typography & Spacing
- **Radii:** Cards `16px` (`borderRadius: 16`), Pills/Chips `999px`, Buttons `14px`, Modals `24px` top radius.
- **Touch Targets:** Minimum `48x48dp` for all primary CTAs and call controls.
- **Typography Scale:**
  - Hero / Timer: `28px–36px` Bold (`700`/`800`), tabular-nums for call timers.
  - Section Title: `18px–20px` Bold.
  - Card Title: `16px` SemiBold (`600`).
  - Body / Bio: `14px` Regular, line-height `20px`.
  - Badge / Caption: `12px` Medium (`500`).

---

## 3. Navigation Architecture

```
AuthGate (Session Restore)
 ├── Unauthenticated ──► AuthScreen (Phone + OTP) ──► ProfileSetupScreen (if new user)
 └── Authenticated ────► MainTabs (Bottom Tab Bar)
                          ├── Tab 1: Discover (Browse Online Listeners + Filters + Wallet Pill)
                          ├── Tab 2: Calls / History (Past Calls + Ratings + Quick Re-call)
                          ├── Tab 3: Host / Earn (Listener Online Toggle, Rate, Incoming Calls, Earnings)
                          └── Tab 4: Profile (Avatar, Languages, Wallet/Coins, Safety/Blocklist, Settings)

Global Modals / Overlays (Above Tabs):
 ├── ListenerDetailSheet (Bio, Tags, Rate Confirmation → "Start Audio Call")
 ├── Outgoing / Active CallScreen (Full-screen dark audio room UI)
 ├── IncomingCallOverlay (Full-screen ringing alert for Listener with Accept / Decline)
 ├── PostCallReviewModal (1–5 Stars + Quick Tags like "Great Listener", "Fun Talk")
 ├── WalletRechargeModal (Coin Packs + Transaction Ledger)
 └── SafetyReportModal (Report Reason + Block User Confirmation)
```

---

## 4. Screen-by-Screen UI/UX Blueprint

### Screen 1: Phone OTP Login (`AuthScreen`)
- **Layout:** Clean centered brand emblem + tagline (*"Real voices. Real conversations."*).
- **Inputs:**
  - Country prefix pill (`+91`) + 10-digit mobile number input (`keyboardType="phone-pad"`).
  - Primary CTA: **"Send OTP"** (disabled until 10 digits entered).
  - Step 2: 6-digit OTP input + **"Resend OTP (30s)"** countdown + **"Verify & Continue"**.
- **Dev/Mock Mode Banner:** Subtle badge in `__DEV__` mode showing *"Dev OTP Mode: Use 123456"* so testing is instant until live SMS OTP API is connected.
- **Compliance:** *"By continuing, you agree to our Terms & 18+ Community Guidelines."*

### Screen 2: Quick Profile & Avatar Setup (`ProfileSetupScreen`)
- **Goal:** Zero-friction WispUp-style entry (under 15 seconds).
- **Elements:**
  - **Avatar Picker Grid:** 8–12 expressive preset 3D/illustrated avatars (no camera upload required).
  - **Display Nickname:** Input (`3–25` chars), e.g., *"Aarav"*, *"Meera"*.
  - **Spoken Languages:** Multi-select chips (`Hindi`, `English`, `Tamil`, `Telugu`, `Bengali`, `Kannada`, `Marathi`, `Punjabi`, `Gujarati`, `Malayalam`).
  - **CTA:** **"Start Exploring"**.

### Screen 3: Home / Discover Listeners (`DiscoverScreen`)
- **Top Header:**
  - Greeting + *"Find someone to talk to"*
  - **Wallet Pill (top right):** Amber coin icon + balance (e.g., `🪙 120`) → taps open Wallet Modal.
- **Filter Strip 1 — Mood / Topic Chips (Horizontal Scroll):**
  - `All`, `Casual Chit-Chat`, `Late Night Talks`, `Music & Movies`, `Gaming & Hobbies`, `Life & Friendships`, `Career & Ambitions`.
- **Filter Strip 2 — Language Pills:**
  - `All Languages`, `Hindi`, `English`, `Tamil`, `Telugu`, etc.
- **Listener Cards (Vertical List with Pull-to-Refresh):**
  - Left: Avatar (`56px`) with live **Emerald Online Dot** (`#10B981`) or **Red Busy Dot** (`#EF4444`).
  - Middle: Nickname, Rating (`★ 4.9 (42)`), Spoken Language tags, 1-line Bio preview.
  - Right: Rate badge (`🪙 10/min`) + Rounded **"Call"** button (`#7C3AED`).
  - Top-right subtle `...` menu for quick **Report / Block**.
- **Empty / Offline State:** Friendly illustration + *"No listeners online for this filter right now"* + **"Clear Filters"** button.

### Screen 4: Call Confirmation Sheet (`ListenerDetailSheet`)
- **Rule:** Never start a paid call silently; always show transparent pricing first.
- **Content:**
  - Large Avatar, Nickname, Bio, Languages, Completed Calls count.
  - **Pricing Box:** *"Rate: 10 Coins / min • Your Balance: 120 Coins (≈ 12 mins)"*
  - If balance < 1 minute rate: Show **"Insufficient Coins"** + **"Recharge Wallet"** CTA.
  - Primary CTA: **"Start Audio Call"** (`#10B981` or `#7C3AED`).

### Screen 5: Active 1-on-1 Audio Call (`CallScreen`)
- **Visuals:** Full-screen dark gradient (`#0B0F19` → `#1A1033`), centered animated pulsing rings around the peer's Avatar.
- **Status Separation:**
  - `INITIATED / RINGING`: *"Calling Priya..."* (shows elapsed ring time, **0 coins billed**).
  - `CONNECTED`: *"Connected"* badge in Emerald + **Live Billable Timer (`02:14`)** + estimated coins meter.
- **Bottom Controls (Large Accessible Buttons):**
  - **Mute Mic** (toggle)
  - **Speakerphone** (toggle)
  - **End Call** (large `#EF4444` circular button)
  - **Safety Shield Icon** (top right — instant Report / End & Block)

### Screen 6: Listener Incoming Call Overlay (`IncomingCallOverlay`)
- **Triggered when:** Listener is Online and receives a call via WebSocket/Polling/FCM.
- **Content:**
  - *"Incoming Audio Call"* pulsing banner.
  - Caller safe projection: Avatar + Nickname + Selected Topic (never shows caller's phone number).
  - Rate reminder: *"Earning ₹2 / min"* (or configured listener rate).
  - **Accept** (`#10B981` large button) & **Decline** (`#EF4444` large button).

### Screen 7: Listener / Host Mode Panel (`ListenerPanel`)
- **Availability Hero Card:** Big Online / Offline toggle switch (`"You are Online & Visible"` / `"You are Offline"`).
- **Approval Status Banner:** Shows `PENDING`, `APPROVED`, or `NOT_APPLIED` (with quick *"Apply to Become a Listener"* form if not enrolled yet).
- **Rate & Bio Editor:** Set per-minute coin rate (within admin min/max bounds), edit bio and topic tags.
- **Earnings Summary:** Total earned balance, completed calls, minutes spoken, and **"Request UPI Payout"** button.

### Screen 8: Wallet & Coin Recharge (`WalletModal`)
- **Dual Balance Clarity:** Caller Coin Balance (`🪙`) shown separately from Listener Earned Balance (`₹`).
- **Coin Packages Grid:** e.g., Starter (50 Coins - ₹49), Popular (120 Coins - ₹99), Value (350 Coins - ₹249).
- **Dev/Mock Top-up:** In dev mode, clicking a pack credits mock test coins immediately via test endpoint so full call billing can be tested end-to-end.
- **Transaction History List:** Credits, Call Debits, Refunds with timestamps.

### Screen 9: Call History & Post-Call Review (`HistoryScreen` & `PostCallReviewModal`)
- **Post-Call Review Modal:** Appears after a connected call ends; 1–5 Star tap + optional feedback chips (`"Good Listener"`, `"Friendly"`, `"Fun Talk"`, `"Helpful"`).
- **History Tab:** Chronological list of past calls (Avatar, Nickname, Status badge `COMPLETED`/`MISSED`/`REJECTED`, Duration, Coins).

### Screen 10: Profile & Safety (`ProfileScreen`)
- Edit Nickname, Avatar, Spoken Languages.
- **Blocked Users** manager (view & unblock).
- **Safety & Helplines** modal (24/7 crisis support directory + Community Guidelines).
- **Logout** & **Account Deletion** confirmation.

---

## 5. UX Guardrails
1. **No Fake Connections:** Never start the billable call timer until the server confirms `CONNECTED`.
2. **No Hardcoded Rates/Commissions:** Always render rates and balances returned by the backend API.
3. **Graceful Offline/Error Handling:** Every screen supports loading skeletons, inline retry banners, and clear non-blaming error messages.
4. **Accessibility:** Minimum `48dp` touch targets, high contrast text (`#F8FAFC` on `#0B0F19`), `accessibilityLabel` on all icon buttons.
