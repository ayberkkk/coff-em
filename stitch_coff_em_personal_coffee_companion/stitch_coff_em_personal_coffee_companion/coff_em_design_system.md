---
name: "Coff'em Warm Roastery"
description: "Warm, tactile, and approachable coffee journal and brewing companion design system in cream, caramel, and dark roast tones."
---

## Overview

Coff'em is a personal coffee companion designed for people who love coffee without wanting a lecture. The visual language feels like a neighborhood specialty roastery's paper menu paired with a well-loved pocket notebook: warm cream surfaces, toasted caramel accents, and deep espresso ink. It avoids cold corporate SaaS tropes, sterile greys, and clinical dashboards. Every interaction feels unhurried, friendly, and tactile.

## Colors

The palette draws from roasted espresso (`primary`), warm caramel (`secondary`), and steamed-milk cream (`surface`), balanced with a subtle eucalyptus-sage `tertiary` for calm utility indicators like timers and caffeine limits.

- **Primary (`#421F0A` / `#5C341E`):** Deep espresso ink for primary actions, active states, and high-emphasis headlines.
- **Secondary (`#8E4E20`):** Warm caramel for highlights, star ratings, brewing badges, and tactile accents.
- **Surface (`#FFF8F6` -> `#EBE0DC`):** Cream and oat-milk tonal layers that separate cards without heavy borders.

```yaml
colors:
  accent: "#E2A04A"
  latte: "#E8D5BF"
  caramel: "#C47A3A"
  crema: "#E2A04A"
  success: "#6F8A4E"
  warning: "#B4493A"
  light:
    primary: "#3B2416"
    on-primary: "#FFFBF6"
    primary-container: "#4F311F"
    on-primary-container: "#F6EEE3"
    secondary: "#C47A3A"
    on-secondary: "#352014"
    secondary-container: "#E2A04A"
    on-secondary-container: "#3B2416"
    tertiary: "#6F8A4E"
    on-tertiary: "#191919"
    tertiary-container: "#DCE6CE"
    on-tertiary-container: "#2B3A1B"
    error: "#B4493A"
    on-error: "#FFFFFF"
    error-container: "#F6DDD9"
    on-error-container: "#6D231A"
    background: "#F6EEE3"
    on-background: "#3B2416"
    surface: "#F6EEE3"
    surface-dim: "#E8D5BF"
    surface-bright: "#FFFBF6"
    surface-container-lowest: "#FFFBF6"
    surface-container-low: "#FBF4EA"
    surface-container: "#EFE3D3"
    surface-container-high: "#E8D5BF"
    surface-container-highest: "#DFC8AE"
    on-surface: "#3B2416"
    surface-variant: "#E8D5BF"
    on-surface-variant: "#775845"
    outline: "#7A5B47"
    outline-variant: "#DFC8AE"
    inverse-surface: "#3B2416"
    inverse-on-surface: "#FFFBF6"
    inverse-primary: "#E2A04A"
  dark:
    primary: "#E2A04A"
    on-primary: "#3B2416"
    primary-container: "#5C341E"
    on-primary-container: "#F6EEE3"
    secondary: "#C47A3A"
    on-secondary: "#352014"
    secondary-container: "#713709"
    on-secondary-container: "#F6EEE3"
    tertiary: "#9BB57A"
    on-tertiary: "#1E2A12"
    tertiary-container: "#3B4F27"
    on-tertiary-container: "#DCE6CE"
    error: "#E5877A"
    on-error: "#4B140E"
    error-container: "#8B2F23"
    on-error-container: "#F6DDD9"
    background: "#1C130D"
    on-background: "#F6EEE3"
    surface: "#1C130D"
    surface-dim: "#150E09"
    surface-bright: "#3B2416"
    surface-container-lowest: "#150E09"
    surface-container-low: "#241811"
    surface-container: "#2D1E15"
    surface-container-high: "#38261B"
    surface-container-highest: "#442F22"
    on-surface: "#F6EEE3"
    surface-variant: "#4F311F"
    on-surface-variant: "#D5BFA9"
    outline: "#9E8472"
    outline-variant: "#4F311F"
    inverse-surface: "#F6EEE3"
    inverse-on-surface: "#3B2416"
    inverse-primary: "#3B2416"
```

## Typography

**Fraunces** brings a warm, slightly wonky artisanal serif feel to headings and the italic *Coff'em* wordmark, while **DM Sans** keeps question cards, brewing steps, and journal entries clean and effortless to read on a 390px phone screen. **Source Code Pro** is used for timers and ratios (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Fraunces"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 50px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Fraunces"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Fraunces"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.25px
  headline-lg-mobile:
    fontFamily: "Fraunces"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.2px
  headline-md:
    fontFamily: "Fraunces"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: 0px
  title-lg:
    fontFamily: "DM Sans"
    fontSize: 18px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "DM Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "DM Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "DM Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "DM Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "DM Sans"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-lg:
    fontFamily: "Source Code Pro"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.5px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Mobile-first single-column layout (`390px` viewport, centered at `max-w-md` on desktop for the PWA) with a persistent 4-tab bottom navigation bar. The Landing Page (`/`) uses a responsive `1280px` container with generous vertical breathing room. All spacing follows a 4px/8px grid.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 20px
```

## Elevation & Depth

Depth is achieved primarily through **tonal surface layering** (`surface` → `surface-container-low` → `surface-container` → `surface-container-highest`) and subtle `outline-variant` hairlines rather than heavy drop shadows. Floating elements such as the bottom navigation bar or active timer dock use a soft warm-tinted shadow.

## Shapes

Generous, friendly curves soften the interface like ceramic mugs and rounded coffee beans. Large option buttons and recipe cards use `xl` (`24px`) or `lg` (`16px`) corners, while pills and chips use `full`.

```yaml
rounded:
  sm: 8px
  DEFAULT: 18px
  md: 20px
  lg: 24px
  xl: 28px
  full: 9999px
```

## Motion & Micro-interaction

Motion feels unhurried and tactile. Button presses and chip toggles respond immediately, while quiz question transitions and recipe sheets glide gently into place.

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

- **Tone of voice:** Warm, friendly, plain-spoken Turkish ("sen" dili). Never snobbish or overly technical. Explains terms like *single origin* or *asidite* as if chatting with a friend over a cup.
- **Brand naming:** Always `Coff'em` in UI copy and wordmarks, with `by wutify` in the footer/about credits.
- **Action labels:** Clear, inviting verb phrases (`Nasıl yapılır →`, `Demlemeye başla`, `Günlüğe kaydet`, `Paylaş`).
- **Numbers & units:** Always `tabular-nums` for timers (`02:30`), ratios (`15 gr / 250 ml`), temperatures (`93°C`), and caffeine (`185 mg`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Chip** → `@components/chip.html` — `chip-action`, `chip-input`, `chip-with-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
