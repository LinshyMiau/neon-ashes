# Neon Ashes: development pathway for ChatGPT

Prepared by Claude · updated 30 December 2026 · based on `main` after PR #55; amended with the Gamemaker’s south-facing-door decision

## How to use this (for you)

One step per chat, in order. **Attach these images to each new visual chat**, because ChatGPT may not be able to open images from the repo:

1. `docs/reference.png` (the target street)
2. `docs/visual_ref_lit.png` and `docs/visual_ref_unlit.jpg` (lit and dark house)
3. A fresh phone screenshot from the preview of the building you want changed

Then send:

```
Repo: github.com/LinshyMiau/neon-ashes (branch main). Do ONLY roadmap step [number].

Read first: AGENTS.md, docs/ROADMAP.md, the last two entries of docs/HANDOVER.md,
and the parts of NOTES.md relevant to the step.

Images: docs/reference.png, docs/visual_ref_lit.png, docs/visual_ref_unlit.jpg,
plus my attached screenshot. If you cannot actually see one, say so and ask me
to attach it. Never work from a written description of an image.

For building work also read: js/draw-house.js, js/draw-environment.js,
js/environment-archetypes.js, js/district-data.js, js/district-schema.js,
js/district-generation.js, js/render-theme.js, tools/screenshot.mjs and the
related tests in tests/.

Screenshot command: node tools/screenshot.mjs <tile-x> <tile-y> out.png
(positions are in the roadmap's building table; 7 33 shows the twin houses).

First check open pull requests. If one already covers this step, do not make a
second. Then tell me your plan and file list. If you cannot run code, say so.
```

If ChatGPT cannot run tests, open the pull request anyway and check that the `validate` check is green. Merge only when it is **and** the preview looks right on your phone. If a step goes wrong, close the pull request and start a fresh chat.

## Ground rules

### What the game is

- A static, mobile-first RPG in vanilla JavaScript with native ES modules. No framework, bundler, TypeScript or build step.
- The look is code-drawn pixel art on a canvas: a top-down neon-noir street at night. Do not switch to sprite images unless the Gamemaker decides to.
- The picture to match is `docs/reference.png`. Compare with the image itself, not a written summary of it.

### The Gamemaker’s design rules

- Lights on indoors means a building can be entered. Darkness and drawn curtains mean it is closed.
- No see-through or fading roofs.
- A regular non-enterable house gets no custom sign (no “Room”).
- Houses should look like the reference: broad shingled roof, siding walls, brick foundation, door fully below the eave, stairs and path centred on the door.
- Grass must not form lines or look like it has its own perspective.
- The road is dry and matte: no puddles, wet sheen or road reflections. Rain is in the air only.

### Code rules

- Import every cross-file name. Never assign to an imported variable; add a setter in the file that owns it.
- While a module is loading, use imported values only from `config.js`, `events.js`, `district-data.js` and `render-theme.js`.
- Drawing code never changes game state.
- Colours go in `render-theme.js`. No hex colours in drawing files.
- Use fixed or hashed values for scatter, never `Math.random()` while drawing. Simple multiples such as `i*37, i*23` make visible lines; copy the hashed scatter in `drawLawn()`.
- Saves (`neon-ashes-save-v2`) depend on stable IDs and tile positions. Do not rename IDs or move buildings, doors, relays, enemies, exits or loot without the Gamemaker’s approval.
- Do not change the district generation seed. Editing `protectedAreas` also reshuffles generated props, so check the screen afterwards.
- A new runtime JS file must be added to `ASSETS` in `sw.js`. Raise the `neon-ashes-vN` cache number whenever shipped files change.
- Do not touch the separate `mobile-3d-game` repo.

### Stop and ask the Gamemaker before

- Changing gameplay numbers, controls, story text, map layout or save format.
- Adding a dependency or image asset.
- Deleting or weakening a test. Updating a test for a change the Gamemaker asked for is fine; say which and why.
- Doing work outside the current step.

### Safe uploads

A previous pull request cut nine files off at 1,506 bytes each.

- Never write a file from a partial or truncated read.
- After pushing, check the pull request's changed-line counts. A large unexpected deletion means a broken upload: stop and say so.
- Put new tests in a new file such as `tests/buildings.test.js` rather than rewriting the large `browser.test.js`.
- Keep `HANDOVER.md` entries under ten lines.

## Session routine

Check open pull requests before branching.


1. Read the latest `main`. Code wins when notes disagree.
2. State the plan and file list in a few lines.
3. Branch from `main`, for example `art/2-1-roads`.
4. Make the smallest change that completes the step.
5. Run `npm test` and `npm run validate:assets`. All must pass.
6. Take a screenshot at 412×892 and compare it side by side with the reference. **Never call visual work done from code or tests alone.** If you cannot see a screenshot, say so.
7. Update `NOTES.md` where facts changed, and add to `docs/HANDOVER.md`: date, step, what changed, what was not checked, open questions.
8. Open one pull request. Batch commits and push once, because Vercel limits deployments.
9. Report: done, not done, how to check it on the phone.

## Where things are

| File | What it controls |
| --- | --- |
| `js/district-data.js` | Buildings, props, street layout (`streetScene`), lights, rain |
| `js/draw-house.js` | The terrace house, lit or dark |
| `js/draw-environment.js` | Ground, lawn, fences, paths, signs, lamps, other buildings, props, rain |
| `js/draw-world.js` | Drawing order, camera, street zoom (1.5) |
| `js/draw-lighting.js` | Glows, haze, vignette |
| `js/draw-actors.js` | Kira, enemies, relays, gate |
| `js/draw-interiors.js` | Rooms |
| `js/draw-combat.js` | Battle screen |
| `js/render-theme.js` | All colours |
| `js/explore.js` | Collision (`solid()`), interaction, encounters |

One tile is 16 logical pixels and the canvas is 320 wide. At street zoom about 213 pixels are visible. The world is 32×48 tiles.

Traps:

- `draw-house.js` builds the terrace-house façade from fixed-size components via `terrace-house-layout.js`; it supports footprints 3–6 tiles wide and the configured door column. The 5×4 composition remains the pixel-checked baseline.
- The left twin is scenery: a `facades` entry with `copyOf`, drawn dark. Collision blocks it in `solid()`.
- The gameplay test harness strips `import` and `export`, so only browser tests catch module errors.
- Some browser tests check exact pixel colours at exact positions. Moving art means updating the sample point, not removing the check.

## Chapters 1 and 2: complete

The screenshot tool, reference images, documentation, street, twin houses and upper shopfronts are done. Do not redo them.

## Chapter 3: The other buildings

The grey flat buildings now clash with the new street. Do **one step per pull request**.

### Facts to know first

- `drawBuilding()` sends `street-house` forms to `drawTerraceHouse(px,py,lit)`. `lit` defaults to `access!=='sealed'`.
- `drawTerraceHouse` receives the actual building footprint and zero-based south-entry door column, then uses `createTerraceHouseLayout()` to place fixed-size components. It does not assume a 5×4 footprint or a centre-column door.
- Station and Clinic are only 3 tiles deep. They need their own compact design.
- Several existing buildings have north-facing door data (Archive and six closed buildings). This is legacy map data, not a desired design direction.
- **Gamemaker decision (30 December 2026): every building entrance must face south. There are to be no north-facing doors for now.**
- Generated buildings get automatic labels such as RESIDENTS or GRID (`district-generation.js`). The Gamemaker wants no custom signs on ordinary closed houses.

### Old-style buildings

The “Current door data” column records the existing map before Chapter 3 conversion. North-facing entries are legacy data; the target is south-facing for every entrance.

| Building | Size | Current door data | Open | Screenshot at |
| --- | --- | --- | --- | --- |
| Station (id 0) | 6×3 | south | yes | 10 22 |
| Clinic (id 1) | 6×3 | south | yes | 22 22 |
| Archive (id 3) | 5×4 | north | yes | 22 31 |
| lower-east-housing | 5×4 | south | no | 20 42 |
| north-east-depot | 3×4 | south | no | 29 7 |
| mid-west-workshop | 5×4 | north | no | 10 16 |
| lower-west-housing | 5×4 | north | no | 10 42 |
| mid-west-housing | 3×4 | north | no | 2 16 |
| lower-west-substation | 3×4 | north | no | 2 42 |
| lower-east-market | 3×4 | north | no | 29 42 |
| south-east-storage | 3×3 | north | no | 29 34 |

### 3.0 South-facing doors: Gamemaker decision recorded

- **Decision (30 December 2026):** the Gamemaker wants every building entrance to face south. North-facing doors are not wanted for now.
- **Do:** documentation only. Record this fixed direction; do not create a north-door mock-up or ask the Gamemaker to reconsider it. Later building steps must convert the existing north-facing records safely.
- **Done when:** this decision is recorded in `HANDOVER.md` and `NOTES.md`. This documentation update completes Step 3.0.

### 3.1 Flexible house drawing

- **Do:** let the shared renderer take each building's logical-pixel width, height and zero-based south-entry door column. Do not change building records, door data or footprints in this step.
- **Implemented 30 December 2026:** `drawTerraceHouse()` retains its original 80×64 composition at 5×4 and scales the same composition to other integer-tile footprints, anchoring the doorway and steps to the supplied column. `drawBuilding()` passes the actual footprint and door column.
- **Done when:** a before/after pixel comparison shows the 5×4 twin houses unchanged, and focused browser coverage confirms 3×3 and 3×4 rendering plus an off-centre door column. Complete 30 December 2026.

### 3.2 South-door closed buildings

- **Merged in PR #60:** `lower-east-housing` and `north-east-depot` use the dimension-aware terrace-house renderer as sealed shells, with opaque dark curtains, no exterior sign and small roof-vent offsets to distinguish them.
- Their generated IDs, footprints and lot positions are unchanged. The specialised house form enforces south-facing entrances without changing the seeded side-order draw; collision and layout validation remain unchanged.
- **Verification:** the current-head GitHub Actions validation passed 110/110 tests, including Playwright Chromium checks for house descriptors, rendering, and a painted game canvas. The Gamemaker reviewed the portrait preview and identified visible horizontal compression on the 3-tile house; the reusable renderer improvement is tracked separately in Step 3.1b.
- **Complete 30 December 2026.**

### 3.1b Modular terrace-house layout — remove width distortion

- **Gamemaker decisions (30 December 2026):** 3-wide terrace houses use an outer-tile entrance (left or right) and a window on the opposite side. The current `north-east-depot` uses the left tile (`doorColumn: 0`). Keep the wider door leaf entirely inside its entrance tile, inset it toward the building interior to leave a visible outer-wall/brick reveal, and make the opposite window narrower than the first 25px assembly. Both handrails must remain visible and contained.
- **Implementation:** replace whole-house horizontal/vertical scaling with a pure, width-aware terrace-house layout function. Keep `drawBuilding()`'s interface unchanged. Reserve the configured door column first, then place fixed-size doors, windows and fittings in remaining space. Omit optional fittings when they do not fit.
- Draw roof, siding and brickwork procedurally to the assembled width; do not introduce literal copy/paste middle-section tiles. Keep every shingle highlight/seam inside the roof outline. Keep steps and both rails within the footprint; on 3-wide houses the two rails may be narrowed to fit. Use one chimney on 3-wide houses and two on 4-wide and wider houses.
- Handle 3×3 with its own compact layout rather than vertically squeezing the 5×4 design. For 4-wide houses, keep the door tile-aligned, place a full window on the roomier side, and leave the constrained side blank when a normal window cannot fit. Edge-column doors must not cause fittings, steps or rails to overhang.
- **Scope:** terrace-house style only. Generalise the component system when a second building style needs it.
- **Tests completed:** captured and asserted the 5×4 lit/dark pixel baselines; covered widths 3–6 and every valid door column; explicitly rendered the mirrored 3×4 left/right entrances; verified the outer door-wall reveal, two visible handrails, roof-course bounds, fixed component proportions, compact 3×3 layout, no fitting collisions/overhang and pixel-identical 5×4 output. The Gamemaker initially requested final screenshots but later explicitly waived that gate and authorized merge based on passing CI.
- **Sequencing:** completed before Step 3.3. Kept separate from merged PR #60 and reconciled its vent variants and renderer tests.
- **Complete 30 December 2026 — PR #62:** merged to `main` as `e0ff33d`. The final code head `f79ebe7` passed GitHub Actions `validate` run [#191](https://github.com/LinshyMiau/neon-ashes/actions/runs/52732981921): 114 tests passed, 0 failed; Chromium installation, JavaScript syntax, gameplay/browser regression, and module-graph/offline-cache validation all passed. The Gamemaker explicitly chose to waive fresh screenshots of the final proportions and authorized merge. Do not describe the old `ef28e11` preview as validating the final proportions; visual inspection of the final façade is an optional follow-up when a current preview is available.

### 3.3 Former north-door closed buildings — convert to south

- **Do:** eliminate north-facing entrances from the generated Floodline building plan, not merely from the six named closed shells. Every generated lot must require a south-facing entrance. Preserve the original `doorSides` seed draw and apply `requiredDoorSide:'south'` after that draw so the fixed-seed roster and archetype choices do not change unnecessarily. Rebuild generated shells from the updated lot definitions; do not preserve old generated placements, saved layouts or caches. Remove exterior and map labels from the six named closed shells.
- A door's outside spawn may share an exact protected street-route tile when that tile is the usable south-side approach. The building footprint and door threshold must remain clear of protected routes, and the outside spawn must remain walkable and clear of every non-route protected area. Old local saves and offline caches are disposable at this development stage: do not add migrations, compatibility shims or cache-preservation work for them. Reset or version the current save/cache cleanly when necessary.
- **Done when:** all six entrances face south, every building is dark and clearly has no usable lit entrance, and collision/INTERACT/save behaviour is verified.

### 3.4 Landmarks

- **Do:** Station, Clinic, then Archive, one each. All entrances face south; convert Archive’s existing north-facing entrance to the south side while preserving its functional interaction. Keep landmarks lit, recognisable by shape and detail, and retain their functional labels. Art may overhang the footprint slightly but must not cover paths, relays or enemies.
- **Done when:** INTERACT, entering and leaving work.

### 3.5 Cleanup and Gamemaker review

- **Do:** remove drawing code only when a search shows it is unused, then ask the Gamemaker to review every building in portrait.
- **Done when:** the Gamemaker approves. Do not start Chapter 4 before this.

## Chapter 4: Characters and objects

### 4.1 Kira

- **Do:** improve the sprite in `draw-actors.js`: clear silhouette, four facings, four walk poses, same tile footprint.
- **Done when:** facing is obvious on a phone and movement does not jitter.

### 4.2 Enemies

- **Do:** give each enemy kind its own shape and accent colour, on the street and in battle.
- **Done when:** kinds can be told apart without reading names.

### 4.3 Relays, gate and loot

- **Do:** make interactive objects stand out from decoration; show relay off and on states clearly.
- **Done when:** a new player could tell what to approach.

## Chapter 5: Interiors

- **5.1** Propose a room style matching the exterior and get approval. Mention that rooms are not zoomed like the street.
- **5.2** Redo one room, the Floodline Flat: warm light, timber floor, furniture with depth. **Done when:** entry, encounter, loot and exit all work.
- **5.3** Apply the approved style to the other rooms, one pull request each.

## Chapter 6: Battle screen

- **6.1** Replace the repeating spike background with a street or room backdrop matching where the fight started.
- **6.2** Enlarge and detail fighters and reduce dead space, keeping health panels readable.
- **6.3** Add short hit and wind-up effects without changing damage, timing or speed.

**Done when:** every attack, spell and item works, and the buttons fit in portrait. Landscape is out of scope.

## Chapter 7: HUD, map and menus

- **7.1** Make the Map tab match the current street layout.
- **7.2** Restyle Crew, Log and event screens with the same colours.
- **7.3** Tidy the HUD and buttons. Keep touch targets at least 44 pixels and text readable.

**Done when:** each tab has been opened and checked on a phone.

## Chapter 8: New content, only with approval

Do not start until the Gamemaker has approved the graphics.

- **8.1** Ask what the Gamemaker wants next: a second district, more enemies, equipment, quests or story. Do not invent a direction.
- **8.2** For a second district, write a one-page plan first. Then add a new record in `district-data.js`, connect the exit with `destinationDistrictId`, keep IDs unique and stable, and add tests. First a walkable district, then enemies and relays, then rooms and quests.
- **Done when:** travel, saving and reloading work in both districts.

## If something breaks

- Blank screen: check the browser console for a missing import or wrong path.
- Old graphics after deploy: check the cache number and `ASSETS` in `sw.js`, then fully close and reopen the app.
- A test fails: find out why. Do not edit the expected value just to pass.
- Unsure: stop, say what is uncertain and ask.

## Deferred visual issue — fullscreen scaling

- **Gamemaker report (29 December 2026):** when the game is put into browser fullscreen, rendered objects stretch vertically and lose their intended proportions.
- This is recorded for a future, separately authorised investigation. It has not been diagnosed or fixed. Do not bundle a fix into another roadmap step.
- Likely cause, not yet tested: `config.js` sets the canvas height once at load, while CSS stretches the canvas to 100% of a stage that grows in fullscreen. Fix only if the Gamemaker asks.
- This is distinct from landscape compatibility, which remains explicitly out of scope. The Gamemaker has approved the current portrait presentation, not the distorted fullscreen presentation.