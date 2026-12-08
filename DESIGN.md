---
name: TranslatoX
description: A northern-language phrase companion built around clear translation paths.
colors:
  ink-blue: "#132849"
  wayfinding-blue: "#244E9B"
  signal-blue: "#3867B5"
  citrus: "#D7ED69"
  vermilion: "#FF765B"
  field-paper: "#F3F5EF"
  white-field: "#FFFEFA"
  slate-copy: "#647286"
  divider: "#D7DCE0"
typography:
  display:
    fontFamily: "Aptos, Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(3.375rem, 6.6vw, 5.5rem)"
    fontWeight: 700
    lineHeight: 0.96
    letterSpacing: "-0.075em"
  headline:
    fontFamily: "Aptos, Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "clamp(2.7rem, 5vw, 4.2rem)"
    fontWeight: 700
    lineHeight: 1.02
    letterSpacing: "-0.07em"
  body:
    fontFamily: "Aptos, Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "Aptos, Segoe UI, Helvetica Neue, Arial, sans-serif"
    fontSize: "10px"
    fontWeight: 800
    letterSpacing: "0.12em"
rounded:
  square: "0px"
  circle: "999px"
components:
  button-primary:
    backgroundColor: "{colors.wayfinding-blue}"
    textColor: "{colors.white-field}"
    rounded: "{rounded.square}"
    padding: "0 21px"
    height: "52px"
  button-highlight:
    backgroundColor: "{colors.citrus}"
    textColor: "{colors.ink-blue}"
    rounded: "{rounded.square}"
    padding: "0 21px"
    height: "52px"
---

# Design System: TranslatoX

## Overview

**Creative North Star: “The Northern Signal Atlas.”**

TranslatoX uses wayfinding as its visual language: phrases travel along marked routes between English, Norsk, and Suomi. Ink-blue fields establish direction; chalk-white surfaces hold the words; citrus and vermilion mark arrival, emphasis, and turns. The system feels direct, optimistic, and made to be read quickly rather than like a general-purpose dictionary.

The web and Android experiences share color, angular forms, and compact labels. The web landing page uses a wide map-like phrase route; the translator foregrounds the user's words and output; Android uses familiar touch controls and adapts navigation from a compact bar to a wider rail.

**Key Characteristics:**
- High-contrast wayfinding colors with distinct signal accents.
- Strong, tightly tracked sans-serif headlines and readable body text.
- Square fields, precise rules, and route-line ornament.

## Colors

The palette is a full set of directional roles: blue establishes the field, citrus signals action, and coral marks a route change.

### Primary
- **Wayfinding Blue** (#244E9B): primary actions and navigation; the main landing-page field.
- **Ink Blue** (#132849): primary text and the deep contrast color.

### Secondary
- **Signal Blue** (#3867B5): secondary route and interaction emphasis.
- **Citrus** (#D7ED69): prominent positive action and selected visual marker.
- **Vermilion** (#FF765B): directional punctuation and attention states.

### Neutral
- **Field Paper** (#F3F5EF): the main reading surface.
- **White Field** (#FFFEFA): form and content surfaces.
- **Slate Copy** (#647286): supporting text and labels.
- **Divider** (#D7DCE0): rules and restrained boundaries.

### Named Rules
**The Route Marker Rule.** Use citrus for high-value forward action and vermilion for route punctuation; do not make the two accents interchangeable.

## Typography

**Display Font:** Aptos (with Segoe UI, Helvetica Neue, and Arial fallbacks)

**Body Font:** The same system sans-serif stack

**Label Font:** The same stack in compact uppercase

**Character:** A platform-native sans-serif keeps the language legible and avoids remote font loading. Large headings use tight tracking and close line-height; body copy remains open and calm.

### Hierarchy
- **Display** (700, `clamp(3.375rem, 6.6vw, 5.5rem)`, 0.96): the landing-page promise.
- **Headline** (700, `clamp(2.7rem, 5vw, 4.2rem)`, 1.02): major section titles.
- **Title** (700–800, 19–26px): translation output and phrase-list headings.
- **Body** (400, 14–17px, 1.6–1.8): explanatory and task copy, kept to a readable measure.
- **Label** (700–800, 9–11px, tracked uppercase): language and state identification.

### Named Rules
**The Phrase First Rule.** Keep the phrase and its translation visually stronger than metadata, controls, or decoration.

## Layout

The web marketing surface is capped at 1240px; the translator is capped at 1000px. Desktop landing content uses a two-part promise and phrase route, then alternates open reading areas with a single graphic panel. At 900px the hero and build feature stack; at 600px the landing page and translator become single-column. Keep supporting text near a 70ch measure. Android centers its task surface on wider screens, with bottom navigation on compact screens and a navigation rail at 600dp and above.

## Elevation & Depth

Surfaces are mostly flat. Hierarchy comes from the deep-blue field, tonal blue result panels, and fine dividers. The landing-page phrase route alone uses an offset shadow to lift its field-guide sheet; avoid ambient glow or stacking ornamental shadows.

### Shadow Vocabulary
- **Route sheet** (`13px 15px 0 rgb(12 33 65 / 22%)`): offset depth for the landing-page phrase demonstration.

## Shapes

The visual language favors square corners, thin rules, and generous rectilinear fields. Circular outlines belong to the three-stroke brand mark and small language identifiers. The route sheet may tilt slightly; task controls and forms remain aligned and square.

## Components

### Buttons
- **Shape:** square corners (0px).
- **Primary:** wayfinding blue with white text, 52px web height and compact horizontal padding.
- **Highlight:** citrus with ink-blue text for the landing-page primary action.
- **Hover / Focus:** small upward movement on web hover; high-contrast coral focus outline. Keep native controls at least 48dp high.
- **Disabled:** visibly reduced opacity and no hover movement.

### Chips
- **Style:** square language selectors with a light field and fine divider.
- **State:** selected language uses a restrained blue fill and a stronger blue outline.

### Cards / Containers
- **Corner Style:** square.
- **Background:** white field or a subtle blue tonal surface.
- **Shadow Strategy:** flat by default; only the landing phrase sheet has an offset shadow.
- **Border:** thin neutral rules or a 4px blue top edge for the translator workspace.

### Inputs / Fields
- **Style:** square white fields with a neutral 1px stroke.
- **Focus:** 3px coral outline with an offset for clear keyboard focus.
- **Error / Disabled:** errors use deep red copy; unavailable actions visibly reduce opacity.

### Navigation
- **Web:** compact text links with a citrus filled translator action in the blue header; mobile keeps the primary translator link.
- **Android:** three-destination navigation, compact bottom bar on phones and a vertical rail on expanded widths. Always preserve touch-sized controls.

### Route Sheet
The landing-page phrase route presents an English phrase above two language branches. Chalk-like field surfaces, a dashed route, tiny status labels, and the coral turn markers make the product mechanism visible without relying on fabricated user counts or claims.

### Conversation Workspace
The live transcript is a foreground task, not a background monitor. Keep Start/Stop prominent, show the selected source language and user-entered speaker label on every turn, and preserve the original phrase beside any supported translation. Warning matches use a restrained high-contrast alert; they never trigger an automatic call or message. Settings remain device-local, and all audio uses the current system output route.

### Contributor Roles
The landing page introduces early-stage opportunities as a simple editorial list, not employment promises. Name each area clearly, explain the work in one sentence, and state that scope and any compensation are agreed with the project team.

## Do's and Don'ts

### Do:
- **Do** make source phrase and translated result the most prominent elements in task screens.
- **Do** keep server credentials out of web and Android client configuration.
- **Do** retain clear focus, error, disabled, and listening states.
- **Do** honor reduced-motion preferences and responsive Android navigation.

### Don't:
- **Don't** use a translation success state when the provider is unavailable.
- **Don't** use the signal accents as interchangeable decoration.
- **Don't** add rounded, glass-like cards or remote font dependencies as default styling.
