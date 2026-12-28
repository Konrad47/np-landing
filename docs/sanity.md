# Sanity: the editable texts

This guide is for you, the developer. It sets up the Sanity project that holds the texts Natalia edits, and connects it to the Deploy workflow. Do each step by hand, in order. Nothing here is done by an agent: the accounts, the token and the project are yours to create.

Natalia's own guide is [docs/edycja-tresci.md](edycja-tresci.md).

## How it fits together

- Natalia edits the texts in the Studio (the editor, in the `studio/` folder) and clicks Opublikuj in each section or article she changed. That saves the change but starts nothing.
- When she is done, she opens **Opublikuj zmiany na stronie**, the first item in the Studio's list, and presses its button. The press publishes one small document, `publikacjaStrony`, and that publish is the only one the webhook passes on. So her changes go out together, in one Deploy.
- Sanity calls a webhook. The webhook starts the Deploy workflow on `main` through GitHub's `workflow_dispatch`, with the input `source: sanity`.
- Deploy reads the live dataset, checks the content, builds the pages and deploys them. The change is on the site in about 5–6 minutes.
- Checks, pull requests and local work do not read Sanity. They use the committed copy of today's content, `assets/content/seed.ndjson`.

The only secret is the GitHub token in the webhook's header. It is never written into a file.

## 1. Create the Sanity account and the project

1. Create a Sanity account, or sign in to one. Use the free plan.
2. Create a project. Give the project any name, for example the practice's name.
3. Use the public dataset named `production`. The free plan allows public datasets only.
4. Note the project ID shown in the project's settings. It is public, but do not commit it to the repository before the steps below say so.

## 2. Import today's content into the dataset

Run these from the `studio/` folder, in a terminal:

1. `npm ci`
2. `npx sanity login`
3. Set `SANITY_STUDIO_PROJECT_ID` to the project ID from step 1. Either set it in the terminal, or put it in `studio/.env`. That file is git-ignored; never commit it.
4. `npm run import-seed`

The import copies today's texts, PDFs and the example articles into the `production` dataset. It uses your `sanity login`, so no write token is needed.

Run it at the first setup, and again before the articles change is merged. Set the new webhook filter in step 7 before the merge too. Until the dataset holds the new types, Deploy from `main` fails once the change is merged. Importing early is harmless, because the current `main` ignores the new types.

Run it again before the booking calendar change is merged, from the branch with that change. It adds the documents Kalendarz rezerwacji and Regulamin, both switched off. Until they are in the dataset, Deploy from `main` fails once the change is merged. After the merge, deploy the Studio again (step 3).

The import skips every document that is already in the dataset, so it never overwrites what Natalia has published. It adds only documents that are missing. That has one consequence to check first: an example article that Natalia deleted comes back, already published, when you run the import again. If she has deleted one, delete it again in the Studio and press **Opublikuj zmiany na stronie**.

**Show and hide switches.** After the change that adds them is merged, run the switch script once. In `studio/`, with `SANITY_STUDIO_PROJECT_ID` set as for `import-seed` (step 2, item 3 above) and after `npx sanity login`:

```sh
npm run set-switches
```

It fills only the switches a document does not hold yet, in the published version and in a draft: sections and pages on, the contact form off. It never changes a switch that is already set, and it prints what it added. Then deploy the Studio again (step 3).

## 3. Deploy the Studio

1. In `studio/`, run `npm run build`.
2. Run `npm run deploy`. Choose the hostname when asked, for example `natalia-pisarek.sanity.studio`. The Studio then opens at that address.

Run `npm run build` again before each `npm run deploy`, because the deploy command uses the built files.

## 4. Invite Natalia, as an Administrator

1. In the Sanity project, invite Natalia by her email address.
2. On the free plan she must have the Administrator role. The Viewer role cannot edit, and the Editor role is part of a paid plan.
3. Note what the Administrator role means for the token: an Administrator can see the webhook, and the token in its header, and can change or delete the webhook. Step 6 explains what she can and cannot do with it. This is an accepted limit of the free plan.

## 5. Set the two repository variables

In GitHub, open the repository's Settings, then Secrets and variables, then Actions, then the Variables tab. Add two repository variables:

- `SANITY_PROJECT_ID`: the project ID from step 1.
- `SANITY_DATASET`: `production`.

Both are public. They are set only for the Deploy workflow, and the checks never see them. Without them, Deploy builds from the seed.

## 6. Create the token, which can only start workflows

1. In GitHub, create a fine-grained personal access token.
2. Repository access: only `Konrad47/np-landing`.
3. Permissions: one permission only, Actions, set to "Read and write". Leave every other permission at "No access", including Contents.
4. Expiration: the longest the form allows. Set a calendar reminder a few weeks before it expires.
5. GitHub shows the token once. Keep it on screen until step 7 has saved it in the webhook.

With this token, the webhook can start, cancel or re-run workflows on this repository. It cannot write code, and it cannot read or change the repository's contents.

Natalia, as an Administrator, can still see the token in the webhook's header. With it she could start a Deploy, which the publish button does anyway. She could also delete or break the webhook, which would stop her publishes reaching the site. Tell her to ask you before she changes the webhook.

Never put the token in a file, in the repository, in a `.env` file or in a chat. It lives only in the webhook's header.

## 7. Create the webhook

In the Sanity project, open API, then Webhooks, and create a webhook with these settings:

- **URL**: `https://api.github.com/repos/Konrad47/np-landing/actions/workflows/deploy.yml/dispatches`
- **Dataset**: `production`
- **Trigger on**: Create, Update and Delete
- **Filter**:

  ```
  _type in ["publikacjaStrony"]
  ```

  The filter names only the document behind the **Opublikuj zmiany na stronie** button. A publish of a section or an article, an asset upload or a system document therefore starts no Deploy; one press of the button starts one. The document exists from the first press.
- **Projection**:

  ```
  {"ref": "main", "inputs": {"source": "sanity"}}
  ```

- **HTTP method**: POST
- **Drafts**: off
- **Headers**:
  - `Authorization`: `Bearer <the token from step 6>`
  - `Accept`: `application/vnd.github+json`
  - `X-GitHub-Api-Version`: `2022-11-28`
  - `User-Agent`: any name for this webhook, for example `sanity-deploy`. GitHub refuses calls that have no User-Agent.

## 8. Test the chain

1. Publish a small, harmless edit in the Studio, for example a space added to a text. In GitHub's Actions tab, no Deploy run may start: a publish alone starts nothing.
2. Open **Opublikuj zmiany na stronie** in the Studio. The edit is listed under "Opublikowane od tego czasu" (after the first press; before it, the page says the button has not been used yet). Press the button.
3. In the Sanity webhook's attempts log, check the response. A `204` means GitHub accepted the call. A `403` means the User-Agent header is missing. A `401` or `404` means the token or the URL is wrong.
4. In GitHub, open the Actions tab. One Deploy run must have started, with the input `source: sanity`. Its job summary says `Treści: live production`.
5. When the run is green, open the site and check that the edit is there. Then undo the edit, publish it and press the button again.

A press that starts no Deploy means the filter in step 7 does not name `publikacjaStrony`. A section publish that does start one means the filter still lists the old types.

The first live Deploy after the import must give the same text as the seed build. Check that on the site.

## 9. Actions minutes

Each press of **Opublikuj zmiany na stronie** starts a full Deploy. It runs the same checks as the Checks workflow, including three browser builds and the browser tests, and then builds and deploys. Measure the minutes of your first runs: each job's page in Actions shows them.

If the repository is private, GitHub's free plan includes a monthly number of Actions minutes. Look up the current figure on the billing page. Every press uses part of that allowance.

A flaky browser test stops the Deploy, and Natalia's changes do not reach the site. The remedy is to open the failed run and choose "Re-run failed jobs". The re-run keeps the `source: sanity` input.

## 10. Renewing and revoking the token, and the fallback

**Renewal.** GitHub emails the repository owner before a token expires. When that happens, create a new token with the same settings as in step 6, replace the `Authorization` header in the webhook, and revoke the old token in GitHub under Settings, Developer settings, Personal access tokens. If you miss the expiry, the webhook's attempts log shows `401`, and Natalia's publishes stop reaching the site until the token is replaced. Tell her when that happens.

**Revoking.** To cut off the webhook at once, revoke the token in GitHub. The webhook then fails with `401` until a new token is saved.

**Fallback.** If the webhook's projection is refused, or GitHub does not accept the body in step 8, the fallback is a small relay on Cloudflare's free plan that takes the webhook's call and sends the GitHub request. It is not built yet. It is a separate change, so ask for it when you need it.

**Adding a questionnaire.** A new questionnaire needs its PDF file uploaded in its document. The Studio does not let Natalia publish a questionnaire without its PDF. The file is also what the site serves, so a missing file means a missing download.
