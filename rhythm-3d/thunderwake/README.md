# Thunderwake · Crimson Fjord

[Play locally](http://127.0.0.1:8837/thunderwake/)

Race two longships for 90 seconds. The first tap starts the music and counts as your first stroke. Finish ahead of both rivals to win. Select **Race again** to reset. The speaker icon toggles sound. Switching tabs pauses the audio clock.

## Controls

Tap the left or right half of the screen with one finger. On a keyboard, use A and D or the left and right arrows.

- **Gold drum** — Tap once as the ring closes.
- **Blue bar** — Hold when the bar appears. Follow the drum roll. Wait for **Release** before lifting your finger.
- **Swipe & hold** — Slide sideways and keep your finger down until the accent. On a keyboard, hold one direction and press the other when prompted.

| Time | Course | How to race |
| --- | --- | --- |
| 0–20 s | Crimson Fjord | Alternate sides for speed. Repeat a side to steer through the fire gates. Four consecutive hits give you a boost. |
| 20–33 s | Twin Tides | Take the blue current on the second beat or strike both beats on the gold side for a bigger boost. |
| 33–52 s | Raven Falls | Hold for the roll, then release on the accent to jump. Tap once in the air on the first jump and twice on the second to lift the bow. Tap on landing. Steer right between the falls. |
| 52–72 s | Thunder Strait | Low drums signal left and high drums signal right. Start your turn and dodge on the next accent on that same side. Hold through twin strikes. |
| 72–90 s | Valhalla Gate | Hold in the gold wake, then swipe out to pass. Play three strokes after each pass, delaying the third by half a beat. Raise the sail and hit the last two beats. |

## Rhythm and scoring

The race uses a single 85 BPM Web Audio clock for the song, camera, water, cues and scoring. The first 28 beats have windows of ±115 ms for Perfect and ±218 ms for Good. The remaining 47 scoring events allow ±135 ms and ±285 ms. In a gold current, the first stroke selects the route and the second scores it. Charge jumps and the sail for at least 420 ms. Draft for at least 720 ms. Brace at least 420 ms before a twin strike and keep holding through it.

After the forks, a softer drum cues each tap half a beat early, about 353 ms. Your input supplies the lead drum. Holding brings in the roll and releasing cuts it off. The roll starts with two strokes per beat and ends with four. Two and four consecutive hits build the offbeat accompaniment. Missing a stroke breaks the streak and costs speed.

## Visual credits

- [Castle Keep](https://tevy.dev/models/castle-keep), [Viking Longship](https://tevy.dev/models/viking-longship) and [Wooden Palisade Watchtower](https://tevy.dev/models/wooden-palisade-watchtower) by Tevy, CC0. The ships use animated oars, a retractable mast and distinct sail colors.
- [KayKit Adventurers 1.0](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) by Kay Lousberg, CC0. The crew uses instanced upper bodies from the Barbarian in a seated rowing pose.
- Poly Haven, CC0. [Approaching Storm](https://polyhaven.com/a/approaching_storm), [Coastal Cliff 01](https://polyhaven.com/a/coastal_cliff_01), [Coastal Cliff 02](https://polyhaven.com/a/coastal_cliff_02), [Noordhoek Sunset](https://polyhaven.com/a/noordhoek_sunset) and [Brown Leather](https://polyhaven.com/a/brown_leather). The cliffs use simplified geometry with albedo and normal maps. The game uses reduced-resolution panoramas and leather textures.
- Grab3D, CC0. [Sea Rock Arch](https://grab3d.com/models/nature/sea-rock-arch/) and [Mountain Range](https://grab3d.com/models/nature/mountain-range/) use the main rock meshes with remapped cliff materials.
- [Three.js Water Normals](https://github.com/mrdoob/three.js/blob/dev/examples/textures/waternormals.jpg) provide fine ripples. See the [Three.js license](../rhythm-runtime/vendor/LICENSE). Real-time shaders and particles render the currents, waves, spray, fire, rain and lightning.

## Music and sound credits

- “Viking #1” from the [Free Music Bundle](https://andreawarrior.itch.io/free-music-bundle) by Andrea Guerriero. The 90-second excerpt starts at 22.578 seconds and was faded out and converted to MP3.
- [SCC Taiko Drums](https://github.com/floe-audio/Taiko-Drums) by Subaqueous, S. Christian Collins and the Floe team, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The four samples taiko1-f2, Taiko Drum 4-1, Taiko Drum Sticks-5 and Taiko Crash (Freeze)-1 were trimmed, normalized, faded and resampled. The edits retain the [same license](assets/Taiko-license.txt).
- [Oceanwavescrushing.ogg](https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg) by Luftrum, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Edited excerpts with adjusted gain and envelopes provide ambient waves and oar splashes.
- [Thunder.ogg](https://commons.wikimedia.org/wiki/File:Thunder.ogg) by Bidgee, [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). An excerpt from about 0.9 to 4.1 seconds was normalized, faded and converted to MP3. The game pans it toward the lightning.

## Local server

Run `python3 -m http.server 8837 --bind 127.0.0.1` from the parent `rhythm-3d` folder. The game loads Three.js, Meshopt, KTX2 and the Basis decoder from the adjacent `rhythm-runtime/vendor` folder.
