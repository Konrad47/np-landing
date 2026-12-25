# Design tokens — W drodze do siebie (Natalia Pisarek)

Harvested from the project's sources: `src/app/globals.css` (custom properties, base elements and the
shared classes, all in `@layer base`), `src/components/icon.module.css`, `src/app/layout.tsx` (fonts,
theme colour) and the CSS Modules of the shell and the sections. Plain CSS Modules, no Tailwind and
no component library. There is one theme only: no dark theme exists in the code.

Every module rule wins over `@layer base`, whatever the load order.

## Colours

### Custom properties (`:root`, globals.css)

| Token | Value | Use |
|---|---|---|
| `--paper` | `#fffbf5` | page background; text on dark blocks; button text |
| `--blush` | `#f7eee8` | light rose section background (O mnie, Kontakt, end blocks, scale cards) |
| `--rose` | `#875b5c` | accent: eyebrows, `<em>` in h2, stars, dates, small labels, list markers |
| `--wine` | `#654145` | headings (h2), primary button, footer and title band background, links in text |
| `--ink` | `#513c3b` | summary (fold) titles, form labels |
| `--text` | `#614f4b` | body text |
| `--line` | `#d9c7bf` | hairlines: fold borders, stat dividers, filter pill borders, topic tag borders |

### Literal colours used by sections (no token name in code)

| Value | Where |
|---|---|
| `#ecdad6` | background of the ADHD and Terminy sections (`--fill: #ecdad6`) |
| `#6f5053` | hero background behind the photo |
| `#553b3b` | text on the paper-coloured hero / 404 button (`.primary`) |
| `#f0dfd6` | hover of the paper-coloured button; article page date on the wine band |
| `#bf9490` | the large opening quote mark in Intro |
| `#804851` | signature colour (plain fallback of its gradient) |
| `#8f746d` | input and textarea border in the contact form |
| `#7a6661` | textarea placeholder |
| `#e8cccc` / `#442d30` | `::selection` background / text |
| `#FBDCD4` | brand name colour on dark (plain fallback of its gradient) |
| `#fff9` | outline button border, scroll button border, topic tags border on the wine band |
| `#875b5c55` | ADHD price top border |
| `#67474b` | browser `theme-color` (viewport, layout.tsx) |
| `rgb(78 47 51 / 85%)` | scrolled header background without backdrop-filter |
| `rgb(75 42 46 / 76%)` + `blur(16px)` | scrolled header background with backdrop-filter |

### Gradients

- Brand name (header and footer, on dark): `linear-gradient(135deg, #F6C8C5 0%, #FFEAE3 27%, #FFFBF5 42%, #FBDCD4 66%, #F5C3C2 100%)` clipped to text.
- Signature in Intro (on paper): `linear-gradient(135deg, #654145 0%, #975D66 27%, #A66B73 42%, #804851 66%, #623B44 100%)` clipped to text.
- Hero photo overlay: `linear-gradient(180deg, #33202488, #5b37382b 33%, #47272838 53%, #2c182244 90%), radial-gradient(ellipse at 50% 49%, #361e2b4d, transparent 56%)`; under 900 px `linear-gradient(#2c192475, #351e2214 25%, #24132261 53%, #2c182244)`.
- The hero photo itself has `filter: saturate(.62)`.

## Typography

Fonts are self-hosted with `next/font/local` (files in `src/app/fonts/`), each split into a Latin and a
Latin-Extended part (Polish letters):

| Token | Resolves to | Use |
|---|---|---|
| `--display` | `Newsreader` (variable, weight 200–800, normal and italic), fallback `Georgia, serif` | h1, h2, brand name, quotes, card titles, large numbers |
| `--sans` | `DM Sans` (variable, weight 100–1000), fallback `Arial, sans-serif` | everything else |

| Element | Value |
|---|---|
| `body` | `400 17px/1.7 var(--sans)`, colour `--text`; ≤620 px: 16px / 1.65 |
| `h1` | `--display`, weight 350, `clamp(75px, 8.6vw, 160px)`, line-height 1, letter-spacing -.05em, margin `32px 0 11px`, colour inherit; `h1 em` weight 340; ≤900 px: 10vw; ≤620 px: `clamp(60px, 17.2vw, 88px)`, line-height .96, `h1 em { display: block }` |
| `h2` | `--display`, weight 400, `clamp(48px, 4.65vw, 73px)`, line-height 1.04, letter-spacing -.042em, `text-wrap: balance`, margin `22px 0 24px`, colour `--wine`; `h2 em` colour `--rose`; ≤620 px: `clamp(40px, 11vw, 54px)` |
| Title band h1 (`title-band.module.css`) | `clamp(52px, 7vw, 108px)`, margin `23px 0 14px` |
| Article page h1 | `clamp(44px, 5.4vw, 84px)`, `max-width: 18ch` |
| Article body h2 | `clamp(32px, 3vw, 44px)`, margin `40px 0 14px` |
| Article lead | `400 clamp(23px, 2vw, 28px)/1.4 var(--display)`, colour `--wine`, letter-spacing -.015em |
| Article card title (h2 on the list, h3 in the teaser — look identical) | `400 clamp(25px, 2vw, 31px)/1.18 var(--display)`, letter-spacing -.025em, colour `--wine` |
| Scale card h3 | `400 clamp(31px, 2.65vw, 40px)/1.1 var(--display)`, letter-spacing -.03em, colour `--wine` |
| `.eyebrow` | 12px, uppercase, weight 600, letter-spacing .19em, colour `--rose`, a 42 × 1 px line before it (`opacity .7`), gap 16px; ≤620 px: 11px, gap 10px |
| `summary` (folds) | 19px, weight 500, line-height 1.4, colour `--ink`, padding-block 22px, a 18 px plus sign drawn with gradients, rotates 45° when open; hover `--rose`; ≤620 px: 17px, padding 18px |
| `small` | 14px / 1.5 |
| Intro quote | `--display` 400, `clamp(32px, 2.92vw, 49px)`/1.23, letter-spacing -.026em, colour `--wine`; ≤620 px: 28px |
| Review quote | same, italic, `clamp(26px, 2.45vw, 42px)`; ≤620 px: 25px |
| Stat figures | `italic 400 clamp(36px, 3.8vw, 60px)/1.15 var(--display)`, colour `--wine`, tabular numbers |
| Brand name | `400 29px/1 var(--display)`, letter-spacing -.035em (25px ≤1220, 23px ≤620, 21px ≤360) |

## Spacing and layout

| Name | Value |
|---|---|
| `.wrap` | `width: min(1120px, 85%); margin: auto`; ≤1220 px: 88%; ≤960 px: `max-width: 660px` |
| `.section` | `padding-block: clamp(76px, 9vw, 138px)`; ≤620 px: 64px |
| `.split` | grid `41% 50%`, `justify-content: space-between`; ≤960 px one column, gap 42px (32px ≤620) |
| Header bar | `width: min(89%, 1530px)`, height `clamp(88px, 7.8vw, 120px)`; 74px when scrolled (64px ≤620); 78px ≤620 |
| Title band | `padding: 119px 6% 91px` (100px / 69px ≤960), centred, background `--wine`, text `--paper` |
| End block | `text-align: center; padding: 60px 6%; background: --blush`; text max 600px; button 24px below |
| Scroll padding | `scroll-padding-top: 84px` (74px ≤620) |

## Radii and shadows

| Use | Value |
|---|---|
| `.button` | `border-radius: 40px` (pill) |
| `.card`, article cover, article card cover | `18px` |
| Filter pills, topic tags | `30px` |
| Form inputs | `12px` |
| Mobile menu panel | `20px`, `box-shadow: 0 18px 45px #25162133` |
| Scrolled header | `box-shadow: 0 3px 22px rgb(52 25 31 / 9%)` |
| `.controls button`, scroll button | 50% (circles, 46 px / 44 px) |
| Scale cards | square corners, background `--blush` |

## Focus, motion

- `:focus-visible { outline: 3px solid currentColor; outline-offset: 5px }`; white outline on the paper buttons over dark.
- Keyframes `appear`: `opacity 0, translateY(12px)` → none. Folds open with it (.35s), the hero copy (.95s), the mobile menu (.25s).
- `[data-reveal]` blocks rise in once (22 px, 760 ms, ease `[0.22, 1, 0.36, 1]`) when scrolled into view (`src/components/reveals.tsx`); never in the delivered HTML, never with reduced motion. Stills show them in their final state.
- Page change: `@view-transition { navigation: auto }`, 0.36 s fade. Links are plain `<a>`.
- Waves (`src/components/wave.tsx`): an SVG `viewBox="0 0 1440 60"`, static path `M0 22C250 67 513 50 747 30S1193-7 1440 25V60H0Z`, `preserveAspectRatio="none"`. Inside a dark block along its bottom (height `clamp(24px, 3.8vw, 72px)`, fill `--paper`); or on the edge of a coloured section (height `clamp(40px, 5.2vw, 95px)`, fill = the section's `--fill`), upper edge above it or lower edge below it, optionally mirrored. The path moves with scroll in the browser.

## Component recipes (by the class names the code uses)

- **Primary button** `.button`: `inline-flex`, gap 12px, background `--wine`, text `--paper`, 16px weight 500, `padding: 0 30px`, `min-height: 56px`, radius 40px, no underline; hover background `--rose` and `translateY(-2px)`. Usually ends with the `arrow` icon.
- **Paper button on dark** (`hero .primary`, 404 `.primary`): background `--paper`, text `#553b3b`, padding-inline 32px, min-height 58px (53px ≤620), weight 600; hover `#f0dfd6`. The hero one starts with the `calendar` icon: "Umów wizytę".
- **Outline header button** (`.outline`): transparent, `1px solid #fff9`, min-height 47px, 15px, padding-inline 25px; hover paper background with wine text. "Kontakt ↗".
- **Text link** `.text-link`: wine, weight 500, `border-bottom: 1px solid`, padding-bottom 3px, margin-top 26px, with an icon that moves 2 px up-right on hover.
- **Card** `.card`: background `--paper`, radius 18px, padding `clamp(18px, 3vw, 42px)` (26px 22px ≤620). Sits on a blush or `#ecdad6` section.
- **Fold** `details > summary`: hairline `--line` top/bottom borders, plus sign, opens with `appear`.
- **Eyebrow** `.eyebrow`: small uppercase rose label with a leading line, always above an h2.
- **Filter pills** (`scale-catalogue.module.css` `.filters`, `.filter`, shared by /dla-pacjenta and /artykuly): centred wrap, gap 8px; each `min-height: 44px; font-size: 15px; padding: 8px 18px; border: 1px solid --line; radius 30px`; hover border `--wine`; pressed (`aria-pressed=true`) wine background, paper text. Hidden until JavaScript runs. Count line `.total`: centred 14px `--rose`, "Widoczne skale — 10 z 10" / "Widoczne artykuły — 4 z 4", empty without JavaScript.
- **Article card** (`article-card.module.css`): column, gap 12px; cover `aspect-ratio: 8/5`, radius 18px; meta row (date 14px `--rose`; topic tags 12px uppercase weight 600 letter-spacing .08em, `--rose` on `1px solid --line`, radius 30px, padding `3px 10px`); title (see typography), whole card clickable; intro 16px; "Czytaj ↗" 15px weight 600 wine at the bottom. Grid: 3 columns gap 28px; 2 columns ≤960; 1 column gap 36px ≤620.
- **Scale card** (`scale-catalogue.module.css` `.card`): blush, padding `clamp(24px, 3vw, 44px)`; eyebrow with the short name (15px, letter-spacing .13em); h3; scope 14px weight 600 rose; description; authors `small` 13px rose; links row under a hairline: first link a wine pill (paper text, radius 24px), the others plain wine 15px weight 600 with `↗` or `↓` after.
- **Topic tags on the wine band** (article page): paper text on `1px solid #fff9`, same size as card tags; date `#f0dfd6` 14px.
- **Contact rows** (`contact.module.css` `.address a`): icon + text, wine, gap 14px. Card rows `.direct`: icon 26px rose, small label 13px weight 600 rose above a `--display` 21–27px value, hairline below.
- **Form** (`contact-form.module.css`): labels 600 `--ink`; inputs 16px, padding 14px, radius 12px, border `#8f746d`, background `--paper`; invalid: border and 1 px inset shadow `--wine`; errors and status 500 weight in `--wine`.
- **Carousel controls** `.controls`: two 46 px circles with `--line` border, the `down` icon rotated ±90°, hover blush.
- **Icons** (`src/components/icon.tsx`, `.icon`): 24 × 24 line drawings, `stroke: currentColor; stroke-width: 1.55; fill: none; round caps and joins; 1.25em`. Names: `arrow`, `back`, `calendar`, `down`, `download`, `instagram`, `mail`, `pin`, `tel`.
- **Logo** `public/img/symbol.svg` (a brain outline held by an open hand, rose gradient strokes), 44 px beside the brand name in the header and footer. `public/img/logo.svg` 52 px above the /dla-pacjenta section heading. `public/img/linie.svg` is the line drawing behind the Intro quote (masked, on both sides).

## Responsive

Breakpoints, by max-width unless stated:

| Width | What changes |
|---|---|
| 1221–1300 px | header nav gap 20px (seven links must not wrap) |
| ≤1220 px | `.wrap` 88%; header nav 15px gap 18px; topbar 92%; brand 25px, logo 38px |
| 961–1060 px | header nav 14px, gap 12px |
| ≤960 px | **header menu becomes a dropdown**: the links hide behind a two-bar menu button (44 px, "Menu główne"), which opens a paper panel (radius 20px, shadow, links 17px with hairlines between) under the bar; the outline "Kontakt" button stays. `.split` becomes one column; `.wrap` max 660px; article grid 2 columns; title band padding 100/69 px |
| ≤900 px | `h1` 10vw; hero shows the tall photo (`gory-pion`) |
| ≤820 px | scale grid one column |
| ≤620 px | **phone**: body 16px; h1 `clamp(60px, 17.2vw, 88px)` with the `em` part on its own line; h2 `clamp(40px, 11vw, 54px)`; sections 64px; header bar 78px, brand 23px, logo 32px, outline button 14px without its arrow; stats one column; article grid one column; article cover 90% wide |
| ≤480 px | contact card heading 21px |
| ≤360 px | brand 21px; outline button 13px, padding 10px |

Without JavaScript (`scripting: none`) the menu button goes and the header links wrap in rows under the
brand; filters stay hidden and every card shows; the review carousel lists all reviews.
