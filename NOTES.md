# Neon Ashes development map

Neon Ashes is a small vanilla-JavaScript game. It deliberately has no bundler or framework: the browser loads focused scripts directly, and those scripts share the global scope. The order in `index.html` is the dependency order. Keep top-level names unique and avoid moving a script without checking its dependencies.

## Code map

| File in `js/` | Responsibility |
|---|---|
| config.js | Canvas setup, building/room definitions, relay definitions and fresh state defaults |
| data.js | Party dossiers, spells, items, attacks and reusable Effect/Spell/Item classes |
| state.js | Current save/load, derived progress helpers, HUD and screen switching |
| draw-primitives.js | Reusable pixel-canvas shapes, text and tile variation |
| draw-environment.js | Rain, ground, building façades and environmental props |
| draw-actors.js | Kira, crew, enemies, relays and gate sprites |
| draw-interiors.js | Shared room template driven by building room data |
| draw-world.js | Field-scene composition |
| draw-map.js | District map screen |
| draw-crew.js | Party roster screen |
| draw-journal.js | Journal screen and text wrapping |
| draw-combat.js | Battle screen |
| draw-event.js | Event screen |
| draw-screens.js | Top-level screen dispatcher only |
| dialog.js | DialogueBox |
| explore.js | Enemy definitions, hostile positions, movement and interactions |
| battle.js | Turn flow |
| menus.js | Dossiers, bag, field menu, help and rest |
| input.js | Joystick, keys and taps |
| main.js | Startup and animation loop |

## Data-driven world content

- **Buildings and rooms:** Each entry in `buildings` (config.js) owns its unique ID, position, labels, door positions and room data. Room data describes its encounter and loot. The shared systems find buildings by ID, so array order is not used as an identity.
- **Relays:** Each `relaySpots` entry has a stable ID, position and name. Active progress stores those IDs. The total, HUD, map, journal and gate state derive from the same list.
- **Roaming hostiles:** `ENEMIES` defines reusable enemy stats and appearance; `HOSTILES` defines each placed hostile's ID, position and reward. Defeats are stored by ID, not by array index.
- **Room encounters and loot:** Each building owns its encounter enemy, reward, trigger and position, plus its loot ID, position, credits and journal entry. Shared interaction and drawing code handles every room.
- **Gate state:** Whether the gate is open is derived from relay completion; it is not separately persisted.

To add content:
1. Add a relay by adding one uniquely identified entry to `relaySpots`.
2. Add a roaming hostile with a unique instance ID, an `enemy` reference to `ENEMIES`, a position and reward. Add a new `ENEMIES` definition only for a new enemy type.
3. Add a building by giving it a unique ID, footprint, labels, door positions and (if enterable) room data. Give every loot crate a unique ID. The shared systems should not need room-specific branches.

## Development rules

- Put new drawing code in the narrowest matching drawing file. Keep `draw-world.js` and `draw-screens.js` as orchestration layers.
- A new JavaScript file needs one script tag in `index.html` in dependency order and an entry in the service worker's `ASSETS` list for offline use.
- The service worker is network-first while online and uses its cache as an offline fallback. Normal code edits do not need a cache version bump.
- The current playtest save uses one current-format localStorage key. Legacy save migrations are intentionally not maintained; clearing site data starts a fresh run.
