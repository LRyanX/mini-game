# After School Party · Wild Rivals

Five English single-player 3D party games. Each game has its own AI opponents and a 1–2 minute round. Touch or drag with a mouse to start. Use the top right buttons to mute or pause.

## Play locally

From this directory run `python3 -m http.server 8883 --bind 127.0.0.1` and open the [game lobby](http://127.0.0.1:8883/) in a WebGL 2 browser. Each game folder is a standalone static site with its own index.html and local assets. Serve it over HTTP. No build, install or remote assets are required.

| Game | How to play | Win condition |
|---|---|---|
| [Crown Crash](neon-bump/) | Drag to steer. Release to dash at the crown holder. Hit a rival with a blue power cell to unleash a shockwave. | Score by holding the crown for as long as possible in 68 seconds. Drive into the moving gold zone for triple points. Regular points double in the last 21 seconds. |
| [Snack Rivals](snack-spin/) | Drag matching snacks to guests. Take red tables and protect teal ones. Match an incoming order to deflect it. Wait for JAY to throw before attacking a shielded table. | Score for held tables every five seconds. A gold table counts twice. The last three rounds pay double. Outscore JAY in 70 seconds. |
| [Strike Duel](sky-strike/) | Drag to aim, release to roll, then drag again to steer. Bump NOX from launch to the pins. Take the pink pad to block the other side or the gold disc for a guaranteed power hit. After a hit, cut behind your rival to switch sides. | Ten rolls. Earn one point per pin and per gold disc. The gold pin adds three bonus points, rising to five on the last two rolls. Chain reactions score for the player who started them. |
| [Wave Clash](splash-rally/) | Draft in the wake, then drag sideways to ram. Green means ready. Wait for a yellow guard to turn red or dodge. Hold to flip in the air and release upright. | Each ram earns two points. When you cross the line, positions award four, two and zero bonus points. Highest total wins. Race position breaks ties. |
| [Disco Heist](midnight-mask/) | Drag to grab the record, bump RAY after the yellow shield expires, and release to dash. Dodge red lights and take the record to the teal deck. | Outscore RAY across four floors. Fixed decks start to move, then orbit and swap sides. The final floor pays double. |

## Credits and testing

Each folder contains its asset credits in CREDITS.md. Three.js and Barlow Condensed licenses are in vendor/LICENSE and assets/FONT.txt. Gameplay references include [Rocket League Birthday Ball](https://www.rocketleague.com/news/celebrate-7-years-of-rocket-league-with-birthday-ball), [Fall Guys](https://www.fallguys.com/news/fall-guys-season-6-patch-release-notes?lang=en-US), [Overcooked! 2](https://www.team17.com/news/overcooked-2-faq) and [Nintendo Switch Sports](https://www.nintendo.com/en-gb/News/2022/May/Ask-the-Developer-Vol-5-Nintendo-Switch-Sports-2215553.html).

Full rounds were played using automated single-finger input in Chrome at 390 × 844 CSS pixels. Separate accelerated checks exercised loss and retry at 320 × 640. The gameplay videos were captured at normal speed with the original game audio.
