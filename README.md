# Natalia Pisarek – website

The website of a psychologist's practice in Lublin: three pages and a 404 page, built with Next.js and run on Cloudflare Workers. The step-by-step guide for putting it live is in [docs/hand-over.md](docs/hand-over.md).

## Requirements

- Node 24. The version is in `.nvmrc`, and `package.json` allows Node 24 only.
- npm, with the packages installed by `npm ci`.
- For the browser tests: `npx playwright install --with-deps chromium webkit`, once per computer.

## Commands

Run these from the project folder.

| Command | What it does |
|---|---|
| `npm run dev` | Local site |
| `npm run lint`, `npm run typecheck`, `npm test` | Static checks and unit tests |
| `npm run build:worker`, `npm run preview` | Cloudflare build, and that build served locally |
| `npm run test:e2e` | Browser tests against the preview |
| `npm run test:e2e:form` | Test build with the form on, a check that the marker is in it, then its browser tests |
| `npm run test:e2e:booking` | Test build with the booking calendar on, then its browser tests |
| `npm run verify -- <address>` | Check of a live address |
| `npm run --silent form-state` | Says whether the built site has the contact form on, and what is missing (run after a build) |
| `npm run set-switches` (in `studio/`) | Fills the missing show and hide switches in Sanity, once ([docs/sanity.md](docs/sanity.md)) |

`next dev` has no Cloudflare context, so sending the contact form fails there. Use `npm run preview` or `npm run test:e2e:form` to try the form.

The resized photos in `public/img/foto/`, the sharing image `public/udostepnianie.jpg` and the list `src/lib/photos.generated.json` are made from the originals in `assets/photos/` by `scripts/images.mjs`. The generated files are git-ignored. The script runs by itself before `dev`, `build`, `typecheck` and `test`.

## Where the texts live

- **Editable texts**: in Sanity. Natalia edits them in the Studio, the editor in `studio/`. Her guide is [docs/edycja-tresci.md](docs/edycja-tresci.md); the developer's setup guide is [docs/sanity.md](docs/sanity.md). The model of every editable field, with its rules, is `src/content/model.ts`.
- **Articles**: in Sanity too. The list of articles (`artykul`) and the list of topics (`tematArtykulu`) are collections in `src/content/model.ts`, apart from the fixed documents. The section's own texts (heading, intro, closing line, teaser heading, search title and description) are the fixed document **Artykuły – strona** (`artykulyStrona`). The Studio's guide to articles is in [docs/edycja-tresci.md](docs/edycja-tresci.md).
- **Booking and terms**: the calendar switch, the Cal.com link and the privacy addition are the fixed document **Kalendarz rezerwacji** (`kalendarzRezerwacji`). The link is either the profile, `https://cal.com/nazwa-uzytkownika` (every public consultation then appears as a choice above the calendar), or one consultation, `https://cal.com/nazwa-uzytkownika/nazwa-konsultacji`. The terms switch and text are **Regulamin** (`regulamin`). The business details are the **Dane firmy** field (`daneFirmy`) of Dane kontaktowe. The seed has both switches off and no business details. Switching on is step 7 of [docs/hand-over.md](docs/hand-over.md). The tests use a saved copy of the consultation types, `tests/fixtures/booking-types.json` (a fictitious user, `test-gabinet`), and never call Cal.com.
- **The seed**: `assets/content/seed.ndjson` holds today's texts, one Sanity document per line, including the four example articles and their topics. `assets/content/materialy/` holds the PDFs and `assets/content/okladki/` the placeholder covers of the example articles. The tests, the Checks workflow and any build without the Sanity settings use the seed. It changes only by a deliberate commit.
- **Build step**: `npm run content` reads the live dataset, or the seed when the Sanity settings are empty, checks it against the model and writes `src/content/content.generated.json`, `public/materialy/` and the article covers in `public/img/artykuly/`. These generated paths are git-ignored. The step runs by itself before `dev`, `build`, `typecheck` and `test`.
- **What stays in code**: the navigation and footer in `src/content/navigation.ts`, every button and link label, the aria labels, the back links, the contact labels, the 5 stars, and the contact-form messages in `src/contact-form/`.
- **Privacy policy**: its two versions are texts in Sanity. The version with the form is shown only when the form is on; `src/contact-form/switch.ts` decides that.
- **Expected texts for the tests**: `tests/fixtures/`. `old-texts.json` holds the texts of the old site and is a fixed reference; `new-texts.json` holds the expected texts of the new pages and the changes made to the old ones.

## Updating `tests/fixtures/` after a wording change

The unit tests compare the rendered pages with the texts in `tests/fixtures/`. After a deliberate change of wording:

1. Change the same text in `tests/fixtures/new-texts.json`. Copy the new text exactly, including punctuation and non-breaking spaces, from the page or from the agreed wording. Do not retype it.
2. Do not change `tests/fixtures/old-texts.json`. It is the old site's text.
3. Run `npm test`. A failing test that names a text means that the page and the fixture disagree.

## Settings

The settings are read at build time and written into the build. The names are in `.env.example`, which says which ones are secret. Never put a secret in a `.env` file; the secret key for the form is given only as a GitHub secret or as a variable of the terminal.

The contact form is not switched by a setting. Its switch is **Formularz kontaktowy na stronie** in the Studio (Kontakt), and it is off while missing. The form shows only when that switch is on and `SITE_URL` and both Turnstile keys exist; otherwise the site keeps the contact card. It sends through Cloudflare Email Service. The other sections and pages have their own show and hide switches in the Studio. Switching the form on is step 6 of [docs/hand-over.md](docs/hand-over.md).

The booking calendar is not one of these settings. It follows the switch in the content (Kalendarz rezerwacji), and so does the Content-Security-Policy: `connect-src` allows `https://api.cal.com` only while the calendar is on. With the calendar on and a profile link, the content step of the build reads the public consultation types from `https://api.cal.com/v2/event-types` (no token). If Cal.com does not answer, the build stops and the live site stays as it was. Test builds read `tests/fixtures/booking-types.json` instead and never the network.
