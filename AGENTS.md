# AI coding-agent entry point

1. Read `NOTES.md` for the compact source map, data contracts, shared-state caveats, test rules and current project/visual-review status.
2. Inspect only task-relevant implementation files. Code is authoritative if docs drift.
3. Start from latest `main`; use a scoped task branch/PR. Do not edit the separate `mobile-3d-game` project.
4. Runtime is vanilla JS using native ES modules; `index.html` loads only `js/main.js`. Import every cross-file name explicitly. Never reassign an imported binding; add a setter in its owner.
5. Put mutable bindings in their primary owner files. Use `js/initialize.js` as the explicit startup composition root; register domain subscribers and browser listeners only through named, idempotent initialisers. Avoid startup side effects during script evaluation.
6. Modules may import each other in cycles, so only `config.js`, `events.js` and `district-data.js` values may be used while a module is being evaluated.
7. Preserve stable IDs for districts, relays, hostile instances, buildings, exits and loot; saves are keyed by district ID.
8. Keep district content, exit rules and chapter milestones in `districts.js`; do not duplicate counts/positions/labels or use array positions as identity.
9. Keep drawing separate from gameplay/state mutation. Use domain events for gameplay facts; `progression.js` owns local rewards, `districts.js` owns area/chapter transitions and `quests.js` owns configured objectives/rewards. Use the narrowest matching `draw-*.js` file.
10. New gameplay/runtime JS file: import it, then update `sw.js` `ASSETS` and `NOTES.md`. Development-only pages under `/tools` use a separate browser entry point and stay out of the game service-worker precache.
11. Update `NOTES.md` with relevant architectural/data/save/control/progression/loading/validation changes. Keep it compact and AI-oriented.
12. Run `npm test` and `npm run validate:assets`; CI also installs Chromium and runs the browser integration suite. Test the Vercel preview in mobile Brave for affected flows because automated Chromium cannot replace real-device touch validation.
13. For visual work, follow the approved reference constraints and milestone status in `NOTES.md`. The 6.1–6.4 street-alignment pass is complete. The owner has approved the two-house exterior in portrait; portrait is the only required review orientation. Landscape compatibility is explicitly out of scope. Do not begin further roadmap work without an explicit task from the owner.
