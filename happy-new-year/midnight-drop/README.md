# Midnight Drop

Take a crystal ball across the city on New Year's Eve. Pick four fireworks along the way, then drop the ball at midnight to launch your show.

## Run locally

From this directory, run `python3 -m http.server 8851 --bind 127.0.0.1` and open [Midnight Drop](http://127.0.0.1:8851/). Choose a different port if 8851 is taken. The game uses WebGL 2 and ES modules. All assets are bundled. English is the default and only language.

## How to play

- Touch the screen to start the 70-second countdown. Swipe left or right to change lanes, up to jump over sparks, and down to slide under balloons. On a keyboard, use the arrow keys or WASD. Space also jumps.
- Reach midnight with at least one heart. Every 20 small stars gives you a shield if you don't already have one. A shield absorbs one crash. An unshielded crash costs a heart and resets your streak.
- Each wish gate lights one digit of 2027. Choose a pink heart on the left, a gold star in the middle, or a blue spark on the right. The midnight show follows your four choices in order.
- Hit the swinging bell to fly through the high ring for triple base points, or take the low ring.
- Take the left lane at the second wish gate or the right lane at the third to ride the gold bridge. The other lanes lead to the canal. Dive after the crest to hit the floating pad and open the lock. You can dive from the bridge while airborne or near the pad.
- Tap or press Space in the last three seconds to drop the ball for 2,027 bonus points. If you miss the cue, the ball drops automatically. Select Play again or press Enter to replay with mirrored obstacles. Wish symbols stay in their original lanes.

## Credits

- The mirror core comes from Grab3D's [Disco Ball](https://grab3d.com/models/electronics/disco-ball/). The skyline uses [Art Deco Skyscraper](https://grab3d.com/models/buildings/art-deco-skyscraper/), [Skyscraper](https://grab3d.com/models/buildings/skyscraper/) and [Office Building](https://grab3d.com/models/buildings/office-building/).
- Other Grab3D assets include [Clock Tower](https://grab3d.com/models/buildings/clock-tower/), [Ferris Wheel](https://grab3d.com/models/city/ferris-wheel/), [Firework Rocket](https://grab3d.com/models/props/firework-rocket/), [Balloon](https://grab3d.com/models/props/balloon/), [Motorboat](https://grab3d.com/models/vehicles/motorboat/) and [Lighthouse](https://grab3d.com/models/buildings/lighthouse/). Grab3D assets are CC0. Meshes, materials and lighting have been adapted for play.
- Environment reflections use [Shanghai Bund](https://polyhaven.com/a/shanghai_bund) by Greg Zaal, Poly Haven, CC0.
- [Barlow Condensed](https://github.com/jpt/barlow) by the Barlow Project Authors, SIL OFL 1.1. See assets/FONT.txt. [Three.js](https://threejs.org/) and its loaders are MIT licensed. See vendor/LICENSE.
- Music, crowd ambience and sound effects use existing Sound clips. The game draws the fireworks, lights, confetti and impact effects in real time.
- Inspired by [New Year's Eve in Times Square](https://www.timessquarenyc.org/nye/nye-live).

## Checks

Run `node check.mjs` to exercise both branches, mirrored layouts, wish gates, ball drops and failure at simulated frame rates of 20, 60 and 120 FPS.
