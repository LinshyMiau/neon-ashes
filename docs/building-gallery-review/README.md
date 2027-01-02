# Building gallery review captures

These browser captures accompany the dev-only building recipe gallery.

- `gallery-mobile.jpg` — gallery list in a 412×892 portrait CSS viewport.
- `gallery-zoom.jpg` — tap-to-zoom inspection view at the same viewport.

Both are captured with Playwright at device scale factor 2. They show the gallery's own UI and previews drawn by the shared game building renderer. The PNG export itself is tested separately for exact 8× pixel dimensions and valid PNG encoding.
