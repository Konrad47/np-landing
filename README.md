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
| `npm run verify -- <address>` | Check of a live address |

The resized photos in `public/img/foto/`, the sharing image `public/udostepnianie.jpg` and the list `src/lib/photos.generated.json` are made from the originals in `assets/photos/` by `scripts/images.mjs`. The generated files are git-ignored. The script runs by itself before `dev`, `build`, `typecheck` and `test`.

## Where the texts live

- **Phone, email and addresses**: `src/content/contact.ts` is the only place. The pages, the form's messages, the privacy policy and the structured data read it from there.
- **Reviews, scales, support, FAQ and navigation**: `src/content/`.
- **Text used once**: stays in the component that shows it, in `src/sections/` or `src/components/`.
- **Privacy policy**: `src/app/prywatnosc/page.tsx`. It has two versions, one for the form off and one for the form on. The form switch is in `src/contact-form/switch.ts`.
- **Form messages and limits**: `src/contact-form/`.
- **Expected texts for the tests**: `tests/fixtures/`. `old-texts.json` holds the texts of the old site and is a fixed reference; `new-texts.json` holds the expected texts of the new pages and the changes made to the old ones.

## Updating `tests/fixtures/` after a wording change

The unit tests compare the rendered pages with the texts in `tests/fixtures/`. After a deliberate change of wording:

1. Change the same text in `tests/fixtures/new-texts.json`. Copy the new text exactly, including punctuation and non-breaking spaces, from the page or from the agreed wording. Do not retype it.
2. Do not change `tests/fixtures/old-texts.json`. It is the old site's text.
3. Run `npm test`. A failing test that names a text means that the page and the fixture disagree.

## Settings

The settings are read at build time and written into the build. The names are in `.env.example`, which says which ones are secret. Never put a secret in a `.env` file; the secret key for the form is given only as a GitHub secret or as a variable of the terminal.
