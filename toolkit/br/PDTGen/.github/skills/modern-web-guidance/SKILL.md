---
name: modern-web-guidance
description: Guidance for building, reviewing, and modernizing web applications with accessibility, performance, security, framework, and browser best practices
---

# Modern web guidance

Use this skill for implementation and review of web applications. Adapt recommendations to the project's framework and existing browser support rather than applying every technique indiscriminately.

## Decision priorities

1. Correctness and existing product behavior
2. Accessibility and inclusive keyboard/screen-reader support
3. Security and safe handling of data
4. User-perceived speed and layout stability
5. Maintainability and bundle size
6. Browser support and progressive enhancement

## HTML and component structure

- Use semantic elements before ARIA.
- Give forms associated labels, clear instructions, and actionable errors.
- Use native controls for buttons, inputs, dialogs, disclosures, lists, and navigation.
- Preserve heading hierarchy and page landmarks.
- Keep accessible names stable and concise.
- Associate validation errors with fields and expose them without losing keyboard focus.
- Use `aria-*` only to express behavior that HTML cannot express, and avoid redundant ARIA.

## CSS and responsive layout

- Reuse design tokens and existing component styles.
- Prefer logical properties and intrinsic layout when appropriate.
- Build mobile-first, then add larger breakpoints only for a clear layout need.
- Use `min()`, `clamp()`, `minmax()`, container queries, and grid/flex layout when they improve resilience.
- Keep readable line lengths and support zoom, text enlargement, and 200% reflow.
- Reserve dimensions for images and embedded media.
- Honor `prefers-reduced-motion`; provide transitions that communicate state rather than decorate by default.

## JavaScript and framework behavior

- Prefer server rendering or static output for content that does not need browser-only interaction.
- Use client JavaScript only for interaction or state that cannot be handled by HTML and the server.
- Start with framework defaults and avoid custom state systems, effects, or global stores when local state suffices.
- Keep effects scoped, clean up subscriptions and timers, and avoid state updates after unmount.
- Use framework-supported loading, error, form, and cache behavior.
- Validate external and untrusted data at boundaries; do not rely on client validation as the sole guard.

## Rendering and performance

- Remove unused dependencies and avoid importing large modules for small features.
- Split only meaningful interaction boundaries; do not fragment a UI into excessive chunks.
- Preload or prioritize only genuinely critical assets.
- Use responsive, correctly sized images and modern formats where supported.
- Use caching and static generation when content is stable.
- Load nonessential third-party content after user intent or idle time.
- Prevent layout shifts and long tasks.
- Optimize for Core Web Vitals and real devices, not only synthetic fast-desktop runs.

## Accessibility testing

Check:
- All actions work with keyboard alone.
- Focus is visible and never trapped accidentally.
- Dialog and popover focus is moved, contained when appropriate, and restored.
- Status, validation, and async results are announced in usable form.
- Controls have accessible names and visible text or labels.
- Information is not conveyed only by color.
- Zoom and reflow remain usable.

Use automated accessibility checks only as a baseline. Complete interaction and screen-reader review manually.

## Security

- Render untrusted content as text or through framework-safe escaping.
- Avoid `dangerouslySetInnerHTML`, raw HTML injection, `eval`, and dynamic executable URLs.
- Never place secrets in browser code or logs.
- Validate and authorize server operations; do not trust hidden fields or client checks.
- Use allowlists for redirects and externally controlled resources.
- Apply CSP, secure cookie attributes, HTTPS, CORS restrictions, and security headers according to deployment architecture.

## Review checklist

Before implementation is complete:
- Semantic structure and accessible names are correct.
- Keyboard and focus behavior have been exercised.
- Loading, empty, error, and offline or stale-data states are intentional.
- No preventable layout shift or third-party payload is introduced.
- Untrusted input is escaped and server authorization remains in place.
- Existing tests pass and focused tests cover changed behavior.
- Package scripts and the production build complete successfully.
