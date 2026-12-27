# Camera Game

Make games you play by moving. A webcam follows your hands and body, so there is no controller to hold. Plug a laptop into the TV, step back, and swing your arms.

We made this because more people need to get some exercise, and it's easier when it's fun.

**Try one:** [Air Math](https://air-math.junkerfamily.workers.dev). Pick two numbers with your hands, then karate chop the ball with the answer. Or [Rainbow Chimes](https://rainbow-chimes.junkerfamily.workers.dev), where your hands ring an arch of chimes to play songs.

## What's in it

- **A small working game** to build on: swipe 10 balls with your hands.
- **Hand gestures** that already work: swipe, chop, and touch.
- **A cheerful voice** that says hello, counts out loud and cheers you on, plus the tool to record your own lines.
- **Musical instruments**: chimes, piano, harp and trumpet, a backing band, and eight songs that are free to use. Nothing to download.
- **A drawn test player** that stands in for a real person, so you can test without jumping around all day.
- **What we learned** about making movement feel right, in [SKILL.md](SKILL.md).

## Make a game with Claude Code

This is a skill for [Claude Code](https://claude.com/claude-code). Add it once:

```bash
git clone https://github.com/junkerfamily/camera-game.git ~/.claude/skills/camera-game
```

Then start a new session and ask for what you want, such as "Make a camera game where I pop balloons with my hands."

## Make a game yourself

You need a Mac or Linux computer with Python 3, and a webcam.

```bash
git clone https://github.com/junkerfamily/camera-game.git
```

```bash
./camera-game/new-game.sh ./my-game my-game
```

```bash
python3 -m http.server 8791 --bind 127.0.0.1 --directory ./my-game
```

Open http://localhost:8791, choose **Start**, and allow the camera. The game is in `my-game/index.html`. The first run needs the internet, to download the 6 MB tracking model from Google.

## Change what the voice says

Edit the lines at the top of `voice.js`, then record them again with `tools/record-voice.py`. The setup steps are at the top of that file. It uses [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M), a free voice maker that runs on your own computer (a 354 MB download). Until you record a new line, the computer's own voice reads it.

## Add music

`sound.js` has the instruments and `songs.js` has the songs. `sound.note('chimes', 0)` plays a middle C, and higher numbers go up the scale. In the small game, each ball you swipe plays the next note of a song. [SKILL.md](SKILL.md) shows how to play a whole song with the band and how to write your own.

## Privacy

The video is handled on your own computer. It isn't saved or sent anywhere. Each page also has a rule that blocks it from sending data out, so keep that rule (the `Content-Security-Policy` tag) on every page you add.

## Before you play

Clear some space, especially on both sides. Go at your own pace, and stop if something hurts. These are games, not medical advice.

## License

Our code is free to use, change and share under the [MIT License](LICENSE). The body tracking in `starter/vendor/mediapipe` is Google's [MediaPipe](https://github.com/google-ai-edge/mediapipe), under the [Apache License 2.0](starter/vendor/mediapipe/LICENSE). The voice clips were made with Kokoro, which is also under the Apache License 2.0.
