# Neon Ashes code map

The game uses classic scripts (not ES modules). They load in the explicit order in index.html and share one global scope. Keep drawing functions in the focused drawing files below; draw-world.js and draw-screens.js are orchestration layers, not places for new artwork.

| File in js/ | Responsibility |
|---|---|
| config.js | Canvas, buildings, relays and default save state |
| data.js | Party sheets, spells, items, attacks and Effect/Spell/Item classes |
| state.js | Load/save, HUD and screen switching |
| draw-primitives.js | Reusable pixel-canvas shapes, text and tile variation |
| draw-environment.js | Rain, ground, building exteriors and environmental props |
| draw-actors.js | Kira, crew, enemies, relays and gate sprites |
| draw-interiors.js | Indoor rooms and loot/interaction tiles |
| draw-world.js | Field-scene composition |
| draw-map.js | District map screen |
| draw-crew.js | Party roster screen |
| draw-journal.js | Journal screen and text wrapping |
| draw-combat.js | Battle screen |
| draw-event.js | Event screen |
| draw-screens.js | Top-level screen dispatcher (render) |
| dialog.js | DialogueBox |
| explore.js | Enemy definitions, movement and interaction |
| battle.js | Turn flow |
| menus.js | Dossiers, bag, field menu, help and rest |
| input.js | Joystick, keys and taps |
| main.js | Startup and loop |

Rules:
- Enemy stats go in ENEMIES (explore.js); spells and items go in data.js.
- A new drawing function belongs in the narrowest matching drawing file; avoid growing the orchestration files.
- A new JavaScript file needs a script tag in index.html and an entry in sw.js so it is available offline.
- Scripts intentionally share globals. Preserve script order and avoid duplicate top-level let/const declarations.

Centralised data:
- Hostile positions live in HOSTILES (explore.js); the world and map renderers read from that same list.
- Exterior and map labels live on each building definition (config.js); drawing files do not maintain separate label arrays.

Remaining known duplication:
- The relay count is hard-coded in several places; derive it from the relay data.
