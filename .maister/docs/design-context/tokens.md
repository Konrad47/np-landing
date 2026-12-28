# Design tokens — W drodze do siebie (Natalia Pisarek)

Harvested from the sources on 2026-12-28, branch `feature/contact-form-cms-switches`. Plain CSS:
custom properties in `src/app/globals.css` (all in `@layer base`, so a CSS Module always wins) and
one CSS Module per component. No Tailwind, no component library, no dark theme.

## Colours

### Custom properties (`:root`, `src/app/globals.css`)

| Token | Value | Use |
|---|---|---|
| `--paper` | `#fffbf5` | page background, text on dark bands, card surface |
| `--blush` | `#f7eee8` | light section background (O mnie, Kontakt), end blocks, scale cards, hover of round buttons |
| `--rose` | `#875b5c` | accent: eyebrow, `h2 em`, stars, dates, icon colour, labels |
| `--wine` | `#654145` | headings, primary button, footer and title band background, links in cards |
| `--ink` | `#513c3b` | `summary` text, form labels |
| `--text` | `#614f4b` | body text |
| `--line` | `#d9c7bf` | hairlines: `details` borders, card dividers, pill borders, stat dividers |

### Literal colours used by components (no token)

| Value | Where |
|---|---|
| `#ecdad6` | background of Diagnoza ADHD and Terminy sections (`--fill` of their waves); free day in the calendar |
| `#6f5053` | hero background under the photo |
| `#67474b` | `themeColor` (viewport, `layout.tsx`) |
| `#e8cccc` / `#442d30` | `::selection` background / text |
| `#553b3b` | text of the paper button on dark (hero, 404) |
| `#f0dfd6` | hover of the paper button; article date on the band |
| `#bf9490` | the big quote mark in Cytat |
| `#804851` | Cytat signature (plain fallback) |
| `#8f746d` | input and textarea border |
| `#7a6661` | textarea placeholder |
| `#fff9` | outline button border on the dark header; scroll cue border; topic pills on the article band |
| `#fff3` | footer legal line border |
| `#875b5c55` | price rule in Diagnoza ADHD |
| `#FBDCD4` | brand name plain colour (header, footer) |
| `rgb(78 47 51 / 85%)` / with blur `rgb(75 42 46 / 76%)` + `blur(16px)` | scrolled header |

### Gradients

- Brand name (header, footer): `linear-gradient(135deg, #F6C8C5 0%, #FFEAE3 27%, #FFFBF5 42%, #FBDCD4 66%, #F5C3C2 100%)`, clipped to text.
- Cytat signature: `linear-gradient(135deg, #654145 0%, #975D66 27%, #A66B73 42%, #804851 66%, #623B44 100%)`, clipped to text.
- Hero overlay (> 900 px): `linear-gradient(180deg, #33202488, #5b37382b 33%, #47272838 53%, #2c182244 90%), radial-gradient(ellipse at 50% 49%, #361e2b4d, transparent 56%)`; ≤ 900 px: `linear-gradient(#2c192475, #351e2214 25%, #24132261 53%, #2c182244)`. Photo `filter: saturate(.62)`.

## Typography

| Token | Value |
|---|---|
| `--display` | `var(--font-newsreader-latin), var(--font-newsreader-latin-ext), Georgia, serif` — Newsreader, variable 200–800, normal and italic (local woff2) |
| `--sans` | `var(--font-dm-sans-latin), var(--font-dm-sans-latin-ext), Arial, sans-serif` — DM Sans, variable 100–1000 (local woff2) |

In a mockup: `font-family: 'Newsreader', Georgia, serif` and `'DM Sans', Arial, sans-serif` (Google Fonts carry both).

| Element | Value |
|---|---|
| `body` | `400 17px/1.7 var(--sans)`, colour `--text`; ≤ 620 px `16px/1.65` |
| `h1` | display, weight 350, `clamp(75px, 8.6vw, 160px)`, line-height 1, letter-spacing `-.05em`, margin `32px 0 11px`, colour inherit; `h1 em` weight 340; ≤ 900 px `10vw`; ≤ 620 px `clamp(60px, 17.2vw, 88px)`/.96 and the accent on its own line |
| `h2` | display, 400, `clamp(48px, 4.65vw, 73px)`, line-height 1.04, letter-spacing `-.042em`, `text-wrap: balance`, margin `22px 0 24px`, colour `--wine`; `h2 em` colour `--rose`; ≤ 620 px `clamp(40px, 11vw, 54px)` |
| `.eyebrow` | 12px, uppercase, 600, letter-spacing `.19em`, colour `--rose`, a 42 × 1 px rule before it (opacity .7), gap 16px; ≤ 620 px 11px, gap 10px |
| `summary` | 19px, 500, line-height 1.4, colour `--ink`, padding-block 22px, a thin plus (18px) at the right that turns 45° when open; hover `--rose`; ≤ 620 px 17px/18px |
| `small` | 14px/1.5 |
| Accent | the Studio's "Akcent" mark renders as `<em>`: italic Newsreader, `--rose` inside `h2` |
| Card titles | display 400 `clamp(25px, 2vw, 31px)/1.18`, `-.025em`, `--wine` (article card); `clamp(22px, 2.25vw, 32px)/1` (contact card heading, calendar month) |
| Large figures | stats: italic display `clamp(36px, 3.8vw, 60px)/1.15`, `--wine`; price: display `42px/1.1` |

## Spacing, layout and radii

| Name | Value |
|---|---|
| `.wrap` | `width: min(1120px, 85%); margin: auto`; ≤ 1220 px width 88%; ≤ 960 px `max-width: 660px` |
| `.section` | `padding-block: clamp(76px, 9vw, 138px)`; ≤ 620 px `64px` |
| `.split` | grid `41% 50%`, `justify-content: space-between`; ≤ 960 px one column, gap 42px (≤ 620 px 32px). Support uses `45% 48%`, FAQ `38% 54%` above 960 px |
| `.card` | background `--paper`, `border-radius: 18px`, padding `clamp(18px, 3vw, 42px)`; ≤ 620 px `26px 22px` |
| Radii | 18px cards, covers, consultation types; 40px buttons; 30px pills and topic tags; 24px scale-card main link; 20px mobile menu; 12px inputs; 50% round buttons and days |
| Scroll padding | 84px (≤ 620 px 74px) for the fixed header |

## Shadows and motion

- Scrolled header: `box-shadow: 0 3px 22px rgb(52 25 31 / 9%)`.
- Mobile menu panel: `box-shadow: 0 18px 45px #25162133`.
- No other shadows: cards are flat paper on blush or `#ecdad6`.
- `@keyframes appear`: from `opacity 0; translateY(12px)` to none (.35s ease-out for details, .95s for the hero copy).
- Blocks marked `data-reveal` rise 22px over 760ms when they scroll into view (motion). Reduced motion turns all of it off.
- Page change: `@view-transition { navigation: auto }`, .36s ease-in-out cross-fade.
- Waves: an SVG band (`viewBox 0 0 1440 60`, static path `M0 22C250 67 513 50 747 30S1193-7 1440 25V60H0Z`) along the bottom of dark blocks (fill `--paper`, height `clamp(24px, 3.8vw, 72px)`) and at the upper/lower edge of coloured sections (fill = the section's `--fill`, height `clamp(40px, 5.2vw, 95px)`, `.lower` turned 180°, `.mirrored` flipped). It moves with scrolling.

## Component recipes (class names as the code uses them)

- **Primary button `.button`**: `--wine` background, `--paper` text, 16px 500, `padding: 0 30px`, `min-height: 56px`, `border-radius: 40px`, gap 12px with a trailing arrow icon; hover `--rose` and `translateY(-2px)`.
- **Paper button on dark** (hero `.primary`, 404): `--paper` background, `#553b3b` text, 600, `min-height: 58px`, padding-inline 32px; hover `#f0dfd6`. Hero: leading calendar icon, "Umów wizytę".
- **Outline button in the header `.outline`**: transparent, `1px solid #fff9`, `min-height: 47px`, 15px, padding-inline 25px, "Kontakt ↗"; hover paper background, wine text.
- **Text link `.text-link`**: `--wine`, 500, `border-bottom: 1px solid`, padding-bottom 3px, margin-top 26px, trailing icon that nudges `translate(2px,-2px)` on hover.
- **Round controls `.controls`**: 46px circles, `1px solid --line`, chevron icons (the `down` icon turned ±90°), hover `--blush`; between them a 14px tabular counter or a month title.
- **Card `.card`**: see layout. The contact card: heading "Zadzwoń lub napisz" (display), then two large rows `.direct` — icon 26px `--rose`, small label 600 13px `--rose` ("Telefon", "E-mail") above the value in display `clamp(21px, 1.75vw, 27px)`, `--wine`, each row `padding: 20px 0; border-bottom: 1px solid --line` — then a `<small>` hint with "Jak przetwarzam dane?".
- **Disclosure `details`**: hairline top and bottom (`--line`), summary as above, list inside with `padding-left: 1.1em`.
- **Pills / filters** (`.filter`, calendar hours): `min-height: 44px`, 15px, `padding: 8px 18px`, `1px solid --line`, radius 30px; pressed: `--wine` background, `--paper` text.
- **Topic tag** (article meta `li`): 12px 600 uppercase `.08em`, `--rose`, `1px solid --line`, radius 30px, padding `3px 10px`; the date beside it 14px `--rose`.
- **Article card**: cover `aspect-ratio: 8/5`, radius 18px; meta row; title (display); intro 16px; "Czytaj ↗" 600 15px `--wine` at the bottom; the title link covers the whole card. Grid 3 columns, gap 28px (2 ≤ 960 px, 1 ≤ 620 px, gap 36px).
- **Scale card** (`/dla-pacjenta`): `--blush` background, no radius, padding `clamp(24px, 3vw, 44px)`; eyebrow name, title in display `clamp(31px, 2.65vw, 40px)`, scope 14px 600 `--rose`, text, authors 13px `--rose`, links under a hairline: the first a wine pill, the rest plain links with `↗` (outside) or `↓` (download).
- **Form** (`.form`): one column, gap 20px, 15px; labels 600 `--ink` ("(opcjonalnie)" 400); inputs `border: 1px solid #8f746d; border-radius: 12px; padding: 14px; background: --paper; font-size: 16px`; invalid: `border-color: --wine` with an inset 1px wine ring; error text 500 `--wine` under the field; the button `.button` aligned left, disabled at opacity .7; the status line 500 `--wine`. Turnstile widget (light, flexible) above the button.
- **Title band** (`.band`): `--wine` background, centred, `--paper` text, padding `119px 6% 91px` (≤ 960 px `100px … 69px`), h1 `clamp(52px, 7vw, 108px)`, a "← Strona główna" link 15px above it, a paper wave along its bottom. `.tall` (404) is taller.
- **End block** (`.end`): `--blush`, centred, `padding: 60px 6%`, a sentence then a `.button` "Umów wizytę ↗".
- **Icons**: 24 × 24 line drawings, `stroke: currentColor; stroke-width: 1.55`, round caps, `1.25em` square: arrow (↗), back, calendar, down, download, instagram, mail, pin, tel.

## Responsive

The product is responsive. Breakpoints by width (max-width unless said):

| Name | Width | What changes |
|---|---|---|
| wide | > 1300 px | full header, nav gap `clamp(24px, 2.5vw, 52px)` |
| 1300 | 1221–1300 px | nav gap 20px |
| 1220 | ≤ 1220 px | `.wrap` 88%; nav 15px, gap 18px; brand 25px; header topbar 92% |
| 1060 | 961–1060 px | nav 14px, gap 12px |
| tablet | ≤ 960 px | `.split` one column; `.wrap` max 660px; **the nav becomes a drop-down panel behind a two-bar menu button** (paper panel under the header, radius 20px, rows divided by `--line`, `--wine` text 17px); "Kontakt" outline button stays; 2-column article grid |
| 900 | ≤ 900 px | tall hero photo; `h1 10vw` |
| 820 | ≤ 820 px | scale grid one column |
| phone | ≤ 620 px | body 16px; `h1` accent on its own line; section padding 64px; header 78px tall, brand 23px with 32px symbol, outline button 14px without its arrow; stats stack; one-column article grid; footer brand full width |
| 480 | ≤ 480 px | tighter calendar and fallback card padding |
| 360 | ≤ 360 px | brand 21px, outline button 13px |

Without JavaScript the menu button is gone and the links wrap in rows under the brand. Phone mockups: 390 px wide, header with brand + "Kontakt" + menu button.

## Notes

- Values are as the code declares them; nothing is heuristic. The shell is drawn from the real header and footer (`shell.html`).
- Switches (Studio, read at build time): each home section after Powitanie, Dla pacjenta, Artykuły (and its home teaser) and Regulamin can be hidden. A hidden part leaves the menu, the footer and the hero's scroll cue; its links in texts become plain text; a hidden page answers with the 404 page. Kontakt and Powitanie are always shown. With Terminy hidden, "Umów wizytę" leads to `#kontakt`.
- Kontakt shows the contact card by default; with the form switch on (and domain + keys) it shows the form instead.
