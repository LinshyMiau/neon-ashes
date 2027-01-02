# Neon Ashes — AI handover

**Use:** compact project context for AI coders. Start at `AGENTS.md`, then read this file and inspect only task-relevant source. Source code wins if docs drift. Keep this file concise; update it with changes to architecture/contracts.

## Current status (2 January 2027)

- Modular building-generator Steps 1–4 are merged (PRs #88, #89, #91 and #92). Post-merge visual corrections are isolated in build/building-generator-fixes; do not merge its PR without Gamemaker approval.
- The 5×4 terrace-house baseline and its copy-only twin are no longer pixel-locked. Shared procedural changes may and should apply to them as well as every other authored or generated building.
- Old building art cleanup steps 1 (kit), 2 (closed houses), 3 (Kiosk and Market Hall), 4 (Station), 5 (Clinic) and 6 (Archive) are merged. Step 7 (legacy shell removal) is implemented as a separate review PR.
- D-pad settings: 14px dead zone, 43px radius, 120ms first-step delay, 235ms repeat and 8px direction hysteresis. Hold, drag, release and pointer capture remain supported.
- The demo currently has one playable district.

## Procedural roofscape and exterior equipment

- js/terrace-house-layout.js owns shared measured roof, wall, window, door, steps and fittings geometry for authored and generated houses. The 5×4 house and its twin use these same paths; there is no pixel-locked footprint branch.
- BUILDING_RECIPES in js/building-kit.js explicitly declares roofEquipment for every recipe. An empty array is an intentionally bare roof. Width alone never creates chimneys or vents.
- BUILDING_PART_REGISTRY in js/building-kit.js owns measured bounds and draw functions for roof, wall, windows, door, fittings and steps. BUILDING_KIT_PARTS remains a draw-only compatibility export.
- BUILDING_THEMES owns ordered registered parts, palette and roof-surface style; recipes select a theme while retaining roof equipment, frontage, fitting and layout data. resolveBuildingKitTheme() validates theme selection.
- Optional district theme overrides live at district.rendering.buildingThemes[recipe.id] and accept a registered theme name or theme object; the dispatcher passes the same override to street-house and building-kit renderers. Missing/empty maps preserve the recipe default.
- resolveBuildingKitFrontage() includes the porch landing, treads, rails and raised rail posts as fitting obstacles. Required wall AC units must remain placed and clear those obstacles.
- Full-size street-house layouts reserve the two outside wall channels for shared downpipes; the common window layout keeps both pipes outside the window assemblies.
- Roof finish families are theme-driven: shingles/courses for residential, parapet seams for civic/commercial roofs, corrugation for industrial roofs. Deterministic wear is derived from layout dimensions, never frame-time randomness.
- The authored 5×4 house and copy-only twin use the same selected theme and shared measured parts.
- resolveBuildingKitRoofEquipment(recipe, layout) converts normalized component anchors and measured pixel dimensions into roof-zone bounds, rejecting unknown parts, out-of-zone placements, equipment overlaps and platform-canopy collisions.
- Reusable roof equipment is registered in ROOF_EQUIPMENT_RENDERERS; components draw their own bases, mounts, shadows, casing, glazing, grills or service details. ROOF_EQUIPMENT_MATRIX exposes the per-recipe selection.
- Wall-mounted condensers use the wallLow frontage slot. The resolver searches free wall rectangles around windows, doors, downpipes, lamps and previously placed parts; a required AC must resolve or rendering fails loudly.

## Shared district visual styles and environment workbench

- js/district-styles.js is the pure-data source for five coordinated district styles (Old Quarter, Civic Spine, Industrial Basin, Night Market and Transit Edge), five material palettes, five environment zones and their independent resolver.
- A district may opt into rendering.visualStyle with {presetId, architectureId, paletteId, zoneId}. A preset supplies all three defaults; architecture, palette and zone can then be overridden independently. drawBuilding() passes that selection through the same measured kit and terrace-house renderers.
- Architecture is not a recipe/form: architecture selects roof profile, roof finish, facade surface and reusable structural grammar; each recipe still owns its form, measured layout, equipment and frontage.
- Legacy per-recipe palette/surface defaults remain the game default until a district explicitly selects rendering.visualStyle. The development gallery selects styles explicitly to compare the new materials and structure without silently changing Floodline.
- The gallery environment test block is development-only. Its paving seams, ground, road marking and prop grammar are generated from the selected zone; material colours come from the same selected palette as its sample building. It does not mutate districts, gameplay or saves.
- When shipped rendering assets change, increment CACHE in sw.js, then run npm test and npm run validate:assets.

## Current presentation and repository identity

- Public play URL: `https://neon-ashes-game.vercel.app`. The Vercel project is `neon-ashes`; the older `prompt-game-test.vercel.app` alias remains attached.
- The README gameplay capture is `docs/readme-screenshot.jpg`, captured 2 January 2027 at tile (7,33): 412×892 portrait viewport, 2× device scale (824×1784 image).

## Visual constraints

- The required view is portrait-first (9:16); landscape compatibility is out of scope unless the Gamemaker changes that decision.
- Keep the street neon-noir and code-drawn: broad shingled roofs, dry matte asphalt, diagonal airborne rain and restrained local lighting. Do not add puddles, wet-road sheen or road-aligned reflections. Keep the existing palette and use deterministic, palette-driven detail.
- Use `docs/reference.png` as the approved visual comparison. Inspect actual screenshots; successful capture alone is not visual review.
- Fullscreen and browser-viewport resizing are handled in `js/config.js`: a `ResizeObserver` updates the portrait canvas backing height to match the stage aspect ratio, rounded to one backing pixel. Logical `rows` remains fixed because room layouts and saves depend on it. `tests/browser.test.js` checks the canvas ratio after multiple viewport resizes.

## Constraints and decisions
- Static mobile-first game: HTML/CSS/vanilla browser JS. No runtime framework, bundler or build step. `package.json` contains development-only verification tools; nothing from it is shipped to the browser.
- JS is **native ES modules**; `index.html` loads only `js/main.js`. Imports are explicit, and only names used by another file are exported.
- Mutable bindings now live with their primary owners (`state.js`, `districts.js`, `battle.js`, `explore.js`, `input.js`, `main.js`) rather than in the general config file. The shared `state` object is still mutated by several systems; this is intentional for now, not full encapsulation.
- `initialize.js` is the composition root. `main.js` calls `initializeGame()`, which registers domain consumers in order, loads/normalises state, attaches dialog/input listeners, and presents the initial screen. Event subscriptions and browser listener attachment must use explicit, idempotent initialisers rather than script-load side effects.
- Modules import each other in cycles. That is safe only while evaluation-time code uses the leaf modules `config.js`, `events.js`, `district-data.js` and pure-data `render-theme.js`. Keep `render-theme.js` free of DOM/canvas access. Never import `main.js`. Vite and TypeScript are not used.
- Stable IDs identify districts, relays, hostile instances, buildings, exits, milestones and loot. Never use array position as identity.
- **Gamemaker door-orientation decision (30 December 2026):** all building entrances must face south; no north-facing doors for now. The existing north-facing records on Archive and six closed buildings are temporary data to replace in Chapter 3. Do not preserve old local saves or offline caches for backward compatibility; do not add migrations or compatibility shims for them. A clean reset/version change is acceptable when needed. Verify the current game's paths, collision and interaction after changing door coordinates.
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
| `js/district-styles.js` | Pure data for coordinated district styles, independent architecture/palette/zone selectors and environment material profiles |
| `js/render-theme-dom.js` | Explicit adapter that applies core palette tokens to CSS custom properties during startup |
| `js/render-math.js` | Pure clamping/interpolation and seeded procedural noise helpers |
| `js/render-camera.js` | Pixel-aware world bounds, screen-anchor framing and directional actor-follow camera conversion |
| `js/render-scene.js` | Canonical scene-layer order, layer validation and isolated pass dispatch |
| `js/data.js` | `characterSheets`, `Effect`, `Spell`, `Item`, `spellBook`, `itemCatalog`, `attackList`, `battleContext()` |
| `js/state.js` | `defaults()`; owns `state`/`screen`; save/load validation, per-district progress switching, HUD and `setScreen()` |
| `js/events.js` | `GAME_EVENTS`, synchronous `onGameEvent()` / `emitGameEvent()`; in-memory listeners |
| `js/progression.js` | `initializeProgressionEvents()`; owns relay/loot/enemy rewards, local progress IDs, journal and saves |
| `js/district-schema.js` | Pure district descriptor defaults and structural/coordinate/ID validation |
| `js/environment-archetypes.js` | Immutable kit-backed building archetypes and prop recipes (including decorative `vendingMachine`); every building declares its recipe and entrance side |
| `js/district-generation.js` | Pure seeded kit-archetype building/prop placement, protected gameplay clearances and walkability/connectivity validation |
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
| `js/draw-environment.js` | Palette-driven terrain and street fixtures, kit-only building dispatch, copyOf terrace-house twin, props, street lamps, manholes, hydrants, utility poles/wires, hazard stripes and rain |
| `js/draw-actors.js` | Kira/enemy sprites, relay markers and configured exits |
| `js/draw-house.js` | Terrace-house recipe compositor; selects pixel-sized building-kit parts and restores the caller canvas state |
| `js/building-kit.js` | Pixel-sized roof, facade, window, door, fittings and step renderers; measured recipes, material surfaces and structural profiles |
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
| `tests/environment-archetypes.test.js` | Kit-only building archetypes, south-door validation and tile-local palette validation for props including vending machines |
| `tests/district-generation.test.js` | Seed repeatability, safe placement, protected route and reachability checks |
| `tests/render-scene.test.js` | Scene-layer ordering, validation and dispatch contract tests |
| `tests/render-foundation.test.js` | Camera bounds, coordinate transforms and deterministic procedural-math tests |
| `tests/buildings.test.js` | Playwright fit checks for every district building, kit recipe, configured footprint and named sign/fitting slot; modular terrace-house and visual regressions |
| `tests/browser.test.js` | Playwright browser tests for startup, tabs, interaction, combat, save/reload, offline startup, and street-scene roof/rain/prop/street-furniture pixel contracts |
| `tests/gallery.test.js` | Playwright coverage for the full building recipe/footprint/door matrix, district style presets/overrides, environment preview, zoom navigation and high-resolution PNG export |
| `tests/helpers/game-harness.js` | VM harness loading real gameplay scripts with browser/render boundaries stubbed |
| `tests/helpers/static-server.js` | Minimal HTTP server used only by browser tests |
| `scripts/validate-assets.js` | Follows module imports/re-exports/literal dynamic imports and checks the service-worker precache |
| `tools/district-environment-preview.js` | Development-only deterministic street-block generator driven by shared district palette and zone data |
| `tools/screenshot.mjs` | Development-only Playwright screenshot capture; positions Kira and writes a 412×892 image at 2× scale |
| `tools/gallery.html`, `tools/gallery.css`, `tools/gallery.js` | Dev-only building workbench with coherent district styles, independent architecture/palette/zone controls, generated environment preview, fit matrix and aspect-safe zoom; excluded from game service-worker precache |
| `package.json` | Pinned development-only Playwright and ES-module lexer dependencies/scripts |
| `.github/workflows/validate.yml` | JS syntax, gameplay/browser regression, import-graph and offline-cache validation |

**Loading:** the browser resolves the import graph from `js/main.js`. `initializeGameSystems()` registers consumers in the deliberate order progression → districts → quests, not as an import side effect.

### State ownership

Mutable bindings have primary owners and are reassigned only there: `state`/`screen` in `state.js`; `buildings`/`relaySpots`/`HOSTILES` in `districts.js`; `battle`/`battleCategory` (`setBattleCategory()`) in `battle.js`; `facing`/`walkFrame` in `explore.js`; pointer timers/direction in `input.js`; render `frame` (`advanceFrame()`) in `draw-primitives.js`. Systems still mutate properties on the shared `state` object.

### Rendering system
- Building-kit layout derives the roof's lower trim edge first, then places wall, window and door geometry inside the wall band. Three-tile-deep buildings use a shallower roof and keep the standard 22px window. Recipes cannot override windowY.
- Step 3 roof-equipment debt is resolved in PR #91: every recipe declares its equipment, placements are measured against the roof zone, and the default width-driven chimney/vent stubs are gone. Step 4 themes own the underlying shingle, parapet or corrugated surface independently of those attachments.

- Clinic/archive wall lamps use the shared outlined wall-sconce renderer; keep the small warm lens inside a visible housing rather than drawing a flat yellow glow block. Ground relay markers are separate objective cues.
- Building-kit frontage details use named slots (roofSign, doorAwning, besideDoorLeft, besideDoorRight, wallLow, and platformCanopy), not per-recipe pixel coordinates. resolveBuildingKitFrontage() derives placement from roof/wall/window/door bounds; a fitting may shrink to available space, optional fittings are omitted, and required fittings fail the fit check when they do not fit. resolveBuildingKitFittings() also reports fixed terrace-house and utility fittings for test coverage. Explicit layeredWith relationships document intentional/preserved overlaps; the Station canopy derives its top from the roof bottom and support feet from the building ground band.


- The building kit also serves the six named closed Floodline shells through explicit closed-building archetypes and recipe-selected dark palettes; stable building IDs choose repeatable roof-vent offsets. Their generated lot IDs, coordinates, south-facing doors and hidden labels remain unchanged.
- North Power Kiosk and North Market Hall are specialized building-kit archetypes. Their shopfront and motel recipes define dark sealed glazing and fittings plus exactly one neon sign apiece; the kiosk keeps cyan OPEN, and the motel keeps magenta MOTEL. Recipe frontage data is rendered by the shared fittings part, not by per-building branches. Both lots retain their original IDs, footprints and south doors.
- Old Station Office now resolves to the shared building kit through a dedicated station recipe. Its roof/wall details and canopy, clock, departure board and STATION plaque are recipe-driven; the existing 6×3 footprint, south door, room, encounter and loot data are unchanged.
- Medical Clinic remains in the generated-archetype pool but now resolves to a shared six-part kit recipe and dedicated palette. The recipe keeps a skylight/vent, four narrow lit windows, striped awning, recipe-lit CLINIC lightbox with medical cross, wall lamp and south-facing kit door; fixed Clinic room/encounter/loot data is unchanged.
- Records Annex remains in the generated-archetype pool and now resolves to a lit six-part archive kit recipe with solar panels, ducting, pilasters, wall lamp and ARCHIVE plaque. Its fixed building keeps ID 3, 5×4 footprint, south-facing door, recordsArchive room, Husk encounter and room3 loot.
- All compiled and generated buildings now require an explicit kit recipe; no style-only fallback or generic shell renderer remains. The environment renderer dispatches only to the six-part kit or terrace-house compositor, and the scene inspector exposes kit-backed archetypes only. The one street-scene twin is copyOf-only.
- `render-theme.js` is pure shared style data: its grouped `PALETTE` is the single source of truth for exterior, actors, interiors, screen and core app-shell colours; `MATERIALS` and `LIGHTING` provide reusable material and effect tokens. It must not access the DOM or canvas.
- `render-theme-dom.js` is the explicit DOM adapter. `initializeGame()` calls `applyRenderTheme()` once to publish `PALETTE.chrome` as CSS custom properties; `styles.css` consumes these for its base shell variables. CSS-only shadows, alpha overlays and fine interaction-state details remain local to the stylesheet.
- `draw-primitives.js` owns reusable canvas operations: pixel-snapped shapes/text plus gradients, radial light, glow and vignette helpers. Effects preserve canvas state with `save()`/`restore()`; `animationTime` is elapsed seconds advanced from the request-animation timestamp.
- `render-camera.js` is the active field camera in logical canvas pixels. `draw-world.js` derives it from the current district's world bounds and the player's world position; all world-space passes share its offset while lighting/atmosphere remain screen-space. It clamps focus at world edges, centres smaller worlds and exposes inverse coordinate transforms plus the visible world rectangle.
- `render-scene.js` owns the canonical layer order: background → environment → reflections → buildings → props → interactables → actors → lighting → atmosphere. It validates layer IDs/spaces and dispatches passes; `draw-world.js` wraps every pass in its own canvas save/restore boundary.
- Scene layers declare `space: 'world'` or `space: 'screen'`. Every world pass uses the same active camera offset; lighting and atmosphere render in screen space after the transformed content. This prevents a camera transform or canvas style from leaking between independent layers.
- Exterior and interior scenes share the same layer contract. Each room record selects a named palette style, sets shell spacing/insets and optional floor/wall features, and lists semantic furniture fixtures with tile-based positions. The renderer interprets those records in independent shell/furniture/interactable/actor passes; adding a room variant normally requires data and palette tokens, not new room-specific drawing code.
- District `rendering` data independently configures reflections, lighting (ambient tint, point lights and vignette) and atmosphere. Floodline keeps slow low-amplitude neon pulses/halos and a subtle lower-screen haze, with two restrained, steady diagonal rain layers. Its road reflections stay disabled for dry matte asphalt; generic district and room profiles can still opt into wet surfaces and reflections. Rooms use their own optional `room.rendering` profile and remain unaffected unless configured.
- Floodline's optional `streetScene` descriptor defines one decorative terrace-house twin, lawns, a separate `BAR` sign, sidewalks, house approach paths, crossings, drains and two streetlamp fixtures. A facade must use `copyOf` to reference a building in the same district; the twin redraws building 2 with `lit:false`. The schema rejects standalone style-based facade records, and the renderer rejects a missing copy source. The `BAR` sign is authored separately in `streetScene.signs`. Two decorative `vendingMachine` entries live in the district's ordinary `props[]` collection and are rendered in the later props pass; they have no interaction, inventory or save behaviour. Two additional low-intensity district point lights softly support their cyan/magenta screens. Floodline deliberately authors no puddles; its road-reflection pass is disabled and asphalt surface light response is zero, keeping the road dry and matte even while rain remains in the air. `drawStreetComposition()` draws the separately authored street fixtures; the district schema validates facade source references and stable IDs, positions and dimensions.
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
- Graphics: the direction is code-drawn neon noir. All canvas renderer colours must come from the grouped palette in `render-theme.js`; do not add hex literals to `draw-*.js`. Building records keep `style` (`station`, `clinic`, `residential`, `archive`) for map/palette compatibility and specify a visual `archetype`. Generic lot generation uses civic-office, medical-clinic, residential-block and records-annex; the named Station uses the specialised rail-station frontage (platform canopy, clock and timetable), excluded from BUILDING_ARCHETYPE_IDS along with other one-off forms so procedural lots cannot become landmarks accidentally. `floodline-street-house` is the specialised 5×4 hero form (`form: 'street-house'`, south-facing entrance, `sign: null`). `drawBuilding()` passes its logical-pixel footprint and zero-based south-entry door column to `drawTerraceHouse()` in `draw-house.js`. `draw-house.js` composes the `terrace-house` data recipe from pixel-sized roof, wall, window, door, fittings and step parts in `building-kit.js`. `createTerraceHouseLayout()` in `terrace-house-layout.js` supplies separate pixel geometry for each part while keeping fixed architectural details at authored dimensions and extending continuous roof, siding and brickwork to the footprint. Layouts cover widths 3–6; 3×3 has a compact vertical arrangement. Three-wide houses use an outer-tile entrance, a 21px opposite window assembly, a 10px door leaf with a 3px outer-wall reveal, and two trimmed rails. The 5×4 lit/dark composition was formerly pixel-locked; the Gamemaker removed that restriction on 1 January 2027. Step 3 may redesign the authored house and its copy-only twin using shared procedural rules. The approvedFiveByFour flag is a legacy implementation detail, not a protection rule. The `lit` argument changes the window glow/curtains; the roof remains solid, with no proximity-triggered fade or cutaway. `validateBuildingArchitecture()` validates its footprint and entrance geometry. Generic shells use their own archetype roof/facade recipes; `drawSaddleRoof()` belongs to the separate standalone street-facade path and is not the hero-house renderer. `environment-archetypes.js` owns immutable generic roof/facade recipes, window layouts and prop element recipes; missing generic building archetypes can still resolve through the legacy style map. Props use semantic `kind` values (`planter`, `container`, `litSign`, `crate`, `relaySign`, `vendingMachine`), never numeric tone/type indices. Floodline's two vending machines are decorative street props with palette-driven cyan/magenta screen glow; they do not add interactions or inventory systems. District `rendering` data configures reflections, lighting and atmosphere by palette-token path. Reuse `draw-primitives.js`, `draw-textures.js` and `draw-lighting.js`; use `render-scene.js` for pass ordering and `render-camera.js` when world bounds expand. Do not use frame-random procedural detail or add a build step.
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
- D-pad tuning in `input.js`: dead zone 14px, radius 43px, first-step delay 120ms, repeat 235ms, direction hysteresis 8px. Press/hold an arrow, drag to change direction, and release or return to the neutral centre to stop. Test touch changes on a real phone.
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
