# Neon Ashes — AI handover

**Use:** compact project context for AI coders. Start at `AGENTS.md`, then read this file and inspect only task-relevant source. Source code wins if docs drift. Keep this file concise; update it with changes to architecture/contracts.

## Current status and next roadmap step (30 December 2026)

- Chapter 3 now follows the 30 December roadmap. The owner’s current direction is that all building entrances face south; no north-facing doors are wanted. PR #57 was closed unmerged and its branch retained as a code reference only.
- **Step 3.1 (flexible house drawing) established the configurable footprint and zero-based south-door-column contract.** Its original whole-composition scaling approach is superseded by the non-distorting modular implementation in Step 3.1b.
- **Step 3.2 (closed buildings) merged in PR #60:** `lower-east-housing` and `north-east-depot` now use the sealed terrace-house renderer with opaque curtains, no exterior sign and distinct roof-vent offsets. IDs, lot positions and footprints are unchanged; both entrances face south. Current-head CI passed 110/110 tests, including Playwright canvas-paint verification.
- Step 3.1b is complete and merged in PR #62. The modular terrace-house renderer supports widths 3–6, valid door columns and mirrored 3×4 layouts while preserving the original 5×4 lit/dark baseline. Step 3.3 is under review in PR #65: every generated lot requires a south-facing door, while preserving the original seeded side-order draw; the six named closed shells suppress exterior and map labels. A south-door outside spawn may share an exact protected street-route tile, but the footprint and threshold remain clear.
- Rendering contract: `draw-primitives.js` exposes elapsed `animationTime` in seconds. `main.js` keeps redraws at a fixed 12 Hz on all displays; rain drift, light pulses, and idle character poses on battle/event/crew screens use elapsed time rather than request-frame counts. Lighting rejects offscreen lights and lit surfaces before glow/clip work. Keep the existing palette unchanged.
- D-pad response: the visible inner arrow tips now register, with a 12px dead zone, 120ms first step and 235ms repeat. Hold, drag, release, direction hysteresis and pointer capture remain intact.


## Current presentation and repository identity

- The README's public play link is `https://neon-ashes-game.vercel.app`. The Vercel project is named `neon-ashes`; the older `prompt-game-test.vercel.app` alias remains attached for compatibility.
- The current demo still has one playable district. Floodline's visual implementation now includes the owner-requested step 2.7 portrait polish (house roofs/chimneys and lower street-fixture visibility); final owner portrait acceptance remains the next gate.
- The README embeds a current portrait gameplay capture at `docs/readme-screenshot.jpg`. It was captured at tile 5,7 using the repository screenshot tool with a 412×892 viewport at 2× device scale; it shows the new upper-road shop and motel frontage with Kira and the HUD.


- The Floodline implementation slices have merged: [6.1 roofs / PR #32](https://github.com/LinshyMiau/neon-ashes/pull/32), [6.2 dry matte ground / PR #33](https://github.com/LinshyMiau/neon-ashes/pull/33), [6.3 airborne rain / PR #34](https://github.com/LinshyMiau/neon-ashes/pull/34), and [6.4 street details and lighting / PR #35](https://github.com/LinshyMiau/neon-ashes/pull/35). The owner has reviewed the two house exteriors in portrait and says they look good; this records approval of their current exterior presentation.
- The current Floodline scene draws the specialised hero house with a broad shingled roof, siding, brick base and lit windows; its `copyOf` twin reuses the same house drawing with dark windows/curtains. The street uses dry matte asphalt (no authored puddles or road reflections), two restrained diagonal airborne-rain layers, subtle haze, one separate magenta `BAR` sign, two decorative cyan/magenta vending machines and low-intensity local lighting. Two streetlamp fixtures are also configured.
- The visual target remains a vertical 9:16 top-down neon-noir street: broad shingled house roofs, siding and brick bases, dark matte ground, crisp pixel shapes, restrained neon and subtle diagonal rain in the air. Do not reintroduce wet-road sheen, puddles or road-aligned reflections. Keep changes palette-driven and deterministic.
- The approved comparison image is `docs/reference.png`; judge visual work against it side by side. Field street rendering is zoomed 1.5x. The configured `streetScene.facades[]` twin uses `copyOf: 2`, so it reuses building 2 through the house renderer in its dark state and bypasses the standalone facade-sign treatment. `streetScene.signs[]` contains one separate magenta `BAR` sign. Streetlamp fixtures, point lighting, haze and both rain layers are already configured.
- **Owner review decision (29 December 2026):** portrait is the accepted orientation. The owner reports that the two house exteriors look good in the vertical view. The supplied landscape screenshot shows the interface compressed into a narrow strip at the top with an otherwise blank field; the owner explicitly does not require landscape compatibility, joking that they are “prejudiced against landscape gamers”. Treat landscape layout as out of scope, not as a blocker or acceptance criterion. Do not add landscape fixes unless the owner later changes this decision.
- **Step 2.1 (roads and ground) is implemented.** Road centre dashes follow their road axes; sidewalk kerbs have stepped, rounded ends; paving cracks and ground/litter scatter are deterministic and no longer arranged by simple arithmetic progressions. The Map tab paints the authored lawn over the old side-road footprint, matching the street view. Road/building coordinates, dry matte asphalt, and the portrait-only decision are unchanged. The project still has one playable district; the reusable registry and fixed-seed generation foundations do not themselves make a second district playable.
- **Step 2.2 (house details) is implemented.** The shared Floodline renderer now uses staggered shingle courses, recessed framed windows with projecting sills, a six-panel centred door and porch, and compact wall fittings (AC grille/pipe, meter, mailbox, address plaque and two bins). The copyOf twin keeps the same geometry and exterior fittings but uses opaque dark curtains without warm window glow. The entrance/stairs remain aligned to px + 40; footprint and district data are unchanged.
- **Step 2.3 (night colour and light) is implemented.** Floodline's exterior palette now leans deep navy/slate; existing lit windows and the porch lantern remain warm. Two restrained cyan streetlamp lights create clipped pools on the lawn, paths and sidewalks. Haze is reduced, actor colours are unchanged, and asphalt remains dry, matte and at zero light response. Visual review: the 412×892 portrait capture at 2× scale was inspected side by side with docs/reference.png.
- **Step 2.4 (rain) is implemented.** Floodline's two airborne layers now show 54 thin diagonal streaks in a still portrait view: a dimmer, shorter far layer and a brighter mid layer. Both move slowly at the five-frame render interval; haze, actors, UI text, road dryness and the no-reflection rule are unchanged.
- **Step 2.5 (street furniture, PRs 1 and 2)** adds two decorative manhole covers, one fire hydrant, two utility poles with two drooping overhead wires, and two yellow/black hazard-marked panels at the lower corners of the southern road. The existing two drains remain in place; stable IDs, world coordinates and pole-to-wire references are validated. All fixtures are palette-driven and cosmetic only; they do not change collision or gameplay.

- **Step 2.6 (upper-road neon frontage) is implemented.** The fixed-seed North Power Kiosk and North Market Hall shells use specialized shopfront/motel recipes; East Transit Depot remains dark and sealed. The kiosk has cyan OPEN and magenta 24H vertical signs. The motel has horizontal magenta and vertical cyan MOTEL signs plus an exterior AC unit. The two existing vending machines and their local light sources moved into the clear gap east of the motel; decorative clutter there is removed. The generation seed, building IDs, positions, footprints, gameplay buildings, doors and access states are unchanged. Generic building windows now follow access state: enterable buildings are lit; sealed buildings are dark. The offline cache is neon-ashes-v33.
- **Step 2.7 portrait polish (owner-requested, implemented):** both shared terrace-house exteriors now use six quieter shingle courses and short chimney stubs matching `docs/visual_ref_lit.png` and `docs/visual_ref_unlit.jpg`; the single recessed roof vent remains. Utility poles moved to world row 46 so both wire spans clear the lower generated buildings; their cores are brighter/thicker, and the yellow hazard panels moved to row 41. House paths (row 30–31) and Kira's route remain clear; poles, wires and panels are cosmetic only. Final owner portrait review is still outstanding.
- GitHub Actions `validate` runs Node 22 JavaScript syntax checks, `npm test`, and `npm run validate:assets`. Use the check result for the exact commit rather than carrying historical test or asset totals into these notes; rerun the checks after later edits.
- **Known visual issue (owner report, 29 December 2026):** entering browser fullscreen vertically stretches the rendered objects, making their proportions look wrong. This is not fixed or investigated. Keep it separate from the accepted portrait-only/landscape-out-of-scope decision; do not change canvas sizing, CSS, camera or rendering until the owner explicitly asks for this issue to be addressed.

## Constraints and decisions

- Static mobile-first game: HTML/CSS/vanilla browser JS. No runtime framework, bundler or build step. `package.json` contains development-only verification tools; nothing from it is shipped to the browser.
- JS is **native ES modules**; `index.html` loads only `js/main.js`. Imports are explicit, and only names used by another file are exported.
- Mutable bindings now live with their primary owners (`state.js`, `districts.js`, `battle.js`, `explore.js`, `input.js`, `main.js`) rather than in the general config file. The shared `state` object is still mutated by several systems; this is intentional for now, not full encapsulation.
- `initialize.js` is the composition root. `main.js` calls `initializeGame()`, which registers domain consumers in order, loads/normalises state, attaches dialog/input listeners, and presents the initial screen. Event subscriptions and browser listener attachment must use explicit, idempotent initialisers rather than script-load side effects.
- Modules import each other in cycles. That is safe only while evaluation-time code uses the leaf modules `config.js`, `events.js`, `district-data.js` and pure-data `render-theme.js`. Keep `render-theme.js` free of DOM/canvas access. Never import `main.js`. Vite and TypeScript are not used.
- Stable IDs identify districts, relays, hostile instances, buildings, exits, milestones and loot. Never use array position as identity.
- **Owner door-orientation decision (30 December 2026):** all building entrances must face south; no north-facing doors for now. The existing north-facing records on Archive and six closed buildings are temporary data to replace in Chapter 3. Do not preserve old local saves or offline caches for backward compatibility; do not add migrations or compatibility shims for them. A clean reset/version change is acceptable when needed. Verify the current game's paths, collision and interaction after changing door coordinates.
- Generated Floodline building lots use `doorSides:['south']`; previous generated records are discarded and rebuilt from the updated fixed-seed plan. Do not preserve old generated layouts or cached saves. Closed lots can set `showLabel:false` to omit exterior and map labels while retaining internal names.
- Keep state/gameplay mutation out of drawing modules. Drawers render current shared state.
- A small synchronous event bus carries `relayActivated`, `roomLootCollected`, `enemyDefeated`, `questCompleted` and `districtCompleted`. `progression.js` owns local rewards; `districts.js` owns area/chapter transitions; `quests.js` owns configurable objectives and rewards.
- Saves use `neon-ashes-save-v2`. Active-district progress is persisted once in `districtProgress[districtId]`; root arrays on `state` are runtime views only. `worldSpaceVersion` marks the fixed world-coordinate format. On first startup after this migration, `reconcileViewport()` converts legacy field coordinates using the saved `mapOffset`; it never reapplies that conversion. `rows` remains viewport geometry for room interiors, not district placement.

## Source map

| File | Source of truth / responsibility |
|---|---|
| `index.html` | DOM structure and the single module entry point |
| `styles.css` | Layout, responsive sizing, touch controls, dialogs |
| `js/config.js` | Logical canvas/viewport dimensions, fixed world bounds and DOM lookup helper `$` |
| `js/render-theme.js` | Shared neon-noir palette, app-shell colour tokens, material ramps and pure colour helpers |
| `js/render-theme-dom.js` | Explicit adapter that applies core palette tokens to CSS custom properties during startup |
| `js/render-math.js` | Pure clamping/interpolation and seeded procedural noise helpers |
| `js/render-camera.js` | Pixel-aware world bounds, screen-anchor framing and directional actor-follow camera conversion |
| `js/render-scene.js` | Canonical scene-layer order, layer validation and isolated pass dispatch |
| `js/data.js` | `characterSheets`, `Effect`, `Spell`, `Item`, `spellBook`, `itemCatalog`, `attackList`, `battleContext()` |
| `js/state.js` | `defaults()`; owns `state`/`screen`; save/load validation, per-district progress switching, HUD and `setScreen()` |
| `js/events.js` | `GAME_EVENTS`, synchronous `onGameEvent()` / `emitGameEvent()`; in-memory listeners |
| `js/progression.js` | `initializeProgressionEvents()`; owns relay/loot/enemy rewards, local progress IDs, journal and saves |
| `js/district-schema.js` | Pure district descriptor defaults and structural/coordinate/ID validation |
| `js/environment-archetypes.js` | Immutable building/prop visual recipes (including the decorative `vendingMachine`), legacy style mapping, specialised building blueprints and stable per-building presentation variants |
| `js/district-generation.js` | Pure seeded building/prop placement, protected gameplay clearances and walkability/connectivity validation |
| `js/scene-inspector-data.js` | Sandbox district template, candidate lots, protected routes and reproducible inspector layout configuration |
| `js/scene-inspector.js` | Development-only visual workbench, shared world rendering, atmosphere overlays and JSON export |
| `js/district-data.js` | Authored district descriptors, stable generation plans, compiled `DISTRICTS`, `DEFAULT_DISTRICT_ID`, `getDistrictById()` |
| `js/districts.js` | Owns active `buildings`, `relaySpots`, `HOSTILES`; area swapping, saves, exits, milestones and `initializeDistrictEvents()` |
| `js/quests.js` | Configurable district-bound or world-spanning quests; event matching, objective progress, prerequisites, rewards and `initializeQuestEvents()` |
| `js/explore.js` | Owns `facing`/`walkFrame`; reusable enemy types, movement/collision, doors, relays, room/field interactions and configured exits |
| `js/battle.js` | Owns `battle`/`battleCategory`; battle clock/actions/rewards/victory/defeat |
| `js/menus.js` | Field menu, bag, rest, help, dossiers; item/rest state changes |
| `js/input.js` | Owns pointer/repeat state; `initializeInput()` attaches pointer, keyboard and DOM listeners |
| `js/dialog.js` | `DialogueBox`, modal/choice dialogs; `initializeDialogUI()` attaches dialog listeners |
| `js/initialize.js` | Explicit, idempotent composition root: registers systems, loads state and initialises browser UI |
| `js/main.js` | Owns animation `frame`; application entry point, service-worker registration and animation loop |
| `js/draw-primitives.js` | Pixel drawing primitives, gradients, local glow and vignette effects |
| `js/draw-textures.js` | Deterministic material grain, optional moisture sheen, road-aligned neon light reflections and wet-surface marks |
| `js/draw-lighting.js` | Shared ambient tint, pulsing point-light halos, clipped material response, screen-space haze and vignette pass |
| `js/draw-environment.js` | Palette-driven terrain, street composition, generic building/prop drawing, standalone facade and saddle-roof treatment, street lamps, manholes, hydrants, utility poles/wires, hazard stripes and rain |
| `js/draw-actors.js` | Kira/enemy sprites, relay markers and configured exits |
| `js/draw-house.js` | Fixed-detail terrace-house renderer; composes roof, walls, windows, door, fittings and stairs from a pure width/door-column layout |
| `js/terrace-house-layout.js` | Pure width/height/door-column layout for terrace houses; defines fixed-size windows, door/frame, stair/rail bounds and roof/fitting positions |
| `js/draw-interiors.js` | Data-driven room palette styles, shell geometry, layout accents and named furniture fixtures; separate interactable/actor passes |
| `js/draw-world.js` | Field scene composition; dispatches named, coordinate-aware render layers |
| `js/draw-map.js` | District overview and objective |
| `js/draw-crew.js` | Party roster |
| `js/draw-journal.js` | Objective and event log |
| `js/draw-combat.js` | Battle scene |
| `js/draw-event.js` | Gate/chapter event scene |
| `js/draw-screens.js` | `render()` dispatcher |
| `sw.js` | Network-first fetch; cache is offline fallback; `ASSETS` |
| `manifest.webmanifest` | Installable-app metadata |
| `tests/gameplay.test.js` | VM-based gameplay/state logic regression tests (`node:test`; drawing and browser boundaries are stubbed) |
| `tests/district-schema.test.js` | District descriptor defaults, bounds, coordinates and stable-ID validation |
| `tests/initialization.test.js` | Explicit system registration order/idempotency regression |
| `tests/assets.test.js` | Import-graph/offline-manifest validator unit tests |
| `tests/render-theme.test.js` | Shared palette, material-token, colour-helper and no-renderer-hex contract tests |
| `tests/environment-archetypes.test.js` | Building archetype compatibility, deterministic windows and tile-local palette validation for props including vending machines |
| `tests/district-generation.test.js` | Seed repeatability, safe placement, protected route and reachability checks |
| `tests/render-scene.test.js` | Scene-layer ordering, validation and dispatch contract tests |
| `tests/render-foundation.test.js` | Camera bounds, coordinate transforms and deterministic procedural-math tests |
| `tests/buildings.test.js` | Playwright rendering regressions for modular terrace-house footprints, mirrored 3-wide entrances, fixed windows, closed façades and canvas-state restoration |
| `tests/browser.test.js` | Playwright browser tests for startup, tabs, interaction, combat, save/reload, offline startup, and street-scene roof/rain/prop/street-furniture pixel contracts |
| `tests/helpers/game-harness.js` | VM harness loading real gameplay scripts with browser/render boundaries stubbed |
| `tests/helpers/static-server.js` | Minimal HTTP server used only by browser tests |
| `scripts/validate-assets.js` | Follows module imports/re-exports/literal dynamic imports and checks the service-worker precache |
| `tools/screenshot.mjs` | Development-only Playwright screenshot capture; positions Kira and writes a 412×892 image at 2× scale |
| `package.json` | Pinned development-only Playwright and ES-module lexer dependencies/scripts |
| `.github/workflows/validate.yml` | JS syntax, gameplay/browser regression, import-graph and offline-cache validation |

**Loading:** the browser resolves the import graph from `js/main.js`. `initializeGameSystems()` registers consumers in the deliberate order progression → districts → quests, not as an import side effect.

### State ownership

Mutable bindings have primary owners and are reassigned only there: `state`/`screen` in `state.js`; `buildings`/`relaySpots`/`HOSTILES` in `districts.js`; `battle`/`battleCategory` (`setBattleCategory()`) in `battle.js`; `facing`/`walkFrame` in `explore.js`; pointer timers/direction in `input.js`; render `frame` (`advanceFrame()`) in `draw-primitives.js`. Systems still mutate properties on the shared `state` object.

### Rendering system

- `render-theme.js` is pure shared style data: its grouped `PALETTE` is the single source of truth for exterior, actors, interiors, screen and core app-shell colours; `MATERIALS` and `LIGHTING` provide reusable material and effect tokens. It must not access the DOM or canvas.
- `render-theme-dom.js` is the explicit DOM adapter. `initializeGame()` calls `applyRenderTheme()` once to publish `PALETTE.chrome` as CSS custom properties; `styles.css` consumes these for its base shell variables. CSS-only shadows, alpha overlays and fine interaction-state details remain local to the stylesheet.
- `draw-primitives.js` owns reusable canvas operations: pixel-snapped shapes/text plus gradients, radial light, glow and vignette helpers. Effects preserve canvas state with `save()`/`restore()`; `animationTime` is elapsed seconds advanced from the request-animation timestamp.
- `render-camera.js` is the active field camera in logical canvas pixels. `draw-world.js` derives it from the current district's world bounds and the player's world position; all world-space passes share its offset while lighting/atmosphere remain screen-space. It clamps focus at world edges, centres smaller worlds and exposes inverse coordinate transforms plus the visible world rectangle.
- `render-scene.js` owns the canonical layer order: background → environment → reflections → buildings → props → interactables → actors → lighting → atmosphere. It validates layer IDs/spaces and dispatches passes; `draw-world.js` wraps every pass in its own canvas save/restore boundary.
- Scene layers declare `space: 'world'` or `space: 'screen'`. Every world pass uses the same active camera offset; lighting and atmosphere render in screen space after the transformed content. This prevents a camera transform or canvas style from leaking between independent layers.
- Exterior and interior scenes share the same layer contract. Each room record selects a named palette style, sets shell spacing/insets and optional floor/wall features, and lists semantic furniture fixtures with tile-based positions. The renderer interprets those records in independent shell/furniture/interactable/actor passes; adding a room variant normally requires data and palette tokens, not new room-specific drawing code.
- District `rendering` data independently configures reflections, lighting (ambient tint, point lights and vignette) and atmosphere. Floodline keeps slow low-amplitude neon pulses/halos and a subtle lower-screen haze, with two restrained, steady diagonal rain layers. Its road reflections stay disabled for dry matte asphalt; generic district and room profiles can still opt into wet surfaces and reflections. Rooms use their own optional `room.rendering` profile and remain unaffected unless configured.
- Floodline's optional `streetScene` descriptor defines one decorative facade twin, lawns, a separate `BAR` sign, sidewalks, house approach paths, crossings, drains and two streetlamp fixtures. The twin uses `copyOf` to redraw building 2 with `lit:false`; `drawStreetFacade()` returns from that branch before the standalone facade's neon-sign and weathered-foundation treatment, so those generic details are not applied to the configured twin. The `BAR` sign is authored separately in `streetScene.signs`. Two decorative `vendingMachine` entries live in the district's ordinary `props[]` collection and are rendered in the later props pass; they have no interaction, inventory or save behaviour. Two additional low-intensity district point lights softly support their cyan/magenta screens. Floodline deliberately authors no puddles; its road-reflection pass is disabled and asphalt surface light response is zero, keeping the road dry and matte even while rain remains in the air. `drawStreetComposition()` draws the separately authored street fixtures; the district schema validates world-space street fixtures and generation protects decorative facade/light footprints from placement collisions.
- `render-math.js` provides deterministic seeded hashes and smooth value noise; use these for repeatable surface variation rather than `Math.random()` inside drawing code.
- `render-theme.js` owns immutable `MATERIALS` profiles for asphalt, pavement, concrete, facades, glass, metal, polished concrete, interior tile and timber. Profiles hold grain density/spacing, optional sheen, reflectivity and roughness.
- `draw-textures.js` applies deterministic, clipped grain through `drawMaterialSurface()`. Moisture sheen is opt-in via `wetness`; omitted wetness defaults to dry, matte surfaces. Floodline roads use asphalt with `wetness: 0` and `lightResponse: 0`; its district reflections pass is disabled, so no wet streaks or road-aligned neon reflections are drawn.
- `draw-lighting.js` culls lights outside the viewport and discards offscreen or non-responsive lit surfaces. It clips material response only where a visible light intersects a visible surface; broad illumination and the authored palette remain unchanged. `draw-world.js` derives surface rectangles from roads, building faces, lawns, paths, sidewalks and room floors using the same camera offset as geometry.
- `drawSaddleRoof()` is the two-plane helper for the standalone street-facade path (facades without `copyOf`); its ridge is horizontal, rear plane narrow, front plane modest and vent recessed. The specialised `floodline-street-house` hero and its configured twin do not use this helper: `drawBuilding()` routes the `street-house` form to `drawTerraceHouse()` in `draw-house.js`.
- `draw-actors.js` owns the shared Kira sprite used in the street and interiors. Keep her 3/4 top-down footprint tile-centred; `walkFrame` selects one of four presentation-only gait poses, and facing changes only the drawn view. Her signature scarf/hair accents live in `PALETTE.actors.kira`.
- `render-camera.js` exposes `createCamera()` for pure anchored world/screen transforms and `createFollowCamera()` for actor tracking with directional look-ahead. Larger worlds clamp at their edges; smaller worlds remain centred. Field framing places Kira slightly below centre and leans toward `explore.js` facing without altering actor/world coordinates.
- Keep renderers presentation-only. They may read game state and district data, but must not mutate gameplay state or invent separate colour systems. Use logical canvas coordinates; `config.js` owns the backing-store scale.

## Screenshot capture

- Run `node tools/screenshot.mjs [tile-x tile-y [output.png]]` after installing the pinned dependencies and Chromium (`npm ci` and `npx playwright install chromium`). The default position is tile `7,33`; without an output path, the PNG is written to the system temporary directory.
- The tool serves the repository through the existing test static server, blocks service workers, and captures a 412×892 mobile viewport at device scale 2. It sets `state.x` and `state.y` through a page-side dynamic import of `/js/state.js`, and exits non-zero if the page raises an uncaught error.
- This is development-only tooling. Do not add it to the game's entry point or `sw.js` offline precache.

## Scene inspector

- Open `/tools/scene-inspector.html` for the isolated authoring workbench. It uses a sandbox district rather than the live Floodline descriptor, and it does not write gameplay state or local saves.
- The inspector calls the real `generateDistrictLayout()` and shared `drawGround()`, `drawBuilding()` and `drawProps()` renderer. Its controls cover deterministic seed, building density/archetype set, prop density, colour wash, rain/fog/night, tile grid, gameplay markers and protected-route overlays.
- Export downloads a versioned JSON payload containing the seed/settings, generated district content, stats, semantic validation and reserved routes. The sandbox template and lot catalogue live in `scene-inspector-data.js`; add new authoring controls there only when they need to affect generated layout data.
- The workbench is intentionally not linked into the game HUD and is not part of the normal app entry point or service-worker precache. It is a development tool that requires network access to load its page and module.

## District layout generation and safety

- `district-generation.js` is pure authoring logic. `generateDistrictLayout(district,{seed,buildingLots,propZones,protectedRoutes,protectedAreas})` returns the fixed plus generated `buildings`/`props`, generated-only arrays, a validation report and placement counts; it never mutates the source descriptor. Repeating the same seed and specification produces the same result. Building lot IDs remain the stable source for generated building IDs (`generated:<districtId>:<lotId>`); use stable lot IDs when a generated district can be saved.
- Building lots define integer `x,y,w,h`, a stable string `id`, optional `archetypes`, `doorSides` (`north`/`south`) and `chance`. The seed controls lot order, occupancy, archetype choice and door orientation. Generated buildings are exterior shells without room gameplay; real doors/rooms and persistent content should remain explicit descriptor records.
- Prop zones define a stable ID, world rectangle, count, optional semantic `kinds` and `minSpacing`. Placement avoids roads, buildings, POI clearances and props already present. Unfilled prop quotas are reported rather than forcing unsafe placements.
- `validateDistrictLayout()` complements `validateDistrictDescriptor()`: it rejects overlapping buildings, buildings on roads, blocked/out-of-bounds door points and gameplay anchors/waypoints that cannot be reached from the district entry by four-direction movement. Entry, relays, hostiles, exits and building door points are included automatically; optional `protectedRoutes` and `protectedAreas` reserve authored corridors and set pieces. `district-data.js` runs this check for every loaded district before startup.
- Floodline is the first live fixed-seed generated district: `DISTRICT_GENERATION_PLANS['floodline-09']` in `district-data.js` authors named lots, prop zones, protected streets and clearances; the descriptor is compiled once at module load. The seed is content, not a runtime randomizer. Never change it casually after release.
- Generated shells use stable `generated:floodline-09:<lotId>` IDs, `access:'sealed'`, and no `room`; their shutters and interaction feedback explicitly communicate that they are decorative exteriors. Generated props avoid the sign strip above every building. The four original enterable buildings, numeric IDs, loot IDs, relays, hostiles, gate, milestones and quest targets remain authored and unchanged. Do not make generated shells persistent gameplay content without a deliberate save migration.
- Floodline movement bounds span the 32×48 world except its outer border. The authored street grid and protected routes keep entry, existing gameplay anchors and generated doorways connected.

## District descriptor contract

- `DISTRICT_SCHEMA_VERSION=1`. `defineDistrictDescriptor(record)` returns a normalized district record before it enters `DISTRICTS`: `chapter` defaults to 1, `header` and map title derive from the name, `rendering` defaults to an empty object, and the six content collections plus `map.roads` default to empty arrays.
- A descriptor requires a stable district ID/name, `world.cols/rows`, a `world.movementBounds` rectangle, an `entry` inside those movement bounds, and a `map.title`. Content positions and rectangles are checked against world dimensions. The entry, exterior door threshold/spawn, relays, hostiles and exits must also be reachable within movement bounds. Room interior spawn/exit and loot coordinates remain local to their viewport-sized room.
- IDs are unique within persisted collections (`buildings`, `relays`, `hostiles`, `exits`, `milestones`) and room loot IDs are unique across buildings. Props are decorative world positions and intentionally do not need save IDs. Invalid data throws during district-data module evaluation rather than leaving partially valid content in play.

## World/data contracts

- Geometry: logical viewport width `W=320`; `T=16` px tiles. Viewport `rows/H` still vary with orientation, but field geometry does not: the current world is 32×48 tiles (512×768 logical px), with Floodline movement bounds spanning x=1…30 and y=1…46; its original objective/room cluster stays central while the surrounding city blocks are now traversable. Each district descriptor is validated against `district-schema.js`: it defines `schemaVersion`, identity/chapter, `world={cols,rows,movementBounds}`, world-space `entry`, map roads, rendering profile and the `buildings`, `props`, `relays`, `hostiles`, `exits`, and `milestones` collections. World positions use absolute tile coordinates; `door.insideSpawn`, `door.insideExit` and room layout positions are viewport-relative interior coordinates. Optional collections and map roads default to empty arrays. The map fits the full district world independently of camera position. Canvas backing store is 2×; drawing uses logical coordinates.
- Graphics: the direction is code-drawn neon noir. All canvas renderer colours must come from the grouped palette in `render-theme.js`; do not add hex literals to `draw-*.js`. Building records keep `style` (`station`, `clinic`, `residential`, `archive`) for map/palette compatibility and specify a visual `archetype`. Generic lot generation uses `civic-office`, `medical-clinic`, `residential-block`, `records-annex`; specialised forms are excluded from `BUILDING_ARCHETYPE_IDS` so the generator cannot choose them accidentally. `floodline-street-house` is the specialised 5×4 hero form (`form: 'street-house'`, south-facing entrance, `sign: null`). `drawBuilding()` passes its logical-pixel footprint and zero-based south-entry door column to `drawTerraceHouse()` in `draw-house.js`. `draw-house.js` composes the façade from `createTerraceHouseLayout()` in `terrace-house-layout.js`; it keeps windows, door and fittings at authored pixel dimensions while extending roof, siding and brickwork to the footprint. Layouts cover widths 3–6; 3×3 has a compact vertical arrangement. Three-wide houses use an outer-tile entrance, a 21px opposite window assembly, a 10px door leaf with a 3px outer-wall reveal, and two trimmed rails. The original 5×4 lit/dark composition remains pixel-identical. The `lit` argument changes the window glow/curtains; the roof remains solid, with no proximity-triggered fade or cutaway. `validateBuildingArchitecture()` validates its footprint and entrance geometry. Generic shells use their own archetype roof/facade recipes; `drawSaddleRoof()` belongs to the separate standalone street-facade path and is not the hero-house renderer. `environment-archetypes.js` owns immutable generic roof/facade recipes, window layouts and prop element recipes; missing generic building archetypes can still resolve through the legacy style map. Props use semantic `kind` values (`planter`, `container`, `litSign`, `crate`, `relaySign`, `vendingMachine`), never numeric tone/type indices. Floodline's two vending machines are decorative street props with palette-driven cyan/magenta screen glow; they do not add interactions or inventory systems. District `rendering` data configures reflections, lighting and atmosphere by palette-token path. Reuse `draw-primitives.js`, `draw-textures.js` and `draw-lighting.js`; use `render-scene.js` for pass ordering and `render-camera.js` when world bounds expand. Do not use frame-random procedural detail or add a build step.
- `buildings[]` (each record in `district-data.js`): `id,x,y,w,h,name,roomName,exteriorLabel,mapLabel,style,archetype,door,room?`. `style` is still the map palette key; `archetype` selects the roof/facade/window/sign recipe or a specialised form. The renderer accepts legacy style-only records for compatibility. `floodline-street-house` requires a south-facing entrance threshold at `y + h` and an outside spawn one tile further south; use `validateBuildingArchitecture()` when adding another specialised footprint. `style` must exist in both `PALETTE.exterior.buildings.styles` and `PALETTE.screens.map.buildingStyles`. `door={threshold,outsideSpawn,insideSpawn,insideExit}`; each point is `{x,y}`. Keep `threshold` even without a room (renderers use it). Optional `room.encounter={enemy,reward,trigger:{x,y},position:{x,y}}`; `room.loot={id,x,y,credits,journal}`.
- `props[]` uses `{x,y,kind}` with a supported semantic kind exported as `PROP_KINDS` from `draw-environment.js`. `rendering` is a district-owned optional profile: `reflections`, `lighting` and `atmosphere` settings are independently enabled/configured; colour values are palette paths (for example `glassReflection`, `neonCyan`, `exterior.rain`). Coordinates in lighting use logical canvas pixels. Room-level `room.rendering` overrides the district profile for interiors.
- `relays[]` (each district record, exposed at runtime as `relaySpots`): `{id,x,y,name}`. `activeRelays` stores IDs. Counts/HUD/map/journal/gate visual derive from this list; never hard-code totals.
- `ENEMIES` (`explore.js`): reusable enemy types (`name,kind,hp,attack`, optional `reward,boss`). Each district's `hostiles[]` places instances (`id,enemy,x,y,reward`); `enemy` references an ENEMIES key.
- Save progress is ID-based inside `districtProgress[districtId]`: `activeRelays`, `defeatedHostiles`, `cleared` (building IDs), `looted` (loot IDs) and `completedMilestones`; `room` stores the active building ID. Keep IDs stable or that district's progress is discarded on load.
- Add ordinary content as a descriptor in `district-data.js`; `defineDistrictDescriptor()` applies safe collection defaults and validates its shape before the game starts. Invalid bounds, world coordinates, missing required door/exit data or duplicate content IDs fail during module evaluation. New enemy visual kinds, room mechanics/art, interaction types or boss behaviour still need code.

## Domain events

- `events.js` exposes only declared `GAME_EVENTS`; use `onGameEvent(name, listener)` (returns an unsubscribe function) and synchronous `emitGameEvent(name, payload)`. Listeners run in registration order; listener errors propagate. No wildcard topics, async queue, retries or event persistence.
- Payloads: `relayActivated={districtId,relayId}`; `roomLootCollected={districtId,buildingId,lootId}`; `enemyDefeated={districtId,enemyName,reward,roomId?,hostileId?,isBoss,districtExitId?}`; `questCompleted={districtId,questId,rewards}`; `districtCompleted={districtId,chapter}`. Internal gameplay publishers must supply `districtId`.
- `explore.js` emits relay/loot events. `battle.js` emits enemy-defeated. Consumers reject events without a known district ID or from a different active district. `progression.js` owns local journal/reward/progress writes. `districts.js` consumes events after progression and applies configured chapter milestones/completion. `quests.js` can scope a quest to a `districtId` or omit it for a world-spanning quest.
- `QUESTS` in `quests.js` is the content source of truth. Each quest defines stable `id`, optional `districtId`, `requires`, event-based `objectives` (`event`, optional payload `match`, `target`, optional `uniqueBy`) and `rewards` (`credits` or inventory `item`). Omit `districtId` for a world-spanning quest. Objectives can listen to any `GAME_EVENTS` topic; with `uniqueBy`, repeated IDs are deduplicated, otherwise each matching event counts once. Prerequisites gate completion, not event recording. District-bound quests complete only while their owning district is active; ready quests are checked again on district entry.
- `questProgress` stores counts and seen event IDs; `completedQuests` stores completed quest IDs. Both are validated and saved. `QUEST_COMPLETED` includes the owning district ID and is emitted after rewards are granted. The journal and map show the active quest/objective progress.
- Add new domain events by defining the name in `GAME_EVENTS`, emitting it at the point the gameplay fact occurs, subscribing in the appropriate consumer, and adding a regression test. Do not move event-specific progression writes back into exploration/battle.
- Event listeners are installed by `initializeGameSystems()` at application startup in the order progression → districts → quests. Keep each subsystem initialiser idempotent; never register listeners during script evaluation, per-frame loops or repeated gameplay actions.

## Current limitations / traps

- One playable district is currently configured. The reusable registry, per-district save model, exit rules and chapter milestones are in place, but Floodline's destination is `null` because there is no second playable district yet. Add a new `DISTRICTS` record and set the source exit's `destinationDistrictId` to connect it.
- Room geometry and furnishing are data-driven. `room.style` selects `PALETTE.interiors.styles`; `room.layout` controls shell seams and optional palette-coloured floor/wall features in tile units; `room.furniture[]` uses exported `ROOM_FURNITURE_KINDS` and supports bottom-anchored or top-anchored placements. Add a new fixture kind only when a genuinely new visual primitive is needed.
- Screens: `field,map,crew,journal,battle,event`. `setScreen()` is in `state.js`; `render()` dispatch is in `draw-screens.js`.
- Buildings require INTERACT beside the threshold; walking into a doorway does not enter. Uncleared rooms start their encounter on entry. Loot/exit also require INTERACT near configured positions.
- Roaming hostiles trigger within Chebyshev distance 2; defeated instances are tracked by ID.
- Map is an overview, not a playable area. Field MENU contains BAG, REST and HELP. SCAN is not a separate action; INTERACT handles world objects.
- D-pad tuning in `input.js`: dead zone 12px, radius 43px, first-step delay 120ms, repeat 235ms, direction hysteresis 8px. Press/hold an arrow, drag to change direction, and release or return to the neutral centre to stop. Test touch changes on a real phone.
- Save loading filters IDs against current definitions. Renaming/removing IDs drops related progress. Clearing browser cache alone may not clear localStorage; clear site data for a fresh run.

## Change and validation rules

1. Inspect latest `main` and relevant implementation; branch from current main.
2. Follow this source map; avoid duplicate sources of truth and unrelated refactors.
3. New JS file: import it where used, add `/js/...` to `sw.js` `ASSETS`, update this map.
4. Update `NOTES.md` in the same PR when module ownership, data/IDs, saves, controls, progression, loading, cache or validation changes.
5. Run `npm install`, `npx playwright install chromium`, `npm test` and `npm run validate:assets` (Node 22). Do not record a fixed suite total here; use the output and CI result for the exact revision.
6. The browser suite covers startup/errors, navigation, relay interaction, combat, persistence/reload and service-worker offline startup. The asset validator follows static imports, re-exports and literal dynamic imports recursively when module entry points are introduced.
7. Test the Vercel preview in mobile Brave for affected flows; check portrait/landscape if layout/coordinates change. Automated Chromium does not replace real-device touch verification.

## Gameplay regression tests

- Run locally: `npm install`, `npx playwright install chromium`, `npm test`, `npm run validate:assets` (Node 22). The browser test tooling is development-only.
- The harness runs the real `config`, `data`, `state`, `events`, `explore`, `battle`, `progression`, `district-data`, `districts`, `quests`, `initialize` and `menus` files in one Node VM scope with `import`/`export` removed, so it does not catch missing imports. It calls the explicit initialiser and `load()`.
- Canvas drawing, DOM layout, dialogs, touch listeners and render dispatch are stubbed in the VM harness. It exercises game logic but does not validate browser imports or rendering; the separate Playwright suite runs the actual browser app and still does not replace a real-device touch test.
- Gameplay coverage includes content/quest registry integrity; event order/unsubscribe/unknown names; strict district-event isolation and duplicate enemy-reward prevention; district progress isolation, switching and single-source save persistence; chapter milestones/transitions; district/world quest progress, prerequisite timing, deduplication and rewards; relay/gate progression; hostile trigger/reward/persistence; room encounter/clear/loot/exit; save filtering/clamping; spell effects/guard; battle victory/defeat; field items/rest; collision/world bounds; and portrait world geometry.
- Separate initialisation test verifies that script evaluation registers no domain listeners and that subscriber ordering/idempotency is preserved. Asset tests exercise transitive module imports, re-exports, literal dynamic imports and missing-precache detection.
- When fixing a bug, add a focused failing regression test first where practical, then the fix. Keep tests deterministic; control randomness/time explicitly when a rule depends on them.


## Browser integration tests

- Browser tests use Playwright with Chromium against a minimal local HTTP server; the game remains a static client app with no runtime dependencies.
- The suite verifies clean startup/canvas/HUD, tab navigation, real relay interaction and save reload, movement-triggered combat/action selection, and service-worker offline startup.
- `tests/render-theme.test.js` checks the grouped immutable palette, safe hex-to-RGBA conversion and absence of hard-coded hex values in canvas renderers.
- `tests/render-scene.test.js` checks canonical layer ordering, invalid/duplicate layer rejection and failure propagation.
- Browser data-contract checks ensure every building/prop style and district render-profile colour token resolves against the shared palette. Interior integration checks render every configured room style, layout and furniture list.
- `tests/render-foundation.test.js` checks edge clamping, small-world centring, coordinate round-trips, pixel snapping and deterministic procedural noise.
- The asset validator follows the module graph from the entry script in HTML (imports, re-exports, literal dynamic imports). It rejects unresolved/bare/external imports and dynamic import globs. Every runtime module must exist, be precached once, and no stale JavaScript cache entries may remain.
- Browser tests reach game internals with `await import('/js/<file>.js')` inside `page.evaluate`.
- Browser tests run in CI Chromium. They do not simulate every mobile-browser quirk or replace a Brave-on-phone check.

## Run/deploy

- Local: repo root → `python3 -m http.server 8000` → `http://localhost:8000`. Do not use `file://`.
- Vercel production: `https://neon-ashes-game.vercel.app`; PR branches get previews; merge to `main` for production.
