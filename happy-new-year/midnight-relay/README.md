# Midnight Relay

Tap to take off. Light all three landmarks in about 90 seconds. Use the top right controls to pause or mute. Escape also pauses. Run `node check.mjs` to test both modes.

- **Sydney Harbour Bridge** — Drag sideways or use the arrow keys to brush the gold cables with your wings as you follow the arch. Light at least five of eight sections for 300 points apiece.
- **London Eye** — Turn the wheel and hold each gold star at the top for half a second. You can also drag along the bottom or use arrow keys. Light four of six stars for 400 points each. Keep spinning after all six to ring the bell.
- **Times Square** — Hold the screen or space bar to brake at red gates. Release on green. Clear at least three of four gates for 600 points each and land the ball before midnight.

Each successful city adds 1,000 points and a fireworks show. The maximum is 10,200.

## Optional [24-city dispatch](dispatch.html)

Start in Sydney. Each hour between time zones takes four seconds. Cities use their local time zones on January 1, 2027. The gold meridian marks solar midnight. Light 16 cities to win or try for all 24.

1. Select a plane by tapping its card or pressing 1 or 2. Tap a city to dispatch it. Flight times depend on great-circle distance. When both planes are ready you can compare their travel times.
2. Tap a lit flight card once per trip to catch a tailwind. After a delivery the plane is available immediately. The fireworks and points come at local midnight.
3. Light two cities in the same time zone for a 500-point bonus and one emergency rocket. You can hold one at a time. When both planes are busy, tap a marked city to deliver in one second.
4. Each city is worth 1,000 points and each tailwind adds 100. Consecutive deliveries earn bonuses. Missing midnight breaks the streak.

## Credits

The dispatch mode draws on the network management in [Fly Corp](https://store.steampowered.com/app/1372530/Fly_Corp/). The time zones, routes, controls and artwork were designed for this game.

Grab3D CC0 models with adjusted materials, orientation and visible components

- [Airport Terminal](https://grab3d.com/models/buildings/airport-terminal/)
- [Runway](https://grab3d.com/models/city/runway/)
- [Ferris Wheel](https://grab3d.com/models/city/ferris-wheel/)
- [Clock Tower](https://grab3d.com/models/buildings/clock-tower/)
- [Art Deco Skyscraper](https://grab3d.com/models/buildings/art-deco-skyscraper/)
- [Disco Ball](https://grab3d.com/models/electronics/disco-ball/)
- [Yacht](https://grab3d.com/models/vehicles/yacht/)
- [Private Jet](https://grab3d.com/models/vehicles/private-jet/)
- [Passenger Airplane](https://grab3d.com/models/vehicles/passenger-airplane/)
- [Firework Rocket](https://grab3d.com/models/props/firework-rocket/)

The night map uses [NASA Earth Observatory, Black Marble 2016](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/) resized to 6144 pixels wide. Shaders adjust color, brightness and atmosphere. The cloud layer uses the [Three.js sample texture](https://github.com/mrdoob/three.js/blob/dev/examples/textures/planets/earth_clouds_1024.png). Reflections use [Modern Buildings Night](https://polyhaven.com/a/modern_buildings_night) by Greg Zaal, Poly Haven, CC0. The bridge, harbor shells, roads, signs, water, sky and fireworks use procedural geometry and rendering.

Sound generated the original 90-second instrumental and the series effects. Web Audio models air noise with altitude. See vendor/LICENSE for Three.js and assets/FONT.txt for Barlow Condensed.
