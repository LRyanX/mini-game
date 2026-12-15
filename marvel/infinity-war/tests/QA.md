# English build en01

Chrome touch simulation on 2026-12-15. Both [390 × 844](portrait390.log) and [320 × 640](portrait320.log) cleared the four arenas, triggered the snap and restarted in New York. Checks used touch input with a faster animation clock. Reviewed labels, menu text, stone captions, targeting and ending. No physical handset test. Older non-portrait logs refer to the Chinese combat build.

Run `node tests/test.mjs` and `node tests/melee.mjs` for physics and combat. Use an isolated Chrome debugging instance, then run `CHROME_TEST_PORT=9410 FULL=1 SPEED=3 node tests/rift.mjs 390 /tmp/battle-en` with the parent folder served at 127.0.0.1:8776.
