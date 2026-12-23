---
name: AI Tutor
description: A quiet gallery for architecture students' work, in taupe, cream and espresso.
colors:
  frame-taupe: "#6b635a"
  frame-taupe-deep: "#5d564e"
  page-cream: "#f6f3ec"
  stone: "#ece6da"
  stone-deep: "#e2dbcd"
  field: "#fbf9f5"
  espresso-ink: "#2a2622"
  ink-soft: "#48423b"
  muted: "#6b635a"
  rule: "#ddd6c9"
  rule-strong: "#b8afa1"
  cream-on-taupe-soft: "#e8e2d6"
  ghost: "#8f867a"
  selection: "#ddd3c3"
typography:
  display:
    fontFamily: "Cormorant, Georgia, serif"
    fontSize: "clamp(48px, 8.6vw, 156px)"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "normal"
  headline:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "clamp(44px, 5.8vw, 96px)"
    fontWeight: 200
    lineHeight: 0.95
    letterSpacing: "-0.01em"
  title:
    fontFamily: "Spectral, Georgia, serif"
    fontSize: "clamp(30px, 3vw, 46px)"
    fontWeight: 300
    lineHeight: 1.05
  body:
    fontFamily: "Hanken Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "15.5px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "Hanken Grotesk, Helvetica Neue, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.16em"
rounded:
  none: "0px"
  field: "28px"
  pill: "999px"
spacing:
  gutter: "clamp(20px, 4vw, 64px)"
  grid-gap: "24px"
  section: "clamp(96px, 12vw, 200px)"
components:
  button-primary:
    backgroundColor: "{colors.espresso-ink}"
    textColor: "{colors.page-cream}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
    height: "48px"
    padding: "0 30px"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
  button-on-taupe:
    backgroundColor: "{colors.page-cream}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
    height: "48px"
    padding: "0 30px"
  button-on-taupe-outline:
    backgroundColor: "transparent"
    textColor: "{colors.page-cream}"
    rounded: "{rounded.pill}"
    typography: "{typography.label}"
  input-field:
    backgroundColor: "{colors.field}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.none}"
  chat-input-shell:
    backgroundColor: "{colors.field}"
    textColor: "{colors.espresso-ink}"
    rounded: "{rounded.field}"
  sidebar:
    backgroundColor: "{colors.frame-taupe}"
    textColor: "{colors.page-cream}"
---

# Design System: AI Tutor

## Overview

**Creative North Star: "The Quiet Gallery"**

The site reads like an architect's monograph laid out for student work: big thin capitals, wide margins, photographs of timber and plaster study models, and pages that unfold as you scroll. A warm taupe frame (home page, sidebar, footer) holds cream working pages, so the tools feel like rooms inside one building. The reference is Squarespace's Selene template, applied to a working app.

It refuses the SaaS dashboard: no tinted cards, no icon tiles, no coloured badges, no accent hue. Emphasis comes from scale, weight, italic and the espresso ink.

**Key Characteristics:**
- Monochrome warm palette in three bands: taupe frame, cream page, espresso close.
- A Cormorant capitals headline on the home hero, set like the Selene demo; Spectral ExtraLight capitals for every other display line; Hanken Grotesk for everything a person reads or presses.
- Pill buttons and hairline rules; square-cornered photographs.
- Scroll-driven reveals: text rises, photographs unclip, the hero headline lifts line by line.

## Colors

A monochrome warm palette with no accent hue; ink carries every emphasis.

### Primary
- **Espresso Ink** (`espresso-ink`): body text, headings on cream, filled buttons, the closing footer band, focus outlines on cream.

### Neutral
- **Frame Taupe** (`frame-taupe`): the frame. The home page field, the sidebar and the sign-in prompt sit on it. Also used as muted text on cream (5.33:1).
- **Frame Taupe Deep** (`frame-taupe-deep`): the sign-in prompt bar and behind photographs while they load.
- **Page Cream** (`page-cream`): working-page ground, and text and filled buttons on taupe.
- **Cream Soft** (`cream-on-taupe-soft`): secondary text on taupe (4.58:1).
- **Stone / Stone Deep** (`stone`, `stone-deep`): grouped items and selected states on cream.
- **Field** (`field`): input and text-area backgrounds, a step lighter than the page.
- **Rule / Rule Strong** (`rule`, `rule-strong`): hairline dividers; strong for active borders and scrollbars.
- **Ghost** (`ghost`): the large footer call to action at rest, turning cream on hover.

### Named Rules
**The No Accent Rule.** There is no brand hue. A new state is expressed with ink, weight, an underline or a stone fill, never a colour.

**The Token Flip Rule.** Taupe surfaces redefine the same `--site-*` tokens to cream-on-taupe instead of adding new colours, so every component works in both frames.

**The Page Background Rule.** Students can pick one of six page backgrounds on their profile, two of them dark. `SiteTheme.css` does this by replacing `--site-*` values under `html[data-page-background]`. Never write a colour code in a component: it will not follow the choice.

## Typography

**Headline Font:** Cormorant (with Georgia), self-hosted as a static weight-400 cut, roman and italic
**Display Font:** Spectral (with Georgia), self-hosted at weights 200 and 300 with italics
**Body Font:** Hanken Grotesk (with Helvetica Neue, Arial), self-hosted variable 100–900

**Character:** The home headline follows the Selene template's title: elegant high-contrast serif capitals with one italic line. Selene uses IvyPresto Display Thin, an Adobe font that can't be bundled; Cormorant Regular is the closest free match without hairline strokes. A thin book serif set in capitals carries every other heading, and a calm grotesk handles everything functional.

### Hierarchy
- **Display** (Cormorant 400, clamp(48px, 8.6vw, 156px), 0.9; 16.4vw under 600px): the home headline only, copied from the Selene demo's "ELEVATED / *SPATIAL* / DESIGN". Capitals on three flush-left lines ("A SPACE / *FOR YOUR* / NEXT IDEA."), with the middle line in italic capitals. It sits close under the nav, with the hero's top padding at clamp(4px, 0.6vw, 12px).
- **Headline** (200, clamp(44px, 5.8vw, 96px), 0.95): page titles (Your project board, Chat with a Tutor, My profile), uppercase. Drops to clamp(26px, 8.4vw, 44px) under 600px so long words never break. The titles beside a photograph or a narrow column (Your project board, Architecture topics) use clamp(40px, 5vw, 74px) so that they stay whole.
- **Title** (300, clamp(30px, 3vw, 46px), 1.05): card and section headings on working pages, sentence case.
- **Body** (400, 15.5px, 1.7): working-page text; 17–22px on the home page.
- **Label** (500, 12px, 0.16em, uppercase): buttons, nav links and tabs.

### Named Rules
**The One Italic Rule.** A display line gets at most one italic phrase, which carries the emphasis.

**The Spectral-For-Display Rule.** Headings on `.content` must out-rank the legacy DM Sans heading rule in DesignTheme.css. A heading that renders in DM Sans is a bug.

## Layout

A 12-column grid with 24px gaps inside a fluid gutter (clamp(20px, 4vw, 64px)). The home page alternates image and text across the columns and offsets copy to column 7. Sections are separated by generous space (clamp(96px, 12vw, 200px)) rather than boxes. Working pages keep the taupe sidebar on the left and a cream content column with hairline rules between groups. Breakpoints are 900px (grids collapse, images go full width) and 600px (single column, full-width primary button, smaller page titles). On phones the sidebar becomes an icon rail.

## Elevation & Depth

Flat. Depth comes from the three tonal bands (taupe, cream, espresso), the photographs and hairline rules, not shadows. The only movement in depth is the hero photograph's parallax and the slight zoom on photographs at hover.

### Named Rules
**The Flat Gallery Rule.** No box shadows on cards, panels or buttons. Separate with space, a rule or a tonal band.

## Shapes

Two shapes. Interactive controls are pills (999px), and the chat input shell is a 28px capsule. Everything else is square: photographs, inputs, panels, swatches. Lines are 1px hairlines.

## Components

### Buttons
- **Shape:** pill (999px), 48px tall on the home page.
- **Primary:** espresso fill with cream label text on cream pages; cream fill with espresso text on taupe.
- **Secondary:** transparent with a 1px border in the text colour.
- **Hover / Focus:** fill and outline swap over 150ms; a press scales to 0.97; focus shows a 2px outline in the text colour.
- **Links:** uppercase label type with an underline that draws in from the left on hover.

### Inputs / Fields
- **Style:** square, 1px rule border, field background, espresso caret.
- **Focus:** border darkens to rule-strong or ink; no glow.
- **Chat input:** a 28px capsule on the field colour with a circular espresso send button.

### Navigation
- **Sidebar:** taupe, cream text, Spectral uppercase brand, uppercase group labels, the active item on frame-taupe-deep. On phones it becomes an icon rail.
- **Home nav:** small uppercase links across the top. It is sticky, hides while scrolling down and returns on scroll up.
- **Tabs:** uppercase labels with an ink underline on the active tab.

### Scroll reveals (signature)
Content below the fold waits and is revealed as it enters the viewport, staggered 90ms apart (at most 5 steps):
- **Text** rises 32px and fades in (900–1100ms, cubic-bezier(0.16, 1, 0.3, 1)).
- **Photographs** unclip from the top (1300ms) while the image settles from 1.14 scale (1700ms).
- **Display headlines** rise line by line inside masks, 120ms apart.

Content already on screen at load animates once. Content added by a click never waits. Keyboard focus reveals its section at once. Reduced motion shows everything immediately, and printing shows everything.

## Do's and Don'ts

### Do:
- **Do** use photographic images of study models in warm light. `board-pavilion.webp`, `model-vault.webp`, `model-screen.webp` and `model-terrace.webp` were generated as one set with Figma AI (gpt-image-2.5-sunburst), prompted as unedited documentary studio photographs: handmade basswood, museum board and plaster models on a worn worktable in soft late-afternoon window light.
- **Do** mark new below-the-fold content with `data-reveal` (or `data-reveal="clip"` for photographs) instead of writing new entrance animations.
- **Do** keep text on taupe at cream (5.33:1) or cream-soft (4.58:1).

### Don't:
- **Don't** add an accent colour, gradient, glass or shadow.
- **Don't** put an eyebrow or kicker label above a heading. The sidebar or the heading names the page.
- **Don't** put captions under images.
- **Don't** parallax or scale text; only photographs move with the scroll.
