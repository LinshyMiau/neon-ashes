# Neon Ashes: development pathway for ChatGPT

Prepared by Claude · 29 December 2026 · based on `main` after PR #39

## How to use this (for you)

Download this as Markdown and upload it to the repo as `docs/ROADMAP.md`. Give ChatGPT **one step per chat**, in order. Start each chat with:

```
Repo: github.com/LinshyMiau/neon-ashes (branch main).
Read AGENTS.md, NOTES.md, docs/ROADMAP.md and docs/HANDOVER.md (if it exists).
Do ONLY step [number]. Follow the Ground rules and Session routine.
Before editing, tell me your plan and which files you will touch.
If you cannot read the repo or run code, say so now. Do not guess file contents.
```

If ChatGPT cannot push, ask it for a patch file made with `git format-patch`, or complete replacement files (never fragments or “rest unchanged”). If it cannot run tests, run them yourself in a Codespace before merging:

```
npm ci
npx playwright install --with-deps chromium
npm test
npm run validate:assets
```

Merge only when tests pass **and** the Vercel preview looks right on your phone. If a step goes wrong, close the pull request and start a fresh chat. Do not let it patch on top of patches.

## Ground rules

### What the game is

- A static, mobile-first RPG in vanilla JavaScript with native ES modules. No framework, bundler, TypeScript or build step.
- The look is code-drawn pixel art on a canvas: a top-down neon-noir street at night. Do not switch to sprite images unless the owner decides to.
- The picture to match is `docs/reference.png`. Compare with the image itself, not a written summary of it.

### The owner’s design rules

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
- Saves (`neon-ashes-save-v2`) depend on stable IDs and tile positions. Do not rename IDs or move buildings, doors, relays, enemies, exits or loot without the owner’s approval.
- Do not change the district generation seed. Editing `protectedAreas` also reshuffles generated props, so check the screen afterwards.
- A new runtime JS file must be added to `ASSETS` in `sw.js`. Raise the `neon-ashes-vN` cache number whenever shipped files change.
- Do not touch the separate `mobile-3d-game` repo.

### Stop and ask the owner before

- Changing gameplay numbers, controls, story text, map layout or save format.
- Adding a dependency or image asset.
- Deleting or weakening a test. Updating a test for a change the owner asked for is fine; say which and why.
- Doing work outside the current step.

## Session routine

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

- `draw-house.js` only fits a 5×4 building with a south door in its third column.
- The left twin is scenery: a `facades` entry with `copyOf`, drawn dark. Collision blocks it in `solid()`.
- The gameplay test harness strips `import` and `export`, so only browser tests catch module errors.
- Some browser tests check exact pixel colours at exact positions. Moving art means updating the sample point, not removing the check.

## Chapter 1: Safety net

Do this first so later work can be checked.

### 1.1 Screenshot tool

- **Do:** add `tools/screenshot.mjs` using the installed Playwright. It serves the repo locally, blocks service workers, uses a 412×892 viewport at scale 2, accepts Kira’s tile position, and saves a PNG. Set the position with `await import('/js/state.js')` inside the page.
- **Done when:** position 7,33 shows both houses, and page errors make the script fail. Do not add it to the game’s offline cache.

### 1.2 Reference images

- **Do:** check whether root `visual_ref.png` is identical to `docs/reference.png`; if so, remove the root copy. Ask the owner for the two close-up house crops (lit and dark) and save them in `docs/`.
- **Done when:** one clearly named copy of each reference is in `docs/`.

### 1.3 Honest project documentation

- **Do:** correct `NOTES.md` and `README.md` against the current code and latest reviewed screenshot. Remove obsolete claims about the fading roof, old house renderer, facade neon signs, a finished visual pass, saddle-roof houses and landscape review. Put a current portrait gameplay screenshot near the top of the README, keep the play URL aligned with the Vercel project, and describe only implemented features. Record any remaining visual work and owner decisions accurately.
- **Done when:** both documents describe the same current project state, the README opens with a real in-game screenshot and a working play link, and every visual claim can be checked against the code or screenshot. No game code changes.

## Chapter 2: Finish the reference street

The two houses are the first pass. Everything around them is still far from the reference.

### 2.1 Roads and ground

- **Do:** draw lane dashes along each road’s direction, clear kerbs with rounded corners, and cracked paving slabs. Replace the litter loop in `drawProps()` with hashed scatter. Check where the lawn covers the old side road, both in the street and on the Map tab.
- **Done when:** no diagonal or converging line patterns remain, and roads read clearly above and below the houses.

### 2.2 House details

- **Do:** compare each house with its crop. Improve shingles, window depth, door, AC pipe, meter box, bins, mailbox and small sign. Keep the door, stairs and path on one centre line.
- **Done when:** a side-by-side screenshot shows the same parts in the same places. Lit and dark are obvious at a glance.

### 2.3 Night colour and light

- **Do:** move the grey-teal base toward the reference’s deep navy. Make window light and porch lanterns warm, lamp light cyan, with soft pools on grass and paving. Check that haze is not washing out contrast.
- **Done when:** lit windows and neon are the brightest things on screen, and Kira and enemies are still easy to see. No road reflections.

### 2.4 Rain

- **Do:** tune the two `rainLayers` in `district-data.js` so thin diagonal streaks are visible on a phone without hiding text or characters.
- **Done when:** you can see rain in a still screenshot and it looks calm in motion.

### 2.5 Street furniture

- **Do:** add manholes, drains, a hydrant, utility poles with drooping wires and the yellow hazard stripes near the lower corners. One or two kinds per pull request.
- **Done when:** nothing overlaps a door, path, relay or enemy, and wires do not hide Kira.

### 2.6 Neon shopfronts across the upper road

- **Do:** restyle the existing North Power Kiosk as a compact neon shopfront and the North Market Hall as a motel; retain the East Transit Depot as a dark sealed building. Add readable vertical neon, the motel's horizontal MOTEL panel and exterior AC unit, and relocate only the two existing decorative vending machines into the gap east of the motel. Do not move gameplay buildings or change the generation seed.
- **Done when:** enterable buildings are lit, sealed buildings are dark, the vertical/horizontal signs are readable, and the two vending machines occupy the upper frontage. Implementation is complete; proceed to the separate portrait owner review in step 2.7.

### 2.7 Owner review

- **Implemented portrait polish requested by the owner:** simplify both terrace-house roofs and shorten their chimneys to match the lit/unlit crop references; move utility wires into the clear lower street band and lift the corner hazard panels so they are visible without crossing house paths or Kira. Implementation is complete.
- **Owner acceptance (30 December 2026):** the owner accepted the portrait presentation and authorised Chapter 3. Landscape compatibility remains explicitly out of scope. A physical-device Brave/touch review has not been reported as completed and is not represented as having been performed.
- **Done when:** the owner says the portrait street looks right (completed 30 December 2026).

## Chapter 3: The other buildings

Most buildings are still flat grey boxes. Do **one building type per pull request**.

### 3.1 Flexible house drawing

- **Do:** let the shared house renderer take the actual width and height of a building. Preserve the 5×4 reference house at its original 80×64 logical-pixel geometry; scale the same composition for other footprints.
- **Done when:** before and after screenshots of the twin houses match, and 3×3 / 3×4 footprints render with a centred south-facing entrance. **Implemented 30 December 2026.**

### 3.2 Closed homes

- **Do:** convert sealed generated buildings in their sizes (for example 3×3, 3×4, 5×4): dark, curtained, no custom signs, some variation in roof and siding. Some have north doors, so handle those or leave them until designed.
- **Done when:** footprints and collision are unchanged and the houses are not all clones.

### 3.3 Enterable landmarks

- **Do:** redesign Station, Clinic and Archive one at a time, each recognisable by shape and details, lit because they can be entered. Keep their functional labels unless the owner says otherwise.
- **Done when:** INTERACT, entering and leaving work for each.

### 3.4 Cleanup

- **Do:** remove old building drawing code only after a search shows nothing uses it.
- **Done when:** tests pass and no screen changed.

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

**Done when:** every attack, spell and item works, and the buttons fit in portrait and landscape.

## Chapter 7: HUD, map and menus

- **7.1** Make the Map tab match the current street layout.
- **7.2** Restyle Crew, Log and event screens with the same colours.
- **7.3** Tidy the HUD and buttons. Keep touch targets at least 44 pixels and text readable.

**Done when:** each tab has been opened and checked on a phone.

## Chapter 8: New content, only with approval

Do not start until the owner has approved the graphics.

- **8.1** Ask what the owner wants next: a second district, more enemies, equipment, quests or story. Do not invent a direction.
- **8.2** For a second district, write a one-page plan first. Then add a new record in `district-data.js`, connect the exit with `destinationDistrictId`, keep IDs unique and stable, and add tests. First a walkable district, then enemies and relays, then rooms and quests.
- **Done when:** travel, saving and reloading work in both districts.

## If something breaks

- Blank screen: check the browser console for a missing import or wrong path.
- Old graphics after deploy: check the cache number and `ASSETS` in `sw.js`, then fully close and reopen the app.
- A test fails: find out why. Do not edit the expected value just to pass.
- Unsure: stop, say what is uncertain and ask.

## Deferred visual issue — fullscreen scaling

- **Owner report (29 December 2026):** when the game is put into browser fullscreen, rendered objects stretch vertically and lose their intended proportions.
- This is recorded for a future, separately authorised investigation. It has not been diagnosed or fixed. Do not bundle a fix into another roadmap step.
- This is distinct from landscape compatibility, which remains explicitly out of scope. The owner has approved the current portrait presentation, not the distorted fullscreen presentation.
