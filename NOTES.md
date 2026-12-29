# Neon Ashes — AI handover

**Use:** compact project context for AI coders. Start at `AGENTS.md`, then read this file and inspect only task-relevant source. Source code wins if docs drift. Keep this file concise; update it with changes to architecture/contracts.

## Constraints and decisions

- Static mobile-first game: HTML/CSS/vanilla browser JS. No framework, package manager, bundler or build step.
- Current JS remains **classic scripts in one shared global scope** for this preparation stage. `index.html` order is still significant; do not mix `import/export` into the runtime yet.
- Mutable bindings now live with their primary owners (`state.js`, `districts.js`, `battle.js`, `explore.js`, `input.js`, `main.js`) rather than in the general config file. The shared `state` object is still mutated by several systems; this is intentional for now, not full encapsulation.
- `initialize.js` is the composition root. `main.js` calls `initializeGame()`, which registers domain consumers in order, loads/normalises state, attaches dialog/input listeners, and presents the initial screen. Event subscriptions and browser listener attachment must use explicit, idempotent initialisers rather than script-load side effects.
- Native ES modules are the planned next architecture stage, after browser-level regression tests exist. Do not partially convert files. Vite and TypeScript are not part of this migration plan.
- Stable IDs identify districts, relays, hostile instances, buildings, exits, milestones and loot. Never use array position as identity.
- Keep state/gameplay mutation out of drawing modules. Drawers render current shared state.
- A small synchronous event bus carries `relayActivated`, `roomLootCollected`, `enemyDefeated`, `questCompleted` and `districtCompleted`. `progression.js` owns local rewards; `districts.js` owns area/chapter transitions; `quests.js` owns configurable objectives and rewards.
- Saves use `neon-ashes-save-v2`. There is intentionally no migration from older save formats. Active-district progress is persisted once in `districtProgress[districtId]`; root arrays on `state` are runtime views only.

## Source map

| File | Source of truth / responsibility |
|---|---|
| `index.html` | DOM structure and classic-script entry point/load order |
| `styles.css` | Layout, responsive sizing, touch controls, dialogs |
| `js/config.js` | Canvas/grid dimensions, canvas context and DOM lookup helper `# Neon Ashes — AI handover

**Use:** compact project context for AI coders. Start at `AGENTS.md`, then read this file and inspect only task-relevant source. Source code wins if docs drift. Keep this file concise; update it with changes to architecture/contracts.

## Constraints and decisions

- Static mobile-first game: HTML/CSS/vanilla browser JS. No framework, package manager, bundler or build step.
- Current JS remains **classic scripts in one shared global scope** for this preparation stage. `index.html` order is still significant; do not mix `import/export` into the runtime yet.
- Mutable bindings now live with their primary owners (`state.js`, `districts.js`, `battle.js`, `explore.js`, `input.js`, `main.js`) rather than in the general config file. The shared `state` object is still mutated by several systems; this is intentional for now, not full encapsulation.
- `initialize.js` is the composition root. `main.js` calls `initializeGame()`, which registers domain consumers in order, loads/normalises state, attaches dialog/input listeners, and presents the initial screen. Event subscriptions and browser listener attachment must use explicit, idempotent initialisers rather than script-load side effects.
- Native ES modules are the planned next architecture stage, after browser-level regression tests exist. Do not partially convert files. Vite and TypeScript are not part of this migration plan.
- Stable IDs identify districts, relays, hostile instances, buildings, exits, milestones and loot. Never use array position as identity.
- Keep state/gameplay mutation out of drawing modules. Drawers render current shared state.
- A small synchronous event bus carries `relayActivated`, `roomLootCollected`, `enemyDefeated`, `questCompleted` and `districtCompleted`. `progression.js` owns local rewards; `districts.js` owns area/chapter transitions; `quests.js` owns configurable objectives and rewards.
- Saves use `neon-ashes-save-v2`. There is intentionally no migration from older save formats. Active-district progress is persisted once in `districtProgress[districtId]`; root arrays on `state` are runtime views only.

## Source map

| File | Source of truth / responsibility |
|---|---|
| `index.html` | DOM structure and classic-script entry point/load order |
| `styles.css` | Layout, responsive sizing, touch controls, dialogs |
 |
| `js/data.js` | `characterSheets`, `Effect`, `Spell`, `Item`, `spellBook`, `itemCatalog`, `attackList`, `battleContext()` |
| `js/state.js` | `defaults()`; owns `state`/`screen`; save/load validation, per-district progress switching, HUD and `setScreen()` |
| `js/events.js` | `GAME_EVENTS`, synchronous `onGameEvent()` / `emitGameEvent()`; in-memory listeners |
| `js/progression.js` | `initializeProgressionEvents()`; owns relay/loot/enemy rewards, local progress IDs, journal and saves |
| `js/districts.js` | Owns active `buildings`, `relaySpots`, `HOSTILES`; district registry/content, area swapping, saves, exits, milestones and `initializeDistrictEvents()` |
| `js/quests.js` | Configurable district-bound or world-spanning quests; event matching, objective progress, prerequisites, rewards and `initializeQuestEvents()` |
| `js/explore.js` | Owns `facing`/`walkFrame`; reusable enemy types, movement/collision, doors, relays, room/field interactions and configured exits |
| `js/battle.js` | Owns `battle`/`battleCategory`; battle clock/actions/rewards/victory/defeat |
| `js/menus.js` | Field menu, bag, rest, help, dossiers; item/rest state changes |
| `js/input.js` | Owns pointer/repeat state; `initializeInput()` attaches pointer, keyboard and DOM listeners |
| `js/dialog.js` | `DialogueBox`, modal/choice dialogs; `initializeDialogUI()` attaches dialog listeners |
| `js/initialize.js` | Explicit, idempotent composition root: registers systems, loads state and initialises browser UI |
| `js/main.js` | Owns animation `frame`; application entry point, service-worker registration and animation loop |
| `js/draw-primitives.js` | Pixel drawing primitives |
| `js/draw-environment.js` | Ground, rain, roads, façades, props |
| `js/draw-actors.js` | Kira/enemy sprites, relay markers and configured exits |
| `js/draw-interiors.js` | Shared room renderer |
| `js/draw-world.js` | Field camera and world composition |
| `js/draw-map.js` | District overview and objective |
| `js/draw-crew.js` | Party roster |
| `js/draw-journal.js` | Objective and event log |
| `js/draw-combat.js` | Battle scene |
| `js/draw-event.js` | Gate/chapter event scene |
| `js/draw-screens.js` | `render()` dispatcher |
| `sw.js` | Network-first fetch; cache is offline fallback; `ASSETS` |
| `manifest.webmanifest` | Installable-app metadata |
| `tests/gameplay.test.js` | Persistent regression tests for core gameplay/state rules (`node:test`) |
| `tests/helpers/game-harness.js` | VM harness loading real gameplay scripts with browser/render boundaries stubbed |
| `.github/workflows/validate.yml` | JS syntax + gameplay regressions + HTML script/SW asset consistency |

**Load order:** `config → data → state → events → draw-primitives → other draw modules → draw-screens → dialog → explore → battle → progression → districts → quests → initialize → menus → input → main`. Check `index.html` for exact order. `initializeGameSystems()` explicitly registers consumers in the deliberate order progression → districts → quests; that order is no longer a script-load side effect.

### Shared-state caveat

The classic-script global scope remains shared, but mutable bindings have primary owners: `state`/`screen` in `state.js`; `buildings`/`relaySpots`/`HOSTILES` in `districts.js`; `battle`/`battleCategory` in `battle.js`; `facing`/`walkFrame` in `explore.js`; pointer timers/direction in `input.js`; render `frame` in `main.js`. Systems still mutate selected properties on the shared `state` object, so ownership of individual state fields is not fully encapsulated. The ESM migration should introduce explicit module interfaces rather than mechanically exporting every current global.

## World/data contracts

- Geometry: logical width `W=320`; `T=16` px tiles; `cols=20`; `rows/H/MAP_OFFSET` depend on viewport. Data positions are **tile coordinates**; canvas positions multiply by `T`. Portrait exposes more rows.
- `buildings[]` (each district record): `id,x,y,w,h,name,roomName,exteriorLabel,mapLabel,tone,door,room?`. `door={threshold,outsideSpawn,insideSpawn,insideExit}`; each point is `{x,y}`. Keep `threshold` even without a room (renderers use it). Optional `room.encounter={enemy,reward,trigger:{x,y},position:{x,y}}`; `room.loot={id,x,y,credits,journal}`.
- `relays[]` (each district record, exposed at runtime as `relaySpots`): `{id,x,y,name}`. `activeRelays` stores IDs. Counts/HUD/map/journal/gate visual derive from this list; never hard-code totals.
- `ENEMIES` (`explore.js`): reusable enemy types (`name,kind,hp,attack`, optional `reward,boss`). Each district's `hostiles[]` places instances (`id,enemy,x,y,reward`); `enemy` references an ENEMIES key.
- Save progress is ID-based inside `districtProgress[districtId]`: `activeRelays`, `defeatedHostiles`, `cleared` (building IDs), `looted` (loot IDs) and `completedMilestones`; `room` stores the active building ID. Keep IDs stable or that district's progress is discarded on load.
- Add ordinary content in data first. New enemy visual kinds, room mechanics/art, interaction types or boss behaviour still need code.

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
- Room rendering uses one shared interior template. Distinct layouts/furniture/obstacles need renderer changes.
- Screens: `field,map,crew,journal,battle,event`. `setScreen()` is in `state.js`; `render()` dispatch is in `draw-screens.js`.
- Buildings require INTERACT beside the threshold; walking into a doorway does not enter. Uncleared rooms start their encounter on entry. Loot/exit also require INTERACT near configured positions.
- Roaming hostiles trigger within Chebyshev distance 2; defeated instances are tracked by ID.
- Map is an overview, not a playable area. Field MENU contains BAG, REST and HELP. SCAN is not a separate action; INTERACT handles world objects.
- Joystick tuning in `input.js`: dead zone 24px, radius 43px, first-step delay 190ms, repeat 235ms, direction hysteresis 8px. Test touch changes on a real phone.
- Save loading filters IDs against current definitions. Renaming/removing IDs drops related progress. Clearing browser cache alone may not clear localStorage; clear site data for a fresh run.

## Change and validation rules

1. Inspect latest `main` and relevant implementation; branch from current main.
2. Follow this source map; avoid duplicate sources of truth and unrelated refactors.
3. New JS file (current architecture): add one script tag in `index.html` in dependency order, add `/js/...` to `sw.js` `ASSETS`, update this map.
4. Update `NOTES.md` in the same PR when module ownership, data/IDs, saves, controls, progression, loading, cache or validation changes.
5. Run `node --test tests/*.test.js`. CI also runs this suite, `node --check`, and script/SW asset consistency checks. Add domain consumers through their named initialisers and the ordered composition root.
6. Test the Vercel preview in mobile Brave for affected flows; check portrait/landscape if layout/coordinates change. Verify save/reload and offline paths when relevant.

## Gameplay regression tests

- Run locally: `node --test tests/*.test.js` (Node 22; no npm install/dependencies).
- The harness executes the real `config.js`, `data.js`, `state.js`, `events.js`, `explore.js`, `battle.js`, `progression.js`, `districts.js`, `quests.js`, `initialize.js` and `menus.js` in production dependency order inside Node's VM. It calls the explicit domain-system initialiser and `load()`; browser listener setup remains outside this logic harness.
- Canvas drawing, DOM layout, dialogs, touch listeners and render dispatch are stubbed. These are **game-logic regression tests**, not browser/E2E, visual or real-device tests.
- Current coverage: explicit system initialisation and subscriber ordering/idempotency; content ID/reference integrity across the district and quest registries; event order/unsubscribe/unknown names; strict district-event isolation and duplicate enemy-reward prevention; district progress isolation, switching and single-source save persistence; data-configured chapter milestones and destination transitions; district and world-spanning quest events, cross-district ID deduplication, district-scoped prerequisite timing, quest prerequisite/objective/reward definition integrity, prerequisite chains, multiple objectives and rewards; relay activation/gate progression; hostile trigger/reward/persistence; room encounter/clear/loot/exit; save filtering/clamping; spell effects/guard; enemy-defeat event payload; battle victory/defeat; field items/rest; collision/world bounds; portrait world geometry.
- When fixing a bug, add a focused failing regression test first where practical, then the fix. Keep tests deterministic; control randomness/time explicitly when a rule depends on them.

## Run/deploy

- Local: repo root → `python3 -m http.server 8000` → `http://localhost:8000`. Do not use `file://`.
- Vercel production: `https://prompt-game-test.vercel.app`; PR branches get previews; merge to `main` for production.
