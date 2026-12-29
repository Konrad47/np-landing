<!-- Maintained by maister — edit the source documents, not this file. -->
# Documentation Index

A map of this project's documentation: one entry per file, saying what it is for and when to open it. Open the files themselves; an entry never holds their content.

## Standards: content

### Sanity Content Model (`standards/content/sanity-model.md`)
How content refusals and settings-dependent switches are decided for the build, the Studio and the server. Read in full before: Studio validation rules, build schema refusals, build-time switches that need keys or a domain.

## Standards: frontend

### Forms (`standards/frontend/forms.md`)
How forms in prerendered pages are sent safely. Read in full before: forms submitted by JavaScript, Server Actions from client components, submit button state before hydration.

### React (`standards/frontend/react.md`)
How React components handle work tied to a newly shown message. Read in full before: confirmation or error messages, resetting fields, moving focus, choosing between layout and passive effects.

## Standards: global

### Error Handling (`standards/global/error-handling.md`)
How server code reports a failed call to an outside service. Read in full before: Turnstile verification, Cal.com, Sanity or Workers binding calls, logging provider errors, error codes passed to callers.

## Standards: testing

### Test Writing (`standards/testing/test-writing.md`)
Where e2e specs take their expected values from. Read in full before: Playwright specs on a build that rebuilds content, aliased fakes, comparing against a texts fixture.
