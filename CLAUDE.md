# Notes for Claude Code

The website of a psychologist's practice (Natalia Pisarek, Lublin): Next.js 16.5 App Router, React 19 and strict TypeScript. It runs on Cloudflare Workers through `@opennextjs/cloudflare`. The commands, settings and where each text lives are in [README.md](README.md). Going live and the domain are in [docs/hand-over.md](docs/hand-over.md). Read both before changing those areas.

## How changes reach the site

- `main` is protected by a ruleset. Work on a branch (`feature/…`, `fix/…`, `chore/…`), push it and open a pull request with `gh pr create`. Never push to `main` and never merge: the owner reviews and merges.
- The **Checks** workflow (`.github/workflows/ci.yml`) runs on every pull request. Read its result with `gh pr checks` and fix failures before handing over.
- The **Deploy** workflow runs from `main` only: by hand, or by itself when Natalia presses "Opublikuj zmiany na stronie" in the Studio (the webhook calls `workflow_dispatch` with `source: sanity`). Do not start it unless asked.
- The repository is `Konrad47/np-landing`. `gh` is installed at `C:\Program Files\GitHub CLI\gh.exe`. A shell started before it was installed may not find it on `PATH`, so call it by that path.

## Rules of the project

- Every page is prerendered. The Workers free plan allows 10 ms of processor time per request, so do not add work at request time without a reason.
- Settings are read at build time (`SITE_URL`, the Turnstile keys), and so are the Studio's switches, the contact form's among them. Secrets go only into GitHub secrets, never into a file or `.env`.
- The editable texts live in Sanity, and the build reads them through `scripts/content.ts`. The committed copy of today's content is `assets/content/seed.ndjson`; tests and Checks use it, and it changes only by a deliberate commit. `SANITY_PROJECT_ID` and `SANITY_DATASET` are public variables, set only for Deploy.
- Prefer an existing, maintained library to hand-written behaviour.
- Links between pages are plain `<a>` elements, not `next/link`, because the page fade relies on `@view-transition`.
- After a deliberate wording change, update `tests/fixtures/new-texts.json` (README § *Updating `tests/fixtures/`*). Never change `old-texts.json`.
- The old static site in `C:\Programy\projekty\str\strony\strona` is a read-only reference.
- Never send personal or project details to outside services.

## Checks before a pull request

`npm run lint`, `npm run typecheck`, `npm test`. For layout or behaviour changes, also run `npm run build:worker` and then `npm run test:e2e`, which serves the worker build on port 8788. Playwright uses 2 workers locally and 1 worker with 1 retry in CI. More parallel workers make the motion and print tests fail under load.

## Windows quirks on this machine

- The machine runs Node 25 while the project and CI use Node 24. The `EBADENGINE` warnings are expected. Leave the installed Node version as it is.
- `next dev` writes an unwanted `AGENTS.md` into the project root on its first run. Delete it.
- Stop a dev or preview server by the process id of its top process: `taskkill /PID <pid> /T /F`. To find it, walk up from the process listening on the port. Never stop processes by name or by a command-line pattern: that also stops unrelated sessions.

## Maister

Workflow runs are kept in `.maister/tasks/`, which is ignored by git. Project standards are in `.maister/docs/` and lessons waiting for review are in `.maister/standard-candidates/`. Both are committed. Follow the standards in `.maister/docs/standards/` when they apply.

Before changing code, read @.maister/docs/INDEX.md and then the files it points to for the task. Never edit INDEX.md: it is maintained by maister, so change the source document instead.
