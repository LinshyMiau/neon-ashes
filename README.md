# Neon Ashes

A mobile-first, rain-soaked sci-fi pixel RPG. Explore Floodline Sector 09 as Kira, follow a repeating signal, synchronise relays, search abandoned buildings and fight the Wardens.

**Play:** [prompt-game-test.vercel.app](https://prompt-game-test.vercel.app)

The current build is a playable single-district demo. The Warden Gate and chapter-end encounter mark the end of the current slice.

## Features

- Touch-first movement, with keyboard controls as an alternative.
- District map showing the player, buildings, relays, hostiles and current objective.
- Enterable rooms with encounters, loot and persistent progress.
- Turn-based combat, character dossiers, inventory, recovery, and a mission journal with an event-driven, data-configured quest chain.
- Browser saving and installable/offline support.

## Run locally

No package installation or build step is required. Serve the repository root over HTTP:

    python3 -m http.server 8000

Open http://localhost:8000. Do not open index.html using `file://`; root-relative assets and the service worker expect a web origin.

## For AI coding agents

Start with [AGENTS.md](AGENTS.md), then read [NOTES.md](NOTES.md). AGENTS.md is the short instruction entry point; NOTES.md is the compact source map and technical handover. Both are intentionally written for efficient code navigation, not as introductory programming tutorials.

The game currently uses classic JavaScript scripts sharing a global scope. Native ES modules are a deferred option, not an active migration task. GitHub Actions runs JavaScript syntax checks, 16 gameplay-logic regression tests and script/offline-asset consistency checks. Run the tests locally with `node --test tests/*.test.js` (Node 22; no npm dependencies). The VM suite does not replace testing the Vercel preview in a real mobile browser for gameplay, touch and layout changes.

For changes, use a task branch and pull request into `main`; test the preview before merging.
