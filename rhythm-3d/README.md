# 3D Rhythm Games

Five English portrait games for touch screens and desktop browsers. Each run lasts about 90 seconds. Click or touch the game to start audio. Each game includes a sound toggle and replay.

| Game | How to play |
| --- | --- |
| [Starship Overdrive](metal-pulse/) | Fire on the beat, dodge electric gates and echo the carrier’s melody to destroy its reactor. |
| [Blade Symphony](blade-symphony/) | Slice on the gold bands, catch lanterns and time charged sword draws on the way to dawn. |
| [Whale Song](whale-song/) | Echo the mother whale’s calls, join the pod and leap above the waves at sunset. |
| [Thunderwake](thunderwake/) | Beat the drums, steer through thunderstorms and catch a rival’s wake to finish first. |
| [Midnight Brass](midnight-brass/) | Tune a trombone, play percussion, sweep a harp and conduct the final orchestral performance. |

From this directory, run `python3 -m http.server 8837 --bind 127.0.0.1` and open a game folder at [localhost](http://127.0.0.1:8837/). Each game starts at its index.html. No build step is required. Keep rhythm-runtime/vendor beside the game directories. Model and audio credits are in each game’s README.
