# Modular building generator plan

**Status (2 January 2027):** Steps 1–4 are complete and merged (PRs #88, #89, #91 and #92). This PR contains post-merge visual/rendering corrections to the shared generator; it must remain unmerged pending Gamemaker approval.

## Problem

The first generator passes established roof-derived wall zones and named frontage slots, but the roof details are not yet coherent. The current renderer adds generic metal chimney stubs according to roof width and a central louvred vent by default, even on archetypes that do not need them. Recipe-specific roof details are compressed into a shallow 7px band, so solar panels, ducts and other equipment can read as thin slits. The old terrace-house wall grille and pipe also read more like a vent than a recognisable outdoor air-conditioning unit.

These are architectural and component-system problems, not simply pixel-polish issues. Moving the existing ad-hoc details into a registry unchanged would preserve the inconsistencies.

## Goal

Build one procedural building system whose placement and component rules apply consistently to every building: landmarks, generated buildings, the authored Floodline house and its copy-only twin-house façade. The same rules must work for existing buildings and future generated lots, without protecting individual buildings from shared improvements or creating per-building drawing exceptions.

docs/reference.png remains the repository's visual comparison. The Gamemaker also keeps local reference pictures that can be used to steer the art direction back when needed; do not assume an agent can see local-only images unless they are attached or available in the repository.

## Design principles

1. **Zones first.** Layout computes the roof first, then derives the wall band from the roof's bottom edge to the ground. Windows and doors stay in the wall band; wall parts do not drift onto the roof.
2. **Named slots.** Signs, awnings, clocks, boards, lamps and wall units use named slots derived from the building geometry. A part declares its size and slot, not a hand-authored pixel position.
3. **Explicit equipment.** A building recipe explicitly declares its roof equipment. There is no automatic chimney count or generic vent merely because a roof is a certain width. An intentionally bare roof is represented by an empty equipment list.
4. **Measured parts.** Components have real pixel dimensions, footprints, mounting/base details and clearances. Roof equipment is placed in a measured roof zone, not squeezed into an arbitrary 7px strip.
5. **Procedural reuse.** Authored buildings, generated lots and copy-only façades use the same recipes, component renderers and fit rules. Do not preserve a visual exception just because it was an earlier screenshot baseline.
6. **Fit is a contract.** For every configured building, supported footprint and recipe: parts remain inside their zones, equipment does not collide with other equipment or structural details, and overlaps are allowed only when explicitly documented.

## Completed steps

### 1. Zones and fit test — complete (PR #88)

- Derive wall geometry from the roof's lower edge.
- Keep windows and doors inside the wall band.
- Add the geometry portion of the fit test, covering configured buildings and supported footprints.
- Small buildings use a shallower roof while retaining a supported window size.

### 2. Named fitting slots — complete (PR #89)

- Move signs, awnings, clocks, boards, lamps and wall units to named slots derived from roof, wall, window and door geometry.
- Resolve part positions from declared slot, size and minimum-width requirements rather than recipe-authored x/y coordinates.
- Distinguish required from optional fittings and report parts that cannot be placed.
- Include legacy terrace-house and utility fittings in fit-test bounds, with intentional layering declared.
- Cover every compiled district building, every kit recipe over configured footprints, and the copy-only twin-house façade.
- Portrait captures of every configured building and the twin-house composition are stored in docs/building-slots-step2/.

## Steps (one PR per top-level step)

### 3. Roofscape and exterior-equipment redesign — complete (PR #91)

This step replaces the current width-driven roof clutter with a coherent procedural equipment system. Complete all five phases below as one scoped Step 3 change; do not move on to Step 4 until the complete step has been reviewed and approved.

**Phase 1 — establish the attachment matrix**

Declare only the roof equipment each archetype genuinely needs. A roof recipe must not choose shingle, parapet, corrugated, ribbed or other surface textures. Step 3 leaves a neutral roof base; Step 4's theme/material system will own the complete roof-surface appearance. The equipment matrix is independent of that surface treatment.

Starting direction:

- Floodline houses: one well-proportioned masonry chimney/flue or a discreet vent, not an automatic pair of thin metal stubs.
- Kiosk: generally a clean roof; add an extractor only if the shop recipe needs one.
- Motel: no decorative chimney; a purposeful HVAC solution.
- Station: antenna plus one coherent ventilation/extraction assembly (do not add a separate duct that competes with the platform canopy).
- Clinic: skylight plus a ventilation unit.
- Archive: solar array plus a service duct.
- Workshop: extraction fan/duct.
- Substation: purposeful electrical/service equipment, not generic roof decoration.
- Storage: mostly clear roof, optionally an access hatch.
- Residential blocks and future house variants: restrained residential equipment using the same shared rules.

Treat this as a design starting point, not a mandate to add every listed item. A recipe may intentionally have no roof equipment.

**Phase 2 — build reusable procedural equipment components**

Create reusable component renderers for the required equipment, such as masonry chimney/flue, vent stack, rooftop exhaust unit, HVAC condenser, skylight, solar array, antenna, duct and access hatch. Each component needs a measured footprint and coherent visible construction: casing or masonry, cap/grille/panel details, base or mounting, depth/shadow cues and any necessary pipe or support.

The component set must be data-driven and reusable across recipes. Do not solve one building by adding a one-off drawing branch.

**Phase 3 — place equipment in measured roof zones**

Replace the arbitrary 7px roof-detail band with a roof equipment zone derived from the actual roof geometry and available surface. Place and size parts using declared dimensions and fit rules. Equipment must not overlap other equipment, roof signs, parapets, roof edges or structural details unless an intentional relationship is explicitly declared and tested.

Do not draw generic chimney stubs or a generic central louvred vent by default. Each recipe must explicitly declare the equipment it uses; roof width alone must never create a chimney. Apply the same component and placement rules to the authored 5×4 house and the copy-only twin-house façade.

**Phase 4 — make air-conditioning recognisable and placeable**

Replace the old terrace-house 18×13 wall grille/casing and small pipe with a recognisable outdoor condenser: clear casing, fan/grille face, depth or shadow, mounting brackets and connecting pipework. It must fit a genuinely free wall area without covering a window, door or other required fitting. Apply the same reusable treatment to the twin-house façade.

The Motel currently declares an optional low-wall AC fitting that the resolver omits because it cannot fit. Resolve this deliberately: redesign the available slot/layout so the intended unit is visibly placed, or remove the declaration only if the archetype is explicitly designed not to have one. Do not leave a misleading, silently omitted equipment declaration. Required/optional status must reflect the actual design intent.

**Phase 5 — enforce the system and review every building**

- Test every configured building, every kit recipe and every distinct supported footprint, including the copy-only twin-house façade.
- Assert that every roof component is explicitly declared, lies inside its roof zone, and has no undeclared overlap with another component, sign, roof edge or structural part.
- Test empty equipment lists, required components, optional components and clear omission reasons.
- Remove the old width-based chimney/vent assumptions and update tests that encoded them.
- Replace the former 5×4 pixel-identity lock with meaningful component, layout, bounds and appearance assertions. Do not retain an old pixel hash as a reason to block an intentionally approved redesign; keep unrelated regressions intact.
- Capture and inspect portrait screenshots of every building, plus close-ups of roofs and AC units. Compare with docs/reference.png and any local reference images the Gamemaker supplies. Report anything that visibly drifts from the intended art direction.

**Step 3 invariants:** preserve gameplay IDs, lot positions, footprints, entrance positions/orientations, rooms, encounter data, exits and loot. This is a visual/component-system redesign, not permission to alter gameplay or district generation seeds.

### Step 3 implementation status — complete and merged (PR #91)

All five Step 3 phases were reviewed and merged in PR #91 from `step-3-roofscape-equipment`. Its portrait gallery remains at `docs/building-roofscape-step3/README.md`. Step 3 intentionally left roof surfaces neutral so this Step 4 theme system could own material and texture.

- **Phase 1 — attachment matrix:** explicit `roofEquipment` for every recipe. Empty lists keep the kiosk and storage roofs bare; the motel uses HVAC; civic/industrial recipes select only their needed equipment. The roof base remains neutral in Step 3: roof surface texture/material is not attachment data and is deferred to the Step 4 theme.
- **Phase 2 — reusable equipment:** registered measured renderers for masonry flues, vent stacks, extractors, HVAC condensers, skylights, solar arrays, antennas, ducts, access hatches and electrical service units. Components include bases/mounts, casing or masonry, depth/shadows and visible face details.
- **Phase 3 — measured roof placement:** equipment is positioned within a roof zone derived from the shared layout. Required parts fail loudly when unknown, out of bounds or overlapping another component. Roof obstacles are reused by frontage fitting so signs/canopies do not silently cover roof equipment. No width-driven chimney or default central vent remains.
- **Phase 4 — wall-mounted HVAC and exterior fittings:** the shared wall-low slot searches free measured wall rectangles around windows, doors, downpipes, lamps and other fittings. The condenser is a visible casing/fan/grille unit with mounts and linework. Required house and Motel condensers resolve without a footprint-specific drawing branch.
- **Phase 5 — regression and visual review:** old 5×4 pixel identity lock replaced with shared-layout, recipe, bounds and rendered-pixel assertions. Generated-house curtain and south-door regressions remain covered. Portrait captures include all 14 configured buildings plus a separate 5×4 house/twin composition in `docs/building-roofscape-step3/README.md`.

**Step 3 validation:** PR #91 merged after visual review. Step 4 was then completed and merged in PR #92; this plan records the post-merge corrections and additional review evidence below.

### 4. General building-part registry and themes — complete (PR #92)

Step 4 owns the roof-surface system: material family, colour treatment, shingles/courses, parapet finish, corrugation, seams, wear and other theme-driven surface texture. It should apply the selected theme consistently beneath Step 3 equipment without making equipment choice determine the roof material.

- Add the general registry for roof, wall, window, door, steps and fittings. Each registered part has a measured size and a draw function such as (ctx, box, materials).
- Keep reusable component definitions separate from recipe placement. Recipes select registered parts and named slots; they do not contain custom drawing branches or hard-coded coordinates.
- Make a theme data-driven: it selects registered parts and a palette without changing geometry or placement rules.
- Move the coherent designs completed in Step 3 into the default theme rather than treating the current ad-hoc roof details as the target.
- Prove theme swapping with one small test theme. The same recipe, fit rules and geometry must work under both themes.

### Step 4 implementation status — complete and merged (PR #92)

Step 4 was reviewed and merged in PR #92 on 2 January 2027, based on the Step 3 merge. Its implementation established the shared registry and theme system described above.

- BUILDING_PART_REGISTRY registers roof, wall, windows, door, fittings and steps with measured bounds and draw functions.
- BUILDING_THEMES selects registered parts, palette and roof surface independently of recipe geometry. Residential roofs use shingle courses, civic/commercial roofs use parapet panel seams, and industrial roofs use corrugation.
- Recipes select a theme and retain equipment, frontage, fitting and layout data. The authored 5×4 house and its twin use the same shared renderer.
- An alternate corrugated test theme proves visible material changes without changing measured layout, equipment or fitting geometry.
- Step 4 validation at merge: npm test passed 138/138; npm run validate:assets passed (39 runtime assets, 43 offline precache entries).

### Post-merge visual corrections and evidence — 2 January 2027

This follow-up corrects issues found during a second visual/code review; it does not add a roadmap step or change gameplay, building footprints, district placement or room data.

- **Canvas palette ownership:** roof-equipment shadows/highlights now read from the streetscape palette; the HVAC grille reads from house details; the default streetscape palette declares the AC shell/face/vent/sill colours. A Canvas fillStyle setter regression test exercises every district building, the twin façade and a test-theme draw.
- **Porch fit:** the fitting resolver now treats the porch landing, step treads, rail bodies and raised rail posts as obstacles. Required AC units remain in the recipes and are moved/resized to a clear wall position. Tests reject any AC/porch intersection.
- **District theme selection:** district.rendering.buildingThemes may map a recipe ID to a theme name or theme object. The selected override reaches both the street-house and building-kit renderers, including the copy-only twin. An absent/empty map retains the previous default output.
- **House roof/wall details:** the masonry chimney is a narrow capped flue with shading. Full-size street-house layouts reserve the outer corners for the existing shared downpipe renderer and fit those pipes outside window assemblies.
- **Visual-review correction:** earlier Step 3/Step 4 review evidence did not include the enlarged roof and AC crops requested for component inspection. This follow-up adds full-scene images for all 14 configured Floodline buildings (each 412×892 physical pixels), 14 enlarged roof crops, all four AC closeups, four wider AC/porch clearance views and three downpipe detail crops. See docs/building-generator-fixes/README.md.
- **Cache:** the service-worker cache version is incremented so deployed clients request the corrected renderer.

The screenshot set is an authored visual review of the current district state, not a claim of real-device verification. The PR remains unmerged pending Gamemaker review.

## Rules

- **No protected 5×4 baseline:** the Gamemaker explicitly removed the old pixel-identical restriction on 1 January 2027. The authored 5×4 house and its copy-only twin may be redesigned and must receive the same procedural improvements as other buildings.
- Use the same shared rules for authored and generated buildings. Do not add special-case drawing paths for the baseline house or its duplicate.
- Keep gameplay building IDs, lot positions, footprints, door/entrance positions, room data, encounters, exits and loot unchanged unless the Gamemaker separately approves a gameplay change.
- Keep the portrait-first art direction and use the repository and Gamemaker-supplied reference images for visual review. If the art drifts, correct it against the references rather than preserving an accidental intermediate design.
- Raise the cache number in sw.js whenever shipped runtime assets change. Run npm test and npm run validate:assets.
- For each step, show portrait screenshots of every affected building and obtain Gamemaker approval before merging. Do not start a later step without a separate explicit task.

## Not covered

docs/Glitch_1.png to docs/Glitch_4.png show Kira drawn on top of roofs, a sign and a fence. That is draw order, not building layout, and needs its own fix.


## 2 January 2027 — Shared district visual language and environment test block

The development gallery now treats architecture, material palette and environment zone as separate but composable inputs. Five district presets provide coherent starting combinations:

- **Old Quarter:** residential masonry, ember brick and irregular cobble/pavement.
- **Civic Spine:** civic stone, limestone and formal slabs/bollards.
- **Industrial Basin:** industrial steel, oxide tones and service-yard concrete/hazard markings.
- **Night Market:** commercial tiled facades, plum enamel and offset pedestrian paving/crosswalks.
- **Transit Edge:** transit engineering, harbor teal and long-banded platform concrete.

js/district-styles.js owns the shared palette, zone and preset data. drawBuilding() accepts the optional district.rendering.visualStyle descriptor; recipe form, measured layout, equipment and frontage remain independent. The generator adds roof profiles (ridge/parapet/sawtooth/monitor/mansard), roof finishes (shingle/slate/parapet/corrugated/standing seam), facade surfaces (masonry/ashlar/metal/glazed panel/tile) and recipe-selected structural profiles (rowhouse/apartment/civic/factory/utility/warehouse/storefront/motel/clinic/archive/station).

The gallery pairs each selected building with a generated development streetscape. Palette colours, zone ground/paving seams, road markings, lighting and zone prop grammar all derive from the same active style selection. Presets are independently overridable for architecture, palette and zone to make mismatches easy to inspect.

Existing authored game districts retain their previous per-recipe visual defaults unless they explicitly opt into district.rendering.visualStyle. The shared measured fit/layout system and all gameplay/save coordinates remain unchanged. The gallery and environment block are development-only.
