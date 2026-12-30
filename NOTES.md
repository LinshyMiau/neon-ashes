# Neon Ashes â€” AI handover

**Use:** compact project context for AI coders. Start at `AGENTS.md`, then read this file and inspect only task-relevant source. Source code wins if docs drift. Keep this file concise; update it with changes to architecture/contracts.

## Current status and next review gate (30 December 2026)

- The Floodline implementation slices have merged: [6.1 roofs / PR #32](https://github.com/LinshyMiau/neon-ashes/pull/32), [6.2 dry matte ground / PR #33](https://github.com/LinshyMiau/neon-ashes/pull/33), [6.3 airborne rain / PR #34](https://github.com/LinshyMiau/neon-ashes/pull/34), and [6.4 street details and lighting / PR #35](https://github.com/LinshyMiau/neon-ashes/pull/35). The owner has reviewed the two house exteriors in portrait and says they look good; this records approval of their current exterior presentation.
- The current Floodline scene draws the specialised hero house with a broad shingled roof, siding, brick base and lit windows; its `copyOf` twin reuses the same house drawing with dark windows/curtains. The street uses dry matte asphalt (no authored puddles or road reflections), two restrained diagonal airborne-rain layers, subtle haze, one separate magenta `BAR` sign, two decorative cyan/magenta vending machines and low-intensity local lighting. Two streetlamp fixtures are also configured.
- The visual target remains a vertical 9:16 top-down neon-noir street: broad shingled house roofs, siding and brick bases, dark matte ground, crisp p¶»§q«^