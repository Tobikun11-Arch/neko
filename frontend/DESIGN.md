# Neko design rules

Read this before building or changing any public-facing page. These rules exist so the site
looks like a real shelter in Tanza, Cavite made it, not a template.

## Direction: the shelter's photo journal

Neko should feel like the scrapbook the volunteers keep: taped photos, short dated notes,
real places, real names. Photos carry the page. Words are short and specific.

## Color

| Token (Tailwind) | Hex | Use |
|---|---|---|
| `ember` | `#C4501A` | Buttons, links, key accents. Passes AA with white text. |
| `ember-bright` | `#F08A3C` | Decoration only (yarn, tape, mascot). Never text on white. |
| `cream` | `#F6EBD9` | Alternate section background, tape |
| `paper` | `#FFFBF4` | Main background |
| `ink` | `#2A2420` | Text, footer background |
| `ink-soft` | `#6B5E54` | Secondary text |
| `leaf` | `#3B7A4B` | "Ready for adoption" status only |

No gradients, no glows, no colored shadows, no purple or blue.

## Type

- **Display:** Fraunces (`font-display`) for headings, sentence case.
- **Body:** Figtree (`font-body`).
- **Notes:** Kalam (`font-hand`) only for handwritten captions on photos and journal dates.
  Never for buttons, navigation or paragraphs.
- No all-caps labels, no letter-spaced eyebrow text.

## Layout

- Hero is asymmetric (text left, visual right). No centered hero, no badge above the H1.
- One strong primitive: the **taped polaroid**. Use it for animal photos and story photos.
  Slight rotation (between -2° and 2°), straightens on hover.
- No stat banner rows, no numbered step boxes, no three-icon-card rows, no glass cards,
  no colored card borders.
- Sections alternate `paper` and `cream`. Generous spacing, left-aligned headings.

## Copy

- Every section starts with a checkable fact: a name, a barangay, a date, a peso amount.
- Test each sentence: could another shelter's site say it word for word? If yes, rewrite it.
- No invented testimonials. Stories are written by the shelter, in the journal voice.
- No filler ("In today's world…", "We are passionate about…").

## Images

- Real animal photos only (Unsplash/Pexels license during the mockup; our own photos later).
- Every image has alt text describing the animal.
- No AI-generated images, no copied logos. The Neko logo is our own SVG.

## Behaviour

- Every link and button goes somewhere real. No `href="#"`.
- Motion respects `prefers-reduced-motion`.
- The mascot cat never blocks clicks (`pointer-events: none`).
