---
name: "CallIn — Midnight Neon"
description: "Dark-mode social friendship and voice-conversation design system for India, built on deep indigo-plum surfaces, hot pink actions, electric cyan highlights, and INR pricing."
---

## Overview

CallIn is a social friendship and voice-conversation mobile app for the Indian market, built on the **Midnight Neon** visual identity. Deep indigo-plum surfaces reduce eye strain during evening and late-night conversations while letting hot pink actions, electric cyan navigation highlights, and warm amber accents create an inviting, energetic, and trustworthy experience.

## Colors

The palette anchors on a deep indigo-plum dark canvas (`#120C24`) with layered card (`#1E1538`) and elevated (`#2A1E4D`) surfaces. Every foreground token is tuned for WCAG AA contrast on dark surfaces.

- **Primary (Hot Pink):** `#E11D74` drives primary Call buttons, selected category chips, and key conversion moments.
- **Secondary (Electric Cyan):** `#00D4FF` highlights active bottom-navigation tabs, verified accents, and live audio wave details.
- **Accent (Amber):** `#FACC15` highlights ratings, wallet recharge badges, and featured highlights.
- **Status (Live Green):** `#10B981` indicates real-time online availability.

```yaml
colors:
  primary: "#E11D74"
  on-primary: "#FFFFFF"
  primary-container: "#D91670"
  on-primary-container: "#FFFFFF"
  secondary: "#00D4FF"
  on-secondary: "#120C24"
  secondary-container: "#0E3A53"
  on-secondary-container: "#BAE6FD"
  tertiary: "#7C3AED"
  on-tertiary: "#FFFFFF"
  tertiary-container: "#2E1065"
  on-tertiary-container: "#DDD6FE"
  accent: "#FACC15"
  on-accent: "#120C24"
  accent-container: "#422006"
  on-accent-container: "#FEF08A"
  success: "#10B981"
  on-success: "#052E16"
  success-container: "#064E3B"
  on-success-container: "#6EE7B7"
  error: "#F43F5E"
  on-error: "#1E1E1E"
  error-container: "#4C0519"
  on-error-container: "#FFE4E6"
  background: "#120C24"
  on-background: "#F8F5FF"
  surface: "#120C24"
  surface-container-lowest: "#0D081A"
  surface-container-low: "#1E1538"
  surface-container: "#1E1538"
  surface-container-high: "#2A1E4D"
  on-surface: "#F8F5FF"
  on-surface-variant: "#C4B5FD"
  outline: "#8B7AB8"
  outline-variant: "#36285E"
```

## Typography

**Outfit** powers headings and brand display moments with modern geometric confidence. **Plus Jakarta Sans** keeps body copy, interests, and button labels crisp on mobile screens. **JetBrains Mono** renders INR wallet balances, per-minute rates (`₹12/min`), and call timers with strict tabular alignment.

```yaml
typography:
  display-md:
    fontFamily: "Outfit"
    fontSize: 36px
    fontWeight: 800
    lineHeight: 42px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Outfit"
    fontSize: 28px
    fontWeight: 800
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Outfit"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0px
  title-sm:
    fontFamily: "Outfit"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Built on a strict 8-point spacing grid (`4px` half-step for micro-spacing) for a `390px` mobile viewport with `16px` horizontal page margins and `16px` vertical section gaps.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
```

## Elevation & Depth

Hierarchy uses tonal surface stepping (`#120C24` → `#1E1538` → `#2A1E4D`) paired with subtle `1px` translucent borders (`outline-variant`) and restrained ambient shadows on primary hero cards. Avoid heavy neon blur or cluttered multi-border nesting.

## Shapes

Generous, friendly corner radii (`20px`–`24px` on cards, `9999px` pill buttons and chips) keep the dark UI approachable and tactile.

```yaml
rounded:
  sm: 8px
  DEFAULT: 16px
  md: 20px
  lg: 24px
  xl: 28px
  full: 9999px
```

## Motion & Micro-interaction

Interactive controls respond within `120ms` (`ease-out`) while confirmation sheets and modals enter over `240ms` with smooth deceleration.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Friendly, warm, and conversational—never clinical, transactional, or dating-only.
- **Pricing & Currency:** Always display Indian Rupees (`₹`) with clear per-minute rates (`₹12/min`, `Free`) and confirm before starting any paid call.
- **Safety & Privacy:** Keep block, report, and safety controls easy to reach; use realistic fictional demo counts clearly labelled as demo data.
