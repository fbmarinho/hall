---
applyTo: "**/*.{ts,tsx}"
---

# TypeScript instructions

- Keep types precise and derive types from source schemas or existing domain models.
- Use narrow interfaces or discriminated unions for state that has mutually exclusive variants.
- Prefer unknown over any for untrusted or external values.
- Avoid non-null assertions and unsafe casts unless a nearby runtime guard proves the invariant.
- Keep components and functions focused; extract reusable logic only when it removes meaningful duplication.
- Keep browser-only APIs behind the appropriate client boundary.
- Ensure generated code passes the project's type checker and tests.
