## Error Handling

Conventions for handling errors in this project.

### Pass on an outside service's failure only as a fixed code

An outside service's failure is passed on only as a fixed code checked against a strict pattern, never as the service's own message.
Why: a provider's error text can carry a visitor's address or a token, which would then reach logs, callers or the page.
Scope: any server code that calls an outside service: Turnstile verification, Cal.com, Sanity and Workers bindings such as the e-mail sender.

```ts
const errorCode = /^E_[A-Z_]+$/;
if (typeof code === 'string' && errorCode.test(code)) return Object.assign(new Error(`Refused: ${code}.`), { code });
return new Error('The service did not confirm the request.');
```
