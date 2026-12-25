# Hand-over guide

This guide is for someone who has not used Cloudflare before. It takes the site from this folder to a live address, one step at a time. The steps are meant to be done in order.

Read the first section before you start.

## What is not proven yet

The site is built and tested on this computer, but some things can only be proven on Cloudflare or by a real person. These are not proven yet:

- That the first deployment works end to end. Nothing has been deployed.
- The noindex header on PDF files at a `workers.dev` address. The check for it in `scripts/verify-live.mjs` runs only on Cloudflare, so the first deployment proves it.
- The processor time per request on Cloudflare. The first deployment shows the figure; nothing before it does.
- That a real message from the contact form arrives in the practice's mailbox. Until an email service is chosen (step 6), the form stays off. When it is switched on, a real test message proves delivery.
- The form on Cloudflare itself, with real Turnstile keys and a real email service. On this computer the form's browser tests passed in Chromium and WebKit with JavaScript on, against the local Cloudflare runtime, Turnstile's test keys and a stand-in sender. They cover a sent message, wrong fields, a failed sending, a lost connection, a page older than the published version and a blocked Turnstile script.
- That Natalia approves the texts ("Wording") and the right to quote the 15 reviews. The site must not go live with the texts unapproved.

## 1. Create a private GitHub repository and push to it

1. On GitHub, create a new repository. Set it to private.
2. In this folder, connect it and push the `main` branch:

   ```sh
   git remote add origin https://github.com/<your-account>/<repository>.git
   git push -u origin main
   ```

3. The Deploy workflow works only from the branch `main`. It stops with a message for any other branch.

## 2. Create the Cloudflare account and an API token, and add the two secrets in GitHub

1. Create a Cloudflare account, or sign in to one.
2. Create an API token for Workers. Keep the token on your screen until it is saved as a GitHub secret; it cannot be shown again.
3. Note the account ID shown in the Cloudflare dashboard.
4. In GitHub, open the repository's Settings, then Secrets and variables, then Actions. Add two repository secrets:
   - `CLOUDFLARE_API_TOKEN`: the API token from step 2.
   - `CLOUDFLARE_ACCOUNT_ID`: the account ID.

The Deploy workflow stops with a clear message if either secret is missing.

Do not write the token or the ID into any file in the repository, and do not put them in a `.env` file.

## 3. Start the first deployment, open the address, and look up processor time per request in Cloudflare

1. In GitHub, open the Actions tab, choose the workflow named Deploy, and press Run workflow. It is started by hand, or by the Studio's "Opublikuj zmiany na stronie" button once the steps in [docs/sanity.md](sanity.md) are done. Run it by hand with the input `source` set to `hand`, the default.
2. The workflow runs the same checks as on every push (the workflow named Checks), builds the normal version, looks for the test marker, deploys, and then runs the live check. The address of the site is written to the run's summary.
3. Open the address in a browser. Check that the home page and the other pages load.
4. In the Cloudflare dashboard, find the Worker for this site and look up its processor time per request. Write the figure down. This is the first time it can be measured.
5. This deployment is also the first real test of two things that cannot be tested on this computer: the noindex header on PDF files at a `workers.dev` address, and the processor time above. If the live check in the run fails on either, the run's log gives the cause; fix it and deploy again.

## 3a. Connect the editable texts to Sanity

Natalia edits most texts in Sanity, not in the project. Follow [docs/sanity.md](sanity.md) once, in order: the project, the import of today's texts, the Studio, the variables, the token and the webhook. Until its step 8 is done, Deploy builds from the committed seed, which holds today's text.

## 4. For Natalia: approve "Wording", and confirm the right to quote the 15 reviews

1. Send Natalia the texts from the "Wording" list, the same text as on the site. She reads them and approves them, or asks for changes. Natalia changes the texts that are editable in Sanity herself (see [docs/edycja-tresci.md](edycja-tresci.md)). The rest, which stay in the project, are changed in the project, and the checks are run again.
2. Ask Natalia to confirm in writing that she may quote the 15 reviews on the site. The reviews are in the Sanity document Opinie, which Natalia edits (see [docs/edycja-tresci.md](edycja-tresci.md)).
3. Do not go on to step 5 before both approvals are in.

## 5. When the domain exists: connect it, and set up the site for it

1. In Cloudflare, add the domain to the account, so that Cloudflare manages its DNS. Do not connect it to the Worker in the dashboard; step 4 does that in the project.
2. For the domain, switch off Web Analytics' automatic setup and Email Address Obfuscation. Both add scripts to the pages; the site has none of them on purpose, and the live check fails if they are present.
3. In GitHub, open Settings, then Secrets and variables, then Actions, then the Variables tab. Set the repository variable `SITE_URL` to the domain as a plain `https` address, with no path, query or login. Example: `https://example.com`.
4. In `wrangler.jsonc`, switch off `workers.dev` and add the domain as the Worker's address, so that the site is reachable only on the domain. Add these two lines after `"preview_urls": false,`, with the domain written without `https://`:

   ```jsonc
   "workers_dev": false,
   "routes": [{ "pattern": "example.com", "custom_domain": true }],
   ```

   Do not switch `workers.dev` off in the Cloudflare dashboard instead. Every deployment applies `wrangler.jsonc`, and without `"workers_dev": false` in it the next deployment switches `workers.dev` on again. The copy there would then be open to search engines next to the domain, because with `SITE_URL` set the pages are no longer marked noindex. Commit the change and push it to `main`.
5. Run the Deploy workflow again. This deployment connects the domain to the Worker and switches `workers.dev` off. If it stops with a permission error for the domain, give the API token from step 2 access to the domain as well, and run it again. Afterwards, open the old `workers.dev` address: it must no longer show the site.
6. The checks before a deployment (the Checks workflow) run without the domain and the form settings on purpose. They test the build with no domain and with the form off. Only the published version gets the domain and the form settings, from the repository variables and the secret. So the Deploy workflow's live check, run on the published address, is the check that matters for the domain.
7. Run the live check by hand from a computer with the project set up. Set `SITE_URL` to the same domain in the same terminal first; in Git Bash:

   ```sh
   SITE_URL=https://example.com npm run verify -- https://example.com
   ```

   With `SITE_URL` set, the check expects the pages to be indexable, with canonical links, a sitemap and a `Sitemap` line in `robots.txt`. Without it, the check expects every page to be hidden from search engines, so it would fail on the domain.
8. In Google Search Console, add the domain as a property and submit the sitemap, at `https://example.com/sitemap.xml`.

## 6. To switch the form on

The form is off in the first version. Switch it on only after the steps below are done in this order.

1. Choose an email service that will send the messages to the practice's mailbox.
2. Fill in `src/contact-form/email-sender.ts`. This is the only file where an email service is added. It must export one object with the service's name, which the privacy policy shows, and one `send` function. The function receives one email with `subject`, `replyTo` (the visitor's `name` and `address`) and `message`, and it must fail if the service does not confirm the email within 10 seconds.
3. In Cloudflare, create Turnstile keys for the domain. The site key is public: save it as the GitHub repository variable `TURNSTILE_SITE_KEY`. The secret key is saved as the GitHub secret `TURNSTILE_SECRET_KEY`. Never put the secret key in a `.env` file or in any file of the repository.
4. Add the limit on attempts before the form is switched on. The old site allowed 8 submissions per address in 10 minutes. The site cannot keep that count itself, because Cloudflare Workers do not share memory between requests. Use either Cloudflare's rate-limiting binding (periods of 10 or 60 seconds only) or a rate-limiting rule on the domain. Write the message a visitor sees when the limit is reached.
5. Check Turnstile's cookies against the privacy policy. The privacy policy says the site uses no advertising or analytics cookies. If Turnstile sets cookies, the policy must say so before the form is switched on.
6. In GitHub, set the repository variable `CONTACT_FORM` to `on`. The value is read at build time, so the site must be deployed again after the change.
7. Run the Deploy workflow. The build stops with a message that names what is missing if the sender, the site key or the secret key is absent, or if a Turnstile test key is used. The privacy policy then shows the service's name.
8. Send a real test message through the form from another address. Check that it arrives, then reply to it. The reply must reach the visitor's address. Only this test proves that messages are delivered.

To switch the form off again, set `CONTACT_FORM` to empty or to `off`, and run the Deploy workflow.

## 7. Open questions for the calendar

No booking calendar is built, and the site shows and promises no hours or availability. The "Terminy" section is a contact card that points to the contact section. The questions below must be answered before a booking calendar is planned:

- Who manages the hours?
- Who confirms a visit?
- How is a visit cancelled?
- How long is one session?
- Are visits online or in person?
- How long is the data about bookings kept?

Until these are answered, the privacy policy says only what it says now: correspondence is kept for as long as needed to handle the enquiry and arrange a visit, and, where needed to pursue or defend claims, until the limitation period ends. The policy does not yet give a period for booking data, because no booking exists.

## Build and check commands

| Command | What it does |
|---|---|
| `npm run dev` | Local site |
| `npm run lint`, `npm run typecheck`, `npm test` | Static checks and unit tests |
| `npm run build:worker`, `npm run preview` | Cloudflare build, and that build served locally |
| `npm run test:e2e` | Browser tests against the preview |
| `npm run test:e2e:form` | Test build with the form on, a check that the marker is in it, then its browser tests |
| `npm run verify -- <address>` | Check of a live address |

The workflow named Checks runs on every push and pull request. It runs everything in the table except `dev` and `verify`.
