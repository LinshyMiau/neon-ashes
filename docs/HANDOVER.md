# Session handover

## 29 December 2026 — Step 1.1: Screenshot tool

### Changed

- Added `tools/screenshot.mjs`, a development-only Playwright capture command. It serves the repository with the existing test static server, blocks service workers, uses a 412×892 mobile viewport at device scale 2, sets Kira's tile position through `await import('/js/state.js')` inside the page, and saves a PNG.
- The command defaults to tile `7,33` and a PNG in the system temporary directory; an optional output path can be supplied.
- Updated `NOTES.md` with the tool's role and invocation. The tool is intentionally not part of the game's runtime entry point or offline cache.

### Validation

- `npm ci` completed successfully.
- Playwright Chromium and its system dependencies were installed in the test environment.
- `node --check tools/screenshot.mjs` passed.
- `node tools/screenshot.mjs 7 33 /tmp/neon-ashes-step-1-1.png` completed successfully with no page errors.

### Not checked

- The screenshot has not been manually compared side by side with `docs/reference.png` or reviewed on a physical phone.
- Real-device Brave touch behaviour is outside this development-tool step.

### Open questions

- None for step 1.1.

## 29 December 2026 — Step 1.2: Reference images

### Changed

- Compared root `visual_ref.png` with `docs/reference.png`. Both are 941×1672 RGB images and their decoded pixel data is identical; the PNG files differed only in encoding/metadata. Removed the redundant root copy and kept `docs/reference.png` as the canonical full-street reference.
- Confirmed the two house close-ups were already present in `docs/`: `visual_ref_lit.png` (lit house) and `visual_ref_unlit.jpg` (dark/unlit house). Inspected both and retained their existing descriptive filenames.

### Validation

- Pixel-by-pixel comparison of the two full-size references found no differing pixels.
- Visually inspected both house crops; one shows the lit house and the other the dark/unlit house.
- Under Node 22.24.0, `npm test` passed all 97 tests and `npm run validate:assets` passed (1 module entry point, 37 imported module files and 37 runtime assets checked against 41 offline precache entries).
- `node tools/screenshot.mjs 7 33 /tmp/neon-ashes-step-1-2-node22.png` succeeded with no page errors and saved a 412×892 screenshot at 2× scale. A reduced side-by-side view with `docs/reference.png` was inspected; no game/rendering files changed in this documentation-only step.

### Not checked

- No real-device or mobile Brave review was part of this reference-file cleanup.

### Open questions

- None for step 1.2.

## 29 December 2026 — Step 1.3: Honest visual notes

### Changed

- Corrected the current-status wording: PRs #32–#35 contain merged implementation slices, but the required real-phone visual review and owner approval are still pending.
- Replaced unsupported claims about two house-front neon signs, unfinished street lamps/lighting/rain and a shared saddle-roof hero house. The notes now describe the configured hero house, its dark copyOf twin, the separate magenta BAR sign, two vending machines, streetlamp fixtures, lighting, haze and rain as implemented.
- Clarified that the floodline-street-house uses drawTerraceHouse() from js/draw-house.js; its roof does not fade or cut away. drawSaddleRoof() is a separate standalone-facade helper. The configured copyOf twin takes the house-renderer path and does not receive the standalone facade sign/foundation treatment.
- Removed hard-coded test-suite totals and stale historical test counts from NOTES.md; the notes now direct readers to the exact CI result for the commit being reviewed.

### Validation

- Captured tile 7,33 with tools/screenshot.mjs at 412×892 (2×) and compared the browser capture side by side with docs/reference.png.
- Under Node 22.24.0, npm test passed.
- npm run validate:assets passed: 1 module entry point, 37 imported module files and 37 runtime assets checked against 41 offline precache entries.
- git diff --check passed.

### Not checked

- No real-phone or mobile Brave review in portrait/landscape was performed. Automated Chromium does not satisfy that review gate.

### Open questions

- The owner still needs to review and approve the street on a real phone before city expansion begins.

