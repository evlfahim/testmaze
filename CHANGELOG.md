# Changelog

## 0.1.0

Initial release.

- Procedurally generated maze on canvas with start/end and test-gate corridors
- Gates bound to named tests: failing = blocked, passing = open
- Live in-browser test runner with run/rerun control
- Seeded levels with increasing gate counts
- Score/timer and pass-rate HUD
- Keyboard and touch/click movement with cell-to-cell animation
- DOM-free core (`src/core`) with a plugin API (`createGame`)
- Custom tests, gates, themes, and levels via the plugin API
- Accessibility: ARIA labels, keyboard-only play, reduced-motion mode
- LocalStorage progress persistence and level select/advance UI
