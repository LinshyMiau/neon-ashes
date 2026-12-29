# AI coding-agent instructions

- Read `NOTES.md` first. It is the compact project-specific handover and source map.
- Then inspect only the implementation files relevant to the task. Treat code as authoritative if documentation is stale.
- Start from the latest `main`; work on a task branch and keep changes scoped. Do not edit the separate `mobile-3d-game` project.
- This is currently a static vanilla-JS app using classic scripts and shared globals. Respect the script order in `index.html`; avoid new top-level names and do not mix ES modules into the current runtime. A full native-ESM migration is a separate architecture task.
- Preserve stable IDs for relays, hostile instances, buildings and loot. Persisted progress depends on them.
- Keep world content data-driven. Do not add parallel hard-coded counts, positions, labels or array-index identity.
- Keep rendering separate from gameplay/state mutation. Put drawing changes in the narrowest matching `draw-*.js` file.
- When adding a JS file, update `index.html`, `sw.js` `ASSETS`, and `NOTES.md`.
- Update `NOTES.md` in the same PR whenever module ownership, data contracts, save semantics, controls, progression, loading or validation changes. Keep it concise and AI-oriented; avoid introductory programming explanations.
- Run the GitHub validation workflow and test the Vercel preview in a real mobile browser for affected gameplay/touch/layout flows. CI syntax checks are not gameplay tests.
