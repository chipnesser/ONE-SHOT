# Tempest flying games

Two games on one small engine. By Chip and Miles. Nothing to install.

- **Sky Pirates** (`fish-run/`): fly an old Catalina from the cockpit. Eight waters: each run flies four of them and finishes on Lake Monona, or fly the whole menu in nine jumps. Throttle, pull up, land in the ring, drift to the dock. Sky pirate cats, silent-movie docks.
- **Gulp!** (`pelican/`): dive for fish, feed the chicks, dodge the eagle.

Fly by tilting the phone, dragging a thumb, or the arrow keys. Tap or Space fires the lemons, or dives. On the water, hold for throttle.

| Want to change | Look in |
|---|---|
| The menu, the route, what you meet on each jump, the dock jokes | `fish-run/places.js`, the `STOPS` list at the top |
| How the plane or the pelican handles, and what things cost | `FEEL` and `COST` at the top of each `game.js` |
| The cockpit | `fish-run/cockpit.js` |
| Cats, pterodactyl, volcanoes, canyons | `fish-run/cast.js` |
| Animals | `shared/critters.js` |
| Sea, sky and the colour of each place | `shared/sea.js` |
| Tilt and touch | `shared/input.js` |
| The songs | `tools/songs.py` writes `audio/` |

| Which games the QR code can land on | `play/index.html` |

Each game has its own shared leaderboard on a small Cloudflare server, `tempest-board` (code in `server/`). It also counts plays: see /plays on that address.

## House look

Both games share `shared/ink.js` (pen line, hatching) and `shared/base.css` (cream paper, Georgia, wobbly boxes), matching Tempest Tales and Mollusk Melee. Cream is #faf2df, ink is #1d1a16.
