# Blade Symphony · Path to Dawn

[Play the English build](http://127.0.0.1:8837/blade-symphony/)

Slice bamboo to the beat, catch lanterns on your blade and time six quick draws on a 90-second journey from moonlight to dawn. Serve the parent directory `rhythm-3d` over HTTP and keep `rhythm-runtime/vendor` alongside the game.

## How to play

Swipe across the first gold band to start the music. Use one finger or drag with the left mouse button. You have five focus points. The first missed beat is free. After that, missing a beat or cutting a red cord costs one point. Restore one point every six hits in a row or when you enter a new chapter. If your focus runs out, select **Play again** to retry.

| Time | Chapter | Technique |
| --- | --- | --- |
| 0–20 s | Moonlit Grove | Cut as the lines meet. Match the slope for diagonal cuts. Let the red cord pass. |
| 20–32 s | Windy Pass | The stalks sway. Use a short stroke to hit the gold band without touching the red cord beside it. |
| 32–48 s | Lantern Bridge | Keep holding and slide sideways. Align the bright spot on the blade with each falling lantern. |
| 48–66 s | Temple Gates | Hold to charge. Release on GO as the rings meet and turn gold, then follow up with short cuts. |
| 66–90 s | First Light | Combine catches, short cuts and quick draws. The last draw cuts four rows in sequence. |

## Music and timing

The chart uses the first 90 seconds of Kengeki at 165 BPM. The first attack falls around 0.234 seconds. The Web Audio output clock drives the camera, timing windows and scene changes. The 66 scoring events include 18 lantern catches and six quick draws. There is also a rest for the red cord.

A regular stroke only cuts the row within reach. The swing angle sets the cutting plane. Split triangles retain their UVs and shading normals, with new caps on the cut surfaces. Successful cuts add drum samples. A three-hit streak adds half-beat accents. A miss briefly ducks the backing track.

Quick draws fall on beats 138, 146, 154, 162, 218 and 242. Hold for at least 0.36 seconds. The release window opens 0.46 seconds before the beat and closes 0.24 seconds after it. Early releases within the window fire on the beat. Late releases fire immediately. Holding through the window misses the draw. Successive rows fall half a beat apart, about 182 ms.

## Credits and licenses

- [Grab3D](https://grab3d.com/) models under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). [Katana](https://grab3d.com/models/weapons/katana/), [bamboo stalks](https://grab3d.com/models/nature/bamboo-stalk/), [bamboo grove](https://grab3d.com/models/nature/bamboo-grove-cluster/), [village gate](https://grab3d.com/models/buildings/japanese-village-gate/), [lanterns](https://grab3d.com/models/props/japanese-lantern/), [bridge](https://grab3d.com/models/buildings/japanese-bridge/), [cliff](https://grab3d.com/models/nature/cliff-face/), [waterfall](https://grab3d.com/models/nature/waterfall/), [mountains](https://grab3d.com/models/nature/mountain-range/), [cherry tree](https://grab3d.com/models/nature/sakura-tree-large/) and [stone lantern](https://grab3d.com/models/props/stone-lantern/). Adjusted lighting, materials and scale. Isolated the central bamboo stalk for cutting.
- Poly Haven [bamboo veneer](https://polyhaven.com/a/bamboo_veneer) and [mossy cobblestone](https://polyhaven.com/a/mossy_cobblestone), CC0. Resized and shaded for this scene. [Moon texture](https://threejs.org/examples/textures/planets/moon_1024.jpg) from Three.js examples. [Engine license](../rhythm-runtime/vendor/LICENSE).
- [Kengeki](https://peritune.com/blog/2021/08/17/kengeki/) © PeriTune, 2021. [Author terms](https://peritune.com/about/) and [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Trimmed, faded out and transcoded.
- [SCC Taiko Drums](https://github.com/floe-audio/Taiko-Drums) by Subaqueous, S. Christian Collins and the Floe team. The don, ton, sub, crash and clack sounds use taiko1-f1, Taiko Drum 6-3, taiko1-m, Taiko Crash (Freeze)-2 and Taiko Drum Sticks-2 respectively. Rise reverses and slows the crash sample. Samples were trimmed, converted to mono, normalized and faded. Adapted samples and interactive drum arrangement under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). [License text](assets/Taiko-license.txt).
- Blade swish from Woosh 2 by Soiree Games, [Superior Sound FX Vol. I](https://soireegames.itch.io/superior-sound-fx-vol-i), trimmed and retimed for gameplay.
