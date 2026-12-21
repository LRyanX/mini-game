# Christmas Rooftop Delivery

Run the last Christmas gift across a snowy village and deliver it to Santa before the sleigh takes off.

- **Touch** Drag the joystick to run. Tap Jump or use magic near a glowing star. Tap the bridge marker to unwrap it.
- **Keyboard** Move with WASD or the arrow keys, jump with Space, and cast with E.
- Dodge the swinging bells on the way to the lift. On the fork, step under either bell to turn the bridge. You can change your choice before crossing.
- The high route has roof gaps and tiles that collapse underfoot. The narrow gold-edged strip stays intact. Take the reindeer bell to call the trolley from the garden.
- The low route winds through slippery eaves where red rings warn of falling ice. Deliver the extra gift at the fireplace to raise the candy-cane stairs.
- Both routes meet at the Snowball Garden. Dodge the snowballs, take the snowflake key, and go through the ice gate. A collision sends you back to the garden entrance and drops the key.
- Ride the trolley and use the chimney draft to reach the upper roofs. Watch for crosswinds on the last two gaps. Falls return you to the latest roof and keep completed deliveries and opened routes.

## Local preview

Run `python3 -m http.server 8834` in `christmas-day` and open [Christmas Rooftop Delivery](http://127.0.0.1:8834/rooftop-delivery/). This game uses WebGL 2. Audio starts with the first interaction.

## References and assets

- Route changes draw on the [It Takes Two gameplay trailer](https://www.ea.com/games/it-takes-two/it-takes-two/news/it-takes-two-official-gameplay-trailer) and the [Superliminal developer breakdown](https://blog.playstation.com/?p=332742).
- The reindeer, sleigh, wreath, and nutcracker are from [Kenney Holiday Kit](https://kenney.nl/assets/holiday-kit), CC0. Fir trees, some decorations, lanterns, and small gifts are from [3DAssets.dev Christmas Village](https://3dassets.dev/packs/christmas-village), CC0.
- The elf, timber houses, main Christmas trees, bells, fireplace, candy stairs, and effects were made for this game.
- [Santa by MiniPoly](https://poly.pizza/m/DYuGfRWcOM) is [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The model was scaled and repositioned.
- The environment and materials use CC0 assets from Poly Haven. [Snowy Park 01](https://polyhaven.com/a/snowy_park_01) · [Snow 01](https://polyhaven.com/a/snow_01) · [Herringbone Parquet](https://polyhaven.com/a/herringbone_parquet) · [Marble Tiles](https://polyhaven.com/a/marble_tiles) · [Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02)
- The game synthesizes its music and sound effects. Three.js uses the [MIT license](vendor/LICENSE).
