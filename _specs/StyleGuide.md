# Style Guide

This guide captures the visual language used in this project so it can be reproduced in future builds without copying the exact layout.

## Overall Direction

The interface uses a clean business-tool aesthetic: bright white cards on soft zinc backgrounds, deep navy as the brand anchor, and a vivid blue reserved for actions and emphasis. The result should feel structured, professional, and slightly bold rather than minimal or playful.

## Core Color Palette

### Primary Brand Colors

- Deep navy: `#00385A`
- Primary blue: `#009DE0`
- Error red: `#EF615B`

### Neutrals

- White: `#FFFFFF`
- App background: `#FAFAFA` (`zinc-50` feel)
- Light borders: `#E4E4E7` to `#D4D4D8` (`zinc-200` to `zinc-300` feel)
- Muted text: use zinc grays, typically around `#A1A1AA` to `#71717A`

### Supporting Tints

- Navy tint panels: deep navy at low opacity for selected states
- Blue tint panels: primary blue at low opacity for hover and active emphasis
- Success: soft green background with darker green text
- Warning: soft amber background with darker amber text

## Color Usage Rules

### Deep Navy

Use deep navy for the most important structural and brand elements.

- Top navigation and footer backgrounds
- Major card headers and hero-style sections
- Primary body text on light surfaces
- Strong secondary buttons
- Headings, labels, and code preview backgrounds

Deep navy should feel stable and authoritative. It is not just an accent color.

### Primary Blue

Use primary blue as the interactive highlight color.

- Primary CTA buttons
- Focus rings and active input borders
- Selected or current-step states
- Small badges and highlights inside darker sections
- Hover accents and emphasized inline words

Primary blue should guide the eye toward action. Avoid using it as a large background across full pages.

### White and Zinc Neutrals

Use white for content surfaces and zinc tones for separation.

- White for cards, forms, dropdowns, and modal-like containers
- Zinc-50 style backgrounds for the page canvas and secondary panels
- Zinc borders for subtle structure without harsh contrast
- Zinc gray text for helper copy and lower-priority information

### Error Red

Use red sparingly and only for validation or failure states.

- Left-border alert boxes
- Error text paired with soft red backgrounds
- Never use red as a general accent color

## Typography

### Font Family

- Primary font: Roboto
- Fallback: sans-serif

Roboto is used everywhere, including headings, labels, buttons, and body copy. Keep the typography consistent rather than mixing display fonts.

### Type Behavior

- Headings are bold to black, often uppercase, with tight line-height
- Section labels are very small, uppercase, and heavily tracked
- Body copy is modest in size and medium weight
- Helper text often uses italic styling plus muted gray
- Button text is uppercase, bold or black, with wide letter spacing

### Typical Type Patterns

- Primary page or panel heading: bold/black, uppercase, tight tracking
- Small UI labels: `10px` to `11px`, uppercase, bold/black, wide tracking
- Standard body copy: `12px` to `14px`, medium weight
- Microcopy and helper text: `10px` to `11px`, muted, sometimes italic

## Surfaces and Containers

### Cards

The dominant container pattern is a white card with generous rounding and a soft but noticeable shadow.

- Background: white
- Radius: `1rem` to `1.25rem`
- Border: subtle zinc border, often semi-transparent
- Shadow: soft elevation, not heavy blur
- Overflow: hidden when card headers or internal sections need clean clipping

### Header Bars and Featured Sections

Featured sections often use deep navy backgrounds or deep navy gradients.

- Use a left-to-right or diagonal deep navy gradient
- Pair with white text and a small bright-blue badge
- Keep internal spacing generous so dark sections feel premium rather than cramped

### Secondary Panels

Use light zinc backgrounds for support content.

- Upload zones
- Status summaries
- Form group wrappers
- Optional configuration blocks

These panels should remain quieter than the main white card.

## Borders, Radius, and Shadow

### Border Style

- Prefer thin neutral borders over hard separators
- Use `border-zinc-200` or `border-zinc-100`
- On dark backgrounds, use white borders with low opacity
- For alerts, use a stronger left border instead of a full heavy outline

### Radius Scale

- Small controls: `rounded-lg`
- Standard panels: `rounded-xl`
- Main cards and major zones: `rounded-2xl`
- Pills and status chips: fully rounded

### Shadow Style

- Use soft, modern shadows
- Main elevated card shadow: `0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)`
- Use lighter shadows for buttons and small cards
- Avoid dramatic dark shadows

## Buttons

### Primary Buttons

Primary buttons are bright blue and designed to feel decisive.

- Background: primary blue
- Text: white
- Font: black/bold, uppercase
- Tracking: wide
- Radius: `rounded-lg`
- Interaction: slight upward lift on hover

Hover behavior should be subtle: a small translate-up or slightly darker blue is enough.

### Secondary Buttons

Secondary buttons generally use one of two styles.

- Deep navy filled with white text for strong but not primary actions
- Light or transparent background with border for utility actions

### Ghost/Dark-Context Buttons

When used on deep navy backgrounds:

- Transparent or semi-transparent white background on hover
- White text
- Thin white border with low opacity

## Forms and Inputs

Inputs follow a soft, controlled style.

- Background: zinc-tinted by default
- Border: light zinc
- Text: deep navy
- Radius: `rounded-lg` or `rounded-xl`
- Focus state: white background, primary blue border, soft blue ring

Form labels should be:

- Uppercase
- Very small
- Bold or black
- Deep navy
- Widely tracked

Textarea and select styling should match the input treatment exactly.

## Status and Feedback Patterns

### Success

- Light green background
- Green text and icon
- Rounded panel or rounded pill
- Used for loaded, confirmed, or detected states

### Warning

- Light amber background or amber text on a pale chip
- Used for unmapped, incomplete, or confirmation-required states

### Error

- Light red background
- Red text
- Stronger red left border for alerts
- Compact, high-contrast messaging

### Informational States

- Zinc background blocks
- Muted gray icon
- Small uppercase headline plus short helper text

## Navigation and Branding

The brand styling is compact, uppercase, and high-contrast.

- Dark header and footer
- White wordmark text
- Blue accent on a key word or fragment
- Tiny uppercase supporting label beneath or beside the main title

Brand areas should feel dense and deliberate, not spacious and airy.

## Motion and Interaction

Animation is present but restrained.

- Use fade-and-slide transitions for step changes
- Use slight scale on hover for selectable cards
- Use small icon rotation or lift for CTA feedback
- Keep durations around fast UI timing, roughly `200ms` to `300ms`

Motion should reinforce clarity, not call attention to itself.

## Iconography

- Use simple line icons
- Default icon size is small to medium
- Pair icons with uppercase labels or concise action text
- Use color only when the state matters: blue for action, green for success, red for errors, muted gray for inactive info

## Spacing Rhythm

The interface relies on generous but controlled spacing.

- Main cards and sections: `p-5` to `p-8`
- Between stacked sections: `space-y-4` to `space-y-8`
- Tight UI groupings: `gap-2` to `gap-4`
- Layout containers should feel centered and capped rather than full-width

Avoid cramped layouts. The current style works because the content has room to breathe.

## Reusable Styling Formula

If you want a fast way to reproduce this visual system in another project, use this formula:

1. Set the app background to a very light zinc tone.
2. Use white rounded cards with light borders and soft shadows.
3. Make deep navy the anchor for headings, navigation, and strong secondary actions.
4. Reserve bright blue for primary CTAs, focus states, active states, and small highlight moments.
5. Use Roboto everywhere.
6. Keep labels and buttons uppercase with generous tracking.
7. Prefer compact, high-confidence UI copy over long descriptive text.
8. Add subtle motion only where it confirms interaction.

## Tailwind Token Reference

If you want to recreate the same feel quickly in Tailwind, start with these tokens:

```js
extend: {
  colors: {
    'primary-blue': '#009de0',
    'deep-navy': '#00385a',
    'error-red': '#ef615b',
  },
  fontFamily: {
    roboto: ['Roboto', 'sans-serif'],
  },
  boxShadow: {
    strong: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)',
  },
}
```

## Quick Do and Don't

### Do

- Keep the UI crisp, uppercase, and structured
- Use blue for interaction and navy for identity
- Use rounded-xl and rounded-2xl generously
- Let cards and sections stand apart through subtle borders and spacing

### Don't

- Don't introduce a large secondary accent palette
- Don't switch to playful or highly decorative typography
- Don't flatten everything into borderless white space
- Don't overuse bright blue as a full-surface background
- Don't use heavy animation or glassmorphism effects