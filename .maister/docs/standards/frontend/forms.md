## Forms

Conventions for forms in this project.

### Keep a script-sent form's submit button disabled until hydration

A form submitted by JavaScript (an `onSubmit` handler, or a Server Action called from a client component) keeps its submit button disabled until the page is hydrated.
Why: before hydration the browser submits the form natively, as a GET by default, and puts the typed fields in the address, from where they reach browser history and server logs.
Scope: any such form in a prerendered page.

```tsx
const [hydrated, setHydrated] = useState(false);
useEffect(() => setHydrated(true), []);

<button type="submit" disabled={!hydrated || pending}>Wyślij</button>
```
