# Hopover trailer: posting kit (2026-12-21)

All videos: 30 s, 30 fps, H.264 High + AAC-LC stereo 48 kHz, -16 LUFS, true peak -1.5 dBFS. Music and UI sounds
are made in code (no licence, no AI voice, so no AI label is needed). The text is burned in, so every cut works
muted. All data on screen is invented (OLD-PC, sam, 258 GB). Texts below come from `store/listing.md`.

| File (in `store/trailer/`, not in git) | Format | Use it on |
|---|---|---|
| `hopover-trailer-<lang>.mp4` + `thumbnail-<lang>.png` | 16:9 1920x1080 | YouTube (normal video), X, LinkedIn, website. Store: live since submission 7. |
| `hopover-vertical-<lang>.mp4` | 9:16 1080x1920 | TikTok, YouTube Shorts, Instagram and Facebook Reels |

`<lang>` = en, de. Rebuild: `node render.mjs --cut master|vertical --lang <lang> --audio out/master-mix.wav`.
The 9:16 cut keeps all text and the app window out of the TikTok/Shorts UI zones (top 220 px, bottom 480 px,
right 110 px strip); check with `--stills <t> --safe`.

Link: always the Store link with the platform as campaign ID, so Partner Center shows where installs come from:
`https://apps.microsoft.com/detail/9MXW03T66MRB?cid=<id>-hopover`, id = yt, yts (Shorts), tt, ig, fb, li, x.
TikTok and Instagram do not link in the post: put the link in the bio and say "Link in bio".

## YouTube (16:9, `hopover-trailer-<lang>.mp4`, thumbnail `thumbnail-<lang>.png`)

- Title EN: Hopover: move to your new PC. All of it. Free PC migration for Windows
- Title DE: Hopover: Umzug auf den neuen PC. Und zwar alles. Kostenloser PC-Umzug für Windows
- Description EN:
  Move your whole Windows PC to a new one: apps, settings, files, WSL and SSH keys. Free PC migration, straight
  over your own network or one LAN cable. No cloud in between, no account, and you keep working on the old PC.
  Get it free: https://apps.microsoft.com/detail/9MXW03T66MRB?cid=yt-hopover
  Windows 10 and 11, on both PCs.
- Description DE:
  Zieh mit deinem ganzen Windows-PC um: Apps, Einstellungen, Dateien, WSL und SSH-Keys. Kostenlos, direkt über
  dein eigenes Netzwerk oder ein LAN-Kabel. Keine Cloud dazwischen, kein Konto, und du arbeitest am alten PC weiter.
  Kostenlos laden: https://apps.microsoft.com/detail/9MXW03T66MRB?cid=yt-hopover
  Windows 10 und 11, auf beiden PCs. Die App ist auf Englisch.
- Tags: pc migration, pc transfer, move to new pc, windows 11, new laptop setup, wsl, developer setup, free
  (DE: PC-Umzug, Datentransfer, neuer PC, Windows 11, Daten übertragen)
- Settings: "Altered or synthetic content" = No (real app screens, no AI voice). Made for kids = No.
- End screen: optional. The last 4 s already hold the end card; use one small element (bottom left) or none.

## YouTube Shorts (9:16, `hopover-vertical-<lang>.mp4`)

- Title EN: Got a new Windows PC? Move all of it, free. #shorts
- Title DE: Neuer Windows-PC? Alles umziehen, kostenlos. #shorts
- Description: the YouTube text above, with `?cid=yts-hopover`.

## TikTok (9:16, `hopover-vertical-<lang>.mp4`)

- EN: Got a new Windows PC? Hopover moves apps, settings, files, WSL and SSH keys over your own network. Free, but
  I'd love a coffee. Link in bio. #newpc #windows11 #pcsetup #developer #techtok
- DE: Neuer Windows-PC? Hopover zieht Apps, Einstellungen, Dateien, WSL und SSH-Keys über dein eigenes Netzwerk
  um. Kostenlos, aber ich freu mich über einen Kaffee. Link in der Bio. #neuerpc #windows11 #pcsetup #entwickler
- Bio link: `https://apps.microsoft.com/detail/9MXW03T66MRB?cid=tt-hopover`
- Settings: "AI-generated content" off (real app, no AI voice). Cover: pick the frame at 2.8 s (hook + "Free PC
  migration.").
- Sound: the video has its own music; do not add a TikTok sound on top.
