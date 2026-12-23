## React

Conventions for React components in this project.

### Reset or focus fields after a shown message in useLayoutEffect

A change that belongs with a newly shown message, such as emptying fields or moving focus, runs in `useLayoutEffect`, not `useEffect`.
Why: a passive effect can run after the message has been painted, so input the visitor types in between is erased.
Scope: any component that swaps in a confirmation or error and then resets or focuses fields, such as forms, dialogs, or a future booking or CMS form.

```tsx
useLayoutEffect(() => {
  if (status !== "sent") return;
  formRef.current?.reset();
  messageRef.current?.focus();
}, [status]);
```
