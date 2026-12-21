# Snowball Post

Roll through a snowy village on Christmas morning and deliver five gifts before the two-minute timer expires. Drag left or right to steer, up to accelerate, and down to brake. The snowball keeps rolling when you release. You can also use WASD or the arrow keys. Falling returns you to the last stop. Missing a delivery lets you retry it nearby.

## The five stops

| Stop | Route choices | Delivery celebration |
| --- | --- | --- |
| Rooftop Post | Build speed to jump the rooftop gap, or take the wide snow path. | The red mailbox opens and showers the lane with gifts. |
| Frostbridge | Wait for the raised drawbridge to lower, or ride the drifting ice ferry and steer toward the far bank. | The ice bridge unfolds and lifts two snowflakes into the air. |
| Gingerbread Market | Slow on the gold pad to open the lower gate, or take the narrow upper ice beam. Both routes enter a delivery zone where you must brake on the gold strips. | Striped awnings unfurl and gifts rise onto the counters. |
| Bell Tower | Steer left in midair to land on the lower track, or take the wide bend around the tower. | Three bells swing in sequence and send rings of light through the air. |
| Christmas Square | Steer into the wind along the shortcut or take the sheltered lane. Follow the sleigh's moving bell for the last delivery. | A giant present opens, raising a star and scattering gifts and confetti. |

## Local preview

Run `python3 -m http.server 8834` from `christmas-day` and open `http://127.0.0.1:8834/snowball-post/`. The models, textures, rendering library, and synthesized audio are included.

## References and assets

- Rolling, inertia, and braking draw on the [Super Monkey Ball Banana Rumble manual](https://manual.sega.jp/supermonkeyball/bananarumble/en/index.html). Material feedback and holiday interactions draw on the [Astro Bot hands-on report](https://blog.playstation.com/2024/06/12/astro-bot-hands-on-report/) and [Winter Wonder update](https://blog.playstation.com/2024/12/11/astro-bot-winter-wonder-update-out-tomorrow/). The snowball, delivery routes, bells, and station mechanics were created for Snowball Post.
- The village models are from [Christmas Village by 3DAssets.dev](https://3dassets.dev/packs/christmas-village), CC0. The asset maker notes that the source models used generative tools. The level layout, tracks, bells, and animated mechanisms were made for this game.
- [Snow 01](https://polyhaven.com/a/snow_01) and [Snowy Field](https://polyhaven.com/a/snowy_field) are from Poly Haven, CC0.
- Three.js uses the [MIT license](vendor/LICENSE).
