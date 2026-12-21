# Renders the screen states of the trailer from the real WPF app (invented sample data, 2x scale) and copies the
# Hopover fonts for the stage. Output: out\shots\<state>.png + <state>.json (named element boxes), out\fonts\.
#   .\shots.ps1          uses dist\Hopover.exe
#   .\shots.ps1 -Build   runs build.ps1 first
param([switch]$Build)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path "$PSScriptRoot\..\..").Path
if ($Build) { & "$root\build.ps1" }
$out = Join-Path $PSScriptRoot 'out'
New-Item -ItemType Directory -Force "$out\shots", "$out\fonts" | Out-Null
Copy-Item "$root\app\fonts\hop-*.ttf" "$out\fonts" -Force
$env:HOPOVER_SHOT_TRAILER = '1'
$env:HOPOVER_SHOT_SCALE = '2'
$p = Start-Process "$root\dist\Hopover.exe" -ArgumentList '--shot', "$out\shots" -PassThru -Wait
Remove-Item Env:HOPOVER_SHOT_TRAILER, Env:HOPOVER_SHOT_SCALE
if ($p.ExitCode -ne 0) { throw "Hopover.exe --shot failed ($($p.ExitCode)): see $out\shots\error.txt" }
Get-ChildItem "$out\shots\*.png" | ForEach-Object { $_.Name }
