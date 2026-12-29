# Neon Ashes

A mobile-first, rain-soaked sci-fi pixel RPG. Explore Floodline Sector 09 as Kira, follow a repeating signal, synchronise relays, search abandoned buildings and fight the Wardens.

**Play:** [prompt-game-test.vercel.app](https://prompt-game-test.vercel.app)

The current build is a playable single-district demo. The Warden Gate and chapter-end encounter mark the end of the current slice.

## What is in the game

- Touch-first movement with keyboard controls as an alternative.
- A district map showing the player, buildings, relay progress, hostiles and the current objective.
- Enterable rooms with encounters, loot and persistent progress.
- Turn-based combat, character dossiers, inventory, healing/rest and a mission journal.
- Browser-based saving and installable/offline support.

## Run it locally

Neon Ashes uses plain HTML, CSS and vanilla JavaScript. There is no package installation or build step.

Serve the repository root over HTTP:

    python3 -m http.server 8000

Then open http://localhost:8000. Do not open index.html directly as a file: the game uses root-relative asset paths and a service worker.

## Development

**NOTES.md is the primary developer handover.** It documents the actual script loading order, module responsibilities, shared-global rules, world data structures, save behaviour, controls, offline assets and validation process.

The project intentionally uses classic JavaScript scripts sharing a global scope. Keep index.html script order and the service-worker asset list in sync when adding a module.

GitHub Actions checks JavaScript syntax and script/offline-asset consistency. These checks do not replace testing the Vercel preview in a real mobile browser.

For changes, use a task branch and pull request into main. Check the automated validation and test the preview before merging.