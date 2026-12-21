# Hopover Store trailer

A 30 s motion trailer made from the real app screens, rendered frame by frame in headless Edge and encoded with
ffmpeg. The code is the JAI trailer (eu-invoicing-app/packaging/trailer): `render.mjs` and `lib/browser.mjs` are
copied unchanged, `music.py` and `mix.mjs` are copied with the Hopover section times.

## Run

```
.\shots.ps1 [-Build]                                   # out\shots (screen states) + out\fonts
python music.py out/music-master.wav                    # music bed made in code (120 BPM, sections on the cuts)
node mix.mjs --cut master --music out/music-master.wav  # out/master-mix.wav, -16 LUFS
foreach ($l in 'en','de') { node render.mjs --cut master --lang $l --audio out/master-mix.wav }   # out/master-<lang>.mp4
node render.mjs --cut master --lang en --stills 1.8,6.5,11.3,15.5 [--safe] [--debug]   # PNG stills
ffmpeg -ss 15.25 -i out/master-en.mp4 -frames:v 1 out/thumb-en.png                       # Store thumbnail
ffmpeg -i out/master-en.mp4 -vf "fps=1,scale=480:-1,tile=5x6" -frames:v 1 out/sheet-en.jpg  # contact sheet
```

Play in a browser: `node -e "import('./lib/browser.mjs').then(m=>m.serve()).then(s=>console.log(s.port))"`, then
open `/trailer/stage.html?cut=master&lang=en&play=1`.

## How it works

- Hopover is WPF, not a web page. `shots.ps1` runs `Hopover.exe --shot` with `HOPOVER_SHOT_TRAILER=1` and
  `HOPOVER_SHOT_SCALE=2`: `Screenshots.cs` renders the trailer states (`welcome`, `scan-all`, `connect-2`,
  `import-42`, ...) with invented sample data (`MainController.Neutral`: OLD-PC, NEW-PC, user "sam",
  C:\Projects) and writes `<state>.json` with the boxes of every named element.
- `stage.js` crossfades the state PNGs on the cut's timeline (`screens`). The camera aims at the boxes of what
  matters (`shots`) with a damped spring; the cursor moves between boxes. Fonts: the app's `hop-*.ttf` (boot fails
  if they do not load). Colours: `app/Theme.xaml` (Signal #FF5A1F marker).
- `cuts/master.js`: timeline, camera, cursor, overlays, UI sounds. Texts: `cuts/common.js` (from
  `store/listing.md`; DE from the German listing). The app is English only, so the DE cut has English screens.

## Storyboard (master, 30 s)

| Time | Screen | Headline / line (EN) |
|---|---|---|
| 0-4.2 | Welcome, cursor to "This is the old PC" | Move to your new PC. / Hopover moves your PC to a new one. All of it. / **Free PC migration.** (big, from 1.9 s) Over your own network. |
| 4.3-8.9 | Old PC: scan, untick Videos, Prepare the move | Choose what moves. + chips Apps · Settings · Files · WSL · SSH keys (32 px, from 4.8 s) |
| 9-14 | Signal wipe to the new PC; the code is typed, Connect, LAN · DIRECT | One pairing code. / Links both PCs, encrypted. No cloud in between. |
| 14-18.8 | Import 8 -> 78 %, then the test drive | Moving. / Files, apps and WSL move side by side. / Test drive your apps during the move. |
| 18.9-20.3 | Done, the receipt | Arrived. / Everything made it. |
| 21-26 | Kinetic type (the coffee note stays 2.5 s) | Free.* + "*But please buy me a coffee. – Paul" with the photo / No cloud in between. No account. / Keep working on the old PC. |
| 26-30 | End card | Hopover by AIVory · Free* PC migration. · Get it free -> · Microsoft Store · Windows 10 and 11 · coffee line |

## Store

Format: 1920x1080, 30 fps, H.264 High, yuv420p, AAC-LC stereo 48 kHz, +faststart, -16 LUFS. Key info in the
middle 70 % (`--safe`). Titles: EN "Hopover: move to your new PC. All of it." · DE "Hopover: Umzug auf den neuen
PC. Und zwar alles." Copies for the upload: `store\trailer\hopover-trailer-<lang>.mp4`, `thumbnail-<lang>.png`.
