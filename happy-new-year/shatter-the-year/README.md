# Shatter the Year

Bring the ice tower down in five shots or fewer to ring in 2027. Swipe to orbit and drag down on the sling to fire. Pull farther down to aim higher.

- **Pierce**. Line up two ice pillars and hold until the double reticle appears.
- **Bell**. Strike the dial as the pendulum crosses the center, or go around the armor.
- **Sync**. Place two charges per volley and topple both sides in the same volley. Weaken each wing first.

The crowns and numerals change the load on each wing. Removing every numeral alone does not guarantee a win. Falling segments use simulated rigid bodies with simplified support tests. Best shot counts and chains are saved locally per tower.

Serve the folder with `python3 -m http.server 8852 --bind 127.0.0.1` and open [the local game](http://127.0.0.1:8852/). Requires WebGL 2. Run `node check.mjs` to test the physics. The English game passed all three challenges in portrait Chrome simulation, including a failed Sync run and retry.

## Credits

Grab3D models, CC0. Meshes, scales and materials have been adjusted.
- [Bell](https://grab3d.com/models/props/bell/)
- [Gear Set](https://grab3d.com/models/tools/gear-set/)
- [Clock Tower](https://grab3d.com/models/buildings/clock-tower/)
- [Ice Block](https://grab3d.com/models/nature/ice-block/)
- [Neuschwanstein Castle](https://grab3d.com/models/buildings/neuschwanstein-castle/)
- [Alpine Chalet](https://grab3d.com/models/buildings/alpine-chalet/)
- [Mountain Range](https://grab3d.com/models/nature/mountain-range/)
- [Snowy Pine Tree](https://grab3d.com/models/nature/snowy-pine-tree/)

[Night Bridge](https://polyhaven.com/a/night_bridge) by Sergej Majboroda, Poly Haven, CC0. Three.js and Cannon ES under MIT, see vendor. Barlow Condensed under SIL OFL 1.1, see assets/FONT.txt. Helvetiker Bold by Magenta, see assets/bold.json. Music and effects are existing project clips made with Sound.

