---
name: "INSPIRE FACEBOOK"
description: "Premium clean light-mode design system for INSPIRE FACEBOOK (CREATE • TRACK • GROW), a team work-tracking platform for a 1–10 person Facebook content team."
---

## Overview

INSPIRE FACEBOOK (**CREATE • TRACK • GROW**) is a focused, high-clarity team work-tracking platform for a 1–10 person Facebook content team. The aesthetic is **Corporate / Modern** and **Minimalism**: crisp `#F8FAFC` slate-tinted canvas, pure white rounded cards with soft ambient shadows, deep `#172554` navy anchors, and vibrant `#2563EB` cobalt blue for primary actions and active states.

## Colors

The palette pairs `#2563EB` primary cobalt and `#172554` deep navy with a `#F8FAFC` light background, pure `#FFFFFF` card surfaces, `#1E293B` primary ink, and `#64748B` secondary text. Semantic status colors (`#16A34A` success, `#F59E0B` warning, `#DC2626` danger) are reserved strictly for report statuses, target completion indicators, and alerts.

```yaml
colors:
  accent: "#2563EB"
  navy: "#172554"
  on-navy: "#FFFFFF"
  success: "#16A34A"
  on-success: "#052E16"
  success-container: "#DCFCE7"
  on-success-container: "#14532D"
  warning: "#F59E0B"
  on-warning: "#451A03"
  warning-container: "#FEF3C7"
  on-warning-container: "#78350F"
  light:
    primary: "#2563EB"
    on-primary: "#FFFFFF"
    primary-container: "#1D4ED8"
    on-primary-container: "#DBEAFE"
    secondary: "#172554"
    on-secondary: "#FFFFFF"
    secondary-container: "#EFF6FF"
    on-secondary-container: "#1E3A8A"
    tertiary: "#475569"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#F1F5F9"
    on-tertiary-container: "#1E293B"
    error: "#DC2626"
    on-error: "#FFFFFF"
    error-container: "#FEE2E2"
    on-error-container: "#7F1D1D"
    background: "#F8FAFC"
    on-background: "#1E293B"
    surface: "#F8FAFC"
    surface-dim: "#E2E8F0"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F1F5F9"
    surface-container: "#E2E8F0"
    surface-container-high: "#CBD5E1"
    surface-container-highest: "#94A3B8"
    on-surface: "#1E293B"
    surface-variant: "#EFF6FF"
    on-surface-variant: "#627289"
    outline: "#94A3B8"
    outline-variant: "#E2E8F0"
    inverse-surface: "#172554"
    inverse-on-surface: "#F8FAFC"
    inverse-primary: "#93C5FD"
  dark:
    primary: "#60A5FA"
    on-primary: "#172554"
    primary-container: "#1E40AF"
    on-primary-container: "#DBEAFE"
    secondary: "#93C5FD"
    on-secondary: "#172554"
    secondary-container: "#1E3A8A"
    on-secondary-container: "#DBEAFE"
    tertiary: "#94A3B8"
    on-tertiary: "#0F172A"
    tertiary-container: "#1E293B"
    on-tertiary-container: "#E2E8F0"
    error: "#F87171"
    on-error: "#450A0A"
    error-container: "#7F1D1D"
    on-error-container: "#FEE2E2"
    background: "#0F172A"
    on-background: "#F8FAFC"
    surface: "#0F172A"
    surface-dim: "#0F172A"
    surface-bright: "#1E293B"
    surface-container-lowest: "#020617"
    surface-container-low: "#1E293B"
    surface-container: "#334155"
    surface-container-high: "#475569"
    surface-container-highest: "#64748B"
    on-surface: "#F8FAFC"
    surface-variant: "#1E293B"
    on-surface-variant: "#94A3B8"
    outline: "#64748B"
    outline-variant: "#334155"
    inverse-surface: "#F8FAFC"
    inverse-on-surface: "#0F172A"
    inverse-primary: "#2563EB"
```

## Typography

INSPIRE FACEBOOK uses **Manrope** for display and section headings, **Instrument Sans** for clean UI body copy, navigation, and form labels, and **Red Hat Mono** for member IDs, metrics, and dates. All numeric metrics carry `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Red Hat Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Red Hat Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop uses a **collapsible left sidebar** (`260px` expanded, `72px` collapsed) paired with a clean top header bar and fluid main workspace (`max-w-7xl`). Mobile collapses the sidebar into a responsive drawer/bottom navigation bar. A strict 4px/8px spacing scale governs all gutters and padding.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

White cards (`#FFFFFF`) sit on the `#F8FAFC` canvas with subtle `1px` `outline-variant` (`#E2E8F0`) borders and soft ambient shadows (`shadow-sm`).

## Shapes

Modern rounded cards (`12px` `md`) and crisp `8px` (`DEFAULT`) inputs and buttons, with `full` pill status badges.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Fast 120ms hover and focus transitions with smooth sidebar collapse and tab switching.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Energetic, clear, and action-oriented—grounded in **CREATE • TRACK • GROW**.
- **Capitalisation:** Title Case for navigation, headers, and action buttons; sentence case for notifications and helper text.
- **Numbers & dates:** Use `tabular-nums` for all metrics, completion percentages, and timestamps.

## Components

- [Button](components/button.html)
- [Typography](components/typography.html)
- [Input Field](components/input-field.html)
- [Card](components/card.html)
- [Badge](components/badge.html)
