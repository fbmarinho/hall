---
applyTo: "**/*.{html,htm,css,scss,sass,less,js,mjs,cjs,jsx,ts,tsx,vue,svelte}"
---

# Web implementation instructions

- Reuse existing design tokens, components, utilities, and layout patterns.
- Prefer native HTML elements and browser APIs before custom abstractions.
- Use semantic landmarks, headings, labels, and status announcements.
- Provide visible keyboard focus, preserve focus, and support Escape and focus return where overlays are used.
- Do not convey meaning by color alone.
- Keep touch targets usable and layouts resilient between 320 px and large desktop widths.
- Prevent layout shift by reserving media dimensions and loading critical content deliberately.
- Avoid third-party scripts and large client bundles unless the benefit is clear.
- Sanitize rendered content and validate untrusted data at system boundaries.
- Separate loading, empty, success, and failure states where applicable.
