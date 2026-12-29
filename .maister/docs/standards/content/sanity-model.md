## Sanity Content Model

Conventions for the Sanity content model and the build that reads it.

### Decide what the build refuses, and which switches are on, once in shared code

A rule by which the build refuses content lives in the shared content model (`src/content/`) and is called by both the build schema and the Studio validation rule, never written in one of them only.
A build-time switch that also needs settings (keys, a domain) is decided by one pure function that imports nothing, called by the build config, the request-time code and any summary script.
Why: separate checks can disagree. A Studio publish then passes while the Deploy it starts fails, and the editor never learns the change is not live; or the page shows a form the server then refuses.
Scope: every refusal in the content model (required texts, tokens, prices, ids that clash with page anchors) in `src/content/` and `studio/`, and every Studio switch that needs keys or a domain, such as the contact form's and the booking calendar's.
