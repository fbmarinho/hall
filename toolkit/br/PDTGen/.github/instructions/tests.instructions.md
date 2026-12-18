---
applyTo: "**/{test,tests,__tests__}/**,**/*.test.{js,mjs,cjs,jsx,ts,tsx},**/*.spec.{js,mjs,cjs,jsx,ts,tsx}"
---

# Test instructions

- Test observable behavior and regressions, not implementation details or constants.
- Cover keyboard and accessible-name behavior for interactive UI changes.
- Add cases for loading, empty, error, and invalid-input states when they affect the change.
- Use the project test runner and existing fixtures, factories, and helpers.
- Keep tests deterministic and isolate network, time, and browser-specific behavior.
