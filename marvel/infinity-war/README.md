# Infinity War · Titan's Reckoning

English review build en01. Take control of Thanos in four alternate battles. The six Stones are available from the start. Defeat the last five echoes and make the final snap.

[Campaign](http://127.0.0.1:8776/infinity-war/?v=en01) · [Practice](http://127.0.0.1:8776/infinity-war/?v=en01&free=1)

The project is self-contained. Run `python3 -m http.server 8781 --bind 127.0.0.1` in the game folder and open [the local site](http://127.0.0.1:8781/). Requires WebGL 2, ES modules and Web Audio. Touch the screen to unlock sound.

## Controls

Thanos pursues the gold target and fights automatically. Tap a hero or nameplate to lock on. Tap again to release. Red means a charged attack is coming. Tap a Stone to imbue the next strike. Each Stone costs 20 energy and recharges in five seconds. Below 20 energy the shield drops.

- Power launches enemies and fractures nearby buildings and terrain.
- Space pulls enemies, including airborne ones, and debris together. A falling tower or an incoming storm changes the pull destination.
- Reality raises the ground and encases enemies in crystal. Collisions or other Stone strikes can shatter it.
- Time reverses shots and rebuilds towers. Damage during stasis echoes when time resumes.
- Mind turns an enemy. Intercept an incoming attack to turn it against another hero.
- Soul links nearby enemies, spreading damage and draining health.

Tap a tower's crack to drop its floors across the street for 20 energy. Time can restore a building so you can knock it down again. New York has four breakable towers and Wakanda has two. On the Bifrost, lightning tracks your last position. Thor resists it. In the Time Rift, the vortex bends movement and reverses direction when reinforcements arrive.

## Assets and implementation

Character and equipment meshes come from user-provided archives, including [Future Fight](https://models.spriters-resource.com/mobile/marvelfuturefight/), [Black Panther](https://models.spriters-resource.com/mobile/marvelscontestofchampions/asset/298126/), [Bucky](https://models.spriters-resource.com/mobile/captainamericathewintersoldier/asset/642481/) and [Stormbreaker](https://models.spriters-resource.com/mobile/thorthedarkworldtheofficialgame/asset/641204/). The axe differs from the film. For local review only. Public redistribution rights have not been verified.

Scenery uses Poly Haven [Rocky Terrain 03](https://polyhaven.com/a/rocky_terrain_03), [Mossy Sandstone](https://polyhaven.com/a/mossy_sandstone), [Metal Plate 02](https://polyhaven.com/a/metal_plate_02), [Asphalt 02](https://polyhaven.com/a/asphalt_02), local rock and sky maps, and Mint [city building](https://mint.gg/free-3d-models/new-york-city-building), [skyscraper](https://mint.gg/free-3d-models/art-deco-skyscraper) and [taxi](https://mint.gg/free-3d-models/yellow-taxi-cab). [Three.js license](vendor/LICENSE).

Combat uses simplified collision shapes, procedural poses and short motion histories. Distant buildings are decorative. [Test notes](tests/QA.md).
