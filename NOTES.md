# Neon Ashes — developer handover

This is the living handover document for anyone changing the game. Keep it aligned with the code whenever architecture, content data, controls, persistence, scripts or validation change. Prefer updating this file in the same pull request as the code change.

## Project overview

Neon Ashes is a mobile-first, rain-soaked sci-fi pixel RPG. It is deliberately built with plain HTML, CSS and vanilla JavaScript: there is no framework, package manager, bundler, transpiler or external runtime dependency.

The browser loads JavaScript files directly as classic scripts. They share one global scope; they are not ES modules. The order of script tags in index.html is therefore part of the runtime architecture.

## Quick start

### Run locally

Serve the repository root over HTTP. Do not open index.html using a file:// URL: the game uses root-relative paths and registers a service worker, both of which expect a web origin.

From the repository root, run:

    python3 -m http.server 8000

Then open http://localhost:8000 in a browser. No npm install or build step is required. Python is only being used as a simple static-file server.

### Development and release loop

1. Start from the latest main branch and create a task-specific branch.
2. Make the smallest coherent change. Keep the source code and this handover document in sync.
3. Push the branch and open a pull request into main.
4. Check the GitHub Actions validation workflow. It checks JavaScript syntax and the relationship between script tags and the service-worker asset list; it is not a full gameplay test.
5. Test the Vercel preview in a real mobile browser, especially touch input, screen layout and the changed gameplay path.
6. Merge only after the preview and checks are satisfactory. Merging to main triggers the production deployment.

The production site is https://prompt-game-test.vercel.app.

## Runtime architecture

### Startup sequence

The script order in index.html is intentional:

| Order | Script(s) | Responsibility |
|---|---|---|
| 1 | config.js | DOM/canvas setup, dimensions, world configuration and default state |
| 2 | data.js | Character dossiers, reusable effects, spells, items and attacks |
| 3 | state.js | Save/load, progress helpers, HUD and screen switching |
| 4 | draw-primitives.js | Shared low-level pixel drawing helpers |
| 5 | draw-environment.js | Ground, rain, building façades and environmental props |
| 6 | draw-actors.js | Kira, enemies, relays and the Warden Gate |
| 7 | draw-interiors.js | Shared building-room rendering |
| 8 | draw-world.js, draw-map.js, draw-crew.js, draw-journal.js, draw-combat.js, draw-event.js | Individual scene/screen renderers |
| 9 | draw-screens.js | Top-level render dispatcher |
| 10 | dialog.js | Dialogue and choice-dialogue UI |
| 11 | explore.js | Enemy/world definitions, movement, collision, doors, relays and interactions |
| 12 | battle.js | Battle state, turn timing, action resolution and battle choices |
| 13 | menus.js | Field menu, bag, rest, help and character dossiers |
| 14 | input.js | Touch joystick, keyboard, buttons, tabs and battle input listeners |
| 15 | main.js | Loads the save, starts the field screen, registers the service worker and runs the animation loop |

Do not reorder these tags casually. Some files define functions that refer to functions or data declared by later scripts. That works because those functions are called after all scripts have loaded; moving initialisation code or calling such functions earlier can break startup.

### Shared global scope rules

- Keep top-level names unique across every JavaScript file. A top-level const, let, class or function can collide with a declaration in another classic script.
- Keep the existing classic-script approach unless the whole loading architecture is deliberately migrated. Do not add import/export statements to one file in isolation.
- Use strict mode, which each JavaScript file currently declares.
- Avoid hidden dependencies on array order. Use stable IDs and lookups.
- Keep game-state changes in gameplay/system files, not in draw functions. Drawing code should render the state it receives from the shared globals.

### Main runtime responsibilities

| Area | Source of truth |
|---|---|
| Canvas and world geometry | config.js |
| Default player/save-state shape | defaults() in config.js |
| Character dossiers, spells, items, attacks and effect definitions | data.js |
| Save validation and progress helpers | state.js |
| World content and movement/interaction rules | config.js and explore.js |
| Battle rules | battle.js, with action data in data.js |
| Individual screen rendering | draw-*.js files |
| HTML structure and script order | index.html |
| Layout, responsive controls and visual UI styling | styles.css |
| Offline asset list and network/cache behaviour | sw.js |
| Installable-app metadata | manifest.webmanifest |
| Startup/render loop and service-worker registration | main.js |

### Screens and render flow

The screen state is one of: field, map, crew, journal, battle or event. setScreen() in state.js updates the visible controls and calls render(). render() in draw-screens.js delegates to the relevant screen renderer. The animation loop in main.js increments the shared frame counter, renders periodically and updates the battle clock.

The map is a district overview, not a second playable area. It displays the player, building footprints, relay progress, undefeated roaming hostiles and the current objective.

## World coordinates and drawing

- The logical scene is 320 pixels wide. The world is a 20-column grid of 16-pixel tiles.
- H and rows are calculated from the stage viewport. Portrait layouts reveal more rows; landscape layouts use a shorter fixed scene. MAP_OFFSET shifts the original district layout to keep it placed correctly in taller scenes.
- World positions in content data are tile coordinates, not canvas pixels. Convert them with x * T and y * T when drawing.
- The canvas backing resolution is doubled for sharper text and pixels, while drawing functions continue to use the original logical coordinates.
- The world camera follows Kira. The map and field use the same world positions.
- Prefer rows, H and MAP_OFFSET to hard-coded vertical world positions. A location that works in landscape may be off-screen or collide with something in portrait if its y-coordinate is fixed.
- Keep pixel-art rendering crisp. The canvas intentionally disables image smoothing.

## Data-driven world content

The goal is that ordinary additions to the existing district are made in configuration data, not by adding special cases to movement, drawing, the map or the journal. The data model is partially generic, but the current Warden Gate and chapter progression still contain explicit game-specific logic; see the limitations below.

### Relays

The canonical relay list is relaySpots in config.js. Each entry has:

- id: unique, stable string identifier.
- x and y: tile coordinates.
- name: player-facing name.

To add a relay, add one entry to relaySpots. Do not add a separate relay total or manually update HUD/map/journal counts. activeRelays stores IDs; relayCount(), allRelaysActive(), the HUD, map, journal and gate state derive their result from relaySpots.

The current district has three relays. The total is not hard-coded in the UI. Keep relay IDs stable between releases: save validation discards IDs that no longer exist in the current data.

### Enemy types and roaming hostiles

Enemy *types* and placed enemy *instances* are separate:

- ENEMIES in explore.js defines reusable types. Current fields include name, kind, hp and attack; reward and boss are optional.
- HOSTILES in explore.js defines each placed roaming instance. Each entry has a unique id, an enemy key that must exist in ENEMIES, tile coordinates x/y and a reward.

To add another roaming hostile, add a HOSTILES entry. Add an ENEMIES entry only when a genuinely new enemy type is needed. Defeated roaming hostiles are tracked in defeatedHostiles by instance ID, not by their array position.

A roaming hostile starts combat when Kira moves within two tiles using the current Chebyshev-distance check. The instance disappears from the field and map after its ID is recorded as defeated.

The kind field currently has matching visual handling for scout and husk in draw-actors.js. A new visual kind needs a corresponding drawing treatment there; otherwise it falls through to the default scout appearance. A boss enemy also needs boss-specific combat/progression handling, not just a new data entry.

### Buildings and rooms

The canonical building list is buildings in config.js. Each building currently defines:

- id: unique building identifier. Current IDs are numbers; they are not array indices.
- x, y, w, h: footprint in tile coordinates.
- name: full building name.
- roomName: room title and field status text.
- exteriorLabel and mapLabel: separate short labels for the exterior plaque and map.
- tone: current façade palette index (0–3).
- door: threshold, outsideSpawn, insideSpawn and insideExit tile positions.
- room: optional room content. A building with room data can be entered; a building without it is not enterable.

Keep door.threshold present even for non-enterable buildings: the exterior and map drawing code use it to place the visible doorway. For an enterable building, all four door positions must be valid for the chosen footprint and room layout. The threshold is where the player approaches from outside; outsideSpawn is where Kira returns; insideSpawn is where she appears inside; insideExit is the interior return point.

A room object can contain:

- encounter: enemy type key, reward, trigger tile and enemy display position.
- loot: unique id, tile position, credits and journal text.

A new room can normally use the existing shared room template in draw-interiors.js and the generic interaction code in explore.js. The encounter enemy key must exist in ENEMIES. Loot IDs must be unique across all rooms. The current room drawing uses one common interior layout; room-specific furniture, obstacles, room art or new interaction types require code changes rather than configuration alone.

Important current interaction details:

- Buildings are not entered by walking into a door. Move beside the threshold and press INTERACT.
- On entry, an uncleared room starts its configured encounter. The encounter trigger can also start the fight when both the player's x and y coordinates reach or exceed the configured trigger coordinates.
- A room is recorded as cleared using its building ID.
- A loot crate is collected with INTERACT when Kira is within two tiles horizontally and one tile vertically of its configured position. Collection records the loot ID and adds its configured credits and journal entry.
- The interior exit is activated with INTERACT when Kira is within one Manhattan-distance tile of insideExit.

Use a new unique building ID and unique loot ID. Do not identify a building by its current position in the buildings array. Existing progress is saved by ID, so changing IDs can make saved cleared/looted progress disappear.

### Current chapter and gate limitations

Relay completion and the gate's open/closed visual state derive from relay progress. However, this is still a single-district demo, not a fully generic multi-area progression framework:

- The Warden Gate position and approach checks are currently encoded in drawing and interaction/movement logic.
- Completing all current relays starts the chapter transition and opens the Warden Gate.
- The Warden Sentinel is a specifically handled boss. Defeating it sets the later chapter state and presents the end-of-demo event.
- There is not yet a generic area registry, generic gate/exit data model, reusable chapter-transition system or data-only boss progression.

Do not imply that adding arbitrary new areas or chapters is data-only. A new area, gate type or chapter flow will need its progression rules and presentation designed and implemented deliberately.

## Combat and item data

data.js owns the data used by the battle UI and action system:

- attackList defines basic attacks with id, name, description, min and max damage; optional flags such as weaken affect battle behaviour.
- spellBook contains Spell instances. Each spell has an ID, name, MP cost, description and one or more Effect instances.
- itemCatalog contains Item instances. Inventory quantities are stored by item ID in state.inventory. combatOnly controls whether an item is usable outside battle.
- Effect.apply() in data.js implements the supported effect types: damage, heal, restoreMp, guard, weaken and focus.

To add a spell or item, define its effects and costs in data.js. To add a new effect type, implement its behaviour in Effect.apply() and verify both the battle and field use paths as appropriate. Update descriptions when mechanics change; the UI displays those descriptions but does not infer mechanics from the text.

Battle timing, enemy turns, damage resolution, victory/defeat and the battle UI are implemented in battle.js. Keep battle rules out of the drawing files.

## Save data and persistence

- The current localStorage key is neon-ashes-save.
- defaults() in config.js defines the starting state.
- load() and save() in state.js handle persistence. load() merges saved values with defaults, clamps numeric values and filters ID-based progress against the current content definitions.
- Progress collections are ID-based: activeRelays, defeatedHostiles, cleared and looted. The current building/room is stored in room.
- Legacy save-format migration is intentionally not maintained. Do not add compatibility layers for obsolete formats unless that product requirement changes.
- Keep IDs stable for content that should remain completed or collected across updates. If an ID is removed or renamed, the corresponding saved progress will be filtered out on the next load.

Clearing browser cache is not necessarily the same as clearing localStorage. To start a completely fresh playtest, clear the site's stored data for the game origin.

## Input and interaction

input.js owns browser input listeners.

- The virtual joystick uses pointer events and pointer capture. Its neutral dead zone, movement delay, repeat interval and direction hysteresis are deliberate accessibility/usability settings; change them only with real-device testing.
- Keyboard movement supports arrow keys and WASD. Space or Enter triggers INTERACT while on the field screen.
- The on-screen INTERACT and MENU buttons are wired in input.js.
- The screen tabs switch between FIELD, MAP, CREW and LOG.
- Character cards open dossiers. Battle categories and action buttons are delegated through the battle UI.
- The fullscreen button requests browser fullscreen. If unsupported or denied, the user is shown the install-to-home-screen guidance.

Gameplay interaction logic belongs in explore.js, not in the input event handlers. The input layer should translate user actions into calls such as move(), interact(), setScreen() or battleMove().

## Drawing and UI module map

Keep new drawing code in the narrowest matching file. draw-world.js and draw-screens.js are orchestration layers and should stay small.

| File | Responsibility |
|---|---|
| draw-primitives.js | Shared rectangles, lines, polygons, pixel text and deterministic tile variation |
| draw-environment.js | Rain, ground tiles, roads, building façades, props and puddles |
| draw-actors.js | Kira, enemy sprites, relay markers and gate rendering |
| draw-interiors.js | The shared interior room template, configured encounter and loot rendering |
| draw-world.js | Field camera and world-scene composition; delegates environment and actors |
| draw-map.js | District map, objective, player, buildings, relays and hostiles |
| draw-crew.js | Party roster cards and dossier visuals |
| draw-journal.js | Mission objective, progress and recent journal entries |
| draw-combat.js | Battle scene and combatant HUD |
| draw-event.js | Chapter/gate event scene |
| draw-screens.js | render() dispatcher for the current screen |

Other key files:

| File | Responsibility |
|---|---|
| config.js | Canvas setup, world configuration and defaults |
| data.js | Character sheets, effects, spells, items and attacks |
| state.js | Current state, save/load, relay progress helpers, HUD and screen switching |
| dialog.js | DialogueBox and choice-dialogue behaviour |
| explore.js | Enemy/hostile definitions, movement, collision, rooms, relays and field interactions |
| battle.js | Battle lifecycle, turn clock and actions |
| menus.js | Field menu, inventory use, rest, help and character dossiers |
| input.js | Touch, keyboard and DOM event listeners |
| main.js | Startup, service-worker registration and animation loop |
| index.html | DOM structure and the authoritative script loading order |
| styles.css | Responsive layout, touch controls, dialogs and screen UI |
| sw.js | Network-first/offline-fallback service worker and cached asset list |
| manifest.webmanifest | Installable-app metadata |
| .github/workflows/validate.yml | Automated syntax and script/offline-asset consistency checks |

## Offline behaviour and adding assets

sw.js uses a network-first strategy while online, requesting fresh responses and updating the cache when a request succeeds. The cache is the offline fallback. Ordinary code edits do not require a cache version bump.

When adding a JavaScript file:

1. Add the file under js/.
2. Add exactly one script tag to index.html in the correct dependency order.
3. Add its /js/... path to the ASSETS list in sw.js so it is available offline.
4. Update the module map in this document.
5. Run the validation workflow.

For a new image, font or other asset, add its URL to the service-worker ASSETS list if it must be available offline. If changing the cache strategy or deliberately invalidating all existing caches, review the CACHE version and activation behaviour; do not bump it automatically for every code edit.

The validation workflow requires every script tag to have a corresponding cached script entry, rejects duplicate/stale script entries and checks that each referenced script file exists.

## Validation and manual playtesting

The GitHub Actions workflow currently performs these automated checks:

- node --check on every JavaScript file.
- Exactly one HTML script tag per loaded script.
- Every loaded script is listed in the service worker asset list, with no stale script entries.
- Every loaded script path points to a file that exists in the repository.

These checks do not prove that the game runs correctly in a browser, that global references resolve at runtime, or that touch controls feel right. There is no automated browser end-to-end gameplay suite at present.

For a meaningful preview test, cover the affected path and also check:

- Fresh page load in portrait orientation and, where relevant, landscape.
- Touch joystick start, stop/dead-zone behaviour and direction changes on an actual phone.
- INTERACT at a relay, building doorway, room loot crate and room exit.
- Relay progress consistency across the HUD, map, journal and gate.
- Roaming hostile defeat and room encounter/loot persistence after reload.
- Battle timeout, player action, victory and defeat paths when combat code changes.
- Browser refresh and save restoration.
- The deployed preview in Brave/mobile browser, including install/fullscreen behaviour when changed.

Do not describe a visual or gameplay path as browser-tested solely because the syntax workflow passed.

## Documentation upkeep checklist

Update this file in the same change whenever you:

- Add, remove, rename or reassign a JavaScript module.
- Change index.html script order or the service-worker asset list.
- Change a content data shape, field meaning, ID scheme or save-state collection.
- Change enemy types, room/loot/relay behaviour, gate/chapter progression or screen names.
- Change controls, input mapping, joystick tuning or field interactions.
- Change local run commands, automated validation or deployment/release workflow.

When uncertain, inspect the actual implementation and update the source-of-truth section rather than adding a second list of constants or rules that can drift.