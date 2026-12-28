# Hand-over guide

This guide is for someone who has not used Cloudflare before. It takes the site from this folder to a live address, one step at a time. The steps are meant to be done in order.

Read the first section before you start.

## What is not proven yet

The site is built and tested on this computer, but some things can only be proven on Cloudflare or by a real person. These are not proven yet:

- That the first deployment works end to end. Nothing has been deployed.
- The noindex header on PDF files at a `workers.dev` address. The check for it in `scripts/verify-live.mjs` runs only on Cloudflare, so the first deployment proves it.
- The processor time per request on Cloudflare. The first deployment shows the figure; nothing before it does.
- That a real message from the contact form arrives in the practice's mailbox. The form stays off until step 6, and only the test message there proves delivery through Cloudflare Email Service.
- That Turnstile accepts a `workers.dev` hostname. It does not matter here, because the form needs the domain anyway.
- That the Workers Free plan accepts the form's rate-limit binding (`ratelimits` in `wrangler.jsonc`). The first Deploy shows it; if it fails on that entry, see step 6, "If Cloudflare refuses the rate limit".
- That Cloudflare accepts the form's email binding (`send_email` in `wrangler.jsonc`) before the domain is onboarded to Email Service. The first Deploy shows it; if it fails on that entry, see step 6, "If Cloudflare refuses the email binding".
- The form on Cloudflare itself, with real Turnstile keys and Cloudflare Email Service. On this computer the form's browser tests passed in Chromium and WebKit with JavaScript on, against the local Cloudflare runtime, Turnstile's test keys and a stand-in sender. They cover a sent message, wrong fields, a failed sending, a lost connection, a page older than the published version and a blocked Turnstile script.
- That Natalia approves the texts ("Wording") and the right to quote the 15 reviews. The site must not go live with the texts unapproved.
- A1, for the booking calendar (step 7): that Cal.com's `/v2/slots` answers the visitor's browser without an API key, and that `/v2/event-types` answers the build without one. No test here calls the real Cal.com; the browser tests answer in its place, and the test builds read `tests/fixtures/booking-types.json` instead of `/v2/event-types`.
- A2: that a link to a chosen hour opens the Cal.com booking page on that hour, in Polish time. Cal.com does not document the link's parameters.
- A3: that the booking form of Cal.com's free plan can hold the two required consent checkboxes.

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
9. In the Cloudflare dashboard, onboard the domain to Email Service for sending. Email Service needs the domain on Cloudflare DNS, which step 1 gives. The contact form sends from `formularz@` and the domain (without `www.`).
10. In your Cloudflare account, add the e-mail address from Dane kontaktowe (the document in the Studio) as a verified destination address. Cloudflare sends a confirmation message to it; Natalia clicks the link. The form can send only to verified addresses. Do this again after every change of that address: until the new one is verified, visitors get "sending failed".

## 6. To switch the form on

The form is switched on in the Studio, with **Formularz kontaktowy na stronie** in the document Kontakt. It is off until someone switches it on, and the site then keeps the "Zadzwoń lub napisz" card. It needs step 5 done (the domain, Email Service and the verified address), and the Studio set up as in [docs/sanity.md](sanity.md), including its switch script. Do the steps below in this order.

### 1. Create the Turnstile keys and save them in GitHub

In Cloudflare, create Turnstile keys for the domain. The site key is public: save it as the GitHub repository variable `TURNSTILE_SITE_KEY`. The secret key is saved as the GitHub secret `TURNSTILE_SECRET_KEY`. Never put the secret key in a `.env` file or in any file of the repository. Test keys do not work: with the form on, the build stops.

### 2. Check the cookies against the privacy policy

The privacy policy says the site uses no advertising or analytics cookies. If Turnstile sets cookies, the policy must say so before the form is switched on.

### 3. For Natalia: switch the form on in the Studio

In Kontakt, she switches on **Formularz kontaktowy na stronie**, clicks **Opublikuj**, then presses **Opublikuj zmiany na stronie**. That starts Deploy. The privacy policy then shows the version with the form, which names Cloudflare Email Service.

### 4. Read the Deploy summary

The run's summary holds one line about the form:

- "Formularz kontaktowy: włączony." The form is on the site.
- "Formularz kontaktowy: wyłączony w Studio." The switch was not published.
- "Formularz kontaktowy: włączony w Studio, ale strona pokazuje kartę kontaktu – brakuje: …" The run also shows a warning and still succeeds. Add what it names (`SITE_URL`, `TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`) and deploy again.

The build cannot see whether Email Service is fully set up. Only the next step shows that.

### 5. Send a real test message

Send a message through the form, giving another e-mail address as the visitor's. Check that it arrives at the Dane kontaktowe address, then reply to it. The reply must reach the visitor's address. Only this test proves that messages are delivered.

If the form says the sending failed, open the Worker's logs in Cloudflare. A line `contact: sending-failed E_…` gives Cloudflare's error code; `E_RECIPIENT_NOT_ALLOWED` means the address is not verified (step 5.10).

The form allows 3 messages per 60 seconds from one visitor address. The next try shows "Za dużo prób" with the phone number.

### Switching the form off

Switch off **Formularz kontaktowy na stronie** in Kontakt, click **Opublikuj**, then press **Opublikuj zmiany na stronie**. The contact card is back after that Deploy.

### Delete the old CONTACT_FORM variable

The form used to be switched by the GitHub repository variable `CONTACT_FORM`. Nothing reads it now. If it exists, delete it in GitHub under Settings, Secrets and variables, Actions, the Variables tab.

### If Cloudflare refuses the rate limit

If Deploy fails on `ratelimits`, delete that entry from `wrangler.jsonc` in a pull request. The form keeps working without the per-address limit: Turnstile still checks every message, and messages go only to the practice. The Worker logs `contact: rate-limit-unavailable` for each message. Then add the domain's free rate-limiting rule in Cloudflare instead, on requests that send the form (POST).

### If Cloudflare refuses the email binding

If Deploy fails on `send_email`, delete that entry from `wrangler.jsonc` in a pull request. Deploy and the Studio's publishing then work again. Without the entry the form cannot send: if it is switched on, every message ends in "sending failed", and the Worker logs `contact: sending-failed`. Nothing is sent anywhere. Keep the form off until the entry is back. Once the domain is onboarded to Email Service (step 5.9), put the entry back in a pull request, before Natalia switches the form on.

## 7. To switch the booking calendar on

The calendar is built and switched off. While it is off, the "Terminy" section is the contact card, and the site calls nothing at Cal.com. When it is on, the section shows the free hours of each public consultation from Cal.com, and the visitor books and pays on Cal.com. Do the steps below in this order.

### 1. Set up Cal.com (the Free plan)

1. Create the account and connect Google Calendar to it, so that busy hours are not offered.
2. Create an event type for each consultation offered; every public one appears on the site in Cal.com's order, and a hidden one does not. For each one set its length (for the online consultation, the same as "Długość sesji" in Dane kontaktowe), breaks, minimum notice, booking window, Google Meet as the place, and Polish as the language.
3. Limit the booking form to name and e-mail.
4. Add two required checkboxes to the form:
   - acceptance of the terms, with the address of the `/regulamin` page;
   - the consent, under art. 38 of the consumer rights act, to start the service before the withdrawal period ends, and the acknowledgement that the right to withdraw is then lost.
5. Set reminders 24 hours and 1 hour before the meeting.
6. Leave the confirmation page as Cal.com's own. Do not set a redirect to the site.

### 2. Set up Stripe

1. Open a Stripe account for the sole proprietorship.
2. Enable BLIK and P24 (Przelewy24).
3. Connect the account in Cal.com's Stripe app. On each event type, set the price in PLN and the refund rules written in the terms.

### 3. The four checks before launch

Do not switch the calendar on until all four pass.

| Check | It passes when |
|---|---|
| Stripe accepts a psychologist | The account is accepted, and BLIK and P24 are shown as active |
| Payment methods in the checkout | A test booking, with Stripe in test mode, offers BLIK and P24 in Cal.com's checkout |
| The lawyer's review | The lawyer accepts that the data is hosted in the USA, and approves the drafts of the terms (Regulamin) and of the privacy addition (Kalendarz rezerwacji). Ask for two points of the addition by name: while the calendar is on, every view of the home page connects the visitor's browser to Cal.com (IP address and browser data, USA, art. 6(1)(f) RODO); and how long booking and payment data are kept |
| Consents in the booking form | The Cal.com form does not let a booking through without both checkboxes, and saves the answers with the booking |

If BLIK or P24 are not offered, the terms and the privacy addition, which name the payment methods, must not be published as drafted. If the form cannot hold the checkboxes, the calendar stays off.

### 4. The two technical checks

**A1: the browser may read the free hours, and the build may read the consultation types.** Run the commands in Git Bash, on the real event types. In them, `<user>` is the user name in the booking link (`https://cal.com/<user>` for the profile, or `https://cal.com/<user>/<event>` for one consultation), and `<site>` is the address of the site, for example `https://example.com`, with nothing after it. Change the two dates to a month that has free hours. Run the slot commands once for each consultation, with its slug from the answer below as `<event>`.

The request the build makes for the public consultation types, without any API key. The build makes it only while the calendar is on and the link is a profile link:

```sh
curl -i "https://api.cal.com/v2/event-types?username=<user>" \
  -H "cal-api-version: 2026-06-12"
```

It passes when the status is 200 and the body lists the consultations under `data`, each with its `slug`. The build reads the price, in grosze, from the same answer.

The request the calendar makes, without any API key:

```sh
curl -i "https://api.cal.com/v2/slots?username=<user>&eventTypeSlug=<event>&start=2027-01-01&end=2027-01-31&timeZone=Europe/Warsaw" \
  -H "cal-api-version: 2024-09-04" \
  -H "Origin: <site>"
```

It passes when the status is 200, the headers include `Access-Control-Allow-Origin` with `*` or the site's address, and the body has `"status":"success"` with free hours under `data`.

The question a browser asks first (the preflight):

```sh
curl -i -X OPTIONS "https://api.cal.com/v2/slots?username=<user>&eventTypeSlug=<event>&start=2027-01-01&end=2027-01-31&timeZone=Europe/Warsaw" \
  -H "Origin: <site>" \
  -H "Access-Control-Request-Method: GET" \
  -H "Access-Control-Request-Headers: cal-api-version"
```

It passes when the status is 200 or 204, `Access-Control-Allow-Origin` is there, and `Access-Control-Allow-Headers` allows `cal-api-version`.

**If either fails, stop and order the Worker endpoint.** It is a small address on the site itself that asks Cal.com in the browser's place. It is not built. It is a separate change, and without it visitors would see only the contact card instead of the calendar.

**A2: a chosen hour opens on Cal.com.** The calendar's "Zarezerwuj" link has this form:

```text
https://cal.com/<user>/<event>?month=2027-01&date=2027-01-07&slot=2027-01-07T09%3A00%3A00.000Z&cal.tz=Europe%2FWarsaw
```

Put in your user and event, and one free hour from the answer above, in all three places. `slot` is in UTC: one hour earlier than Polish time in winter, two in summer (the example is 10:00 in Poland). Open the link. It passes when Cal.com opens on that hour and shows it in Polish time. The booking-on test build (`npm run test:e2e:booking`) makes links of this form, but for an invented event, so it cannot prove this check. If only this check fails, the parameters are changed in one file, `src/booking/booking-link.ts`.

### 5. Import the new documents, before the change is merged

The change adds the documents Kalendarz rezerwacji and Regulamin. Until they are in the dataset, Deploy from `main` fails once the change is merged. From the branch with the change, run `npm run import-seed` ([docs/sanity.md](sanity.md), step 2). Then, after the merge, build and deploy the Studio again (`sanity deploy`, [docs/sanity.md](sanity.md), step 3), before anyone pastes the profile link. The Studio already deployed holds the old link rule and refuses a profile link.

### 6. For Natalia: switch on in the Studio

In this order. Publish each document before going on to the next, because the Studio checks a switch against what is already published.

1. Dane kontaktowe › Dane firmy: Nazwa firmy, Adres, NIP, and REGON if there is one.
2. Regulamin: the approved text, then switch on "Regulamin na stronie".
3. Kalendarz rezerwacji: the approved privacy addition, then paste "Link do rezerwacji" (the profile link, `https://cal.com/<user>`, is recommended; it needs the Studio deployed after the merge, see "5. Import the new documents" above).
4. Kalendarz rezerwacji: switch on "Kalendarz na stronie".
5. Rewrite the texts below, then press **Opublikuj zmiany na stronie** once.

Checklist of texts to rewrite in the same publish, because today they tell the visitor to ask for a term by phone or e-mail:

- [ ] Terminy › Opis
- [ ] Terminy › Wskazówka
- [ ] Pytania FAQ: the answer to "Jak umówić wizytę?"

To switch off, go in the reverse order: "Kalendarz na stronie" off, then "Regulamin na stronie" off if the terms should go too, and rewrite the same three texts back before pressing **Opublikuj zmiany na stronie**. The Studio does not let the terms be switched off while the calendar is on.

### 7. Cancellation and refund rules live in three places

The terms (Regulamin › Treść), the settings in Cal.com and the settings in Stripe each hold them. Change all three together. Nothing in the project compares them.

## Build and check commands

| Command | What it does |
|---|---|
| `npm run dev` | Local site |
| `npm run lint`, `npm run typecheck`, `npm test` | Static checks and unit tests |
| `npm run build:worker`, `npm run preview` | Cloudflare build, and that build served locally |
| `npm run test:e2e` | Browser tests against the preview |
| `npm run test:e2e:form` | Test build with the form on, a check that the marker is in it, then its browser tests |
| `npm run test:e2e:booking` | Test build with the booking calendar on, then its browser tests |
| `npm run verify -- <address>` | Check of a live address |
| `npm run --silent form-state` | Says whether the built site has the contact form on, and what is missing (run after a build; Deploy adds the line to its summary) |
| `npm run set-switches` (in `studio/`) | Fills the missing show and hide switches in Sanity, once ([docs/sanity.md](sanity.md)) |

The workflow named Checks runs on every push and pull request. It runs everything in the table except `dev`, `verify`, `form-state` and `set-switches`.
