# Session handover

## Current state — 2 January 2027

- Steps 1–3 of the modular building-generator plan are merged (PRs #88, #89 and #91).
- Step 4 is in progress on build/building-parts-themes-step4, based on merge 4b53eff. Keep its PR unmerged until Gamemaker review.
- BUILDING_PART_REGISTRY registers six shared measured parts; BUILDING_THEMES selects ordered parts, palette and roof finish.
- Roof finishes are shingle, parapet and corrugated. Recipe data still owns equipment and fitting placements, not surface material.
- Portrait captures: docs/building-themes-step4/README.md. Authored house and twin share the same theme route.
- Visual review refined the clinic/archive wall sconce so it reads as a mounted fitting rather than a solid yellow block; refreshed portrait captures are in the gallery.


## 2 January 2027 — Step 3 roofscape and exterior-equipment implementation (merged in PR #91)

### Scope

- Implemented the five phases in docs/BUILDING_GENERATOR_PLAN.md as one scoped Step 3 change. Roof surface texture was intentionally deferred to Step 4.
- Preserves building IDs, lot positions, footprints, entrances, room data, encounters, exits and loot.
- The authored 5×4 terrace house and its copy-only twin now use the shared layout and equipment rules; no pixel-identity baseline remains.

### Implementation

- Roof surface rendering is a neutral base from the current palette. Step 3 does not select shingle/parapet/industrial textures; Step 4's theme owns all roof surface materials and patterns.
- Every building recipe declares an explicit roofEquipment list. Empty arrays are intentional bare roofs.
- A measured roof-zone resolver validates component registration, dimensions, placement, containment, equipment overlap and platform-canopy collision. Width no longer creates default chimneys or a central vent.
- Reusable measured equipment renderers cover masonry flues, vent stacks, extractors, skylights, solar arrays, antennas, ducts, access hatches, electrical cabinets and rooftop HVAC.
- Station roof group is reduced to one ventilation unit plus an antenna; both clear the canopy, leaving the plaque/canopy zones unobstructed.
- Solar arrays use a visible photovoltaic cell grid. Shared roof-equipment materials define metal, shadow and highlight fallbacks so workshop/substation components remain visible on all palette variants.
- Shared wall condenser is drawn with casing, fan grille, depth/shadow, brackets and pipework. wallLow searches around required wall obstructions; the Motel's required condenser now resolves.
- Common roof-equipment metal/shadow/highlight tokens are defined in the base material palette so workshop/substation equipment never inherits undefined draw colours.
- sw.js cache incremented to v55 for the final visual-audit renderer changes.

### Validation

- `npm test`: 137/137 passing after the visual-audit changes.
- `npm run validate:assets`: 39 runtime assets validated against 43 offline precache entries.
- `git diff --check`: clean.
- All 15 portrait captures (14 configured buildings plus the house/twin composition) were regenerated after the visual changes and reviewed at both scene and enlarged façade scale. Gallery: `docs/building-roofscape-step3/README.md`.

### Review gate

- This work must remain unmerged until the Gamemaker reviews the full Step 3 implementation and portrait screenshots.
- Do not start Step 4 until the complete Step 3 has been approved.

---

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

- Corrected the current-status wording: PRs #32–#35 contain merged implementation slices. The owner has now reviewed the two house exteriors in portrait and reports that they look good.
- Replaced unsupported claims about two house-front neon signs, unfinished street lamps/lighting/rain and a shared saddle-roof hero house. The notes now describe the configured hero house, its dark copyOf twin, the separate magenta BAR sign, two vending machines, streetlamp fixtures, lighting, haze and rain as implemented.
- Clarified that the floodline-street-house uses drawTerraceHouse() from js/draw-house.js; its roof does not fade or cut away. drawSaddleRoof() is a separate standalone-facade helper. The configured copyOf twin takes the house-renderer path and does not receive the standalone facade sign/foundation treatment.
- Removed hard-coded test-suite totals and stale historical test counts from NOTES.md; the notes now direct readers to the exact CI result for the commit being reviewed.

### Validation

- Captured tile 7,33 with tools/screenshot.mjs at 412×892 (2×) and compared the browser capture side by side with docs/reference.png.
- Under Node 22.24.0, npm test passed.
- npm run validate:assets passed: 1 module entry point, 37 imported module files and 37 runtime assets checked against 41 offline precache entries.
- git diff --check passed.

### Owner review decision

- The owner confirms the two house exteriors look good in the portrait view. The supplied landscape screenshot shows the field collapsed beneath the top HUD; the owner explicitly accepts that landscape compatibility is not required and jokes that they are “prejudiced against landscape gamers”. Landscape fixes are out of scope unless the owner changes this decision.
- No separate portrait screenshot was attached to this chat; the portrait approval is recorded from the owner's direct report. The uploaded screenshot documents the landscape result only.

### Not checked

- Landscape rendering was not repaired or retested because it is explicitly outside the requested scope. No gameplay or rendering code was changed.

### Open questions

- None for step 1.3. Do not start step 2.1 until the owner separately asks for it.

## 29 December 2026 — Step 2.1: Roads and ground

### Changed

- Replaced the transverse-looking road marks with short centre-line dashes aligned to each road's travel axis. The road records, footprints and dry matte asphalt settings are unchanged.
- Refined sidewalk kerbs with stepped pixel-art ends and added short, irregular cracks inside paving slabs. Kerbs, cracks and ground flecks use the existing palette.
- Replaced arithmetic-progression ground debris and street-litter placement with deterministic hashed scatter. Lawn tufts now use the same shared hash function.
- Added the district-owned lawn overlay to the Map tab after road shapes, so the retired vertical side road is hidden wherever the authored lawn covers it in the street view.
- Bumped the service-worker cache from neon-ashes-v26 to neon-ashes-v27 for the changed runtime renderers.
- Added browser regression checks for road-mark direction, kerb ends, paving cracks, repeatable litter scatter and the Map tab lawn overlay.

### Validation

- Started from main at 0ac4517 on branch art/2-1-roads.
- npm ci completed successfully.
- With Node v22.24.0, JavaScript syntax checks passed across js, scripts and tests.
- npm run test:browser passed all 23 browser tests; npm test passed all 99 tests (0 failed).
- npm run validate:assets passed: 1 module entry point, 37 imported module files/runtime assets and 41 offline precache entries. git diff --check passed.
- Captured the street at tile 7,33 and the Map tab at 412×892, device scale 2. Both rendered; no uncaught browser errors were reported in the Map tab capture.
- Inspected a reduced side-by-side view of the updated street and docs/reference.png. This checks overall composition only, not fine detail on a physical device.

### Not checked

- No physical-device Brave/touch review was performed in this session.
- Landscape remains explicitly out of scope under the owner review decision from 29 December 2026.
- The changes have not yet been reviewed in a Vercel PR preview.

### Open questions

- None for step 2.1.

## 29 December 2026 — Documentation follow-up: fullscreen issue and tool access

### Changed

- Recorded the owner's report that browser fullscreen vertically stretches rendered objects and makes them look bad. The issue remains unresolved and untouched; no CSS, canvas, camera or drawing code was changed.
- Added a prominent tool-access section at the top of `AGENTS.md` documenting the GitHub connector workflow, Vercel preview/sandbox commands, and the actual screenshot capture-and-inspection workflow.
- Added the fullscreen issue to `NOTES.md` and `docs/ROADMAP.md` as a separately deferred issue, explicitly distinct from the existing landscape decision.

### Not checked

- Fullscreen scaling was not reproduced, diagnosed or fixed.
- No game code, styling, screenshots or runtime behaviour were changed in this documentation-only follow-up.

### Open questions

- None for this documentation update.


## 30 December 2026 — Step 2.2: Floodline terrace-house details

### Changed

- Refined the shared 5×4 Floodline house renderer with staggered shingle courses, recessed framed windows and projecting sills, a six-panel door, centred porch sign and lantern, and compact exterior AC grille/pipe, meter box, mailbox and two bins.
- Kept the copyOf twin on the same geometry and exterior fittings; its windows use opaque dark curtains with no warm glass or window glow.
- Kept the entrance/stair centre at px + 40. No building records, footprint, road/path layout, door thresholds, collisions, or gameplay data changed.
- Added semantic house-detail colours to render-theme.js, bumped the offline fallback cache to v28, and added a browser pixel regression for the details, entrance alignment, dark twin, and canvas-state restoration.

### Validation

- npm run test:gameplay passed in the Node 22 sandbox.
- npm run validate:assets passed.
- node --check passed for js/draw-house.js, js/render-theme.js, and tests/browser.test.js; git diff --check passed.
- Full npm test passed under Node 22: 100 tests, 0 failures, including the new house-detail browser regression (Chromium desktop run).
- npm run validate:assets passed: 37 imported module files and 37 runtime assets validated against 41 offline pre-cache entries.
- The screenshot helper captured the required 412×892 portrait view at 2× scale (area 7, view 33). Visual inspection confirmed the two 5×4 house footprints, centred entrances/stairs, clear lit/dark distinction, and legible roof/fittings without an obvious layout collision.

### Not changed / not reviewed

- The deferred fullscreen vertical-stretch issue and landscape compatibility remain untouched.
- No physical-device or touch review has been performed.


## 30 December 2026 — Step 2.3: Night colour and light

### Changed

- Shifted Floodline's exterior background, ground, paving, kerbs, lawn, roof, siding and trim toward deep navy/slate. Kept lit windows and the porch lantern warm; Kira/enemy palette tokens were left unchanged.
- Added two restrained cyan point lights at the existing streetlamp heads. Extended the lighting surface masks to the authored lawn and paths, and set Floodline path/sidewalk response so the local pools land on grass and paving. The lamps have no added halo; their 48px radius stops before the road edge.
- Reduced ambient overlay from 0.045 to 0.04 and haze opacity from 0.075 to 0.05 to retain contrast. Existing rain layers, building/gameplay coordinates, road wetness/light response and disabled road-reflection setting remain unchanged.
- Bumped the offline cache from v28 to v29 and added browser regressions for warm lights, actor palette, two cyan lamp lights, clipped surfaces and dry-road invariants.

### Validation

- Full npm test passed under Node 22: 101 tests, 0 failures. This includes the new browser regression for the two streetlamp pools, warm window/lantern colours, actor palette, clipped grass/paving masks and dry-road invariants.
- npm run validate:assets passed: 37 imported module files and 37 runtime assets validated against 41 offline precache entries. JavaScript syntax checks and git diff --check passed.
- Captured and inspected the portrait street at tile 7,33 using the repository Playwright helper: 412×892 viewport, device scale 2. Compared the full capture side by side with docs/reference.png in the Vercel desktop. The deep navy ground/house palette, warm windows and porch lantern, restrained cyan streetlamp pools, readable Kira, and matte road meet the step 2.3 visual criteria.
- The owner's physical-device Brave/touch review remains outstanding; the PR preview has not yet been reviewed. Fullscreen stretching and landscape support remain out of scope.


## 30 December 2026 — Step 2.4: Rain

### Changed

- Tuned only Floodline's existing two `rainLayers` in `district-data.js`. The far layer uses 32 short, low-contrast streaks; the mid layer uses 22 slightly longer/brighter streaks. Both remain thin and diagonal, with slow horizontal/vertical drift so they move calmly between the renderer's five-frame updates.
- Kept the existing palette rain colours, haze, render order, actors, screen text, street geometry and dry matte roads unchanged. No reflections, puddles, new effects or weather systems were added.
- Extended the rain browser regression to measure still-frame pixel coverage and movement after 60 animation frames, in addition to asserting the two layer profiles. Bumped the offline cache from v29 to v30.

### Validation

- Full `npm test` passed under Node 22: 101 tests, 0 failures. The rain browser regression confirmed measurable still-frame rain pixels and movement after 60 animation frames.
- `npm run validate:assets` passed: 37 imported module files and 37 runtime assets validated against 41 offline precache entries. JavaScript syntax checks and `git diff --check` passed.
- Captured and inspected Kira at tile 7,33 using `tools/screenshot.mjs`: 412×892 viewport at 2× device scale. Compared the full portrait capture side by side with `docs/reference.png`. The thin diagonal streaks are visible across the field while Kira, house details, signs and HUD text remain readable.
- The owner's physical-device Brave/touch review remains outstanding. Landscape compatibility and the deferred fullscreen stretching issue remain out of scope.


## 30 December 2026 — Step 2.5: Street furniture (PR 1: manholes and hydrant)

### Changed

- Added two decorative manhole covers to Floodline's central road and one red fire hydrant to the south pavement. The existing west/east drains and streetlamps remain unchanged.
- Added semantic manhole/hydrant palette ramps and deterministic pixel drawing in draw-environment.js; fixtures remain decorative and do not participate in collision or gameplay.
- Extended street-scene validation to require unique fixture IDs and in-world integer coordinates for manholes and hydrants.
- Added schema and browser pixel regressions for fixture bounds, identities, configuration and palette-driven rendering. Bumped the offline fallback cache from v30 to v31.

### Validation

- Local JavaScript syntax checks, `git diff --check`, and `npm run validate:assets` passed (37 imported module files and 37 runtime assets against 41 offline precache entries).
- The non-browser Node suite passed: 70 tests, 0 failures.
- GitHub Actions PR validation run #148 completed successfully. Its `validate` job passed Chromium installation, JavaScript syntax checks, gameplay and browser integration tests, and offline-cache validation.
- Captured the portrait street with `tools/screenshot.mjs` at tile 7,33 (412×892 viewport, 2× device scale) and captured a second focused view at tile 24,35. Inspected both captures side by side with `docs/reference.png`; the two manholes and red hydrant are visible, with no apparent overlap with the existing road crossing, houses, paths or Kira.
- The PR Vercel preview for commit `e05a8342243dc9ecaad990d535103ff81bfdaee7` reached READY.


### Not changed / not reviewed

- Utility poles, drooping wires and yellow lower-corner hazard stripes are reserved for Step 2.5 PR 2.
- Existing drains, roads, paths, protected routes, generated seed, gameplay coordinates, collisions and saves are unchanged.
- Physical-device Brave/touch review remains the owner's check. Landscape compatibility and fullscreen stretching remain out of scope/deferred.


## 30 December 2026 — Step 2.5: Street furniture (PR 2: utility poles, wires and hazard stripes)

### Changed

- Added two decorative utility poles at the lower edge of Floodline's world (street row 43), connected by two fixed, visibly sagging overhead wire spans.
- Added two larger yellow-and-dark diagonal hazard panels at the lower road's left and right corners. Their rectangles end before the next tile row, keeping them clear of the generated south-edge props.
- Kept utility poles, cables and hazard panels in the street-composition drawing pass, before the actor pass, so Kira remains drawn above the cables. The fixtures are cosmetic and do not enter collision, interaction, movement, saves or generated placement.
- Added dedicated streetscape palette ramps. Extended descriptor validation for unique pole/wire/stripe IDs, in-world positions, declared pole endpoints, wire slots and bounded sag.
- Added schema regressions and browser pixel checks for the authored fixture configuration and palette-driven drawing. Bumped the offline fallback cache from v31 to v32.
- Updated NOTES.md to record the completed two-part step 2.5 scope.

### Validation

- CI validation and browser-pixel results will be recorded from the exact PR commit.
- The 412×892 portrait screenshot and side-by-side visual inspection are still to be recorded if the preview can be captured in an inspectable environment.

### Not changed / not reviewed

- Road/path/building coordinates, the generation seed, protected routes, gameplay positions, collisions and saves are unchanged.
- Landscape compatibility remains out of scope. Browser fullscreen stretching remains separately deferred.
- The owner's physical-device Brave/touch review remains outstanding.


## 30 December 2026 — Repository presentation and project identity

### Changed

- Corrected the README's visible status: removed the obsolete saddle-roof/finished-first-pass wording and incorrect landscape-review gate. It describes the current shingled-house, dry-road, airborne-rain and street-furniture scene, notes that step 2.6 is next, and links to `https://neon-ashes-game.vercel.app`.
- Added a real portrait gameplay screenshot immediately below the README title. It was captured from current `main` at tile 7,33 using a 412×892 viewport at 2× device scale, visually inspected, and downsampled to `docs/readme-screenshot.jpg`.
- Updated roadmap step 1.3 so future documentation passes maintain both `NOTES.md` and `README.md`, including a current screenshot and play URL.
- Updated `NOTES.md` with the image and current presentation details.
- Renamed the Vercel project to `neon-ashes` and attached the verified `neon-ashes-game.vercel.app` alias. The existing `prompt-game-test.vercel.app` alias remains attached for compatibility. The shorter `neon-ashes.vercel.app` name was unavailable because another Vercel project already owns it.

### Repository identity and branch cleanup

- Updated the GitHub repository homepage metadata to `https://neon-ashes-game.vercel.app`. The Vercel project is named `neon-ashes`, and the verified alias is attached to it.
- Audited 48 remote branch refs while PR #54 was the only open pull request. Deleted 46 obsolete refs: branches for merged PRs, closed-unmerged PR #18 (superseded by merged PR #31), closed-unmerged PR #52 (the destructive duplicate of merged PR #50), the duplicate dry-road ref, and the stale documentation scratch branch. The final remote branch list contains only `main` and `docs/readme-screenshot` (the active PR #54 head).
- PR #54 merged into main at d799bb7. The README screenshot update is part of the default branch. GitHub metadata and remote branch cleanup are complete.

### Not checked

- No physical-device Brave/touch review was performed.
- No game/runtime files were changed in that repository-presentation pass. PR #54 has since merged.

### Open questions

- None for the screenshot/documentation update.

## 30 December 2026 — Step 2.6: Upper-road neon shopfronts

### Changed

- Applied the specialized neon-shopfront recipe to the existing North Power Kiosk shell and neon-motel to the existing North Market Hall shell. The East Transit Depot keeps its existing sealed civic-office recipe and remains dark.
- Added palette-driven vertical cyan OPEN and magenta 24H signs at the kiosk; the motel has a horizontal magenta MOTEL panel, vertical cyan MOTEL sign, and an exterior AC unit.
- Moved the two existing decorative vending machines to world tiles (20,6) and (23,6) in the open frontage between the motel and depot. Their local light sources moved with them; generated decorative clutter was cleared from that gap.
- Kept new facade recipes specialized so seeded generation does not select them for unrelated lots. The fixed district generation seed, generated building IDs, positions, footprints, door thresholds, access states, gameplay buildings and gameplay systems are unchanged.
- Changed generic generated-building window choices to follow access: enterable buildings receive lit windows; sealed shells receive dark windows.
- Bumped the service-worker offline cache from neon-ashes-v32 to neon-ashes-v33.
- Updated README screenshot/text, NOTES.md, and this handover. The README screenshot is now a tile 5,7 portrait capture that includes Kira, the kiosk/motel frontage and HUD.

### Validation

- npm test passed under Node 22.24.0 (matching the GitHub Actions runtime): 106 tests, 0 failures, including browser rendering and new frontage/access regressions.
- npm run validate:assets passed: 1 module entry point, 37 imported module files and 37 runtime assets validated against 41 offline precache entries.
- node --check passed on the touched runtime and test modules; git diff --check passed.
- Captured portrait screenshots at tiles (5,7), (12,7), and (22,7) using tools/screenshot.mjs at 412×892 viewport, 2× device scale. Visually inspected all three: the kiosk OPEN/24H signs, motel horizontal/vertical MOTEL signs and AC unit, and both vending machines between the motel and depot are visible. Compared the portrait frontage view with docs/reference.png.
- GitHub Actions validation and the exact-commit Vercel preview remain to be checked after pushing the branch.

### Not checked

- The owner's mobile Brave/touch review in portrait remains step 2.7. Landscape compatibility remains explicitly out of scope, and the separate fullscreen-stretch issue remains deferred.

## 30 December 2026 — Step 2.7: House roofs and lower-street visibility

### Changed

- Simplified the shared terrace-house roof renderer used by both the lit Floodline Flat and its unlit twin: six broader shingle courses, fewer and dimmer highlights, and no scattered roof-wear flecks. The recessed centre vent remains.
- Reduced both chimney stacks from tall 16-pixel pipes to small 7-pixel capped stubs close to the roofline. Kept the houses' footprint, roof silhouette, window/door geometry, paths, porch and wall fittings unchanged.
- Moved the two utility-pole bases from world row 43 to row 46. Their two connected wire spans now sit below the lower generated building footprints; increased wire-core contrast and stroke width so they read clearly against the road.
- Moved the two yellow/black hazard panels from row 43 to row 41, into the open strip immediately below the lower building row. They remain at the outer corners, separated from the house paths and Kira's route.
- Kept all poles, wires and hazard panels decorative; no collision, pathfinding, interaction, generation, save or gameplay data changed. IDs and pole-to-wire references remain stable.

### Validation

- Node 22.24.0: `npm test` — 106 passed, 0 failed.
- `npm run validate:assets` passed: 1 module entry point, 37 imported module files and 37 runtime assets validated against 41 offline precache entries.
- `git diff --check` passed. Browser regression now checks the shortened chimney silhouette and the relocated pole/panel coordinates; existing house lit/unlit and street-composition checks still pass.
- Captured and inspected portrait screenshots with `tools/screenshot.mjs` at tiles (7,35) and (23,35), 412×892 viewport at 2× device scale. The (7,35) view shows both house roofs, their paths, Kira, the left corner hazard panel and the cable span; (23,35) shows the other hazard panel, second pole and continuation of both spans. Compared the houses with `docs/visual_ref_lit.png` and `docs/visual_ref_unlit.jpg`, and the wider layout with `docs/reference.png`.

### Not checked

- Owner's physical-device mobile Brave/touch review remains outstanding; automated portrait screenshots do not replace it. Landscape compatibility remains out of scope, and the separate fullscreen-stretch issue remains deferred.


## 30 December 2026 — Roadmap refresh and south-facing-door decision

- Replaced `docs/ROADMAP.md` with the 30 December roadmap, amended to match the owner’s explicit door direction.
- Owner decision: every building entrance faces south for now; no north-facing doors or north-door mock-ups.
- Archive and six closed buildings have legacy north-facing door data; Chapter 3 now schedules their conversion.
- Convert the door data directly to face south; no backward-compatibility work for old saves or offline caches. Reset/version them cleanly when needed, then verify current paths, collision and INTERACT.
- PR #57 was closed unmerged because it followed the superseded roadmap; branch `art/3-1-flexible-house` is retained as code inspiration only.
- No game/runtime code changed in this documentation update. Step 3.0 is now recorded as complete.

## 30 December 2026 — Development-stage compatibility policy

- Owner instruction: old local saves and offline caches are disposable at this stage.
- Do not add save migrations, compatibility shims or cache-preservation work solely for old development data.
- Prefer direct clean data changes and a clean reset/version bump when needed; verify the current game still works.

## 30 December 2026 — Step 3.1: Flexible house drawing

- `drawTerraceHouse()` now accepts width, height and a zero-based south-door column; the original 5×4 geometry remains 1:1.
- `drawBuilding()` passes each street-house footprint and its configured door column; building and door records are unchanged.
- Added `tests/buildings.test.js` for 3×3, 3×4 and off-centre-door rendering, opaque curtains and canvas-state restoration.
- Bumped the offline fallback cache from `neon-ashes-v33` to `neon-ashes-v34`; no new runtime asset was added.
- `npm test`: 107 passed, 0 failed. `npm run validate:assets`, syntax checks and `git diff --check` passed.
- Before/after 412×892 portrait captures at tile (7,33), 2× device scale, were pixel-identical (0 of 1,470,016 pixels changed).
- Not checked: physical-device Brave/touch review and the Vercel PR preview.


## 30 December 2026 — Step 3.2: South-door closed houses

- Converted generated `lower-east-housing` (5×4) and `north-east-depot` (3×4) to the sealed terrace-house form.
- Both retain their generated IDs, positions and footprints; opaque curtains replace lit windows, the exterior sign recipe is disabled, and roof vents are offset in opposite directions.
- Specialised generated forms now honour their required entrance side while retaining the seeded side-order draw; both target doors face south.
- Added focused descriptor, doorway, curtain, vent-variation and layout-validation regressions; bumped the offline cache to v35.
- The Vercel sandbox quota prevented repository-local screenshot capture in that session. Current-head GitHub Actions CI later supplied full validation (110/110), including actual Chromium canvas-paint coverage. Owner preview review identified the 3-wide width distortion, now tracked in Step 3.1b.
- CI passed 110/110 on the current PR head; the owner reviewed the portrait preview and requested the modular-width follow-up recorded in Step 3.1b.


## 30 December 2026 — PR #60 merged; Step 3.1b scoped for implementation (historical planning snapshot)

- PR #60 (`art/3-2-closed-houses`) merged to main as `b6932cb`. The selected archetype lookup fixes the startup ReferenceError that left the Android Brave preview with a blank field. Current-head `validate` run #52716758584 passed all 110 tests; Playwright Chromium confirms the game canvas receives varied, non-transparent rendered pixels. No merge or runtime issue remains open for Step 3.2.
- Owner portrait review identified that the 3-tile terrace house is visibly compressed by whole-layout scaling. Claude reviewed and approved a focused modular terrace-house follow-up, recorded as Step 3.1b before Step 3.3.
- Step 3.1b direction: pure width/door-column layout; fixed-size architectural details; procedural roof/siding/brick extension; omit fittings that do not fit; keep steps/rails within footprint; compact 3×3 composition; one chimney on 3-wide and two on 4-wide+. Keep `drawBuilding()` stable and generalise only when another building style needs the model.
- At this planning point the 3-wide window/door arrangement had not yet been chosen; the owner decision and completed implementation are recorded in the following entry. The proposed acceptance checks were subsequently expanded to include mirrored 3×4 façades, paired rails and roof-course bounds.


## 30 December 2026 — Step 3.1b modular terrace-house implementation

- Owner chose the 3-wide façade arrangement: door on the left or right tile, one normal full-size window on the opposite side. Entrance movement is approved; `north-east-depot` uses left column 0. Its south threshold/outside spawn now align to x=28; the generator accepts an explicit lot `doorColumn`.
- Added pure `createTerraceHouseLayout()` and replaced whole-house scaling with fixed-size openings/fittings plus procedurally width-dependent roof, siding and brickwork. The 3×3 height uses a compact layout; one chimney on 3-wide and two on 4-wide+. The initial 3-wide implementation had one inner handrail; the subsequent owner-requested correction below adds paired narrow rails.
- Added width 3–6 / valid door-column layout coverage, 3×3 compact checks, closed-house geometry checks and lit/dark 5×4 SHA baselines. Bumped service-worker cache to v36 and precached `js/terrace-house-layout.js`.
- Verification in the Vercel workspace on this branch: `npm test` 114 passed, 0 failed; `npm run validate:assets` passed (38 runtime modules/assets covered by 42 precache entries); all JS syntax checks and `git diff --check` passed. Original 5×4 lit/dark renderer hashes pass. Full portrait captures at tile `(20,42)` and `(7,33)` are pixel-identical to the pre-change captures (0 changed pixels).
- Fresh portrait captures at `(29,7)`, `(20,42)` and `(7,33)` were taken with `tools/screenshot.mjs` (412×892 viewport, 2× scale). Owner screenshot review at `(29,7)` is the merge gate. No merge has been made; physical Android Brave/touch verification is still outstanding.


## 30 December 2026 — PR #62 owner review corrections and preview wait (historical status, superseded by merge entry below)

### Owner feedback and code changes

- The owner supplied an Android Brave portrait screenshot of the 3×4 depot and asked that three issues be fixed before merge: shingle strokes projecting beyond the right roof edge, the door sitting flush against the left edge, and only one handrail being visible.
- Updated `js/draw-house.js` so adaptive roof shingle highlights/end marks fit completely inside the roof outline. The 5×4 legacy roof path is kept unchanged.
- Updated `createTerraceHouseLayout()` so 3-wide door surrounds are 12px wide and leave a 2px wall/brick reveal at either outer edge while the door centre remains on its configured entrance tile.
- Narrow 3-wide stair rails to 2px and draw one on each side. The layout test checks both rails remain within the 48px footprint.
- Extended the Playwright render fixture in `tests/buildings.test.js` to draw both 3×4 mirror cases: left-tile entrance with the window on the right, and right-tile entrance with the window on the left. The pure layout tests also assert the side margins and paired rails.

### Verification and preview status

- GitHub Actions workflow **Validate game sources**, run [#187](https://github.com/LinshyMiau/neon-ashes/actions/runs/52730165351), completed successfully for code commit `a9f9b2c`. Its `validate` job passed Chromium installation, JavaScript syntax, gameplay/browser regression, and browser-entry/module-graph/offline-cache validation.
- The Vercel deployment integration is blocked by the team's free daily deployment limit (`api-deployments-free-per-day`; retry reported as one day). The last ready preview is for an earlier commit and does not contain these review corrections; do not use it for owner acceptance.
- The previous Vercel sandbox session is stopped, and restoring its saved snapshot was rejected because the Hobby snapshot-storage quota is exceeded. No working sandbox was available for a new pair of screenshots in this session.
- At this point in the session PR #62 remained open and unmerged pending a current preview; this status was superseded when the owner later authorized merge without fresh screenshots. Avoid repeated deployment attempts and batch any additional code/documentation changes into one push.

## 30 December 2026 — Additional owner refinement: three-wide façade proportions

- The owner reviewed the updated Android Brave preview and requested a distinct strip of outer wall/brick outside the doorframe, a wider door and a narrower opposite window.
- Keep the door leaf completely within its configured outer entrance tile. Inset its centre toward the building interior; mirror the inset for right-side entrances. Narrow only the three-wide window assembly so wider façades and the 5×4 baseline remain unchanged.
- Extend pure layout and Playwright rendering coverage for both mirrored 3×4 cases, including the outer reveal, door-leaf bounds, paired rails and narrower window.
- The owner also requested an agent-first recovery index in `AGENTS.md`. It records proven fixes for missing Git HTTPS credentials (resume the saved workspace or use the connected GitHub integration), stopped Vercel sessions (inspect/resume snapshots), separate sandbox/deployment quotas, exact-SHA validation checks, and single-tree/single-commit batch pushes.
- This was the requested merge gate at the time. The owner subsequently explicitly waived fresh final-proportion screenshots and authorized merge; see the completion entry below.


## 30 December 2026 — Step 3.1b merged and Step 3.3 unblocked

- Verified that PR #62 is closed and merged. GitHub main now points to squash commit e0ff33d; its parent is the previous main SHA 77e2432.
- The merge contains the width-aware createTerraceHouseLayout(), fixed-detail draw-house.js renderer, generated-depot left-tile entrance, mirrored 3×4 browser fixtures, and pure layout coverage. The owner-approved proportions are: 10px door leaf inset toward the building centre, 3px outer wall/brick reveal, 21px opposite window assembly, and two 2px handrails. Roof-course shingle marks are bounded by the roof edge.
- GitHub Actions Validate game sources, run #191, passed on code head f79ebe7: 114/114 tests, Chromium, JavaScript syntax, gameplay/browser regressions, and module-graph/offline-cache validation.
- GitHub main push validation run [#192](https://github.com/LinshyMiau/neon-ashes/actions/runs/52733747930) completed successfully on merge commit e0ff33d: 114/114 tests passed, all JavaScript syntax checks passed, and asset validation covered 38 imported modules and 38 runtime assets against 42 offline precache entries.
- The owner explicitly authorized merge without fresh screenshots of the final door/window proportions, accepting the passing automated coverage in lieu of the original screenshot gate. The previous ready Vercel preview was ef28e11, before the final geometry, and is not evidence of the final appearance. Inspect a current main preview before any further visual adjustment; this is a follow-up, not a blocker to Step 3.1b being marked merged.
- Step 3.1b is complete. The next roadmap item is Step 3.3: convert the six listed north-door closed buildings to south-facing entrances, one size per PR. Do not start it until the owner gives that task.

## 30 December 2026 — Step 3.3: south-only generated doors

- Corrected the scope: the owner requires no north-facing entrances anywhere in the randomly generated Floodline buildings, not only the six named closed shells.
- Changed every generated building lot to `doorSides:['south']`. The previous generated shells are rebuilt from the fixed-seed plan; no legacy generated layout or save compatibility is retained.
- Suppressed exterior and map labels on the six named closed shells while preserving their internal names and IDs.
- Added generator and browser regressions asserting every generated threshold and outside approach is south-facing and the six closed shells have no labels.
- Bumped the offline fallback cache to `neon-ashes-v38`.
- Visual review, collision/interaction checks and CI on the exact PR head remain required before merge.


## 30 December 2026 — D-pad visual refresh

- Replaced the visible thumbstick with one continuous four-way cross matching the owner's supplied silhouette: broad, even arms and chamfered outer corners. Its face, muted border and extruded edge use the same dark slate/teal treatment as the INTERACT and MENU controls, not the bright cyan accent.
- The held arm is shaded and shifted down within the connected silhouette. The existing pointer capture, dead-zone, direction selection, repeat timing and movement calls are unchanged; only the active-direction visual state is updated.
- The change is included in the same Step 3.3 PR batch as requested. Mobile Brave touch review remains required.

## 30 December 2026 — Step 3.3 salvage and D-pad response

- Rebased the Step 3.3 work on current `main` after PR #66; removed the duplicate D-pad artwork from the old PR branch.
- Every generated lot requires `requiredDoorSide:'south'` while retaining the original two-side shuffle draw; a south outside-spawn tile may coincide with its exact protected street-route tile.
- Six closed generated shells suppress both exterior and map labels; IDs, lot footprints and internal names remain stable.
- Reduced the D-pad first-step wait from 190 ms to 120 ms; repeat remains 235 ms, with pointer/dead-zone/direction logic unchanged.
- Added generator, closed-label and touch-start/release regressions; cache is `neon-ashes-v39`.
- Local checks: `npm test` 121/121, `npm run validate:assets` passed (38 runtime modules/assets; 42 precache entries), and `git diff --check` passed.
- Captured a 412×892 portrait house screenshot; image transfer for visual inspection was unavailable in this workspace. CI, preview and mobile Brave review remain outstanding.

## 31 December 2026 — Step 3.4 Station

- Added a dedicated, non-generated rail-station archetype with a shallow platform canopy, wall clock and timetable using the existing palette.
- Preserved Station ID 0, its 6×3 footprint, south-facing entrance, STATION labels, room/loot IDs and INTERACT flow; Clinic and Archive are untouched.
- Full suite passes 128/128; asset validation checks 38 runtime assets against 42 precache entries; git diff --check is clean.
- PR review follow-up: bumped the offline cache from v41 to v42, render-tested Station at its authored coordinates with its south door and canopy-post foot, extended posts to 44 and moved the timetable inward to x=70.
- Captured and inspected a 412×892 portrait screenshot at 2×; mobile Brave/touch review and Gamemaker approval remain outstanding.


## 31 December 2026 — Art cleanup step 1
- Split the terrace-house renderer into roof, wall, windows, door, fittings and steps kit parts; the recipe selects the shared streetscape palette.
- Added named pixel geometry for each part and renamed the legacy flag to approvedFiveByFour; the 5×4 lit/dark image hashes remain the regression baseline.
- Added configured-footprint coverage, precached building-kit.js, and raised the service-worker cache to v43.
- Marked ROADMAP 3.4/3.5 as superseded by the art cleanup plan; removed the obsolete CLI/deletion preflight from AGENTS.md.
- Validation: `npm test` passed 129/129 tests (Node v24.24.0 in the resumed sandbox); `npm run validate:assets` passed with 39 imported module files, 39 runtime assets and 43 offline precache entries.
- Portrait screenshot captured at 412×892 CSS pixels / 2× device scale and visually compared with `docs/reference.png`; full capture: `/tmp/neon-art-kit-step1.png` in the validation sandbox.
- Real-device Brave/touch review remains for the Gamemaker; no later plan step has started.

## 31 December 2026 — Art cleanup step 2
- Replaced the six named closed building lots with dedicated sealed kit recipes; stable IDs, lot seeds, footprints, south doors and hidden labels remain unchanged.
- Added dark palette treatments for residential, workshop, substation, market and storage recipes; roof-vent variation is deterministic from building IDs.
- The renderer uses the shared roof, wall, window, door, fittings and steps parts; no per-building drawing branches or custom signs were added.
- Service-worker cache advanced to neon-ashes-v44. npm test passed 132/132; npm run validate:assets passed (39 imported modules/runtime assets against 43 precache entries).
- Portrait captures at 412×892 / 2× for Kira positions (10,16), (10,42) and (29,35) were inspected against docs/reference.png; mobile Brave/touch review remains for the Gamemaker. Clinic, Archive and Station were not changed; Step 3 follows in the next entry.

## 31 December 2026 — Art cleanup step 3: Kiosk and Market Hall
- Converted North Power Kiosk (neon-shopfront) and North Market Hall (neon-motel) to shared building-kit recipes; removed their legacy generic-shell roof/facade/frontage recipe data.
- The Kiosk recipe keeps one cyan vertical OPEN neon sign, dark display glazing and a striped awning. The Market Hall recipe keeps one magenta horizontal MOTEL sign, opaque dark windows, an awning and its AC unit. Both remain sealed.
- Retained both generated IDs, 3×4 / 5×4 footprints, stable lot seeds, south-facing thresholds/outside spawns and no-room state; East Transit Depot and both vending machines are unchanged.
- Service-worker cache advanced to neon-ashes-v45; no new runtime modules were added.
- Validation: npm test passed 132/132; npm run validate:assets passed (39 imported modules/runtime assets against 43 offline precache entries). Focused Playwright coverage asserts one neon sign per building, dark glazing, preserved upper-frontage content and south-door coordinates.
- Captured and inspected 412×892 portrait screenshots at 2× for Kira positions (9,8), (3,8) and (17,8), with docs/reference.png as the approved visual comparison. At that 31 December 2026 checkpoint, Step 4 had not started.

## 31 December 2026 — Art cleanup step 4: Station
- Rebuilt Old Station Office on the six shared building-kit parts using a dedicated station palette and recipe; the old generic shell is no longer used for the Station.
- Moved its roof vent/duct/antenna and facade pilaster/pipe details into recipe data rendered by the shared roof and wall parts.
- Preserved the platform canopy, wall clock, departure board and STATION plaque through the shared fittings part.
- The station remains a 6×3 landmark with its original generated position, south-facing door/approach, stationOffice room, encounter and room0 loot record unchanged.
- Added recipe-specific compact window positioning and advanced the service-worker cache to neon-ashes-v46; no new runtime modules were added.
- Validation: npm test passed 132/132; npm run validate:assets passed (39 imported modules/runtime assets against 43 offline precache entries). The focused browser regression verifies the station kit parts, palette fixtures, lit windows, plaque, door and room/loot data.
- Captured portrait screenshots at 412×892 CSS pixels / 2× for Kira positions (10,22) and (10,24); inspected the full view and a station detail crop against docs/reference.png. Mobile Brave/touch review remains for the Gamemaker. Clinic, Archive and all other buildings remain unchanged; Step 5 has not started.

## 31 December 2026 — Art cleanup step 5: Clinic
- Moved the Medical Clinic archetype to a dedicated six-part building-kit recipe and clinic palette. It remains eligible for seeded generated lots and the scene inspector.
- The recipe provides the roof skylight and vent, four compact lit windows where the footprint allows, striped awning, recipe-lit CLINIC lightbox with medical cross and wall lamp; the Clinic keeps its south-facing kit door.
- Adjusted the shared window renderer so very narrow window assemblies retain a visible lit-glass area between their scaled curtains. Existing wider window geometry (including the approved 5×4 terrace house and Station) remains unchanged.
- Preserved the fixed Shuttered Clinic 6×3 position/footprint, stable building ID, south threshold/outside spawn, clinicWard room, Husk encounter and room1 loot; district generation plans and loot records are unchanged.
- Service-worker cache advanced to neon-ashes-v47; no new runtime modules were added.
- Validation: npm test passed 135/135; npm run validate:assets passed (39 imported modules/runtime assets against 43 offline precache entries). Focused browser regression covers the kit palette/details, lit windows, signage, door and Clinic room/encounter/loot data; layout tests cover four narrow lit windows around the south entrance on 5×4 and 6×3 footprints.
- Captured portrait screenshots at 412×892 CSS pixels / 2× for Kira positions (22,22) and (22,24); inspected the full Clinic view and a building detail crop against docs/reference.png. Mobile Brave/touch review remains for the Gamemaker. Step 6 follows in the next entry.

## 31 December 2026 — Art cleanup step 6: Archive
- Moved Records Annex (records-annex) to a dedicated lit six-part building-kit recipe and archive palette; the archetype remains available to generated lots and the scene inspector.
- The recipe keeps the solar array and roof duct, paired facade pilasters, wall lamp and ARCHIVE plaque. Four compact window assemblies stay illuminated.
- Moved the fixed Records Annex door from the north edge to the south edge: threshold remains centred (building x + 2) at y + 4, with the outside spawn one tile south. The original 5×4 footprint, building ID 3, inside spawn/exit, recordsArchive room, Husk encounter and room3 loot are unchanged.
- The gameplay regression enters through the south threshold, collects room3 and exits to the new south outside spawn. Browser rendering coverage checks the recipe palette/details, lit windows, plaque, door and retained room data.
- Service-worker cache advanced to neon-ashes-v48; no new runtime modules were added.
- Validation: npm test passed 138/138; npm run validate:assets passed (39 imported modules/runtime assets against 43 offline precache entries). Browser coverage checks archive kit details, illuminated windows, plaque and south door; gameplay coverage enters from the south, collects room3 and exits at the south outside spawn.
- Captured portrait screenshots at 412×892 CSS pixels / 2× for Kira positions (34,32) and (31,32); inspected both full views and an Archive detail crop against docs/reference.png. Mobile Brave/touch review remains for the Gamemaker.
- PR #83 merged into main after the Gamemaker's approval; its Archive kit and south-door gameplay flow are live. Step 7 follows in the next entry.

## 31 December 2026 — Art cleanup step 7: legacy shell removal
- Removed the style-only legacy archetype map and fallback. Every building must declare a kit-backed archetype, an explicit kit recipe and a south-facing entrance; district-generation validation no longer accepts style-only building records.
- Converted the last generated civic-office and residential-block lot choices to explicit kit-backed archetypes and added corresponding shared recipes. Seeded lot choices, placement and stable IDs are retained.
- Removed the generic shell drawing branch, roof/facade feature interpreter, standalone saddle-roof painter and obsolete station/shop frontage drawing helpers. The existing Kiosk, Market Hall, Station, Clinic and Archive details remain data-driven in shared kit recipes.
- Kept the approved terrace-house compositor and its approved 5×4 pixel-baseline tests. Floodline's sole streetscape facade now requires copyOf to reference an authored building in the same district; the schema and renderer reject standalone facades.
- Removed unused generic-shell and standalone-roof palette groups, updated the scene inspector to offer kit-backed archetypes only, and advanced the offline cache to neon-ashes-v49. No new runtime modules were added.
- Added regression coverage that all compiled district buildings resolve to complete kit recipes; scene-inspector archetype options are kit-backed; street facades are copy-only; and all generated civic/residential choices remain valid.
- Validation: npm test passed 137/137; npm run validate:assets passed (39 imported module files/runtime assets against 43 offline precache entries).
- Captured portrait screenshots at 412×892 CSS pixels / 2× for Kira positions (7,33), (22,22) and (29,35); inspected all three full views and a close-up comparison of the terrace-house twin against docs/reference.png. Mobile Brave/touch review remains for the Gamemaker.
- Step 7 is submitted as a separate review PR and remains unmerged pending the Gamemaker's approval.


## 1 January 2027 — Building generator plan Step 2: fitting slots

### Changed

- Started from the Step 1 merge on main at d4af6c9b1e2c411fcc107b025fd864185abca0fa (PR #88). Work is confined to build/slots-fit-test-step2; Step 3 has not started.
- Added named frontage slots for roof signs, door awnings, either side of the door, low wall units and the Station platform canopy. Recipes now declare fitting slot, pixel size and any explicit minimum supported width instead of fixed x/y coordinates.
- The shared resolver derives positions from roof, upper-wall, door and window geometry, clamps sign/awning width to free space, reports omitted optional fittings and returns a fit error for required fittings that cannot be placed. The canopy top and supports derive from roof-bottom and ground-band geometry.
- Repositioned the Kiosk, Motel and Clinic awnings into their available frontage bands; the Motel AC is an optional low-wall fitting. Station clock and compact departure board use stacked free wall space beside the entrance, both fully above the brick band, with the STATION plaque in the roof-sign slot. The Archive plaque is fitted in the roof-sign area clear of its roof duct/vent detail.
- Added resolveBuildingKitFittings() bounds for the existing terrace-house sign, lamps, pipes, meter/mailbox, AC, bins and closed-shell service panels. Documented intentionally layered legacy pixels so the fit check can check every fitting without changing the approved 5×4 house.
- Expanded the browser fit test to inspect all 14 compiled district buildings, all kit recipes across every distinct configured footprint, and the copy-only twin-house façade. It checks roof/wall/ground bounds, door/window collisions, fitting collisions, slot membership and required parts. Kiosk/Motel, Clinic, Archive and Station pixel assertions now sample resolved fitting positions and verify the three previously hidden awnings are visible.
- Added docs/building-slots-step2/ with portrait captures of all 14 configured buildings plus the Floodline twin-house composition and four overview sheets. Captures are 412×892 CSS pixels at 2× device scale (824×1784 source PNGs converted to review JPEGs).
- Advanced the offline fallback cache from neon-ashes-v52 to neon-ashes-v53.

### Validation

- npm test passed all 139 tests.
- npm run validate:assets passed: 1 module entry point, 39 imported module files and 39 runtime assets checked against 43 offline precache entries.
- tests/buildings.test.js passed all 8 tests, including the approved 5×4 pixel-identical regression and the full sign/fitting geometry fit check.
- git diff --check passed.
- Captured and visually inspected the portrait overview sheets for the complete 14-building set and twin-house view. Overview review confirms the intended compositions are visible; individual material placement is also covered by focused Archive, Clinic, Station and Kiosk/Motel browser pixel assertions.
- Automated Chromium only; a physical-phone Brave/touch check remains for the Gamemaker.

### Completion and scope decision

- PR #89 merged into main on 1 January 2027 as bfed8c9; Steps 1 and 2 are complete. PR-head validation passed 139/139 tests, asset validation and git diff --check; portrait captures are in docs/building-slots-step2/. Physical-phone Brave/touch review remains with the Gamemaker.
- **Gamemaker decision (1 January 2027):** the authored 5×4 terrace house and its copyOf twin are no longer pixel-locked and may be redesigned. The same procedural improvements must apply to these and to future generated buildings. The Gamemaker keeps local reference pictures as an art-direction fallback.
- Step 3 is now the five-phase roofscape/equipment redesign in docs/BUILDING_GENERATOR_PLAN.md; it has not started. The former general parts-and-themes work is Step 4.
