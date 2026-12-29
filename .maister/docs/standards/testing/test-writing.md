## Test Writing

Conventions for writing tests in this project.

### Read an e2e spec's expected values from the build's own inputs

A Playwright spec whose config's web server rebuilds the content never reads `content.generated.json`: it reads the content source and seed that build uses.
Where the build swaps in a stand-in (an aliased fake), the spec puts the stand-in's own value, imported from the stand-in, in place of any production-only value before comparing fixture text.
Why: Playwright loads spec files before it starts the server, so values read at load time come from the previous build; and a production value checked against a stand-in build fails only there while unit tests stay green.
Scope: every test config whose server runs the build (contact form, booking and any future test build), and every e2e suite on a build with aliased fakes (e-mail sender, rate limit, booking slot source) compared against a texts fixture.
