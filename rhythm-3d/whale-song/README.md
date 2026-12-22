# Whale Song

A 90-second, portrait-format rhythm game. Guide a calf through a coral reef, echo the mother whale's calls and reunite with the pod at sunset.

[Play locally](http://127.0.0.1:8837/whale-song/)

From `rhythm-3d`, run `python3 -m http.server 8837 --bind 127.0.0.1`. No build is required. Keep the sibling `rhythm-runtime/vendor` directory for Three.js and GLTFLoader.

## How to play

Tap anywhere to start the music. Watch the gold ring while the mother whale sings. During the blue pickup beat, hold anywhere and slide up or down to set your first note. Scoring begins on green. Keep the dot inside the ring until the check mark appears. Follow pitch changes without lifting your finger. If you let go too soon, you can try again within the same phrase.

| Time | Action | Result |
| --- | --- | --- |
| 0–32 s | Echo six phrases. Listen for four beats, get ready for one, echo for four and rest for one. The fifth call and its echo each last six beats. | Echo high and low notes, follow the glides, then dive under the rock arch on the fifth phrase. Each missed phrase costs one bubble. |
| 32–44 s | Listen for the call from the left or right. Tap that half of the screen when the gold rings meet. | The calf turns toward the singing whale. Missing one of the six beats breaks the streak but costs no bubbles. |
| 44–58 s | Tap anywhere as the rings close around each jellyfish. | Light up at least two in each group or lose one bubble per missed group. |
| 58–74 s | At each of three forks, hold left through both beats or tap right on each beat. | The lower route earns 650 base points and the upper one earns 1,050. Each miss costs one bubble. |
| 74–90 s | Hold for at least half a second. Release at the wave crests at 78, 82 and 86 seconds. | Land at least one leap and keep a bubble to finish. More successful leaps take the pod higher. |

Start with three bubbles. Recover one at the start of the jellyfish and leap sections, up to three. Lose all three to end the run. The results show six echoes, 19 other scoring opportunities and your longest streak.

The Web Audio output clock drives music, animation, scoring and cues. Each beat lasts 0.5 seconds. The call and response share the same timing and pitch curve in `music.js`. The later events use the beat maps in `music.js` and `movements.js`.

## Credits

- [Grab3D · Jellyfish](https://grab3d.com/models/animals/jellyfish/), CC0. Optimized mesh and textures with animated emission and pulsing.
- [Poly Haven · Qwantani Sunset (Pure Sky)](https://polyhaven.com/a/qwantani_sunset_puresky) by Greg Zaal and Jarod Guest, CC0. The 2K HDR panorama supplies sky and reflections.
- Blue whale by [AnimalAnimator.com](https://animalanimator.com/free-3d-female-blue-whale) · [Download](https://animalanimator.itch.io/free-3d-blue-whale). Attribution required. The optimized model retains the rig and swim_cruise animation. Interior mouth geometry was removed and textures compressed. The calf is a scaled instance.
- [Grab3D · Cozy Underwater](https://grab3d.com/kits/cozy-underwater/) and [Clownfish](https://grab3d.com/models/animals/clownfish/), CC0. The environment uses the rock arch, stone pillars, reef rocks, kelp, orange table coral, pink branch coral and coral clusters. Meshes and materials were simplified. Fish are animated instances.
- [Poly Haven · Sand 02](https://polyhaven.com/a/sand_02), CC0. Downscaled diffuse map.
- [Safe Passage by JHawk](https://jhawk-studios.itch.io/ocean-music-free-music), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Excerpt from 16 to 106 seconds, faded and re-encoded.
- [Blue Whale South Pacific 1x · NOAA](https://commons.wikimedia.org/wiki/File:Blue_Whale_South_Pacific_1x.ogg), CC0. Crossfaded loops from ambient underwater noise and whale calls. Pitch, playback speed, filters and envelopes were adapted for musical feedback.

Shaders render the sea surface, caustics, sound waves and particles in real time.
