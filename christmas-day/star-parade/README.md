# Christmas Star Parade

On Christmas night, a little elf sets out to bring three Wish Stars home from Snow Village, Gingerbread World, and Jingle Bell World. Run around the globes as local gravity keeps pulling you toward the center of the world under your feet. Your first move starts the clock.

- On touchscreens, use the left stick to move and the right button to jump. On keyboards, use WASD or the arrow keys and press Space to jump. Near gift springs or wreaths, the same button bounces or launches you.
- Follow the snowy path to the first Wish Star. Jump into the glowing wreath to reach the next world. You can adjust your landing in midair.
- Choose either gift spring to bounce onto the raised gingerbread platform. Steer in midair and try again if you land short.
- Watch the moving Wish Star and the low-flying bells. Time your bounce to intercept the star. A bell hit knocks you back while keeping your progress.
- Steer the reindeer sleigh around snow clouds and through floating wreaths for a boost. After landing, carry the stars across the village to the Christmas tree. When the fireworks finish, you can play again.

## Local preview

From `christmas-day`, run `python3 -m http.server 8834 --bind 127.0.0.1`, then open [Christmas Star Parade](http://127.0.0.1:8834/star-parade/). The game requires WebGL 2. Audio starts with the first interaction.

## References and assets

- Planetary traversal draws on Nintendo’s [Gravity 101 of Super Mario Galaxy](https://www.nintendo.com/en-gb/News/2008/Gravity-101-of-Super-Mario-Galaxy-250418.html). The holiday props and exploration rewards draw on Team Asobi’s [Astro Bot Winter Wonder update](https://blog.playstation.com/2024/12/11/astro-bot-winter-wonder-update-out-tomorrow/).
- The [Snow 02](https://polyhaven.com/a/snow_02) diffuse and normal textures are by Rob Tuytel, distributed under CC0 by Poly Haven.
- The wreath, reindeer, and sleigh are from [Kenney Holiday Kit](https://kenney.nl/assets/holiday-kit), CC0. Some fir trees, presents, and Christmas trees are from [3DAssets.dev Christmas Village](https://3dassets.dev/packs/christmas-village), CC0.
- The elf, houses, gift springs, gingerbread platform, bells, central Christmas tree, sky, and effects are original or procedurally generated. Music, wind, footsteps, jumps, and feedback sounds are synthesized in the browser.
- Three.js is distributed under the [MIT license](vendor/LICENSE).
