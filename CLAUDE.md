# Hopover - notes for Claude

Hopover moves a Windows PC to a new one over the LAN. `dist\Hopover.exe` is a C# WPF app
(.NET Framework 4.8) that embeds the PowerShell engine (`hopover.ps1`, `lib\`, `config\`),
unpacks it to `%LOCALAPPDATA%\Hopover\engine\<build id>` and drives it as a hidden child.
User steps: `README.md`.

## Status (2026-10-30)

- v1 (scripts + `gui.ps1`) built and reviewed (15 bugs fixed). Same day v2: real exe,
  modern UI, parallel chunked copy, low priority, apps install during the copy, Windows
  settings and app registry keys. v2 had a second agent review (see git log).
- Tested: all scripts parse; `build.ps1 -Shots` compiles and renders every screen with
  sample data (`dist\shots\*.png`: look at them after UI changes); the C# RoboPool
  measured and copied a small tree byte for byte; `inventory` ran on Paul's PC
  (MADPPIPER-2022: ~697 GB, `C:\java` = 498 GB / 3.3M files).
- NEVER run: `export`, `import`, `enable-tasks`, `cleanup`, or the exe's real flow.
  They need admin and two PCs. The exe was never clicked through for real.
- 2026-11-02 pre-move review (commit d6e112c): keep-awake (both PCs), link-loss text + "Connect again",
  old PC "Open the link again" without a new scan, orphan `--link serve` kill, store-copy STEP events,
  apps: `appMap` (Chrome, NVM, ... that winget export misses), Python user scope, winget check;
  WSL after apps + VirtualMachinePlatform check + import/export verified; Docker fails loudly when the engine
  is down; owner of copied trees set to the user (git "dubious ownership"); nvm node link; LinkCopy: source
  gone = skip, re-stat big files, time errors ignored, Mux race. Open: MuxProxy writes block its one loop;
  server queue is FIFO (list waits behind reads).
- Next: Paul's real move in the week of 2026-11-02 (old PC stays on). That run is the
  test. Fix what it finds here, rebuild, commit and push (`dist\Hopover.exe` is in git).
- Decided: Hopover stays free, with a strong reminder to buy Paul a coffee. Slaide stays first in the push
  order. Competitors: PCmover ~$30-50, EaseUS PCTrans ~$50, Zinstall ~$130; none of
  them claim WSL, SSH keys, env vars or dev scheduled tasks. A sale version needs a
  code-signing certificate and tests on many PC types.

- 2026-11-05 laptop arrived (Windows 11 Home, Ryzen, RTX 5080; Home has no Hyper-V). Review with real data from
  this PC: all of AppData now moves (allow list -> exclude list), programs without a package as folders
  (`apps\programs.json`, uninstall key, HKLM vendor key, programData), Chocolatey, Store apps by exact name, VS
  workloads, caches as list lines (`caches`), HKCU Classes, HKLM vendor keys (only when absent on the new PC), hosts,
  Windows features, long paths/Developer Mode, generic Credential Manager entries (`Hopover.Cred`), WireGuard
  (read as SYSTEM, imported by hand), PostgreSQL (`tar` with the server stopped), raw env values (`%VAR%` kept,
  REG_EXPAND_SZ), junctions/symlinks as links (`Reparse.cs`), catch-up (see below). The real run is still open.

## Publishing (2026-11-05)

- 2026-11-20: Hopover is an AIVory product ("Hopover by AIVory"), because the ilscipio GmbH Store account was stuck
  for weeks (Microsoft case 2611110050000286). Website: aivory.net/hopover/ (aivory-hugo); ilscipio English URLs redirect there.
  `hop.ilscipio.com` (meeting point) stays: old exes use it.
- GitLab (`ilscipio/projects/hopover`) is the source. GitHub `aivorynet/hopover` (public, moved from ilscipio, old URLs redirect)
  is a mirror of it: change code on GitLab only.
- winget id `Aivory.Hopover` (portable). `Ilscipio.Hopover` (PR 471457) is closed. Each release needs a new manifest in microsoft/winget-pkgs.
- Microsoft Store: "Hopover by AIVory" (9MXW03T66MRB, AIVory account; "Hopover" is held by the ilscipio account). MSIX from
  `packaging\msix\build-msix.ps1` (only runFullTrust, alias `hopover.exe`); upload the .msix in Partner Center,
  it signs it. A packaged start copies the exe to `%LOCALAPPDATA%\Packages\<PFN>\LocalCache\Hopover` (a real path, no
  virtualization opt-out needed) and starts that copy with runas: no package identity, same as the portable exe (the elevated
  child of the package hung in WPF). v1.1.1 failed 2026-11-25: 10.6.3, allowElevation + unvirtualizedResources denied.
  v1.1.2 (without both) published. v1.1.38 (licence PolyForm Shield) published. v1.1.40 (always leaves the package, repairs missing scripts) published 2026-12-19; 1.1.39 was withdrawn. v1.1.41 (review button opens the Store; new listing with trailer, German text, six screenshots: `store\listing.md`) submitted 2026-12-20, live. Submission 6 (2026-12-21, same 1.1.41 package): listing names per language with search words ("Hopover: PC Migration & Transfer", "Hopover: PC-Umzug & Datentransfer"; reserved, MSIX DisplayName stays "Hopover by AIVory"), because Store search ranks title words and installs, not search terms. The runFullTrust note field has a 500-character limit. Submission 7 (2026-12-21, same package): new 30 s trailers EN/DE from `packaging\trailer` (Fable 9/10), old trailer removed; live 2026-12-21 (seen on apps.microsoft.com). Submission 8 (2026-12-21, same package): the same trailers re-rendered in the "bleed" look (no box), files `hopover-trailer-{en,de}-2.mp4`; live 2026-12-21, but Paul found the zooms confusing. Submission 9 (2026-12-21): calm camera (whole window, no zoom), `hopover-trailer-{en,de}-3.mp4`; live. Submission 10 (2026-12-22, same package): six neutral screenshots (user "sam") in EN and DE, because the old ones showed real folder names; live. Submission 11 (2026-12-26): v1.1.42 (older Windows on the old PC, reference on the coffee link), new "What's new" in EN and DE; live. Submission 12 (2026-12-28): v1.1.43 (switched-off steps stay off), new "What's new" in EN and DE; submitted, in certification. 1.1.43 is in the Store only: no GitHub release and no winget manifest yet.
- Versions: `1.1.<run>` (`build.ps1`; `HOPOVER_VERSION` overrides it for a hand build). v1.1.0 was built by hand and released with `gh release create`, v1.1.42 too (2026-12-26). The next workflow run is number 41 and
  would publish v1.1.41 as "latest", below 1.1.42: raise the number in `release.yml` and `build.ps1` before the next run.
- `.github/workflows/release.yml` on GitHub: on a push that touches app, engine or config, it builds on `windows-2022`, runs the
  selftest and publishes a release (aivorynet Actions budget: commit with `[skip ci]` for normal work).
  Stable link: `https://github.com/aivorynet/hopover/releases/latest/download/Hopover.exe`.
- `.gitlab-ci.yml` deploys only the meeting point (`rendezvous\`). `dist\Hopover.exe` in git is a local build; the release is built new.
- The exe is unsigned: SmartScreen warns. This repo is public, history included: no secrets in files, ever.

## Older Windows on the old PC (2026-12-26)

- Windows 10 -> 11: supported and advertised. Windows 8.1 as the OLD PC only: written, simulated (`tests\old-windows-test.ps1`), NEVER run on
  a real 8.1. The README says so (Paul, 2026-12-26); not in the Store listing or the trailers. Portable exe only (MSIX MinVersion 19041).
- 8.1 needs .NET 4.8 and WMF 5.1 by hand: `app\Requirements.cs` says so and opens the download page. Windows 8.0 can get neither: a clear "no".
- New PC: build 17763 or newer (winget). Checked in the GUI and in `Invoke-Import`.
- Use `Get-WindowsBuild` (CurrentBuild), never ProductName: Windows 11 says "Windows 10" there.
- `Get-OldPcLimits` -> `Limits` in the manifest -> checklist and preview: what the older Windows cannot give (Start pins, WSL before 1903, tar before 1803).
- No winget on the old PC: `appMap` + `appMapNoWinget` give ids, the other names go to `unmatched.json` (search by name on the new PC). No program folders then.
- From 8.1 stay behind: `registrySkipWindows8`, the power plan, the `SecureProtocols` value.
- `Get-ChocoLocal`: before Chocolatey 2.0 a plain `choco list` lists the online feed.
- The coffee link in the app carries `client_reference_id=hopover-<store|exe>-<version>` (`Branding.CoffeeUrl`); the websites use `hopover-site`, `coffee-page`, `warden-site` and `hopover-ilscipio`.

## Catch-up (old PC stays in use)

- New PC: `import -Catchup` -> `Hopover.exe --link refresh` -> server op `refresh` runs the fixed
  `hopover.ps1 export -Refresh` on the old PC (needs `--engine` on `--link serve`; output returns through the call).
- Refresh: quick rescan (no sizes), apps, env, system, settings, tasks, `Export-WslDelta` (files newer than
  `ExportedAt`), Docker, PostgreSQL. No certs, no link start.
- `baseline.json` (UTC ticks) = end of the last complete files pass. `LinkCopy /SYNC:ticks /HOLD:dir /SYNCLOG:dir`:
  dst changed since then + src changed = conflict (dst stays, src to `C:\hopover-held\<time>\old-pc-version`);
  local-only file with creation AND write time <= base = gone on the old PC (moves to `removed-on-old-pc`); everything
  else on this PC stays. Only complete passes move the baseline. `env-base.json` makes env three-way.
- No baseline yet = first pass: `/FIRST /HOLD:dir`. The new PC can hold a restored Windows backup and defaults of fresh
  installs, and their newer dates would beat the real files under /XO. So the old PC wins unless the file is the same (time and
  size); the earlier file goes to `new-pc-before`. Same idea for env (`env-before.json`). A dst in use: `ERROR not copied`, no chunk failure.
- Preview: `import -WhatIf` (GUI switch "Preview first") + `LinkCopy /L /PREVIEW` = the same decisions and sync log, nothing moves.
  `Write-Preview` builds `C:\hopover-store\preview.txt` from them, the step log and the apps log. Store copy skips `*.tar`, `*.tgz`.
  Old PC: "Save this list as text" writes `plan.txt`.

## How it works

- Old PC: `inventory` builds the plan and measures it in parallel (`robocopy /L` in the
  C# pool) -> `C:\hopover-store\manifest.json`. Big trees are split into chunks
  (`chunkDepth` per kind; a `files` chunk = the files directly in a folder, no `/E`).
  The link opens before the scan (`share`, then `--link serve`): the code shows on the scan page and the new PC can connect early.
  It waits for `ready.json`, written at the end of `export`, removed by a new scan.
  The list reaches the GUI before the measuring (`manifest.json` written first, `##PLANREADY`); sizes follow per chunk (`##SIZE bytes files group`)
  and the manifest is saved every 15 s. Prepare during the measuring kills the scan and goes on with the sizes so far: they only feed the progress bar.
  The scan runs one worker per core (at least 8), below-normal CPU, normal disk priority (`Native.Lower` "scan").
  `Group` = the top-level folder; the GUI shows groups, `deselected.json` drops groups.
- `export`: winget, env, Windows settings (`registry`, `registryValues`, languages, time
  zone, power plan), app registry keys (every `HKCU\Software\<vendor>` except
  `registryVendorsExclude`), Wi-Fi, drives, printers, certs, tasks, `wsl --export`,
  Docker named volumes; copies `HOPOVER_EXE` into the store and `OneDrive\Hopover`;
  opens a firewall rule (TCP 47800, UDP 47801, program Hopover.exe; group "Hopover") and the
  GUI starts `Hopover.exe --link serve`, which shows the pairing code. No SMB shares.
- `import -From OLDPC -Speed gentle|balanced|full`: store without `*.tar`/`*.tgz`, env, system (Windows features), `base` (`Import-Base`:
  WSL, then `baseApps` from the old PC's list; `Test-RestartPending` = exit 3 and `##END import restart`, the GUI shows "Restart now",
  the next start skips done steps), store archives, winget one id at a time in a background runspace (`Start-BackgroundApps`; never
  `winget import`: one package that asks a question stops all of them; `Invoke-Watched` stops a silent winget after 15 min), files (parallel chunks,
  largest first), certs, wait for apps, WSL, then settings (after installs, or installers overwrite them), Docker, tasks.
- Copy: `lib\Native.cs` `RoboPool` = N copy processes (`RoboJob.Exe`: robocopy for the scan, `Hopover.exe --link copy` for the move) on worker threads, CPU class
  Idle/BelowNormal and low I/O priority (NtSetInformationProcess), output parsed line by
  line (no memory growth). `files-done.json` lists finished chunks; a restart skips them
  (`-Recopy` ignores it). `/E /XO /XJ`, never `/MIR`. A source file that is locked, gone or keeps changing does not fail a chunk: `ERROR not copied` in the log, checklist line, a catch-up retries it.
- Events (stdout lines starting with `##`): `STEP <phase> start|done|failed|skipped`,
  `SCAN done total path`, `ITEM idx count planned path`, `ITEMDONE idx planned exit`,
  `PROGRESS done total runBytes`, `STORE bytes files path` (store copy), `SHARE pc|user|ips`, `DETAIL step text` (live line under a step), `END ...`.
- "Choose apps" on the new PC writes the unticked keys to `apps\skip.json` (winget id, `choco:id`, `name:text`); `Get-AppSkip` applies them in the installs and in verify.
- Catch-up never moves a local-only file: it cannot tell a file deleted on the old PC from one that an app or install made here (2026-11-06: it moved 62,859 files of installed apps to `removed-on-old-pc`). It logs `GONE` and the file stays.
- Switched-off steps (2026-12-28, report of a user: the new PC showed every switch on; and "Catch up" ran without the choice, so it moved env, logins, settings and tasks
  that were off): `steps.json` in the store = the old PC's choice, written by a GUI export (with `base` and `startup`, which live from other steps). The refresh, the import and the catch-up
  follow it, also when the store holds older data; the new PC shows those switches locked. `state-choices.json` = the new PC's own choice (not copied; "done earlier" is no "no"). No file = all on
  (an old PC before 1.1.43). Test: `tests\steps-test.ps1` (real `Invoke-Export`/`Invoke-Import`, stand-ins for everything else, safe to run).
- Missing engine files (2026-12-19, user report: Store 1.1.38, `hopover.ps1` not found and no `%LOCALAPPDATA%\Hopover` at all: very likely the package redirect on a start that is already elevated; not reproduced here, an elevated start on Paul's PC is not redirected; the user reported on 2026-12-20 that it is fixed): `EngineFiles.Repair` unpacks them again
  before every engine start; a file that does not stay, or a script that AMSI refuses, shows the antivirus dialog (`EngineRun.OnBlocked`). The splash does the same for `Hopover.exe`.
  A packaged start always goes on in the LocalCache copy, also when it is elevated already.
- Exit codes: 0 ok, 2 some phases failed, 3 waits for a Windows restart, 1 fatal. `state-import.json` lists done phases.

## Link (pairing code, replaces SMB; added 2026-10-30, Paul's approved design)

- Code `<digit>-w1-w2-w3` (mnemonicode list from croc, MIT, `app\Link\Words.cs`). SPAKE2 P-256 per RFC 9382
  (`Spake2.cs`, `P256.cs` on BigInteger, variable time), AES-GCM via bcrypt.dll (`AesGcm.cs`), frames
  `u32 len | GCM(type+payload) | tag`, per-direction keys (`Channel.cs`). A wrong confirmation burns the code
  (`LinkServer` makes a new one). The joining PC (role A) sends `Use` on the connection it keeps.
- Direct cable (2026-11-05): a GUI choice ("Direct cable"), same code path as LAN with 75 s of search. Discovery sends on every interface, so two PCs on 169.254.x.x find each other; each round collects all answers and tries a wired NIC before Wi-Fi, VPN and virtual NICs last (`LinkClient.Rate`). Path `cable`. Real cable untested.
- Paths: (1) LAN: UDP broadcast 47801 with the room hash, TCP 47800. (2) Internet: HTTP POST
  `http://hop.ilscipio.com/v1/meet` (long poll; `config\include.json` `link.rendezvous`; server in `rendezvous\`),
  then TCP hole punching from the same local port. (3) Nothing else. THERE IS NO DATA RELAY.
- New PC: the GUI holds the Channel and a loopback `MuxProxy` (random port + token, env `HOPOVER_LINK=port:token`).
  `RoboPool` starts `Hopover.exe --link copy SRC DST ...` per chunk. SRC is `\\link\hopover-store\...` or
  `\\link\hopover-d\...` (virtual roots `store`, `drive-d`; the server rejects `..`, rooted names, reparse points).
  `LinkCopy.cs` prints robocopy's tab lines and exit codes; /XO rule, `name.hopover-part` + `.meta` sidecar every 32 MiB,
  always `\\?\` paths, times and R/H/S/A set, folder times last, nothing deleted.
- Headless verbs (run before WPF in `Program.Main`): `--link selftest|serve|proxy|copy|info|refresh|stub`.
  `stub` is a local stand-in for the meeting point (tests only).
- Tests: `Hopover.exe --link selftest`; `tests\link-test.ps1` (a few GB through the real engine path, loopback and
  LAN IP, kill and resume); `tests\sync-test.ps1` (catch-up rules, links, locked files; loopback, safe to run);
  `tests\punch-test.ps1` (hole punch code path on loopback only: real NAT traversal untested).
- Events: `##LINK code|path|peer|state|rate`. `rate bytesPerSecond total path` every 2 s: the old PC shows that files leave.

## Files

- `app\Link\` - the link (see above). `tests\` - link tests.
- `app\` - the exe: `Program.cs` (self-copy + UAC elevation, splash, `--shot DIR`),
  `MainController.cs` (all screens), `Engine.cs` (child process + engine unpack),
  `Models.cs`, `Win32.cs` (DWM dark/rounded frame), `Screenshots.cs`, `Theme.xaml`
  (tokens, styles, logo), `Main.xaml`, `Splash.xaml`, `app.manifest` (asInvoker, PMv2 DPI).
- `build.ps1` - Roslyn csc + .NET 4.8 reference assemblies; renders the .ico from the
  `Logo` DrawingImage in `Theme.xaml`; embeds XAML (`ui/...`) and engine (`engine/...`).
- `hopover.ps1` - commands, phases, shares, firewall, background apps, state.
- `lib\Common.ps1` - log, events, JSON, `Protect-Folder`, WSL helpers.
- `lib\Files.ps1` - plan, chunks, measure, parallel copy, KeePass, junctions, `.ssh` ACL.
- `lib\System.ps1` - apps, env, Windows/app settings, certs, WSL, Docker, tasks.
- `lib\Report.ps1` - `CHECKLIST.md` and `verify`. `lib\Native.cs` - the robocopy pool.
- `config\include.json` - what moves, chunk depth, registry lists.

## Rules (keep them when you change code)

- Engine: Windows PowerShell 5.1, German or English Windows. Use SIDs, not group names;
  match robocopy output by position or tabs, not words. `lib\*.ps1` stay ASCII (no BOM:
  PS 5.1 reads them as ANSI). `lib\Native.cs` stays C# 5 (Add-Type compiler).
- App: C# 7.3, .NET Framework 4.8 only (no NuGet). XAML: a Setter or Storyboard
  `TargetName` must name an element, never a transform; put animation triggers on the
  animated element, not in `ControlTemplate.Triggers`.
- After any UI change: `.\build.ps1 -Shots` and look at `dist\shots\*.png`.
- The engine never prompts when `HOPOVER_GUI` is set: it throws instead.
- Nothing may delete data on either PC. One exception, only on a user's click: `cleanup -Purge` deletes `C:\hopover-store` (Hopover's own working copy). `C:\hopover-held` stays. Imported tasks arrive switched off.
- `C:\hopover-store` holds Wi-Fi keys, env tokens and .pfx files: ACL-locked, never in
  OneDrive or git.
- Cloud folders are never copied; they sync after sign-in. `Get-CloudRoots` reads Windows' SyncRootManager list; `profileExclude` names and `cloudDriveLabels` catch the rest (Google Drive looks like a fixed disk).
- No DPI, monitor or hardware registry keys (`Control Panel\Desktop` only by value).
- GitHub Actions only for major releases. The aivorynet org used up its whole Actions
  budget (2026-11-10). Do not push tags, start workflows or trigger CI for normal work.

## Paul's machine facts

- Only drive C:. OneDrive = `C:\Users\pp\OneDrive - ilscipio.com`. SeaDrive junctions in
  `C:\Seafile\*`. WSL: Ubuntu-22.04 (+ docker-desktop, skipped). 15 "AIVory *" scheduled
  tasks in `aivory-sales-manager` move; vendor tasks are filtered (`taskExclude`).
- One live KeePass database outside OneDrive (found through `KeePass.config.xml`).
- Build tools: VS 2022 Build Tools Roslyn + .NET 4.8.1 targeting pack are installed.
- After the move: `docker-compose up -d` in `aivory-sales-manager`, then check
  `http://localhost:7777/api/sales`.
