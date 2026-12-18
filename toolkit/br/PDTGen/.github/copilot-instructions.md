# Copilot instructions

## General engineering rules

- Understand the existing architecture, conventions, package scripts, and test setup before changing code.
- Prefer small, complete changes that preserve existing behavior.
- Use the repository's package manager and existing tools. Do not introduce a framework or library when the project already provides a suitable solution.
- Keep TypeScript strict and avoid `any`, unsafe casts, and silent fallbacks.
- Match the existing formatting, naming, imports, and component patterns.
- Update or add focused tests for behavior that changes.
- Run the smallest relevant validation command before completion.
- Do not commit secrets, credentials, generated build artifacts, or environment-specific configuration.
- Preserve accessibility, responsive behavior, security, and performance.

## Token efficiency

- Read only the files and line ranges needed to make or verify the change.
- Search narrowly with exact names, symbols, paths, and file globs before broad scans.
- Batch independent inspections and avoid repeating searches or re-reading unchanged files.
- Use existing helpers, patterns, and test runners; do not expand scope with speculative refactors.
- Make coherent edits in a single pass and run only the smallest relevant validation.
- Keep commentary and final responses concise; report decisions and results, not the full investigation.
- Delegate work only when it genuinely requires substantial independent context.
- Stop once the requested outcome is implemented and verified; do not perform unnecessary audits or extra fixes.

## Web development

When working on web code, use the `modern-web-guidance` skill for implementation decisions.

- Use semantic HTML and accessible components.
- Keep JavaScript behavior progressive and avoid adding client-side complexity unnecessarily.
- Use framework conventions and server capabilities already established by the project.
- Render meaningful content and ensure keyboard access in both success and error states.
- Protect against XSS, unsafe URLs, open redirects, exposed secrets, and insecure data handling.
- Avoid layout shifts, unnecessary bundles, blocking scripts, and render-blocking resources.
- Verify responsive layouts and add tests for important user interactions.
