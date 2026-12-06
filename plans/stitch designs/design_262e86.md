---
version: alpha
name: Sage
description: A calm, nature-inspired task manager for iPhone (installed web app) and responsive web.
colors:
  background: "#E7EFE2"
  surface: "#FFFFFF"
  primary: "#7A9677"
  primary-tint: "#C1D0BD"
  primary-text: "#5C715A"
  on-primary: "#1F2A1F"
  ink: "#1F2A1F"
  ink-secondary: "#5B665B"
  cream: "#D7B781"
  cream-tint: "#F3EAD7"
  cream-text: "#7A6849"
  blue: "#91AFB0"
  blue-tint: "#E7EEF0"
  blue-text: "#5C6F70"
  rose: "#DAA99B"
  rose-tint: "#F2E2DE"
  rose-text: "#80635B"
typography:
  display:
    fontFamily: Newsreader
    fontSize: 2rem
    fontWeight: 400
    lineHeight: 1.2
  title:
    fontFamily: Newsreader
    fontSize: 1.75rem
    fontWeight: 400
    lineHeight: 1.25
  heading:
    fontFamily: Newsreader
    fontSize: 1.25rem
    fontWeight: 500
    lineHeight: 1.3
  label:
    fontFamily: Inter
    fontSize: 0.9375rem
    fontWeight: 500
    lineHeight: 1.4
  body:
    fontFamily: Inter
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: Inter
    fontSize: 0.8125rem
    fontWeight: 400
    lineHeight: 1.4
rounded:
  sm: 12px
  lg: 20px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
components:
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    padding: 16px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: 12px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary-text}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    padding: 12px
  chip:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    typography: "{typography.small}"
    rounded: "{rounded.sm}"
    padding: 6px
  affirmation-card:
    backgroundColor: "{colors.cream-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 16px
  still-waiting-group:
    backgroundColor: "{colors.rose-tint}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 16px
  offline-banner:
    backgroundColor: "{colors.blue-tint}"
    textColor: "{colors.blue-text}"
    typography: "{typography.small}"
  add-button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.full}"
    size: 56px
---

## Overview

Sage is a calm, mindful task manager that makes life feel less overwhelming. It should feel like a quiet morning outside: unhurried, light and kind. Nature is a mood (forest, water, sky, stone) carried by color, light, soft shapes and slow motion, never by cartoon illustrations or themed words.

The structure follows Material Design 3, softened: rounded shapes, generous spacing, lots of pure white, quiet color. It runs as an installed web app on iPhone and as a responsive web app on tablet and desktop.

Vocabulary: Task, Sub-task, Category, Tag, Goal, Priority (High, Medium, Low), On Hold, Tomorrow, Still waiting, Completed, Archive, Shared with me.

## Colors

- **Background (#E7EFE2):** light sage behind everything.
- **Surface (#FFFFFF):** pure white cards, sheets and lists. Use plenty of white.
- **Primary (#7A9677):** sage for icons, borders, progress rings, selected states and filled buttons. Never used for text.
- **Primary tint (#C1D0BD):** soft sage step between background and primary, used for the affirmation card.
- **Primary text (#5C715A):** sage-colored text and links.
- **Ink (#1F2A1F):** headings, body text, and labels on every filled button.
- **Ink secondary (#5B665B):** metadata and secondary text.
- **Cream (#D7B781, tint #F3EAD7, text #7A6849):** warmth, the affirmation card.
- **Soft blue (#91AFB0, tint #E7EEF0, text #5C6F70):** calm information, the offline banner.
- **Dusty rose (#DAA99B, tint #F2E2DE, text #80635B):** gentle attention, the "Still waiting" group. This replaces red entirely.

Contrast: the four strong colors fail as text, so text always uses ink or a matching text shade, and filled buttons use dark ink labels, never white.

Other themes: Evening (dark: deep forest greens with soft warm light, never pure black) and Shoreline (soft blue with warm cream).

## Typography

Newsreader (serif) is for the greeting, page titles and section headings only. Inter (sans) is for everything else: subheads, labels, buttons, body and metadata. On desktop, display grows to 40px and title to 32px. Sentence case everywhere; no all-caps labels.

## Layout

8-point spacing grid. Side margins are 16px on phone and 32px on desktop, with generous space between groups.

- **Phone (under 600px):** one column; bottom navigation bar with Today, Categories, Goals, On Hold, Settings; a round add button above the bar at bottom right; detail views open full screen; quick choices open as bottom sheets.
- **Tablet and desktop (600px and up):** a left navigation rail (Today, Categories, Goals, On Hold, Search, Settings, then the list of categories); a "New task" button at the top of the rail; content centered at about 720px; quick choices open as popover menus.
- **Desktop (1024px and up):** task detail opens in a 400px right-side panel next to the list.

## Elevation & Depth

Depth comes from white surfaces on the sage background and very soft shadows (low opacity, large blur). Avoid hard borders and heavy shadows.

## Shapes

Cards and sheets use 20px corners; buttons, inputs and chips 12px; the add button and checkboxes are fully round. Icons are Phosphor, light weight for UI and duotone with sage as the second tone for category icons, at 24px (20px in dense rows). Not Material icons.

## Components

- **Task row:** round outlined checkbox, title in body type, a small category chip under the title, time on the right only when set, a subtle dot for High priority only, a faint drag handle on the far right.
- **Affirmation card:** cream tint, a small leaf icon, one short kind sentence.
- **Still waiting group:** rose tint, overdue tasks with three small text actions: Done, Tomorrow, On Hold.
- **Completed section:** below the fold, lighter text, filled sage checkboxes.
- **On Hold choices:** six rows with icons (Later today, Tomorrow, This weekend, Next week, Pick a date, Hold with no end date), as a bottom sheet on phone and a popover on desktop.
- **Progress ring:** thin sage ring with a soft track, used for the day and for goals.

Motion is slow and gentle (200 to 400ms, ease-out): completed tasks fade and settle, lists reorder smoothly. Reduce Motion switches to simple cross-fades.

## Do's and Don'ts

- Do show less at once, and keep lots of white space.
- Do write plain, kind copy, for example "Nothing here yet. That's a peaceful start." and "That's enough for today."
- Don't use red, numeric badges, warning triangles or alarming language.
- Don't use the words snooze, trash, urgent, failed, late or overdue in the interface.
- Don't put white text on sage or on any strong palette color.
- Don't use Material icons, all-caps labels, or nature puns.
