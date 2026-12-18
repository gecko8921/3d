# Avatar Studio

Turns a written script into finished social videos in your cloned voice and face:
**ElevenLabs** (voice) → **Tavus** (talking avatar) → **Remotion** (captions, B-roll, every format).

## One-time setup

1. **API keys.** Add them in the cloud environment settings ("3d (avatar + voice)" → Edit):
   - Network secret for `api.elevenlabs.io`, header `xi-api-key`
   - Network secret for `tavusapi.com`, header `x-api-key`
   - (Or set the `ELEVENLABS_API_KEY` / `TAVUS_API_KEY` environment variables.)
2. **Voice.** Put clean recordings of yourself in `recordings/voice/` (30+ min is best, 1–3 min works), then
   `npm run clone-voice -- --name "My Voice"`.
   For top quality, make a *Professional Voice Clone* in the ElevenLabs web app and run
   `npm run clone-voice -- --voice-id <id>` instead.
3. **Looks ("skins").** For each outfit/setting, record 2–5 min talking to camera (1080p+, even light, still camera),
   plus a consent clip. Upload them to a public link, then:
   `npm run add-look -- --look default --video-url <url> --consent-url <url>`
   Repeat with `--look suit`, `--look casual`, etc.

## Making videos

Write a script in `content/scripts/` (see `example.md`):

```
---
title: Tour this floor in 30 seconds
look: default
formats: 9x16,1x1,16x9
---
Hook line.
[broll: panorama-floor-2/floor-2-360.jpg]
Words spoken while the B-roll is full screen (your face shows in a bubble).
[/broll]
Call to action.
```

```
npm run make -- content/scripts/example.md --audio-url-base https://<public-host>/avatar   # your ElevenLabs voice
npm run make -- content/scripts/example.md --tavus-voice                                  # Tavus's own voice clone
npm run batch -- --tavus-voice                                                            # every script in the folder
```

Output: `out/<title>/final-9x16.mp4`, `final-1x1.mp4`, `final-16x9.mp4`.

Steps can also be run one at a time: `voiceover`, `avatar`, `render`.
`npm run demo` renders a test video with no API keys. `npm run studio` opens the live Remotion editor.

B-roll paths are relative to the repo root. Files with `360` or `pano` in the name pan sideways; other images slowly zoom; `.mp4` files play muted.
