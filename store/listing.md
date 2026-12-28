# Microsoft Store listing - Hopover

Paste these fields into Partner Center > Hopover > Store listings > English (United States).
Publisher: the AIVory Partner Center account (the one that publishes AIVory Code). The ilscipio GmbH account (case 2611110050000286) is dropped.

## Product name

Listing name (English): **Hopover: PC Migration & Transfer**

Store search ranks the title words and the installs far above the search terms (checked 2026-12-21: "pc migration",
"pc transfer", "migration" did not show the app; "hopover" showed it first). So the title carries the search words.

- Reserve it first: Partner Center > Product management > Product identity > Reserve more names. Fallback if it is
  taken: "Hopover - PC Migration Tool".
- Then pick it in each listing: Store listings > (language) > Product name. The name is per language, not per country.
- The MSIX `DisplayName` stays "Hopover by AIVory" (a reserved name too). If certification rejects the name mismatch,
  put the listing name into `packaging\msix\build-msix.ps1` and build the MSIX again.
- "Hopover" alone is held by the ilscipio GmbH account; "Hopover by AIVory" stays reserved (old links, the package).

## Category

Utilities & tools (subcategory: Backup & manage) - secondary: Developer tools

## Pricing

Free. No in-app purchases. (Coffee link stays on the website and in the app.)

## Short description (max 1000 chars; shown at the top)

Move your whole Windows PC to a new one: apps, settings, files, WSL and SSH keys. Free PC migration, straight over your own network or one LAN cable. No cloud in between, no account, and you keep working on the old PC.

## Description (max 10000 chars)

Hopover moves your PC to a new one. All of it.

Got a new Windows PC? Start Hopover on both PCs, type the pairing code, and go get a coffee. It transfers your apps, settings and files directly from PC to PC, encrypted. No cloud in between, no account, no USB drive.

WHAT MOVES
- Your apps: reinstalled through winget, Chocolatey and the Microsoft Store. No installer left? The program moves as a folder.
- Your dev setup: WSL distributions, Docker volumes, PostgreSQL, environment variables, PATH, SSH keys, git logins and scheduled tasks.
- Your Windows settings: taskbar, Start pins, wallpaper, theme, desktop layout, Explorer, sounds, night light, mouse, keyboard, languages, region, power plan, notifications, privacy, Wi-Fi, hosts file and Windows features.
- Your app settings: all of AppData and the registry entries that go with it.
- Your files: big repositories, junctions and symlinks included.
- Your caches, if you want them: Gradle, npm, Playwright, IDE indexes.

NO ONEDRIVE NEEDED
Microsoft no longer offers the local PC-to-PC transfer in Windows 11. It points you to Windows Backup, which syncs your folders through OneDrive, and you download the apps from outside the Store again. Hopover is a free local way: your files stay on your own network, and your apps move too.

KEEP WORKING DURING THE MOVE
Your old PC stays in use. When you are ready to switch, click "Catch up" to fetch what changed. If a file changed on both PCs, the new PC keeps its version and the other one waits for you in C:\hopover-held. Hopover never deletes your data.

PREVIEW FIRST
Not sure? Switch on "Preview first" and Hopover writes a text file of everything it would do, before it moves a single file.

FAST
Hopover copies in parallel at low priority, so your PC stays usable. Plug one LAN cable straight from PC to PC and choose "Direct cable" for full speed, no router needed.

GOOD TO KNOW
- Windows 10 and Windows 11, on both PCs.
- Hopover needs administrator rights to install apps and apply system settings.
- Logins that Windows ties to the old PC (passwords in browsers, Microsoft accounts) cannot move. Hopover opens each sign-in in turn, so you just approve them.
- Cloud folders (OneDrive, Google Drive, Dropbox) are not copied. They sync after you sign in.

Free to use. If it works for you, a review helps a lot.

## What's new in this version

Hopover now keeps your choices. What you switch off on the old PC shows as switched off on the new PC, and "Catch up" leaves it out too. Your choices also stay after a restart. Update Hopover on both PCs, then prepare the move again on the old PC.

## Product features (max 20, 200 chars each)

1. PC migration: moves apps, settings and files from your old Windows PC to the new one
2. Reinstalls apps through winget, Chocolatey and the Microsoft Store
3. Moves WSL, Docker volumes, PostgreSQL, SSH keys, env vars and scheduled tasks
4. Keeps your taskbar, Start pins, wallpaper, theme, mouse and keyboard settings
5. Direct, encrypted PC-to-PC transfer with a pairing code. No cloud in between, no account
6. Keep working on the old PC, then catch up with one click
7. Never deletes data: conflicts are kept side by side
8. Preview first: see everything before it moves
9. Direct LAN cable mode for full speed
10. Resumes where it stopped after a restart or a closed window

## Search terms (max 7, 30 chars each)

1. windows migration
2. move to new pc
3. new pc setup
4. transfer apps
5. wsl migration
6. windows pc transfer
7. PC migration tool

No product names of other companies and no price words (Store policy 10.1.3).

## Copyright and trademark

(c) 2026 AIVory

## Additional license terms

Leave empty (standard Microsoft Store license terms). Source license: see LICENSE.md.

## Contact and URLs

- Website: https://aivory.net/hopover/
- Support contact: https://github.com/aivorynet/hopover/issues
- Privacy policy URL: https://aivory.net/hopover-privacy/ (source: aivory-hugo content/en/hopover-privacy.md)

## Screenshots (1366x768 or larger, PNG; up to 10)

Upload `store\screenshots\store\01..06-*.png` (1920x1200). They are the neutral trailer shots
(`packaging\trailer\out\shots`, invented user "sam"), scaled down. Do not upload the output of `--shot`: it shows
real folder and project names of this PC. Captions:
1. "Move to your new PC. All of it."
2. "Choose what moves"
3. "One pairing code links both PCs, encrypted"
4. "Files, apps and WSL move side by side"
5. "Test drive your apps during the move"
6. "Everything made it"

Upload one picture at a time and wait for its preview: until 1.1.40 the live listing had picture 2 three times.

## Trailer and art

- Old trailer (talking head): `store\trailer\hopover-trailer.mp4` (1920x1080, 28 s, not in git), title "Move to your new PC. All of it.", thumbnail `store\trailer\thumbnail.png`.
- New trailer (2026-12-21, `packaging\trailer`, motion graphics from the app screens, 30 s): `store\trailer\hopover-trailer-en.mp4`
  + `thumbnail-en.png`, title "Hopover: move to your new PC. All of it."; `hopover-trailer-de.mp4` + `thumbnail-de.png`, title
  "Hopover: Umzug auf den neuen PC. Und zwar alles." (de-DE listing). Uploaded in submission 7 (2026-12-21). Submission 8 (2026-12-21): bleed-look re-render as hopover-trailer-{en,de}-2.mp4; the submission 7 files are removed from both listings.
- 16:9 super hero art: `store\images\super-hero-3840x2160.png` (no text; the trailer shows at the top only with it).
- 2:3 poster art: `store\images\poster-1440x2160.png`. Not uploaded: Partner Center uses it as the main logo, in place of the orange icon.

## Store logos (from the MSIX build)

- 300x300 Store logo (from the `Logo` DrawingImage in Theme.xaml, via build.ps1)

## Age rating questionnaire

No violence, no user-generated content, no purchases, no location, no personal data sharing -> expected rating: 3+ / Everyone.

## Submission notes for certification

runFullTrust reason (Submission options, max 500 characters; allowElevation and unvirtualizedResources are gone since v1.1.2):

Hopover is a Win32 desktop app (WPF, .NET Framework 4.8) that moves a Windows PC to a new PC. It needs runFullTrust to run as a desktop process: it installs the user's apps with winget, writes Windows settings, adds firewall rules for its own PC-to-PC link (TCP 47800, UDP 47801) and copies the user profile. Admin rights come through the normal UAC prompt. Test: run it on two PCs, choose old PC and new PC, enter the pairing code. Preview first changes nothing.

## German listing (de-DE)

The package is English only; Partner Center takes the listing under "Additional Store listing languages".

### Product name

**Hopover: PC-Umzug & Datentransfer** (reserve it first, see "Product name" above; fallback: "Hopover - PC-Umzug")

### Short description

Zieh mit deinem ganzen Windows-PC um: Apps, Einstellungen, Dateien, WSL und SSH-Keys. Kostenlos, direkt über dein eigenes Netzwerk oder ein LAN-Kabel. Keine Cloud dazwischen, kein Konto, und du arbeitest am alten PC weiter.

### Description

Hopover bringt deinen PC auf einen neuen. Und zwar alles.

Neuer Windows-PC? Starte Hopover auf beiden PCs, gib den Code ein und hol dir einen Kaffee. Deine Apps, Einstellungen und Dateien gehen direkt von PC zu PC, verschlüsselt. Keine Cloud dazwischen, kein Konto, kein USB-Stick. Die App ist auf Englisch.

WAS UMZIEHT
- Deine Apps: neu installiert über winget, Chocolatey und den Microsoft Store. Kein Installer mehr da? Dann zieht das Programm als Ordner um.
- Dein Dev-Setup: WSL-Distributionen, Docker-Volumes, PostgreSQL, Umgebungsvariablen, PATH, SSH-Keys, Git-Logins und geplante Aufgaben.
- Deine Windows-Einstellungen: Taskleiste, Startmenü, Hintergrundbild, Design, Desktop-Anordnung, Explorer, Sounds, Nachtmodus, Maus, Tastatur, Sprachen, Region, Energiesparplan, Benachrichtigungen, Datenschutz, WLAN, hosts-Datei und Windows-Features.
- Deine App-Einstellungen: alles aus AppData und die passenden Registry-Einträge.
- Deine Dateien: auch große Repositories, Junctions und Symlinks.
- Deine Caches, wenn du willst: Gradle, npm, Playwright, IDE-Indizes.

OHNE ONEDRIVE
Microsoft bietet die lokale Übertragung von PC zu PC in Windows 11 nicht mehr an. Stattdessen verweist Microsoft auf Windows-Sicherung: Deine Ordner laufen über OneDrive, und Apps, die nicht aus dem Store kommen, lädst du neu herunter. Hopover ist ein kostenloser lokaler Weg: Deine Dateien bleiben in deinem Netzwerk, und deine Apps ziehen mit um.

WEITERARBEITEN WÄHREND DES UMZUGS
Dein alter PC bleibt in Betrieb. Wenn du wechseln willst, klickst du auf "Catch up" und holst nach, was sich geändert hat. Hat sich eine Datei auf beiden PCs geändert, behält der neue PC seine Version, und die andere wartet in C:\hopover-held auf dich. Hopover löscht deine Daten nie.

ERST ANSEHEN
Unsicher? Schalte "Preview first" ein. Hopover schreibt dann alles, was es tun würde, in eine Textdatei, bevor eine einzige Datei umzieht.

SCHNELL
Hopover kopiert parallel und mit niedriger Priorität, dein PC bleibt also benutzbar. Für volles Tempo steckst du ein LAN-Kabel direkt von PC zu PC und wählst "Direct cable". Einen Router brauchst du nicht.

GUT ZU WISSEN
- Windows 10 und Windows 11, auf beiden PCs.
- Hopover braucht Administratorrechte, um Apps zu installieren und Systemeinstellungen zu setzen.
- Logins, die Windows an den alten PC bindet (Passwörter im Browser, Microsoft-Konten), können nicht umziehen. Hopover öffnet die Anmeldungen der Reihe nach, und du bestätigst sie nur.
- Cloud-Ordner (OneDrive, Google Drive, Dropbox) werden nicht kopiert. Sie synchronisieren sich nach der Anmeldung.

Kostenlos. Wenn der Umzug klappt, hilft eine Bewertung sehr.

### What's new

Hopover merkt sich jetzt deine Auswahl. Was du am alten PC ausschaltest, ist auch am neuen PC aus, und "Catch up" lässt es ebenfalls weg. Die Auswahl bleibt auch nach einem Neustart. Aktualisiere Hopover auf beiden PCs und bereite den Umzug am alten PC noch einmal vor.

### Product features

1. PC-Umzug: Apps, Einstellungen und Dateien vom alten Windows-PC auf den neuen
2. Installiert Apps neu über winget, Chocolatey und den Microsoft Store
3. Nimmt WSL, Docker-Volumes, PostgreSQL, SSH-Keys, Umgebungsvariablen und geplante Aufgaben mit
4. Behält Taskleiste, Startmenü, Hintergrundbild, Design, Maus- und Tastatureinstellungen
5. Direkte, verschlüsselte Übertragung von PC zu PC mit einem Code. Keine Cloud dazwischen, kein Konto
6. Am alten PC weiterarbeiten und Änderungen mit einem Klick nachholen
7. Löscht nie Daten: Bei Konflikten bleiben beide Versionen erhalten
8. Erst ansehen: Du siehst alles, bevor etwas umzieht
9. Direktes LAN-Kabel für volles Tempo
10. Macht nach einem Neustart dort weiter, wo es aufgehört hat

### Search terms

1. pc umzug
2. neuer pc
3. daten übertragen
4. pc migration
5. windows umzug
6. apps übertragen
7. wsl migration
