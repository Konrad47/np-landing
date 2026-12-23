# Design tokens — W drodze do siebie (Natalia Pisarek)

Harvested from the Next.js site's own sources: `src/app/globals.css` (custom properties, reset,
element styles, shared classes), `src/app/layout.tsx` (fonts, theme colour), the CSS Modules of
`src/components/` and `src/sections/`, and the page modules under `src/app/`. Plain CSS Modules, no
Tailwind, no component library. All global rules sit in `@layer base`, so a module rule always wins.
One theme only: there is no dark theme.

## Colours

Custom properties declared on `:root` in `src/app/globals.css`:

| Token | Value | Used for |
|---|---|---|
| `--paper` | `#fffbf5` | page background, text on dark blocks, button text |
| `--blush` | `#f7eee8` | soft section background (O mnie, Kontakt, patient page's closing band, questionnaire cards) |
| `--rose` | `#875b5c` | accent: eyebrows, `h2 em`, stars, icons, captions, button hover |
| `--wine` | `#654145` | headings, primary button, footer, title band, links in text blocks |
| `--ink` | `#513c3b` | `summary` text, form labels |
| `--text` | `#614f4b` | body text |
| `--line` | `#d9c7bf` | hairlines: fold borders, stat dividers, filter outlines, carousel buttons |

Literal colours the modules use (no token name; write them as literals):

| Value | Where |
|---|---|
| `#ecdad6` | deeper blush: background of Diagnoza ADHD and Terminy (`--fill: #ecdad6`) |
| `#6f5053` | hero fallback background under the photo |
| `#553b3b` | text of the paper button on dark blocks (`.primary`) |
| `#f0dfd6` | hover of the paper button |
| `#bf9490` | the big opening quote mark in Intro |
| `#804851` | signature colour (fallback for its gradient) |
| `#875b5c55` | rule above the ADHD price |
| `#8f746d` | input and textarea border |
| `#7a6661` | textarea placeholder |
| `#FBDCD4` | brand name on dark (fallback for its gradient) |
| `#e8cccc` / `#442d30` | `::selection` background / text |
| `#fff9` | outline button border and hero scroll-button border on dark |
| `#fff2` | hero scroll-button hover |
| `#67474b` | `themeColor` in `layout.tsx` (browser chrome) |
| `rgb(78 47 51 / 85%)` | scrolled header, no backdrop-filter |
| `rgb(75 42 46 / 76%)` + `blur(16px)` | scrolled header with backdrop-filter |

Gradients:

- **Brand name on dark** (header and footer `.brand span`, clipped to text):
  `linear-gradient(135deg, #F6C8C5 0%, #FFEAE3 27%, #FFFBF5 42%, #FBDCD4 66%, #F5C3C2 100%)`.
  The same five stops colour the stroke of `public/img/symbol.svg`.
- **Signature in Intro** (clipped to text):
  `linear-gradient(135deg, #654145 0%, #975D66 27%, #A66B73 42%, #804851 66%, #623B44 100%)`.
  The same stops colour `public/img/logo.svg` (the wine logo on light backgrounds).
- **Hero overlay** over the photo (desktop): `linear-gradient(180deg, #33202488, #5b37382b 33%,
  #47272838 53%, #2c182244 90%), radial-gradient(ellipse at 50% 49%, #361e2b4d, transparent 56%)`;
  under 900 px: `linear-gradient(#2c192475, #351e2214 25%, #24132261 53%, #2c182244)`. The photo has
  `filter: saturate(.62)`.

## Typography

Fonts are self-hosted variable woff2 files in `src/app/fonts/`, loaded with `next/font/local`, each
split into a Latin and a Latin-Extended file (Polish letters):

| Token | Resolves to |
|---|---|
| `--display` | `Newsreader` (variable 200–800, normal and italic), then `Georgia, serif` |
| `--sans` | `DM Sans` (variable 100–1000, normal only), then `Arial, sans-serif` |

| Element | Value |
|---|---|
| `body` | `400 17px/1.7 var(--sans)`, colour `--text`; under 620 px `16px/1.65` |
| `h1` | `--display`, weight 350 (`em` 340), `clamp(75px, 8.6vw, 160px)`, line-height 1, letter-spacing `-.05em`, margin `32px 0 11px`, colour inherited (it sits on dark blocks); 900 px and below `10vw`; under 620 px `clamp(60px, 17.2vw, 88px)`, line-height .96, and its `em` drops to its own line |
| `h2` | `--display`, weight 400, `clamp(48px, 4.65vw, 73px)`, line-height 1.04, letter-spacing `-.042em`, `text-wrap: balance`, margin `22px 0 24px`, colour `--wine`; under 620 px `clamp(40px, 11vw, 54px)` |
| `h2 em` | colour `--rose` (the accent word of every heading is italic `em` in rose) |
| `.eyebrow` | 12px, uppercase, weight 600, letter-spacing `.19em`, colour `--rose`, preceded by a 42 × 1 px line at 70 % opacity, gap 16px; under 620 px 11px, gap 10px |
| `summary` | 19px, weight 500, line-height 1.4, colour `--ink`, padding-block 22px, a thin plus sign (18 px, 1.5 px strokes) on the right that turns 45° when open; hover `--rose`; under 620 px 17px / 18px |
| `small` | 14px, line-height 1.5 |
| Quote (Intro) | `--display` 400, `clamp(32px, 2.92vw, 49px)`/1.23, letter-spacing `-.026em`, `--wine`, `em` in `--rose`; 28px under 620 px |
| Review quote | same family, italic, `clamp(26px, 2.45vw, 42px)`/1.23, max-width 820px; 25px under 620 px |
| Stat figure | `italic 400 clamp(36px, 3.8vw, 60px)/1.15 var(--display)`, `--wine`; label 15px under it |
| Brand name | `400 29px/1 var(--display)`, letter-spacing `-.035em`; 25px ≤1220, 23px ≤620, 21px ≤360 |
| Display sentence in cards | `400 clamp(24px, 2.25vw, 34px)/1.25 var(--display)`, letter-spacing `-.025em`, `--wine` |
| Price | `400 42px/1.1 var(--display)` (34px ≤960) |

## Spacing, widths, radii, shadows

| Name | Value |
|---|---|
| `.wrap` | `width: min(1120px, 85%); margin: auto`; 88 % ≤1220 px; `max-width: 660px` ≤960 px |
| `.section` | `padding-block: clamp(76px, 9vw, 138px)`; 64px under 620 px |
| `.split` | grid `41% 50%`, `justify-content: space-between`; one column with gap 42px ≤960 px (32px ≤620) |
| Header bar | `width: min(89%, 1530px)`, height `clamp(88px, 7.8vw, 120px)`; 74px once scrolled (64px ≤620) |
| `.card` | background `--paper`, `border-radius: 18px`, padding `clamp(18px, 3vw, 42px)`; `26px 22px` ≤620 |
| Button radius | 40px (pill); filter chips 30px; small pill links 24px; inputs 12px; open mobile menu 20px |
| Questionnaire card | background `--blush`, no radius, padding `clamp(24px, 3vw, 44px)` |
| Photos | `aspect-ratio: 4/5; object-fit: cover`, no radius |
| Header shadow (scrolled) | `0 3px 22px rgb(52 25 31 / 9%)` |
| Mobile menu shadow | `0 18px 45px #25162133` |
| Focus | `outline: 3px solid currentColor; outline-offset: 5px` |
| Scroll padding | 84px (74px ≤620) for the fixed header |

## Component recipes (by the class names the code uses)

- **Primary button** `.button`: `inline-flex`, gap 12px, `background: var(--wine)`, `color: var(--paper)`,
  16px weight 500, `padding: 0 30px`, `min-height: 56px`, `border-radius: 40px`; hover background
  `--rose` and `translateY(-2px)`. Usually ends with the 24 px line icon `arrow` (↗ drawn as a
  path) or starts with `calendar`.
- **Paper button on dark** (`.primary` in hero and 404): background `--paper`, colour `#553b3b`,
  weight 600, `padding-inline: 32px`, `min-height: 58px` (53px ≤620); hover `#f0dfd6`.
- **Outline button in the header** (`.button.outline`): transparent, `1px solid #fff9`, `min-height: 47px`,
  15px, `padding-inline: 25px`, gap 16px; hover paper background, wine text. Text "Kontakt" + arrow icon.
- **Text link** `.text-link`: wine, weight 500, `border-bottom: 1px solid`, `padding-bottom: 3px`,
  `margin-top: 26px`, icon after it nudging up-right on hover.
- **Fold** `details`/`summary`: hairline `--line` above the first and under each; plus sign right;
  the open body fades up (`appear` .35s). Lists inside: `padding-left: 1.1em`, 10px between items.
- **Card** `.card`: paper surface on a blush section, radius 18px (Terminy hint, Kontakt card).
- **Direct contact link** (`.direct` in the Kontakt card): line icon 26px in `--rose`, small label
  `600 13px/1.4 var(--sans)` in `--rose` above the value in `--display` `clamp(21px, 1.75vw, 27px)`,
  hairline under each, padding `20px 0`.
- **Carousel controls** `.controls`: two 46 px round buttons, `1px solid var(--line)`, the `down`
  icon rotated to point left and right, hover `--blush`.
- **Filter chip** (`.filter` on /dla-pacjenta): `min-height: 44px`, 15px, `padding: 8px 18px`,
  `1px solid var(--line)`, radius 30px; pressed: wine background, paper text.
- **Questionnaire card**: blush block; eyebrow-style short name (15px, letter-spacing .13em), `h3`
  in `--display` `clamp(31px, 2.65vw, 40px)`/1.1, scope line 14px weight 600 `--rose`, description,
  authors `small` 13px `--rose`, then a hairline and the links: the first as a wine pill (paper text,
  radius 24px, `padding: 10px 18px`), the rest as plain wine links 15px weight 600; external links end
  with `↗`, downloads with `↓`.
- **Form field** (contact form, off by default): label 15px weight 600 `--ink`, input/textarea
  `border: 1px solid #8f746d`, radius 12px, padding 14px, 16px text, paper background; invalid:
  `border-color: var(--wine); box-shadow: inset 0 0 0 1px var(--wine)`; error text weight 500 `--wine`.
- **Title band** (`title-band.module.css`, /dla-pacjenta and 404): wine block, centred, paper text,
  `padding: 119px 6% 91px`, `h1` `clamp(52px, 7vw, 108px)`, wave at the bottom.
- **Wave** (`wave.tsx`): an SVG `viewBox="0 0 1440 60"`, `preserveAspectRatio="none"`, static path
  `M0 22C250 67 513 50 747 30S1193-7 1440 25V60H0Z`. Inside a dark block it lies along its bottom in
  `--paper`, `height: clamp(24px, 3.8vw, 72px)`. On the edge of a coloured section it continues the
  section's `--fill` over the neighbour, `height: clamp(40px, 5.2vw, 95px)`, `upper` above the
  section, `lower` below it (rotated 180°), optionally mirrored. The path moves with scroll.
- **Icons** (`icon.tsx`): 24 × 24 line drawings, `stroke: currentColor`, `stroke-width: 1.55`, round
  caps and joins, `1.25em` square: `arrow`, `back`, `calendar`, `down`, `download`, `instagram`,
  `mail`, `pin`, `tel`.
- **Motion**: blocks marked `data-reveal` rise 22 px over 760 ms when scrolled into view; stats count
  up from 1; the page fades between documents with `@view-transition` (.36s). All off with reduced
  motion.

## Images (by path, not copied)

- `public/img/symbol.svg` — the brand mark in the light rose gradient, for dark backgrounds (header, footer).
- `public/img/logo.svg` — the same mark in the wine gradient, for light backgrounds (/dla-pacjenta).
- `public/img/linie.svg` — fine flowing lines (`#b48177` at 28 %), behind the Intro quote on both sides.
- `assets/photos/gory.webp` (wide) and `gory-pion.webp` (tall, ≤900 px) — the hero photo.
- `assets/photos/natalia-pisarek.png` — portrait in O mnie; `assets/photos/latarnia.webp` — lighthouse in Jak pomagam.

## Responsive

A responsive, single-column-on-phones site. Breakpoints by `max-width` as the CSS uses them:

| Width | What changes |
|---|---|
| ≤1220px | `.wrap` 88 %; header tighter (nav gap 18px, 15px text, brand 25px) |
| ≤960px | **the header menu folds**: the nav hides and a two-bar menu button (44 px, bars 26 × 1.5 px) appears at the right; the open menu is a paper panel under the bar (`inset: calc(100% + 6px) 4% auto`, radius 20px, shadow, links 17px in wine separated by hairlines); `.split` becomes one column; `.wrap` max 660px |
| ≤900px | hero switches to the tall photo; `h1` 10vw; stat figures 32px |
| ≤820px | /dla-pacjenta: questionnaire grid one column, section max 590px |
| ≤620px (phone) | body 16px; `h1`/`h2` phone sizes; section padding 64px; header 78px tall, outline button loses its icon; stats stack in one column; footer brand takes a full row |
| ≤480px / ≤360px | Kontakt card heading 21px / brand 21px, outline button 13px |

Without JavaScript the menu button is hidden and the links wrap in rows under the brand. Phone
mockups should show the closed bar (brand, "Kontakt" outline button, menu button) and, where it
matters, the open panel.
