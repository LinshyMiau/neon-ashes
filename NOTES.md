# Neon Ashes — AI handover

**Purpose:** compact, code-oriented reference for AI coding agents. Read this first; then inspect only the source files relevant to the task. Source code is authoritative if this file and implementation disagree. Keep this file concise and update it when architecture or contracts change.

## Project constraints

- Static mobile-first game: HTML + CSS + vanilla browser JavaScript; no framework, package manager, bundler or build step.
- Current JS architecture is **classic scripts sharing one global scope**. They are not ES modules. `index.html` script order is significant; top-level names must be unique.
- Do not add new globals casually, mix `import/export` into the current scripts, or reorder script tags without checking all dependencies.
- Stable IDs are the identity for world content and persisted progress. Do not use array positions as identity.
- Keep gameplay/state changes out of drawing modules. Drawing modules render existing state.
- No old-save migration is maintained. The current localStorage key is `neon-ashes-save`.

## Architecture decision / known debt

Classic scripts were originally chosen for the simplest no-build browser setup. That convenience now creates implicit dependencies, global-name collision risk and dependence on script order. It is not a browser or Vercel limitation.

**Recommended direction:** migrate to native browser ES modules (`<script type="module">` + explicit imports/exports), initially without a bundler. This gives module scope and explicit dependencies while preserving the static deployment model. It is not yet implemented. The existing code relies on many shared mutable bindings, so migration must be a dedicated, coherent refactor: define state ownership, map dependencies/cycles, convert modules, replace script tags with one module entry point, update CI's asset checks, and test startup/gameplay/offline behaviour. Do not attempt a partial one-file conversion.

## Source map

| File | Owns / authoritative for |
|---|---|
| `index.html` | DOM elements; current classic-script load order |
| `styles.css` | Layout, responsive sizing, touch controls, dialogs |
| `js/config.js` | Canvas/grid geometry; `buildings`, `relaySpots`; `defaults()` |
| `js/data.js` | `characterSheets`, `Effect`, `Spell`, `Item`, `spellBook`, `itemCatalog`, `attackList` |
| `js/state.js` | `state`, `screen`, save/load, progress helpers, HUD, `setScreen()` |
| `js/explore.js` | `ENEMIES`, `HOSTILES`, movement/collision, doors, relays, room/field interactions |
| `js/battle.js` | Battle lifecycle, timer, action resolution, victory/defeat |
| `js/menus.js` | Field menu, bag, rest, help, dossiers |
| `js/input.js` | Pointer joystick, keyboard and DOM event listeners |
| `js/dialog.js` | `DialogueBox`, modal/choice dialogs |
| `js/main.js` | Startup, service worker registration, animation loop |
| `js/draw-primitives.js` | Pixel drawing primitives |
| `js/draw-environment.js` | Ground, rain, roads, façades, props |
| `js/draw-actors.js` | Kira/enemy sprites, relay markers, Warden Gate |
| `js/draw-interiors.js` | Shared room renderer |
| `js/draw-world.js` | Field camera and world composition |
| `js/draw-map.js` | District overview and objective |
| `js/draw-crew.js` | Party roster |
| `js/draw-journal.js` | Objective and event log |
| `js/draw-combat.js` | Battle scene |
| `js/draw-event.js` | Gate/chapter event scene |
| `js/draw-screens.js` | `render()` dispatcher |
| `sw.js` | Network-first fetch; cache is offline fallback; `ASSETS` list |
| `manifest.webmanifest` | Installable-app metadata |
| `.github/workflows/validate.yml` | JS syntax + HTML script/SW asset consistency |

**Load order:** config → data → state → drawing modules (primitives first; dispatcher last) → dialog → explore → battle → menus → input → main. See `index.html` for exact order.

## World/data contracts

- Geometry: logical width `W=320`; `T=16` px tiles; `cols=20`; `rows/H/MAP_OFFSET` depend on viewport. World data coordinates are **tile coordinates**. Canvas positions multiply by `T`. Portrait layout exposes more rows.
- `buildings[]` (`config.js`): `id,x,y,w,h,name,roomName,exteriorLabel,mapLabel,tone,door,room?`. `door` has `threshold,outsideSpawn,insideSpawn,insideExit`, each `{x,y}`. Keep `threshold` even for non-enterable buildings (renderers use it). `room` is optional; current shared schema is `room.encounter={enemy,reward,trigger:{x,y},position:{x,y}}` and `room.loot={id,x,y,credits,journal}`.
- `relaySpots[]` (`config.js`): `{id,x,y,name}`. `activeRelays` stores IDs. HUD/map/journal/counts and gate-open visual derive from this list; never hard-code relay totals.
- `ENEMIES` (`explore.js`): reusable enemy types (`name,kind,hp,attack`, optional `reward,boss`). `HOSTILES[]`: placed instances (`id,enemy,x,y,reward`). `enemy` references an ENEMIES key; `id` is the unique persistent instance identity.
- Save progress collections are ID-based: `activeRelays`, `defeatedHostiles`, `cleared` (building IDs), `looted` (loot IDs). Keep these IDs stable. `room` stores the current building ID.
- Add ordinary content in data first; shared logic/renderers should handle it. A new enemy visual `kind`, room mechanic/art, interaction type or boss behaviour may still need code.

## Current non-data-driven limitations

- This is one district, not a generic multi-area framework.
- Warden Gate position/approach and chapter transitions are explicitly coded in `explore.js`, `draw-actors.js` and related screens.
- Warden Sentinel victory has special handling in `battle.js`. A new area/gate/chapter/boss is **not** data-only today.
- Shared room rendering uses one interior template. Building-specific layouts/furniture/obstacles need renderer work.

## Runtime behaviour / traps

- Screens: `field,map,crew,journal,battle,event`. `setScreen()` in `state.js`; dispatcher `render()` in `draw-screens.js`.
- Buildings require INTERACT next to the threshold; walking into a doorway does not enter.
- Room entry starts its encounter if not in `state.cleared`. Loot uses INTERACT near its configured position; exit uses INTERACT near `insideExit`.
- Roaming hostiles start combat within Chebyshev distance 2. Defeats are recorded by hostile ID.
- Map is a district overview, not a playable area.
- Input tuning in `input.js` is deliberate: dead zone 24px, radius 43px, first-step delay 190ms, repeat 235ms, direction hysteresis 8px. Test touch changes on a real phone.
- Field menu groups BAG, REST and HELP. SCAN is not a separate action; INTERACT handles world objects.
- Save load filters IDs against current definitions. Renaming/removing IDs drops the corresponding saved progress. Clearing browser cache alone may not clear localStorage; clear site data for a fresh run.

## Change/validation rules

1. Inspect current `main` and relevant implementation before editing; branch from latest main.
2. Follow the source map; avoid unrelated refactors and duplicate sources of truth.
3. New JS file (current architecture): add one `index.html` script tag in dependency order + `/js/...` entry in `sw.js` `ASSETS` + update this map.
4. Keep `NOTES.md` in the same PR when changing module ownership, data schemas/IDs, saves, controls, progression, loading, cache or validation.
5. CI runs `node --check` for each JS file and verifies script tags, their SW entries and file existence. It is **not** browser/E2E testing.
6. Test the Vercel preview in mobile Brave for affected flows; check portrait/landscape where layout or world coordinates change. Verify save/reload and offline paths when relevant.

## Run/deploy

- Local: from repo root, `python3 -m http.server 8000`, then open `http://localhost:8000`. Do not use `file://`.
- Static Vercel production: `https://prompt-game-test.vercel.app`. PR branches receive previews; merge to `main` for production.
