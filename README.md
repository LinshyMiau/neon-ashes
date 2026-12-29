# Neon Ashes

A mobile-first, rain-soaked sci-fi pixel RPG. Explore Floodline Sector 09 as Kira, follow a repeating signal, synchronise relays, search abandoned buildings and fight the Wardens.

**Play:** [prompt-game-test.vercel.app](https://prompt-game-test.vercel.app)

The current build has one playable district. It uses a reusable district registry, per-district save data, configured exits and chapter milestones; the Floodline route currently ends at the demo boundary because a second district has not been added yet.

The first Floodline visual-alignment pass is complete: house roofs, dry matte roads, restrained airborne rain, neon facade signs, vending machines and local street lighting are implemented. The next gate is a real-phone visual review in portrait and landscape; broader city expansion should wait until that review is approved.

## Features

- Touch-first movement, with keyboard controls as an alternative.
- Data-configured districts, buildings, relays, hostile placements, exits and chapter milestones, with a district map showing the current area.
- A code-drawn neon-noir streetscape with utilitarian saddle-roof houses, dry asphalt, diagonal rain, neon facade signs and decorative vending machines.
- Enterable rooms with encounters, loot and persistent progress.
- Turn-based combat, character dossiers, inventory, recovery, and a mission journal with event-driven, district-bound or world-spanning configured quests.
- Browser saving and installable/offline support.

## Run locally

The game itself has no runtime package installation or build step. Serve the repository root over HTTP:

    python3 -m http.server 8000

Open http://localhost:8000. Do not open index.html using `file://`; root-relative assets and the service worker expect a web origin.

## For AI coding agents

Start with [AGENTS.md](AGENTS.md), then read [NOTES.md](NOTES.md). AGENTS.md is the short instruction entry point; NOTES.md is the compact source map and technical handover. Both are intentionally written for efficient code navigation, not as introductory programming tutorials.

The game uses native ES modules with no build step. `initializeGame()` is the single application entry point. Development-only checks use Playwright and an ES-module lexer; these dependencies are not shipped with the game. Run `npm install`, `npx playwright install chromium`, `npm test` and `npm run validate:assets` (Node 22). CI tests browser startup, navigation, relay interaction, combat, save/reload and offline startup. Automated Chromium tests do not replace testing the Vercel preview in real mobile Brave.

For changes, use a task branch and pull request into `main`; test the preview before merging.
