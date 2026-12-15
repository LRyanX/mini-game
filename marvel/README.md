# Marvel games

Five English portrait games. From this directory run `python3 -m http.server 8776 --bind 127.0.0.1` and visit the desired game below. Each folder is a standalone site. Serve its own index.html, styles, src, vendor and assets over HTTP or HTTPS. Keep the import map before scripts and preserve file names and relative paths.

| Source | Local play | Goal |
| --- | --- | --- |
| [New York Rift](ny-rift/) | [Play](http://127.0.0.1:8776/ny-rift/) | Chain webs and armored strikes across 30 encounters. |
| [New York Defense](ny-defense/) | [Play](http://127.0.0.1:8776/ny-defense/) | Lead the team, rescue 36 civilians and defend the portal. |
| [Last Flight from Sokovia](sokovia/) | [Play](http://127.0.0.1:8776/sokovia/) | Awaken Vision and evacuate 19 survivors. |
| [Titan’s Reckoning](infinity-war/) | [Play](http://127.0.0.1:8776/infinity-war/) | Combine six Stones as Thanos and finish four battles. |
| [The Final Relay](endgame/) | [Play](http://127.0.0.1:8776/endgame/) | Reverse the snap and pass the shield to Sam. |

Each runtime.json lists relative paths, byte counts and SHA-256 values for its own game. Serve files from that game only. No build step is required. The tests and historical review notes are separate from runtime files. Asset credits are in the individual folders. This collection does not grant any additional rights to third-party assets.
