# Neko design rules

Read this before building or changing any public-facing page. These rules exist so the site
looks like a real shelter in Tanza, Cavite made it, not a template.

## Direction: the shelter's photo journal

Neko should feel like the scrapbook the volunteers keep: taped photos, short dated notes,
real places, real names. Photos carry the page. Words are short and specific.

## Color

| Token (Tailwind) | Hex | Use |
|---|---|---|
| `ember` | `#C2410C` | Primary buttons, logo, current step. Pumpkin, not terracotta. 5.2:1 with white text. |
| `ember-bright` | `#F97316` | Decoration only (mascot, tape). Never text on white. |
| `pine` | `#1F4E42` | Second brand hue: hero yarn, completed steps. |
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

## Dashboards (every signed-in role)

Operator screens follow different rules from the public site. They are scoped with the
`.neko-dash` class in `app/globals.css`, which swaps the tokens:

- **Surfaces:** neutral graphite (`#FAFAFA` page, white cards, `#F4F4F5` raised). No cream or beige.
- **Type:** Figtree for everything, including titles (28px, weight 600). Fraunces stays for brand
  moments only: homepage, sign-in, first-login welcome.
- **Orange budget:** primary button, logo and the current step. Nothing else.
  Links are ink with an underline. Warnings are amber with text, never orange.
- **Titles:** the page name ("Overview", "Your adoption") plus a status line
  ("2 things need your attention"). No greeting headlines.
- **First thing on screen:** what is waiting on this person, in the one tinted panel
  (`<Panel tone="attention">`). Never a colored left border.
- **Numbers:** sans, tabular, label/value rows. Zero shows as a muted dash, never a hero number.
  Say each fact once per screen.
- **Activity:** hide the viewer's own sign-ins; don't repeat a role that equals the name.
- **Empty states:** one line plus one action; cards size to their content (`items-start`).
- **Layout:** content left-aligned next to the sidebar, `max-w-[1280px]` for every role.
