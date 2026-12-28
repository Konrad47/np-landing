# Design tokens — Natalia Pisarek, "W drodze do siebie"

Resolved values from `src/app/globals.css` (custom properties and shared classes, all in `@layer base`, so a CSS Module always wins), the CSS Modules under `src/`, and the fonts in `src/app/layout.tsx`. No component library, no Tailwind: plain CSS Modules. One light theme; there is no dark theme. The shell (`shell.html`) is drawn from the real layout, header and footer, not heuristic.

## Colours

| Token | Value | Use |
|---|---|---|
| `--paper` | `#fffbf5` | page background, card surface, text on dark (header, footer, bands) |
| `--blush` | `#f7eee8` | About and Contact backgrounds, end blocks, scale cards, hover fill of round and pill buttons, loading day cells |
| `--rose` | `#875b5c` | eyebrows, accent `<em>` in h2, icons, small labels, dates, button hover |
| `--wine` | `#654145` | headings, primary button, footer and title band background, pressed/chosen states |
| `--ink` | `#513c3b` | `<summary>` text, form labels |
| `--text` | `#614f4b` | body text |
| `--line` | `#d9c7bf` | hairlines: fold borders, stat dividers, card/pill borders, calendar separators |

Literal colours used by the modules (no token name):

| Value | Where |
|---|---|
| `#ecdad6` | ADHD and Terminy section background (`--fill` for their waves); free calendar day |
| `#6f5053` | hero fallback background under the photo |
| `#553b3b` | text of the paper button on dark (hero "Umów wizytę", 404) ; hover background `#f0dfd6` |
| `#f0dfd6` | article page date on the band |
| `#bf9490` | the big quote mark in the intro |
| `#804851` | intro signature (gradient `135deg, #654145 0%, #975D66 27%, #A66B73 42%, #804851 66%, #623B44 100%` clipped to text) |
| `#FBDCD4` | brand name on dark (gradient `135deg, #F6C8C5 0%, #FFEAE3 27%, #FFFBF5 42%, #FBDCD4 66%, #F5C3C2 100%` clipped to text) |
| `#875b5c55` | ADHD price top border |
| `#8f746d` | input and textarea border; placeholder `#7a6661` |
| `#fff9` | outline button border on dark, hero scroll circle, article-band topic chips |
| `#fff3` | footer legal line border |
| `rgb(75 42 46 / 76%)` + `blur(16px)` | scrolled header (fallback without backdrop-filter `rgb(78 47 51 / 85%)`); shadow `0 3px 22px rgb(52 25 31 / 9%)` |
| `#e8cccc` / `#442d30` | text selection background / text |
| `#67474b` | `theme-color` meta |
| hero overlay | `linear-gradient(180deg, #33202488, #5b37382b 33%, #47272838 53%, #2c182244 90%), radial-gradient(ellipse at 50% 49%, #361e2b4d, transparent 56%)`; photo `filter: saturate(.62)` |

## Typography

| Token | Value |
|---|---|
| `--display` | Newsreader (variable 200–800, normal + italic; `--font-newsreader-latin`, `--font-newsreader-latin-ext`), then Georgia, serif |
| `--sans` | DM Sans (variable 100–1000; `--font-dm-sans-latin`, `--font-dm-sans-latin-ext`), then Arial, sans-serif |

Font files: `src/app/fonts/*.woff2`, each family split into Latin and Latin-Extended by unicode range.

| Element | Value |
|---|---|
| body | `400 17px/1.7 var(--sans)`, colour `--text`; ≤620 px `16px/1.65` |
| h1 | display, weight 350 (`em` 340), `clamp(75px, 8.6vw, 160px)`, line-height 1, letter-spacing −.05em, colour inherit; ≤900 px `10vw`; ≤620 px `clamp(60px, 17.2vw, 88px)`/.96 and the accent on its own line |
| h1 in title band | `clamp(52px, 7vw, 108px)`; article page `clamp(44px, 5.4vw, 84px)`, max 18ch; privacy/terms `clamp(42px, 6vw, 72px)` |
| h2 | display 400, `clamp(48px, 4.65vw, 73px)`, line-height 1.04, letter-spacing −.042em, colour `--wine`, `em` in `--rose`, `text-wrap: balance`; ≤620 px `clamp(40px, 11vw, 54px)` |
| h3 / card titles | display 400: calendar month and contact card `clamp(22px, 2.25vw, 32px)/1`; scale card `clamp(31px, 2.65vw, 40px)/1.1`; article card `clamp(25px, 2vw, 31px)/1.18` |
| display sentences | intro quote `clamp(32px, 2.92vw, 49px)/1.23`; review italic `clamp(26px, 2.45vw, 42px)`; booking sentence `clamp(24px, 2.25vw, 34px)/1.25`; article lead `clamp(23px, 2vw, 28px)/1.4`; direct-contact rows `clamp(21px, 1.75vw, 27px)/1.25` |
| stats figure | display italic 400 `clamp(36px, 3.8vw, 60px)/1.15`, colour `--wine` |
| eyebrow (`.eyebrow`) | 12px, 600, uppercase, letter-spacing .19em, `--rose`, a 42 × 1 px line before it; ≤620 px 11px |
| summary | 19px, 500, `--ink`, padding 22px block, a thin plus that turns 45° when open; ≤620 px 17px / 18px |
| small | 14px/1.5; small labels in cards `600 13px/1.4 var(--sans)` in `--rose` |
| topic chip | 12px, 600, uppercase, letter-spacing .08em, `--rose`, 1px `--line` border, radius 30px, padding 3px 10px |

## Spacing, layout, radii, shadows

- `.wrap`: `width: min(1120px, 85%)`, centred; ≤1220 px 88%; ≤960 px max 660px.
- `.section`: `padding-block: clamp(76px, 9vw, 138px)`; ≤620 px 64px.
- `.split`: two columns `41% 50%`, space-between (FAQ `38% 54%`, Jak pomagam `45% 48%`); one column ≤960 px with gap 42px (32px ≤620 px).
- Header bar: `width: min(89%, 1530px)`, height `clamp(88px, 7.8vw, 120px)`, scrolled 74px (64px ≤620 px), mobile 78px.
- Title band (`.band`): wine, centred, padding `119px 6% 91px` (≤960 px `100px` / `69px`), paper wave at its bottom.
- Waves: SVG 1440×60, static path `M0 22C250 67 513 50 747 30S1193-7 1440 25V60H0Z`, height `clamp(24px, 3.8vw, 72px)` inside a dark block, `clamp(40px, 5.2vw, 95px)` on section edges, filled with the section colour (`--fill`). They move with scroll in the browser.
- Radii: card 18px; pill buttons 40px (`.button`), 30px (filters, hour pills, chips), 24px (scale card primary link), 18px (consultation type, card covers), 20px (phone menu panel), 12px (inputs), 50% (round controls, calendar days).
- Shadows: phone menu `0 18px 45px #25162133`; scrolled header above. Cards have no shadow: they sit on a coloured section.
- Focus: `outline: 3px solid currentColor; outline-offset: 5px` (calendar controls: `--wine`, offset 2px).
- Motion: page fade `@view-transition` .36s; blocks `data-reveal` rise 22px over 760 ms; folds slide .32s; stats count up; all off with reduced motion.

## Component recipes (class names as in the code)

- **Primary button** `.button`: `--wine` background, `--paper` text, 16px/500, min-height 56px, padding 0 30px, radius 40px, gap 12px, an arrow icon after; hover `--rose` and up 2px.
- **Paper button** (on dark: hero, 404): `--paper` background, `#553b3b` text, 600, min-height 58px (53px ≤620 px), padding-inline 32px; hover `#f0dfd6`.
- **Outline button** (header "Kontakt"): transparent, 1px `#fff9` border, 15px, min-height 47px, padding-inline 25px; hover paper with wine text.
- **Text link** `.text-link`: `--wine`, 500, 1px underline as a bottom border, 26px above, arrow or down icon.
- **Card** `.card`: `--paper`, radius 18px, padding `clamp(18px, 3vw, 42px)` (26px 22px ≤620 px), on a blush or `#ecdad6` section.
- **Round controls** `.controls button`: 46 × 46 px circles, 1px `--line`, down icon rotated ±90°; hover `--blush`; disabled .4 opacity (calendar).
- **Fold** `<details>`: hairlines `--line` above and below, `<summary>` with a plus.
- **Filter pill** `.filter`: min-height 44px, 15px, padding 8px 18px, 1px `--line`, radius 30px; pressed `--wine` fill with paper text.
- **Consultation type** `.type` (calendar.module.css): paper, 1px `--line`, radius 18px, min-height 56px, padding 10px 20px; title display `clamp(19px, 1.5vw, 21px)`, line "50 min · 150 zł" 14px tabular; chosen (`aria-current`) wine fill; full width each ≤620 px.
- **Calendar day**: circle up to 44px; free day `#ecdad6` with wine 600 text; pressed wine fill; unavailable .4 opacity; loading cells blush, no digits.
- **Hour pill**: min-height 44px, padding 8px 20px, radius 30px, 15px wine; pressed wine fill.
- **Direct-contact row** `.direct`: icon 26px rose, small label (Telefon / E-mail) then the value in display type, hairline below.
- **Input**: radius 12px, padding 14px, 16px, 1px `#8f746d`, paper; invalid adds an inset 1px wine ring; error text 500 wine.
- **Scale card**: blush, no radius, padding `clamp(24px, 3vw, 44px)`; eyebrow name, display h3, rose scope 14px/600, links column with the first link as a wine pill.
- **Article card**: cover 8:5 radius 18px, date (14px rose) and chips, display title, 16px lead, "Czytaj" 15px/600 wine; whole card is the link.
- **Icons** (`src/components/icon.tsx`): 24-unit line drawings, stroke 1.55, round caps, 1.25em: arrow, back, calendar, down, download, instagram, mail, pin, tel.
- **Images**: `public/img/symbol.svg` (brand mark, light gradient, on dark), `public/img/logo.svg` (same mark in wine gradient, on light), `public/img/linie.svg` (fine line pattern behind the intro), photos in `assets/photos/` (gory, gory-pion, latarnia, natalia-pisarek, 4:5 crops), article covers in `assets/content/okladki/`.

## Responsive

Breakpoints (max-width unless noted), from globals.css and the modules:

| Width | What changes |
|---|---|
| 1221–1300 px | header menu gap 20px |
| ≤1220 px | `.wrap` 88%; header 92% wide, brand 25px, menu 15px |
| 961–1060 px | menu 14px, tighter gaps |
| ≤960 px | `.split` becomes one column (wrap max 660px); **the header menu hides behind a two-bar button and opens as a paper panel under the bar** (links in rows with hairlines, 17px, wine); stats margin smaller; article grid 2 columns |
| ≤900 px | h1 10vw; the hero swaps to the tall photo; stats figures 32px |
| ≤820 px | scale grid one column, max 590px |
| ≤620 px | phone: body 16px, h1/h2 smaller, sections 64px, stats one column, article grid one column, header bar 78px with a smaller outline "Kontakt" (no icon), brand 23px, calendar types full width, choice button full width |
| ≤480 px | calendar and fallback card padding 22px 14px |
| ≤360 px | brand 21px, smallest header button |

Without JavaScript the menu button goes and the links wrap in rows under the brand (≤960 px); the review carousel lists every review; the calendar shows its fallback card; filters stay hidden.

## Not found in the sources

- No spacing scale beyond the values above: spacing is set per component, mostly with `clamp()`.
- No dark theme and no elevation scale.
