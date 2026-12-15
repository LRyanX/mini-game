# Endgame · The Final Relay

An English, portrait WebGL game. Choose a timeline, recover six Stones, rally the Avengers, carry the Gauntlet and pass the shield to Sam. The English edition en02 preserves the one-finger battle controls from slide01.

## Run

Serve the parent directory with `python3 -m http.server 8776 --bind 127.0.0.1` and open [the campaign](http://127.0.0.1:8776/endgame/). Each game can also be hosted independently with its own index.html at the root. Keep board.css, src, vendor and assets together. No build step is needed. The first touch enables Web Audio. The pause menu offers sound, resume and chapter restart controls.

## Chapters

| Start | Objective and controls |
| --- | --- |
| [Time Heist](?act=past) | Pick a portal. Flick the shield toward a Stone in New York to chain ricochets. Sweep lightning across the red fragments in Asgard. Drag the moving purple Stone to Rhodey on Morag. Natasha’s sacrifice on Vormir completes the set. |
| [Thunderstrike](?act=storm) | Hold on advancing groups to widen the lightning strike. Release to leap. Catch Thanos during his charge. |
| [Avengers Assemble](?act=portals) | Slide below any commander. Cap automatically charges and guards while Hulk breaks armor, Spider-Man grounds the flier and Iron Man attacks Corvus. Once all three fall, move outside the purple circle twice to counter Thanos. |
| [Rain of Fire](?act=rain) | Place the portal beneath the shell markers. Return five shots to the ship. |
| [Web Run](?act=relay) | Carry the Gauntlet 468 m. Hold either side to swing up, release to drop under beams and reattach to change sides. Let go high above an aircraft for Falcon’s help. |
| [The Last Snap](?act=last) | Drag until the armored fingers meet, then release to snap. A short drag can be retried. |
| [The Promise](?act=shield) | Slide the shield from Steve to Sam to finish. Play again starts a fresh campaign. |

The adaptation combines the New York and 1970 missions. Morag and Vormir share a route. Peggy’s story is told through captions. Cap uses the same suit at the lake. The final battle uses 16 heroes and a simulated front across 21 sectors. Distant ranks use instancing. References include the [plot synopsis](https://en.wikipedia.org/wiki/Avengers:_Endgame#Plot) and [Wētā FX battle interview](https://www-ext.wetafx.co.nz/articles/how-endgames-battle-against-thanos-went-from-greenscreen-stages-to-those-final-epic-shots).

## Credits

- Character meshes and textures come from supplied Marvel Future Fight and Marvel Contest of Champions archives. Stormbreaker comes from the supplied Thor The Dark World archive. Corvus and Black Panther use Contest of Champions meshes. Modified Hulkbuster and Ultron variants serve as the other commanders. Rank and file use War Machine and Ultron variants. Third-party redistribution and commercial rights have not been verified.
- Poly Haven [The Sky Is On Fire](https://polyhaven.com/a/the_sky_is_on_fire) by Greg Zaal and [Rocky Terrain 03](https://polyhaven.com/a/rocky_terrain_03) by Amal Kumar. Mint [Art Deco Skyscraper](https://mint.gg/free-3d-models/art-deco-skyscraper). CC0.
- The game generates ship geometry, rubble, portals, particles and effects. Music and audio effects are synthesized with Web Audio.
- [Three.js license](vendor/LICENSE) · [Test record](tests/QA.md)
