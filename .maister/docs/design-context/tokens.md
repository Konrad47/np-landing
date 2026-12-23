# Design tokens of the reference site

Harvested from the old site's `public/style.css`. Values are resolved.

## Colours

| Name | Value | Used for |
|---|---|---|
| `--paper` | `#fffbf5` | page background, cards, text on dark |
| `--blush` | `#f7eee8` | about, contact and questionnaire card background |
| `--rose` | `#875b5c` | eyebrow labels, emphasis, button hover |
| `--wine` | `#654145` | headings, primary button, footer |
| `--ink` | `#513c3b` | form labels, summary text |
| `--text` | `#614f4b` | body text |
| `--line` | `#d9c7bf` | hairlines and borders |
| (literal) | `#ecdad6` | ADHD and booking section background |
| (literal) | `#bea6a0` | input border |
| (literal) | `#6f5053` | hero fallback background |
| header, scrolled | `rgb(75 42 46 / 76%)` with 16px blur | fixed header |
| brand gradient | `#F6C8C5, #FFEAE3, #FFFBF5, #FBDCD4, #F5C3C2` | brand name on dark |

## Type

- `--display`: Newsreader Variable, Georgia, serif. Headings weight 400, tracking -.042em, line height 1.04.
- `--sans`: DM Sans Variable, Arial, sans-serif. Body 17px/1.7, 16px/1.65 under 620px.
- `h1` `clamp(75px, 8.6vw, 160px)`, `h2` `clamp(48px, 4.65vw, 73px)`, `h2 em` in `--rose`.
- `.eyebrow` 12px, uppercase, 600, tracking .19em, with a 42px line before it.

## Shape

- Cards (`.calendar`, `.selection`) radius 18px, padding `clamp(18px, 3vw, 42px)`, no shadow.
- Buttons radius 40px, min height 56px, padding 0 30px. Inputs radius 12px, padding 14px.
- Wave edges join coloured sections: an SVG path, height `clamp(40px, 5.2vw, 95px)`.

## Components

- `.button` filled wine, text paper; `.outline` transparent with a thin light border; `.text-link` underlined by a 1px border.
- `.split` two columns 41% / 50% (contact 46% / 48% under 1220px), one column under 960px.
- `address a` icon 1.25em plus text, no underline until hover.

## Responsive

The product is responsive. Breakpoints: 1220px (tighter header), 960px (one column, the navigation becomes a panel behind a two-line menu button), 900px (mobile hero), 620px (smaller type and spacing), 360px (narrowest header). At 390px the header is 78px high with brand, "Kontakt" button and menu button.
