---
name: thebuild.gg
description: The build for the game you're about to play, drawn as a broadcast pick-and-ban graphic.
colors:
  night: "#0a0f1e"
  deep: "#070b16"
  panel: "#101830"
  line: "#1f2a47"
  ink: "#e9eef7"
  mute: "#8d9ab8"
  ally: "#3fa7ff"
  enemy: "#ff4d5e"
  accent: "#2ee6c5"
  accent-hi: "#8af3e0"
typography:
  display:
    fontFamily: "Saira Condensed, Arial Narrow, sans-serif"
    fontSize: "4.5rem"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "0.08em"
  headline:
    fontFamily: "Saira Condensed, Arial Narrow, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.08em"
  title:
    fontFamily: "Saira Condensed, Arial Narrow, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.25
    letterSpacing: "0.08em"
  body:
    fontFamily: "Barlow, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "tnum"
  label:
    fontFamily: "Saira Condensed, Arial Narrow, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    letterSpacing: "0.08em"
  micro:
    fontFamily: "Saira Condensed, Arial Narrow, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.08em"
rounded:
  xs: "2px"
  none: "0px"
spacing:
  hairline: "4px"
  tight: "6px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.night}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hi}"
    textColor: "{colors.night}"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  search-hero:
    backgroundColor: "{colors.night}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "72px"
  search-compact:
    backgroundColor: "{colors.night}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "40px"
  role-chip:
    backgroundColor: "transparent"
    textColor: "{colors.mute}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "4px 10px"
  role-chip-active:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.night}"
  section-label:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  first-buy-label:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.night}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
    width: "144px"
  draft-column:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    height: "300px"
  game-icon:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.xs}"
    size: "32px"
---

# Design System: thebuild.gg

## Overview

**Creative North Star: "The Broadcast Desk"**

Every surface reads like an esports broadcast graphic laid over a night studio: ten tall loading-art columns locked in across a centre seam, then flat lower-third bars and an analyst's ruled table underneath. The ground is near-black navy, the information sits on hairlines, and colour is a team signal, never decoration. It is precise and calm: dense where the player scans numbers, loud only in the one accent bar that answers "what do I buy first".

Depth comes from the champion art itself, darkened by a bottom gradient into the ground so names and ranks read on top of it. Everything else is flat: no shadows, no cards with soft corners, no glass. Structure is drawn with 1px lines and solid colour label blocks, the grammar of a TV lower third.

The build is server-rendered with almost no client motion. The one signature motion is the draft lock-in, a stepped clip-path reveal from the seam outward, removed entirely under reduced motion.

**Key Characteristics:**
- Night navy ground, two tones deep (night for surfaces, deep for the page field).
- Team colour as the only chromatic code: ally blue left, enemy red right, mint accent for the player and for action.
- Saira Condensed caps for every label and name; Barlow with tabular figures for prose and numbers.
- Square corners everywhere; 2px only on game icons.
- Hairline rules and solid label blocks instead of cards and shadows.

## Colors

A night-studio palette: three dark navies, two text greys, and three signal colours that each mean exactly one thing on the draft.

### Primary
- **Signal Mint** (accent): the player's own column (inset ring, top bar, "You" tag), the Buy first label block, every primary action fill (Lock in, Go, Check again), the active role chip, the draft seam and "vs", section underlines at 40% opacity, focus outline, text selection, and the input caret.
- **Lit Mint** (accent-hi): hover fill of accent buttons only.

### Secondary
- **Ally Blue** (ally): ally column top bars, "Your team" heading, ally border in the phone player list. Also, at 12% fill, the option tags ("Most played", "Best win rate", "Fits this game", "Rush").

### Tertiary
- **Enemy Red** (enemy): enemy column top bars, "Opponents" heading, enemy border in the phone player list, the error accent bar on state panels, form error text, and, at 15% fill, the "Low sample" tag.

### Neutral
- **Broadcast Night** (night): header, search fields, the first-buy bar, collapsible player list, no-data panel.
- **Deep Field** (deep): page and html background, theme-color, the bottom gradient over champion art, role-code tag backing.
- **Studio Panel** (panel): draft column fill before art loads, section label blocks, icon placeholders.
- **Hairline** (line): every divider, input ring, header and footer rules, ad-slot dashed outline, scrollbar.
- **Ink** (ink): primary text; ink/80 and ink/90 for secondary lines over art.
- **Muted Steel** (mute): metadata, column headers, unselected chips, placeholders (at 80%).

### Named Rules
**The Team Code Rule.** Blue is always the ally side, red always the enemy side, and they never trade places. On desktop allies sit left and enemies right, mirrored so lane faces lane.

**The One Accent Rule.** Mint, the last colour of the logo gradient, is the only accent: it stays clear of ally blue and enemy red, so it never reads as a win or a loss. At full strength it marks the player, the first buy and the primary action (plus "build" in the wordmark); at 40-60% it draws the seam and the rules that frame the answer. The contract wanted accent reserved for "you" and the first buy alone; the build also spends it on actions, chips and focus.

## Typography

**Display Font:** Saira Condensed 600/700 (with Arial Narrow, sans-serif)
**Body Font:** Barlow 400/500/600 (with system-ui, sans-serif)

**Character:** A broadcast pairing. Saira Condensed in uppercase with 0.08em tracking is the on-air caption voice for names, labels and buttons; Barlow carries reading text and every number, with tabular figures set globally on body so stat columns align.

### Hierarchy
- **Display** (Saira 700, 2.75rem phone to 4.5rem from sm, line-height 0.95): the home hero headline only.
- **Headline** (Saira 700, 1.875rem from sm / 1.5rem phone, line-height 1): champion build title; state-panel titles go larger (3rem from sm, 1.875rem phone).
- **Title** (Saira 700, 1.5rem from sm / 1.125rem phone, line-height 1.25): item names in the first-buy bar, the live-game page title (1.5rem / 1.25rem).
- **Body** (Barlow 400, 15px for reasons and matchups, 14px for rows and meta, 17px in state panels, 18px home lede): max-w-prose / max-w-xl for paragraphs.
- **Label** (Saira 700 caps, 14px; 12px on phone): section labels, team headings, role chips, buttons.
- **Micro** (Saira caps, 10-11px): role codes and "You" tags on columns, option tags, stat column headers.

### Named Rules
**The Caption Caps Rule.** Every label, name and button uses the caption style (Saira Condensed, uppercase, 0.08em). Sentences never do.

**The Tabular Figures Rule.** Numbers are Barlow with tabular-nums so win rate, share and games align in their fixed 3-column stat grid.

## Layout

Mobile-first Tailwind on a 4px base. Page gutters step 12px, 24px from sm, 32px from lg. The game page content is capped at 1400px with a 300px sticky skyscraper ad column from lg; the home hero text sits in a 768px column over a full-bleed draft backdrop.

The draft is the structural spine. From md: ally row, a 48px seam column with a vertical accent hairline and "vs", enemy row reversed, columns 4px apart, 300px tall at lg (220px at sm, 112px on phone). Below md the two rows stack with a horizontal seam, and player details move into a collapsible list under the draft because the columns are too narrow.

Build sections are ruled lists, not grids of cards: each row is option on the left, a fixed 256px three-column stat block on the right from sm, stacking below sm. Spells and skill order share a two-column grid from md.

Ad slots reserve fixed boxes (320x50 to 728x90 leaderboard, 300x250 rectangle, 300x600 skyscraper) so content never shifts.

## Elevation & Depth

Flat. There is no box-shadow anywhere in the build. Depth comes from three things only: tone steps between deep, night and panel; the champion art under a bottom-up deep gradient (75% of column height) that seats text on the image; and z-ordering of label blocks over that art.

### Named Rules
**The Flat Studio Rule.** Surfaces never lift. Separation is a tone step, a 1px line, or a solid label block.

## Shapes

Square. Containers, buttons, inputs, chips and draft columns have no radius; outlines are drawn with 1px rings (`ring-1`) rather than borders so they never change layout. Game icons from Data Dragon take a 2px corner. Rune icons are clipped to circles because the rune artwork is circular. Coloured top bars on draft columns are 3px; the player's column adds a 2px inset accent ring.

## Components

### Buttons
Solid, square, caption-cased.
- **Shape:** square corners (0px), 44px tall in state panels.
- **Primary:** accent fill, night text, Saira 700 caps; hover to lit accent.
- **Secondary:** transparent with a 1px hairline ring and ink text; hover brightens the ring to muted steel.
- **Search submit:** accent block fused to the right end of the search field ("Lock in" on hero, "Go" in the header), 70% opacity while busy.

### Chips
- **Role chips:** caption caps 12px, 1px ring. Unselected: mute text on hairline ring, ink on hover. Active: accent fill, night text, accent ring.
- **Option tags:** caption 11px on a 12% ally-blue tint with ally text. "Low sample" uses a 15% enemy-red tint.

### Cards / Containers
- **Corner Style:** square.
- **Background:** night for the first-buy bar and panels; panel for label blocks.
- **Shadow Strategy:** none (see Elevation & Depth).
- **Border:** 1px hairline ring; the first-buy bar uses a 60% accent ring.
- **Internal Padding:** 12px phone, 16px from sm; state panels 32px vertical.

### Inputs / Fields
- **Style:** night fill (90% on hero), 1px hairline ring, square, no native outline. Hero search is 64px / 72px tall with 18-20px text; compact header search 40px with 14px text. Server select sits inside the field behind a hairline divider, in caption caps.
- **Focus:** the whole field's ring turns accent (focus-within); caret is accent. Elsewhere the global focus style is a 2px accent outline offset 2px.
- **Error:** message below in enemy red, announced as an alert.

### Navigation
Slim night header with a hairline bottom rule: wordmark ("pixel" ink, "build" accent, ".gg" mute) in caption caps, a single "Builds" link in mute caps (ink on hover), and the compact search pushed right, full width on phone.

### Draft Column (signature)
Tall loading-art tile on a panel fill: 3px team-colour top bar (accent for the player), role code on a deep 80% tag top-left, accent "You" tag top-right, then champion name in caption caps, Riot ID, rank and spell/keystone icons over the deep gradient. Locks in with the stepped clip-path reveal: 280ms in 4 steps, 70ms stagger from the seam outward, brightness flash to normal. Ranks stream in later behind a pulsing skeleton bar.

### First-Buy Lower Third (signature)
Night bar with a 60% accent ring and a solid accent "Buy first" label block on the left (144px wide from sm, full-width strip on phone). Starter items, a accent "then", the first core item at 56px, each with name in caption title size and a one-line reason in mute. Fades up 6px over 400ms after the draft has locked in.

### Section Label
Every build section opens with a solid label block (panel fill, or accent fill for "Why, for this game") sitting on a 40% accent underline, with right-aligned stat column headers in micro caps.

## Do's and Don'ts

### Do:
- **Do** keep ally blue on the left and enemy red on the right, with the accent seam between them.
- **Do** set every label, name and button in Saira Condensed caps with 0.08em tracking.
- **Do** put win rate, share and game count beside every option, in Barlow tabular figures, with a "Low sample" tag under the threshold.
- **Do** separate with 1px hairline rings and tone steps (deep, night, panel).
- **Do** reserve fixed boxes for ads so nothing shifts.
- **Do** wrap all motion in `prefers-reduced-motion: no-preference`.

### Don't:
- **Don't** round containers, buttons or inputs; only Data Dragon icons get 2px.
- **Don't** add box-shadows or blur; the studio is flat.
- **Don't** use ally blue or enemy red for anything that isn't a team, a tag tint, or an error.
- **Don't** set sentences in caps or numbers in the condensed face where they must align in a column.

## Flow revision (2026-11-27)

Requested by Lorenzo after the first build; this section overrides earlier layout notes where they differ.

- **Home** is a single question and one field ("What's your Riot ID?"), like a chat prompt. No art behind it. A 3px strip, half enemy red and half ally blue, is the only brand cue.
- **Riot ID travel**: the search bar is a shared element (`<ViewTransition name="riot-id">` in `SearchForm`). On submit it morphs from the centre of the home page to the header, top-left, right after the logo (450 ms).
- **Face-off intro** (`Intro` in `components/Draft.tsx`): under the header, enemies on top (red), your team below (blue), a accent "VS" between them. Columns lock in one by one, VS punches once, then the whole stage shrinks toward the team list after 1.9 s. `loading.tsx` shows the same geometry as skeleton slots, so champions lock into them. Not rendered with `prefers-reduced-motion`, and not replayed when the role is corrected (`?role=`).
- **Working layout**: a 300px left column (compact teams, enemies first, then bans and a 300x250 ad) and the build on the right taking the rest (about 78% at 1440px). The build flows in two columns from `xl`. On phones the teams become two icon strips with player details behind a disclosure.
- The header is one sticky 56px row on every page except home.
