# Limited Edition Sprint Series

Five short 3D driving games, designed for a phone in portrait mode. Each game opens in English and uses its own scoring and win conditions.

| Game | Car and venue | How to win |
|---|---|---|
| [Suzuka Rush](suzuka-pass/) | McLaren Senna · Suzuka | Draft behind a rival, move into a clear lane, and pass while boosting. Make at least one boost pass and finish first. |
| [Eau Rouge Attack](spa-attack/) | Lamborghini Centenario · Spa | Follow the blue ghost, win two of three sectors, and finish in under 77 seconds. Going off track adds three seconds. |
| [Canyon Air](skyline-stunt/) | Bugatti Centodieci · Canyon bridges | Launch from the ramps, roll or flip, and land upright. Bank three stunts and clear the ring on the third jump. |
| [Impact Arena](ring-drift/) | Koenigsegg Gemera · Demolition arena | Ram a rival's side or rear and dodge orange charge warnings. Wreck at least two rivals and survive. If time runs out, the surviving knockout leader wins. |
| [Monza Launch](monza-launch/) | Ferrari LaFerrari · Monza | Hold Start and release when it turns green. Tap Shift when it lights up. Land three clean shifts and beat your rival. |

## Play locally

Run the preview server from this directory and open the lobby.

```sh
python3 -m http.server 8826 --bind 127.0.0.1
```

[Open the local lobby](http://127.0.0.1:8826/).

On a phone, turn the on-screen wheel by its rim and use the controls at the lower right. On a keyboard, steer with Left/Right or A/D and brake with Down or S. Use E for Boost, Ram, or Flip where shown. Monza uses Enter for launch and shifts, with steering and braking available later in the run. Esc pauses and R restarts.

In Impact Arena, each rival's tag shows integrity, damage, and charge state. Sparks and damage numbers mark contact. A wreck remains on the field and is marked on the minimap. Green repair pads show how much integrity they restore and when they will be ready again.

Audio starts with the first interaction. Each game has its own synthesised soundtrack, engine mix, and event sounds. The pause menu can mute music or effects independently and offers vibration settings on supported touch devices.

## Build and verify

The five game directories are self-contained and each opens at `index.html`. They can be served directly without installing dependencies. Shared source, route data, and asset inputs are under `_build/`.

```sh
python3 _build/build.py
node _build/step.mjs
python3 _build/package.py
```

The last command produces a downloadable English pack. Credits and licence information are in each game's `CREDITS.txt`. The adapted circuits use centreline data from [Tomislav Bacinger's f1-circuits](https://github.com/bacinger/f1-circuits). Canyon Air and Impact Arena use original layouts.
