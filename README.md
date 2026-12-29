# Neon Ashes

A mobile-first, rain-soaked sci-fi pixel RPG. Explore Floodline Sector 09 as Kira, follow a repeating signal, synchronise relays, search abandoned buildings and fight the Wardens.

**Play:** [prompt-game-test.vercel.app](https://prompt-game-test.vercel.app)

The current build has one playable district. It now uses a reusable district registry, per-district save data, configured exits and chapter milestones; the Floodline route currently ends at the demo boundary because a second district has not been added yet.

## Features

- Touch-first movement, with keyboard controls as an alternative.
- Data-configured districts, buildings, relays, hostile placements, exits and chapter milestones, with a district map showing the current area.
- Enterable rooms with encounters, loot and persistent progress.
- Turn-based combat, character dossiers, inventory, recovery, and a mission journal with event-driven, district-bound or world-spanning configured quests.
- Browser saving and installable/offline support.

## Run locally

No package installation or build step is required. Serve the repository root over HTTP:

    python3 -m http.server 8000

Open http://localhost:8000. Do not open index.html using `file://`; root-relative assets and the service worker expect a web origin.

## For AI coding agents

Start with [AGENTS.md](AGENTS.md), then read [NOTES.md](NOTES.md). AGENTS.md is the short instruction entry point; NOTES.md is the compact source map and technical handover. Both are intentionally written for efficient code navigation, not as introductory programming tutorials.

The game currently uses classic JavaScript scripts sharing a global scope, but mutable state ownership and startup responsibilities are being made explicit ahead of a native ES-module migration. `initializeGame()` is the single application entry point; systems and browser listeners are wired through explicit initialisers. GitHub Actions runs JavaScript syntax checks, 25 gameplay-logic regression tests and script/offline-asset consistency checks. Run the tests locally with `node --test tests/*.test.js` (Node 22; no npm dependencies). The VM suite does not replace testing the Vercel preview in a real mobile browser for gameplay, touch and layout changes.

For changes, use a task branch and pull request into `main`; test the preview before merging.
