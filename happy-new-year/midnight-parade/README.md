# Midnight Parade

A single-player New Year's Eve skating game. Light all four fireworks before midnight. The first input starts a 75-second clock. Drag in any direction, use the arrow keys or WASD. Short drags let you fine-tune your approach. Release to stop. North stays at the top of the map.

- Gold 2 — Pick up three chicks and skate onto the gold pad. Multiple deliveries count.
- Pink 0 — Skate over the fuse in either direction. After five seconds without lighting a new segment, the last two go dark.
- Green 2 — Launch from either side and steer through the moving hoop. You can try again from the far ramp.
- Purple 7 — Light the first three fireworks, bring four chicks to purple and release. Keep both wings in formation for 1.25 seconds. If a sled interrupts, wait for it to clear and tap to regroup.

Sled collisions and missed jumps cost a spark. A hit to the tail scatters teammates. Star balloons restore a spark and grant a 4.6-second shield and magnet. The parade ends when time or sparks run out.

## Run locally

Use a WebGL 2 browser. From this directory run `python3 -m http.server 8853 --bind 127.0.0.1` and open [the rink](http://127.0.0.1:8853/). Run `node check.mjs` for gameplay tests.

## Credits

Group movement inspired by [Crowd City](https://apps.apple.com/us/app/crowd-city/id1444062497). The rink, launch stations and challenges are original. The penguin model was optimized with meshoptimizer. The following models are from Grab3D (CC0).

- [penguin](https://grab3d.com/models/animals/penguin/)
- [igloo-house](https://grab3d.com/models/buildings/igloo-house/)
- [snowy-cabin](https://grab3d.com/models/buildings/snowy-cabin/)
- [ferris-wheel](https://grab3d.com/models/city/ferris-wheel/)
- [iceberg](https://grab3d.com/models/nature/iceberg/)
- [snowy-pine-tree](https://grab3d.com/models/nature/snowy-pine-tree/)
- [balloon](https://grab3d.com/models/props/balloon/)
- [disco-ball](https://grab3d.com/models/electronics/disco-ball/)
- [beanie](https://grab3d.com/models/props/beanie/)
- [firework-rocket](https://grab3d.com/models/props/firework-rocket/)
- [snowman](https://grab3d.com/models/props/snowman/)
- [top-hat](https://grab3d.com/models/props/top-hat/)
- [sled](https://grab3d.com/models/sports/sled/)
- [hot-air-balloon](https://grab3d.com/models/vehicles/hot-air-balloon/)

[Ice 004](https://ambientcg.com/view?id=Ice004) from ambientCG and [Winter Lake 01](https://polyhaven.com/a/winter_lake_01) from Poly Haven are CC0. Three.js and loaders are MIT licensed (vendor/LICENSE). Barlow Condensed uses OFL 1.1 (assets/FONT.txt). See assets/bold.json for Helvetiker Bold credits.

Music and effects come from the project's existing Sound library, including midnight-arcade/shared/audio, crowd audio and fireworks. Audio starts on first input. The top-right button toggles sound.
