# Modular building generator plan

## Problem

`terrace-house-layout.js` and the recipes in `building-kit.js` use fixed window heights that ignore the roof. In kit mode the roof ends near y=23 (3 tiles deep) or y=35 (4 tiles), while windows are drawn from about y=7, 11 or 21. Signs, awnings and fittings also use hand-typed pixel positions. Tests sample fixed pixels, so they do not catch overlaps.

## Goal

One generator whose placement rules always work, with parts and themes that can be swapped per environment.

## Design

1. **Zones.** Layout computes the roof first, then the wall band from the roof's bottom edge to the ground. Windows and doors go only in the wall band. Recipes cannot set `windowY` or move parts onto the roof.
2. **Slots.** Named places such as `roofSign`, `doorAwning`, `besideDoorLeft`, `besideDoorRight` and `wallLow`. A part declares its size and slot, never pixel coordinates. If it does not fit, it is omitted; a required part that does not fit fails the test.
3. **Parts.** Roof, window, door, steps and fittings each have a size and a draw function `(ctx, box, materials)`, kept in a registry.
4. **Themes.** A theme is data: which registered parts and which palette. A recipe picks a theme and building features. Changing a theme must not change placement rules.
5. **Fit test.** For every building in `district-data.js`, every supported width and depth and every theme: no part leaves its zone, no wall part overlaps the roof, and no two parts overlap unless declared as layered (for example an awning over a door frame).

## Steps (one PR each)

1. **Zones and fit test.** Derive window and door positions from the roof's bottom edge. Add the geometry part of the fit test. Small buildings have about 22px of wall: try shorter windows or a shallower roof and show both to the Gamemaker.
2. **Slots.** Move all signs, awnings, clocks, boards, lamps and units to slots. Extend the fit test to them.
3. **Parts and themes.** Add the registry and move current looks into a default theme. Prove swapping with one small test theme.

## Rules

- The approved 5x4 house stays pixel-identical.
- Keep building IDs, footprints, door positions, seeds, rooms and loot.
- Raise the cache number in `sw.js`; run `npm test` and `npm run validate:assets`.
- Show portrait screenshots of every building and get Gamemaker approval before merging.

## Not covered

`docs/Glitch_1.png` to `Glitch_4.png` show Kira drawn on top of roofs, a sign and a fence. That is draw order, not building layout, and needs its own fix.
