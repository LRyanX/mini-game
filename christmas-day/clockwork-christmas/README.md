# Clockwork Christmas

A portrait 3D Christmas-day defense game. Protect the five lights on the workshop tree and drive out the Clockwork King.

Drag the joystick to move and tap **Strike** to knock toys back. On desktop, use WASD or the arrow keys and Space. Keep an eye on the golden target ring. Strikes prioritize toys stealing a light or trying to get away with one. Gifts are picked up on contact and power the next successful strike.

The toys branch onto two side ramps as the round progresses. Wind-up cars rush uphill and drummers can steal lights from the lower floor. A running conveyor speeds up toys and the player. Catch a thief before it escapes to recover the stolen light. Every three defeats ring the bell and send a snow wave across the workshop.

The Clockwork King's shield blocks frontal strikes. Flank him or step outside the warning circle for his ground slam, then strike while he recovers. The workshop falls if all five lights are lost or the 105-second limit expires.

## Local preview

Run `python3 -m http.server 8834` in `christmas-day` and open `http://127.0.0.1:8834/clockwork-christmas/`. Three.js and the assets ship locally. The first interaction enables audio.

## Credits

- [Hades](https://www.supergiantgames.com/games/hades/) and [Vampire Survivors](https://poncle.games/vampire-survivors) informed the combat pacing. The workshop, enemy patterns, palette, music, and moves were made for this project.
- [RobotExpressive](https://github.com/mrdoob/three.js/blob/dev/examples/models/gltf/RobotExpressive/README.md) by Tomás Laulhé and Quaternius, CC0. The project uses the original rig and animations, with new colors and accessories.
- [Toy Car](https://github.com/KhronosGroup/glTF-Sample-Assets/blob/main/Models/ToyCar/LICENSE.md) by Guido Odendahl and Eric Chadwick, CC0.
- [Fir Sapling](https://polyhaven.com/a/fir_sapling), [Gothic Cabinet](https://polyhaven.com/a/GothicCabinet_01), [Herringbone Parquet](https://polyhaven.com/a/herringbone_parquet), [Marble Tiles](https://polyhaven.com/a/marble_tiles), and [Christmas Photo Studio HDRI](https://polyhaven.com/a/christmas_photo_studio_01) are from Poly Haven, CC0.
- Three.js is distributed under the [MIT License](vendor/LICENSE).
