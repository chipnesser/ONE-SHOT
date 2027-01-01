# One Shot

A mountain bike trick run: twelve jumps, one bike swap, one take. By Chip and Miles. Open `index.html`; nothing to install.

| Do this | Touch | Keyboard |
|---|---|---|
| Tuck for speed, then pop | Hold the big button, let go at the white line. Too long and your legs tire | Space |
| Flip | Tilt the phone, or Back / Front | Left / Right |
| Tricks in the air | Whip, Bars, Superman, 360, No hands, Table | Z X C V B N |
| Bike swap | Tap as he runs off the ledge | Space |

- `js/course.js` the jumps. `PIECES` is the list each take is dealt from: add a line to add a jump. `wood` makes it a built ramp, `R` is how long the ramp is
- `js/ride.js` the rules and scoring, with no graphics. `COMBOS` is the list of named mixes that pay extra
- `js/coach.js` the director: remembers how you ride on this device, asks for something new, and tunes the next hill
- `js/board.js` the leaderboard. It keeps this device's scores and shares them through a small Cloudflare server, `one-shot-board` (code in `server/`)
- `js/rider.js` the bike and rider, `js/scene.js` the hillside, `js/sound.js` sounds and music
- `js/camera.js` the camera moves, one line per moment
- `js/quality.js` turns the graphics up or down to suit the device, `js/looks.js` the extras it switches on
- `tools/song.py` writes the song, "Watch Your Line" (`audio/`)
- `js/main.js` buttons, slate, and putting it together
- `js/input.js` tilt, shared with Miles Likes to Go Fast

Every take deals a new line: eleven different pieces, dirt and wood, big and small, with rollers and boardwalks between, then The One. The length, twelve jumps and bike swap never change. About 1 take in 15 has the Barn Burner, a giant wooden booter. All takes share one leaderboard; luck is part of it. The sunset and eagle change too. Repeating a trick pays half, then a quarter, then a tenth. Doing the same thing on the same jump as last take pays less; something new there pays 30% more.

An original rider and hillside, inspired by one-take mountain bike film segments.

## Free Ride (test)

`free/` is a first-person version with real steering, not linked from the game yet. `hill.js` is the mountain, `bike.js` the handling (feel numbers at the top), `view.js` what you see, `main.js` the controls. The plan is in `free/PLAN.md`.

## The opening

Every take starts with him beside his white pickup, putting his helmet on, then dropping in. `GEAR` in `js/main.js` is how long that takes (1.5 seconds; a tap hurries it). The truck is in `js/scene.js`, the helmet move is the `gear` pose in `js/rider.js`.
