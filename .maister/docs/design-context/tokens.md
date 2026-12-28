# Design tokens — Natalia Pisarek, psycholożka (np-landing)

Resolved values, harvested from the sources on 2026-12-25. Plain CSS: CSS custom properties in
`src/app/globals.css` (all inside `@layer base`, so any CSS Module rule wins over them) and one CSS
Module per component. No Tailwind, no component library, no dark theme (one light theme only).
The page language is Polish (`<html lang="pl">`), the only locale.

## Colour tokens (`:root` in `src/app/globals.css`)

| Token | Value | Used for |
|---|---|---|
| `--paper` | `#fffbf5` | page background, card surface (`.card`), text on dark (header, footer, hero, title band), wave fill |
| `--blush` | `#f7eee8` | About and Contact section backgrounds, scale cards, end blocks, `.controls` button hover, loading day cells |
| `--rose` | `#875b5c` | accent: `em` in h2, eyebrows, icons in cards, stars, small labels, button hover background |
| `--wine` | `#654145` | headings (h1, h2), primary button, footer and title-band background, links in cards, pressed pills |
| `--ink` | `#513c3b` | `summary` text, form labels |
| `--text` | `#614f4b` | body text |
| `--line` | `#d9c7bf` | hairlines: details borders, card dividers, pill borders, stats dividers |

### Literal colours the modules use (no token)

| Value | Where |
|---|---|
| `#ecdad6` | ADHD and Terminy (booking) section background and their wave fill (`--fill`); free day cells in the booking calendar |
| `#6f5053` | hero fallback background under the photo |
| `#553b3b` | hero primary button text; `#f0dfd6` its hover background; `#f0dfd6` also the article band date |
| `#bf9490` | the large opening quotation mark of the intro |
| `#804851` | intro signature (plain); with gradient `linear-gradient(135deg, #654145 0%, #975D66 27%, #A66B73 42%, #804851 66%, #623B44 100%)` clipped to text |
| `#FBDCD4` | brand name "Natalia Pisarek" (plain); with gradient `linear-gradient(135deg, #F6C8C5 0%, #FFEAE3 27%, #FFFBF5 42%, #FBDCD4 66%, #F5C3C2 100%)` clipped to text |
| `#e8cccc` / `#442d30` | `::selection` background / text |
| `#67474b` | `theme-color` meta (`viewport.themeColor` in layout.tsx) |
| `rgb(75 42 46 / 76%)` + `backdrop-filter: blur(16px)` | scrolled header background (fallback `rgb(78 47 51 / 85%)` without backdrop-filter) |
| `0 3px 22px rgb(52 25 31 / 9%)` | scrolled header shadow |
| `#fff9` | outline-button border on dark, hero scroll circle border, article-band topic chips border |
| `#fff3` | footer legal line top border |
| `#875b5c55` | ADHD price top border |
| `#8f746d` | form input border; `#7a6661` textarea placeholder |
| hero overlay | `linear-gradient(180deg, #33202488, #5b37382b 33%, #47272838 53%, #2c182244 90%), radial-gradient(ellipse at 50% 49%, #361e2b4d, transparent 56%)`; ≤900px: `linear-gradient(#2c192475, #351e2214 25%, #24132261 53%, #2c182244)`; photo `filter: saturate(.62)` |

## Typography

Fonts are self-hosted variable woff2 files in `src/app/fonts/`, loaded with `next/font/local` in
`src/app/layout.tsx`, each split into a Latin and a Latin-Extended (Polish letters) file.

| Token | Value |
|---|---|
| `--display` | `Newsreader` (variable, weight 200–800, normal + italic), fallback `Georgia, serif` |
| `--sans` | `DM Sans` (variable, weight 100–1000, normal), fallback `Arial, sans-serif` |

| Element | Font |
|---|---|
| `body` | `400 17px/1.7 var(--sans)`, colour `--text`; ≤620px `16px/1.65` |
| `h1` | `--display`, weight 350 (`em` 340), `clamp(75px, 8.6vw, 160px)`, line-height 1, letter-spacing `-.05em`, margin `32px 0 11px`, colour inherit; ≤900px `10vw`; ≤620px `clamp(60px, 17.2vw, 88px)` line-height .96, the `em` on its own line |
| `h2` | `--display`, weight 400, `clamp(48px, 4.65vw, 73px)`, line-height 1.04, letter-spacing `-.042em`, `text-wrap: balance`, margin `22px 0 24px`, colour `--wine`, `em` colour `--rose` (italic); ≤620px `clamp(40px, 11vw, 54px)` |
| Title-band h1 (`/dla-pacjenta`, `/artykuly`, 404) | `clamp(52px, 7vw, 108px)`, margin `23px 0 14px` |
| Article page h1 | `clamp(44px, 5.4vw, 84px)`, `max-width: 18ch` |
| Privacy / terms h1 | `clamp(42px, 6vw, 72px)`, margin `60px 0 32px`; their h2 `32px`, margin `36px 0 16px` |
| Card headings (h3) | `400 clamp(22px, 2.25vw, 32px)/1 var(--display)`, letter-spacing `-.025em`, `--wine` (contact card, calendar month title) |
| Card sentence (booking card) | `400 clamp(24px, 2.25vw, 34px)/1.25 var(--display)`, letter-spacing `-.025em`, `--wine` |
| Quote (intro) | `--display` 400, `clamp(32px, 2.92vw, 49px)/1.23`, `-.026em`, `--wine`, `em` `--rose`; ≤620px 28px |
| Review quote | `--display` 400 italic, `clamp(26px, 2.45vw, 42px)/1.23`, `--wine`; ≤620px 25px |
| Stats figure (`dd`) | `italic 400 clamp(36px, 3.8vw, 60px)/1.15 var(--display)`, `--wine`; label `dt` 15px |
| Eyebrow (`.eyebrow`) | 12px, uppercase, weight 600, letter-spacing `.19em`, `--rose`, a 42px × 1px line before it (opacity .7); ≤620px 11px. Hero eyebrow: 13px weight 500 `.26em`, a 54px line on both sides, colour inherit |
| `summary` | 19px weight 500 line-height 1.4, `--ink`, hover `--rose`; ≤620px 17px |
| `small` | 14px/1.5 |
| Small label (calendar, direct-contact caption) | `600 13px/1.4 var(--sans)`, `--rose` |
| Topic chip (article meta) | 12px weight 600, uppercase, `.08em`, `--rose`, 1px `--line` border, radius 30px, padding `3px 10px` |
| Brand name | `400 29px/1 var(--display)`, letter-spacing `-.035em` (1220px: 25px; 620px: 23px; 360px: 21px) |

## Spacing, layout and radii

| Name | Value |
|---|---|
| `.wrap` | `width: min(1120px, 85%); margin: auto`; ≤1220px `88%`; ≤960px `max-width: 660px` |
| `.section` | `padding-block: clamp(76px, 9vw, 138px)`; ≤620px `64px` |
| `.split` | grid `41% 50%`, `justify-content: space-between`; ≤960px one column, gap 42px (≤620px 32px). Support uses `45% 48%`, FAQ `38% 54%`, Contact `46% 48%` between 961 and 1220px |
| Header bar | `width: min(89%, 1530px)`, height `clamp(88px, 7.8vw, 120px)`; scrolled 74px (≤620px 64px) |
| Hero | `min-height: clamp(640px, 80svh, min(915px, 53vw))`, copy padding `140px 0 120px` |
| Waves | SVG `viewBox 0 0 1440 60`, static path `M0 22C250 67 513 50 747 30S1193-7 1440 25V60H0Z`; inside a dark block height `clamp(24px, 3.8vw, 72px)` fill `--paper`; on a coloured section's edge height `clamp(40px, 5.2vw, 95px)` fill `var(--fill)` (`upper` above the section, `lower` below, rotated) |
| Radii | `.card` 18px; covers 18px; `.button` 40px (pill); pills and filters 30px; scale links 24px; inputs 12px; mobile menu 20px; round controls 50% |
| `scroll-padding-top` | 84px (≤620px 74px) |

## Shadows and motion

- Scrolled header: `0 3px 22px rgb(52 25 31 / 9%)`; mobile menu panel: `0 18px 45px #25162133`. No other shadows; cards are flat.
- `:focus-visible`: `3px solid currentColor`, offset 5px (calendar days, pills, month buttons: `3px solid var(--wine)`, offset 2px).
- `appear` keyframes: from `opacity 0; translateY(12px)`. `[data-reveal]` blocks rise 22px over 760ms when scrolled into view. Details open with height animation (320ms). Page fade via `@view-transition`, 0.36s. All motion off under `prefers-reduced-motion`.

## Component recipes (class names as the code uses them)

- **Primary button** `.button`: `background: var(--wine); color: var(--paper); font-size: 16px; font-weight: 500; padding: 0 30px; min-height: 56px; border-radius: 40px; gap: 12px`, a trailing line icon (`arrow`); hover `background: var(--rose); transform: translateY(-2px)`.
- **Hero button** `.button.primary`: `--paper` background, `#553b3b` text, weight 600, min-height 58px, `calendar` icon before "Umów wizytę".
- **Outline button (header)** `.button.outline`: transparent, `1px solid #fff9`, min-height 47px, 15px, padding-inline 25px; hover paper background, wine text.
- **Text link** `.text-link`: inline-flex, weight 500, `--wine`, `border-bottom: 1px solid`, padding-bottom 3px, margin-top 26px, trailing icon.
- **Card** `.card`: `background: var(--paper); border-radius: 18px; padding: clamp(18px, 3vw, 42px)` (≤620px `26px 22px`). Sits on a `--blush` or `#ecdad6` section.
- **Disclosure** `details/summary`: hairline `--line` borders top/bottom, summary 19px/500 `--ink`, a 18px plus drawn with two gradients, rotating 45° when open.
- **Round controls** `.controls button`: 46×46, `1px solid var(--line)`, round, hover `--blush`; chevron = `down` icon rotated ±90°.
- **Pill / filter** (`.filter`, calendar `.pills button`): min-height 44px, padding `8px 18–20px`, `1px solid var(--line)`, radius 30px, 15px; pressed: `--wine` background, `--paper` text.
- **Direct contact row** (contact card, booking fallback): flex, gap 18px, padding `20px 0`, bottom hairline, `400 clamp(21px, 1.75vw, 27px)/1.25 var(--display)` `--wine`; 26px `--rose` icon; caption `small` 600 13px sans `--rose` ("Telefon", "E-mail").
- **Booking calendar** (`src/booking/calendar.module.css`): a `.card`; month title between round controls; weekday row 13px/600 `--rose`; 7-column day grid, gap 5px, cells `min(100%, 44px)` round; free day `#ecdad6` bg, `--wine` text, weight 600; pressed/hover free day `--wine` bg, `--paper` text; other days disabled at opacity .4; loading days `--blush` blanks. Below: hairline then "Wolne godziny · …" label and hour pills; chosen term row with hairline, `strong` in display 21–25px and a `.button` "Zarezerwuj"; footnote `small` with the terms link.
- **Form field** (contact form): label 600 `--ink`; input `border: 1px solid #8f746d; border-radius: 12px; padding: 14px; background: var(--paper)`; invalid `border-color: var(--wine); box-shadow: inset 0 0 0 1px var(--wine)`; error text 500 `--wine`.
- **Icons** (`src/components/icon.tsx`): 24×24 line drawings, `stroke: currentColor; stroke-width: 1.55; round caps/joins; 1.25em`. Names: `arrow`, `back`, `calendar`, `down`, `download`, `instagram`, `mail`, `pin`, `tel`.
- **Title band** (`title-band.module.css`): `--wine` block, centred, `padding: 119px 6% 91px`, paper text, "← Strona główna" link 15px, wave at the bottom.
- **End block**: centred text on `--blush`, `padding: 60px 6%`, then a `.button` "Umów wizytę".

## Images (recorded in grounding.json, not copied)

- `public/img/symbol.svg` — the brand symbol beside "Natalia Pisarek" (44px; 38px ≤1220px; 32px ≤620px).
- `public/img/logo.svg` — the round logo above the questionnaires heading (52px).
- `public/img/linie.svg` — the line drawing behind the intro quote.
- `assets/photos/gory.webp` (wide) / `gory-pion.webp` (tall, ≤900px) — the hero photo; `natalia-pisarek.png` — portrait in O mnie (4:5); `latarnia.webp` — lighthouse in Jak pomagam (4:5).
- `assets/content/okladki/*.png` — article covers (8:5 on cards, 12:5 on the article page).

## Responsive

Breakpoints (max-width, from globals.css and the modules):

| Name | Width | What changes |
|---|---|---|
| wide | > 1220px | full layout |
| desktop-narrow | ≤ 1220px | `.wrap` 88%; header gaps and brand shrink |
| tablet | ≤ 960px | `.split` becomes one column, `.wrap` max 660px; the header menu becomes a dropdown panel behind a two-bar menu button (`.toggle`, 44×44); article grid 2 columns |
| — | ≤ 900px | hero uses the tall photo; h1 `10vw` |
| — | ≤ 820px | questionnaire grid one column |
| phone | ≤ 620px | body 16px; h1/h2 phone sizes; sections 64px; header bar 78px, outline button 14px without its icon; stats stack; article grid one column; footer brand full width |
| small phone | ≤ 480px / ≤ 360px | calendar card and fallback card padding `22px 14px`; brand 21px |

Under 960px the header keeps brand, "Kontakt" outline button and the menu button; the menu
opens as a `--paper` panel (radius 20px, shadow `0 18px 45px #25162133`) below the bar, links
17px stacked with hairlines between them. Without JavaScript the links wrap in rows under the brand.

## Shell notes

The shell is real, from `src/app/layout.tsx`, `src/components/site-header.tsx` and
`src/components/site-footer.tsx`. Two variants: **full** (home page: menu links and
"Wróć na górę" in the footer) and **short** (other pages: brand + "Kontakt" only; footer ends on
"Kontakt"). The privacy policy and terms pages have no header and no footer.
The footer shows "Regulamin" only while the terms page is switched on, and a business-details line
only when Dane firmy are filled in (the seed has none).
