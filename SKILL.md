---
name: camera-game
description: Build a browser game or activity played by moving in front of a webcam (hands and body tracked, no controller), such as dancing, swiping, chopping, painting in the air, exercise, therapy or learning games on a laptop or TV. Comes with a working starter, hand-gesture code, a recorded voice, musical instruments and songs, and a drawn test player that exercises the real tracker with nobody at the camera. Use when the user wants a camera, webcam, motion, gesture, "wave your hands", "like Kinect" or move-your-body game, or wants to fix, test or publish one.
---

# Camera game

Start from the files here instead of writing tracking code again. They come from finished games. One of them, **Air Math** (https://air-math.junkerfamily.workers.dev), is in `reference/air-math/`: two-handed picking, then a choice that can be wrong, and a teacher who reads every problem aloud. To run it, copy `starter/tracker.js` and `starter/vendor` into that folder.

## Start

```bash
~/.claude/skills/camera-game/new-game.sh ~/Projects/MyGame my-game
```

This copies a small working game (swipe 10 balls) with everything it needs, including a voice and music, a preview config named `game`, and publishing files. It won't overwrite a folder that already has an `index.html`.

| File | What it does |
|---|---|
| `tracker.js` | Camera, body tracking (MediaPipe PoseLandmarker), smoothing, staying with the same person, restarting itself after an error, friendly camera messages |
| `hands.js` | `Hand` (speed, swipe, chop, touch), `player()` and `toScreen()` |
| `voice.js`, `voice.mp3`, `voice.json` | A cheerful recorded voice: greetings, praise and any number up to 1,999 |
| `tools/record-voice.py` | Records the voice again after you change its lines. Not published |
| `sound.js`, `songs.js` | Chimes, piano, harp and trumpet, a backing band, and eight songs that are free to use |
| `index.html` | The game loop, start screen, mouse and touch fallback, waiting when the player leaves, a play-again ball |
| `vendor/` | The tracking library, served from the site itself. Keep its LICENSE and NOTICE |

The 6 MB tracking model comes from Google the first time and is then kept in the browser, so the first run needs the internet.

## Coordinates

- Everything is mirrored, like a real mirror: the player's right hand is on the right of the screen. Hand 0 is the left hand, 1 is the right.
- Measure in **shoulder-widths** (`mid.u`) from the middle of the shoulders (`mid.x`, `mid.y`), never in pixels. Then it works near or far, standing or seated, big or small.
- An easy reach is about 1.9 shoulder-widths to the side and 1.3 up. Hands at rest are near (±.75, −1.4), so keep targets away from there.
- Targets follow the player slowly, so stepping sideways doesn't put them out of reach.

## Gestures: what went wrong, so it doesn't again

1. **Measure speed over about a tenth of a second.** The screen draws 60 times a second and the camera gives 30, so frame-to-frame speed flips between zero and double.
2. **Test the whole path between two positions,** not just the point. Fast hands skip right over a target.
3. **A target that appears under a hand must wait for the hand to leave.**
4. **Match the gesture to the cost of a mistake.** No wrong answer: accept a swipe or a short touch. A choice that can be wrong: require a chop (fast, down or across, through the middle).
5. **Never count upward movement as a chop.** Raising a hand is just reaching.
6. **Never put choices one above another.** Winding up for the low one hits the high one. Better aim doesn't fix it; layout does.
7. **Ignore new choices for .9 s** when they follow another gesture, and show them faded. Otherwise the follow-through hits one. Don't charge the player for that time.
8. **To pick from a list** (paint pots), ask for a short rest of about .2 s, so sliding past doesn't grab everything.
9. **Poses** need both a target circle and a loose shape rule, because arm lengths differ. Let the circle grow the longer someone tries, but cap it at 1.2 so hands at rest never count.
10. **Repeated motions** (flap, wiggle, shake): count changes of direction bigger than a set size. **Turning around**: shoulders look narrow twice, and the player may vanish for a moment. Don't cheer at the halfway point.
11. **A no-touch "next"**: raise a hand, then swoop it down. Check that drinking, waving and holding a hand up don't set it off.
12. Say what to do when a gesture nearly counts ("Chop right through it!").

## The voice

The starter talks: it says hello, counts hits out loud, cheers, and calls the player back. The clips are recordings of an upbeat voice, made on this computer with Kokoro (`af_bella`), so players download about 1 MB and nothing is sent anywhere.

- `voice.say('yes')` says one of the lines of that kind and avoids repeats. `voice.say(number(346, 'mid'), 'done')` strings clips together. Speaking replaces whatever was being said, so she never falls behind the game.
- **To change what it says,** edit `LINES` in `voice.js` and run `tools/record-voice.py` (setup is at the top of that file, about a minute to run). The voice maker is a 354 MB download. If `~/kokoro` isn't there, ask the user before downloading it. Until a line is recorded, the computer's own voice reads it.
- **Numbers are built from pieces** ("three hundred" + "forty-six"), which covers 0 to 1,999 with about 220 clips.
- Say single words on their own. Cutting them out of recorded sentences lost first sounds ("twenty"), and it wasn't livelier.
- Punctuation barely changes the tone of a single word. Ask with words instead: "What's seven times eight?"
- Before the results, wait for the last line to finish (`voice.busy`).
- Decode the clips at 24 kHz, as `voice.js` does. At the usual 48 kHz they take twice the memory.
- You can't hear the result. Check that every line and number has a clip and that each clip starts and ends in quiet, then **send the user a sample** in two or three voices and let them choose.

## Music and sounds

`sound.js` makes four instruments from scratch in the browser, so there is nothing to download. They come from **Rainbow Chimes** (https://rainbow-chimes.junkerfamily.workers.dev), an arch of eight chimes the player rings by hand.

```js
sound.open(ac);                                // once, after the first click
sound.note('harp', 4);                         // chimes, piano, harp or trumpet. 0 is middle C, 4 is G, 7 is the next C
const start = sound.band(SONGS.mary, read(SONGS.mary), 'piano'); // a whole song with bass and chords
sound.cheer(); sound.thud(); sound.stop();     // a win, a soft bump, silence
```

- `songs.js` has eight old songs with words and chords, plus the scale. To add one, copy the way they're written: one letter for each note, a number for how many beats, one word or piece of a word for each note, and one chord for every `per` beats. Check that the words and notes come to the same count, and that the chords cover the whole song. **Only add songs that are free for anyone to use.**
- `read(song)` gives every note's number, beat, word and line, so the game can light up the right spot and word. During `band()`, work out the beat from `sound.now()`, not the game's clock, so pictures and sound stay together.
- **Let every success play the next note of a song.** The player makes music without having to aim for it. The starter does this.
- **For an instrument the player aims at,** ring on the way in, once, and not again until the hand has clearly left. Follow the whole path of the hand, because a fast sweep crosses two chimes between camera pictures.
- **If a target gets easier to hit over time, only make it easier to enter.** Using the bigger zone for leaving too means the hand never gets out, and a repeated note gets stuck.
- When following a song, offer a helper that lets only the glowing note ring. Then every song sounds right.
- The camera adds a short delay, and a TV can add more. Let the player set the pace instead of making them keep time. Suggest the TV's Game Mode.
- You can't hear it. Play it into an `OfflineAudioContext`, check the pitch and that peaks stay under 1, and tell the user to listen.

## Every game needs

- **Privacy:** the Content-Security-Policy tag in `index.html` stops anything being sent out, including the library's own usage reports. Copy it to every page. Then it is true to say the video never leaves the computer.
- A mouse and touch fallback when there is no camera.
- Pausing when nobody is there, and a way to play again without walking to the laptop.
- Sound only after the first click, and ways to turn the voice and the sounds off. Text readable from across a room. `prefers-reduced-motion` respected. No flashing.
- Numbers and words on plain white or a solid panel, never straight on the video.
- A reminder to the user to leave room for swinging arms.
- Original art, names and tunes. Let people load song files they own.

**For a child or a player with special needs:** no timer, no losing, help that grows the longer they try, press-and-hold for grown-up buttons. Avoid jumping and quick neck movement unless the user says they're fine, and make it work seated.

## Testing without a person

`testing/figure.js` draws a person and feeds it to the game as the camera, so the real tracker does the work. Copy it into the project as `.figure.js`, load it in the page, and delete it afterwards.

```js
await new Promise(r => { const s = document.createElement('script'); s.src = '.figure.js'; s.onload = r; document.head.append(s); });
figure.install(() => game.state);              // needs W and H
document.getElementById('go').click();
await figure.chop(game.state.targets[0]);      // or figure.glide(hand, [x, y], speed)
figure.present = false;                        // the player walks away
```

- **Show the Browser pane first** and check `document.visibilityState`. A hidden page runs at about 1 frame a second and gives nonsense results.
- If you can't show the pane, run this before the game starts, then check the frame rate: `window.requestAnimationFrame = f => setTimeout(() => f(performance.now()), 16)`.
- Keep each script under 40 seconds; the browser tool gives up at 45. Split a long game across calls.
- Check that things **don't** happen: standing still, drifting past, resting on a target, reaching up, following through.
- Test exact gesture rules with mouse events, which have no tracking noise, and whole games with the figure.
- Play whole games more than once and count mistakes. "It worked once" hid three of the bugs above.
- **Play it on the live site too, in a different window shape.** That is where the follow-through bug showed up.
- Check a TV (1920×1080), an iPad (1024×768) and a phone (390×844).
- The tracker needs times that always go up. A test that passes an older time crashes it and makes speed readings meaningless.
- Always tell the user it hasn't been tried by a real person until it has.

## Publishing

1. The camera only works on `https` or `localhost`. Opening the file directly won't work.
2. Look for names, photos and health details first. Ask before a real person's name goes on a public page, and keep it out of the address.
3. Run `./publish.sh --dry-run`, **read the list of files**, then run `./publish.sh`. It uses Wrangler with a `dist` folder. In December 2026, `cf deploy` ignored the folder setting and uploaded the whole project, helper files included. Wrangler's file count includes folders, so it is a little higher than the list.
4. Check that the live page matches the local one and that a private file such as `publish.sh` gives a 404.
5. Any other host that serves plain files over `https` works too. Upload what is in `dist`.
