# New York Rift

A portrait, touch-first 3D game. Iron Man and Spider-Man fight through 30 encounters from Manhattan to the mothership. Swipe through a drone for a flying kick or drag across a group, then release to close the web. In Web Sling, draw toward the formation you want to pierce.

From the bridge onward, grab a drone to fling it into another, or start a swipe in open air to launch Iron Man. Watch the armor, shield links and incoming shots. Rip away gold plating, punch through ice and turn incoming fire against the fleet. Losing all four armor segments lets you restart the encounter.

## Run

Serve this directory with `python3 -m http.server 8776 --bind 127.0.0.1` and open [the game](http://127.0.0.1:8776/). The entry point is `index.html`. No build, CDN, or installation is required. The browser needs WebGL 2, ES modules and import maps. The first touch enables sound.

See [test notes](tests/QA.md) for regression checks.

## Credits

- The project owner supplied `ironman.glb` and `spider-man-homecoming-tech-suit.glb`. See the [Iron Man model credits](https://github.com/TriMPham98/iron-man-flight-simulator/blob/main/public/models/ATTRIBUTION.md) and [Spider-Man model source project](https://github.com/call-jerry/manualtracking-spiderman). Spider-Man uses the embedded rig. The Iron Man runtime skeleton uses a vertex map specific to this GLB. Character and model rights remain with their respective owners. No redistribution license for those assets is implied.
- Mint [Art Deco Skyscraper](https://mint.gg/free-3d-models/art-deco-skyscraper), [Glass Office Building](https://mint.gg/free-3d-models/glass-office-building), [New York City Building](https://mint.gg/free-3d-models/new-york-city-building), [Ruined Skyscraper](https://mint.gg/free-3d-models/ruined-skyscraper), [Skyscraper Under Construction](https://mint.gg/free-3d-models/skyscraper-under-construction) and [Yellow Taxi Cab](https://mint.gg/free-3d-models/yellow-taxi-cab).
- Poly Haven [Industrial Sunset (Pure Sky)](https://polyhaven.com/a/industrial_sunset_puresky) by Sergej Majboroda and Jarod Guest, compressed for mobile.
- [Three.js license](vendor/LICENSE). The game generates enemies, shockwaves, webs and explosions in real time. Web Audio creates the soundtrack and effects.
