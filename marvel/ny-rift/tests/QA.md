# New York Rift · English review

The English edition keeps the 30 encounters from rush08, including eight two-phase fights. The final attack destroys the carrier.

Run from this folder with a recent Node.js version.

- `node tests/campaign.mjs` checks campaign progression, stationary touches, armor, parries, power links, counters, cloaking and retries. The same blast can hit a nearby target and leave a distant one unharmed.
- `node tests/runs.mjs` plays seeded campaigns with the test pilot.
- `node tests/render.mjs` checks character poses, slingshot heading and visible geometry.

Portrait review uses headless desktop Chrome with touch emulation, a test-only state reader and accelerated animation frames. All progression comes from touch events. Elapsed simulation time differs from human play time. At 360 × 844, letting enemies attack until armor runs out opens the English defeat screen. Retry restores the bridge encounter with four segments. Flinging a scout into gold armor breaks the plate. The browser audio graph is captured before output. Physical phone performance and speakers have not been tested.

The English build cleared all 30 encounters from a fresh load at 390 × 844 (215.92 game seconds) and 320 × 640 (214.82 game seconds) with a 2.55× frame clock. Both runs reached the ending, restarted at the opening and produced stereo audio at 48 kHz without browser exceptions. The separate defeat/retry run verified the final wording of the defeat message.
