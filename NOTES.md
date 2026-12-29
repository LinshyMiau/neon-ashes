# Neon Ashes code map

Plain scripts sharing one global scope, loaded in the order listed in index.html.

| File in js/ | Holds |
|---|---|
| config | canvas, buildings, relays, default save state |
| data | party sheets, spells, items, attacks, Effect/Spell/Item classes |
| state | load, save, HUD, screen switching |
| draw-world | streets, buildings, rooms, sprites |
| draw-screens | map, crew, journal, battle, event screens |
| dialog | DialogueBox |
| explore | enemy definitions, movement, interaction |
| battle | turn flow |
| menus | dossiers, bag, field menu, help, rest |
| input | joystick, keys, taps |
| main | startup and loop |

Rules
- Enemy stats go in ENEMIES (explore.js); spells and items in data.js.
- A new js file needs a script tag in index.html and a name in sw.js.

Known duplication, to fix when those files are next edited
- Hostile positions are repeated in draw-world.js and draw-screens.js; use HOSTILES.
- Building labels are repeated in both draw files; move them into buildings.
- The relay count (3) is hard-coded in several places.
