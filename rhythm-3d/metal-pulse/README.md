# Starship Overdrive

[Play the English build](http://127.0.0.1:8837/metal-pulse/)

Fire to the beat, weave through electrified gates and play back the carrier’s melody to blow its reactor. A run lasts about 90 seconds.

Serve the parent directory `rhythm-3d` over HTTP and open `metal-pulse/`. Keep the sibling `rhythm-runtime` folder for Three.js, GLTFLoader, Meshopt and KTX2.

## How to play

Destroy the core before your shields run out. Single targets lock automatically. On desktop, use Space to fire or charge, the arrow keys to dodge or switch sides, and the mouse to choose between two targets.

- **Intercept.** Tap anywhere when the reticle turns blue. Each of the first five shots has a 340 ms window on either side of the beat. During the drum break, swipe sideways to dodge. Hold to charge, then release when the drums kick in. Keep holding for auto-fire or time the release yourself for more points.
- **Attack the hull.** Tap the left or right half to pick a turret or a shield pickup. Destroying three turrets unlocks an extra gate choice. Destroying five unlocks another.
- **Fly through the gates.** Tap or swipe to switch sides. Stay in your lane if the route is clear. Avoid the red grid. When both gates are open, take the left one to restore a shield or the right one for triple points. Time the switch for a bonus.
- **Breach the ship.** Charge a fresh shot for each door. Release as the arrows meet. Crashing through costs one shield. Breach at least three doors to weaken the reactor.
- **Overload the core.** Hear a cue and tap on the next beat. Each response deals one damage. The final blast deals three damage with auto-fire or five with a perfect release. Deal ten damage in total to escape.

## Music

[Eerie Space Music](https://foozlecc.itch.io/eerie-space-music), track 2 by Potriel, published by Foozle under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). The arrangement runs for 260 beats at 173 BPM, starting at beat 44. The original stems are edited into pulse.mp3 (drums and backing), drive.mp3 (bass and rhythm) and voice.mp3 (synths and melody). The audio output clock drives timing and visuals. Two call-and-response sections leave space in the melody for the player’s hits.

## Art and sound credits

- tevy’s [Sentry Turret](https://tevy.dev/models/sentry-turret), [Corridor](https://tevy.dev/models/scifi-corridor-straight), [Corridor Door](https://tevy.dev/models/scifi-corridor-door) and [Reactor Room](https://tevy.dev/models/scifi-reactor-room), CC0. Adjusted scale, lighting, doors and turret motion.
- 3D Sci-Fi Assets by [JDML — Emerald Frontier Pack](https://jdml.com.au/assets) © 2026 JDML, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Capital Freighter, Escort Frigate, VTOL Gunship and Drydock Mega-Ring supply the carrier, cannons, fighters, escorts and dock. Modified materials, scale, lighting and dock passage. Armor parts reused as debris. [Original license](assets/JDML-license.txt)
- Toolbench’s [Sci-Fi Space Station Set](https://toolbenchdev.com/gamedev/cc0-game-assets/space-station-3d-models/) and [Deep Space Skybox](https://toolbenchdev.com/gamedev/cc0-game-assets/deep-space-skybox/), CC0.
- Three.js sample textures for [Earth](https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg), [clouds](https://threejs.org/examples/textures/planets/earth_clouds_1024.png), [lens flares](https://github.com/mrdoob/three.js/blob/dev/examples/textures/lensflare/lensflare0.png) and [sparks](https://github.com/mrdoob/three.js/blob/dev/examples/textures/sprites/spark1.png). [Engine license](../rhythm-runtime/vendor/LICENSE)
- Lentikula’s [Sci-Fi Weapon Shots](https://lentikula.itch.io/sci-fi-weapon-shots-sfx-freecc0), CC0. Edited Rifle 2, Pistol 3, Beam 1 and Beam 5 for pulses, misses, cannon fire and charging.
- Soiree Games (soiree.info), [Superior Sound FX](https://soireegames.itch.io/superior-sound-fx-vol-i), free for use in projects. Explosion1, Tiny Explosion and Woosh 2.

Original level and beat chart with rhythmic combat inspired by [Metal: Hellsinger](https://www.playstation.com/en-us/games/metal-hellsinger/).
