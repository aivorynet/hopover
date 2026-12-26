<#
.SYNOPSIS
  The export steps as they run on an old PC with Windows 8.1: no winget, no Get-WindowsCapability, no tar, build 9600.
  Simulated on this PC with stand-in functions. It reads this PC and writes only to a temp folder. No admin rights needed.
  It does not replace a run on a real Windows 8.1.
#>
$ErrorActionPreference = 'Continue'
$Root = Split-Path $PSScriptRoot -Parent
foreach ($l in 'Common', 'Files', 'System', 'Report') { . "$Root\lib\$l.ps1" }
if (-not ('Hopover.RoboPool' -as [type])) { Add-Type -Path "$Root\lib\Native.cs" }
$Store = Join-Path $env:TEMP "hopover-old-windows-$PID"
New-Item -ItemType Directory $Store -Force | Out-Null
$Config = Get-MigrationConfig $Root
$script:bad = 0
function Assert([string]$What, $Ok) { if ($Ok) { Write-Host "ok   $What" } else { Write-Host "FAIL $What" -ForegroundColor Red; $script:bad++ } }

# ---------- Windows 8.1 ----------
$script:build = 9600
$script:gone = 'winget', 'Get-WindowsCapability', 'tar.exe', 'choco'
function Get-WindowsBuild { $script:build }
function Get-Command { param([string]$Name, $ErrorAction) if ($script:gone -notcontains $Name) { Microsoft.PowerShell.Core\Get-Command $Name -ErrorAction SilentlyContinue } }
function winget { throw 'winget called' }
function Get-WindowsCapability { throw 'Get-WindowsCapability called' }
function Get-WindowsOptionalFeature { [pscustomobject]@{ FeatureName = 'TelnetClient'; State = 'Enabled' } }
function Stop-Service { throw 'Stop-Service called' }
function Get-PgServices { [pscustomobject]@{ Name = 'postgresql-x64-9.6'; Data = 'C:\nowhere'; Running = $true } }
# No secrets of this PC in the temp folder.
function netsh { }
function cmdkey { }
function Export-WireGuard { }
$Config.credSkip = '.'
$Config.registryVendorsExclude = @('*')
$fake = 'Mozilla Firefox 115.0 (x64 de)', '7-Zip 19.00 (x64)', 'Python 3.9.1 (64-bit)', 'Some Tool 2.1 (64-bit)', 'In Profile', 'Git version 2.30.0', 'Microsoft Visual C++ 2015-2019 Redistributable (x64) - 14.28.29325'
function Get-ItemProperty {
    param([Parameter(Position = 0, ValueFromPipeline)]$Path, $LiteralPath, $Name)
    process {
        if ("$Path" -like '*Uninstall\`*') {
            foreach ($n in $fake) { [pscustomobject]@{ DisplayName = $n; InstallLocation = $(if ($n -eq 'In Profile') { "$env:USERPROFILE\x" } else { '' }) } }
        } else {
            $a = @{ ErrorAction = 'SilentlyContinue' }
            if ($LiteralPath) { $a.LiteralPath = $LiteralPath } else { $a.Path = $Path }
            if ($Name) { $a.Name = $Name }
            Microsoft.PowerShell.Management\Get-ItemProperty @a
        }
    }
}

try {
    Export-Apps $Store $Config
    $extra = @(Read-Json "$Store\apps\extra.json"); $names = @(Read-Json "$Store\apps\unmatched.json"); $user = @(Read-Json "$Store\apps\user-scope.json")
    Assert 'apps: known names get their winget id' (-not (@('Mozilla.Firefox', '7zip.7zip', 'Git.Git', 'Microsoft.VCRedist.2015+.x64') | Where-Object { $extra -notcontains $_ }))
    Assert 'apps: Python keeps its version' (($extra + $user) -contains 'Python.Python.3.9')
    Assert "apps: only the rest is searched by name ($($names -join '; '))" (($names -join ';') -eq 'Some Tool 2.1')
    Assert 'apps: no winget.json' (-not (Test-Path "$Store\apps\winget.json"))
    Assert 'programs: none, no error' (@(Get-ProgramFolders $Config).Count -eq 0)
} catch { Assert "apps: $_" $false }
try {
    Export-System $Store $Config
    Assert 'system: features and logins written' ((Read-Json "$Store\system\system.json").Features -contains 'TelnetClient' -and (Test-Path "$Store\system\logins.json"))
} catch { Assert "system: $_" $false }
try {
    Export-Settings $Store $Config
    $keys = @(Get-ChildItem "$Store\settings\reg\win-*.reg" | ForEach-Object { (Get-Content $_.FullName -Encoding Unicode -TotalCount 3)[2] })
    Assert "settings: $($keys.Count) keys, none of the skipped ones" ($keys.Count -gt 10 -and -not ($keys -match '\\(Taskband|Themes|DWM|Accent|Colors)\]$'))
    Assert 'settings: no TLS choice, still a valid .reg file' ($(
        $f = Get-ChildItem "$Store\settings\reg\win-*.reg" | Where-Object { (Get-Content $_.FullName -Encoding Unicode -TotalCount 3)[2] -like '*\Internet Settings]' }
        $t = Get-Content $f.FullName -Raw -Encoding Unicode
        $t.StartsWith('Windows Registry Editor') -and $t -notmatch 'SecureProtocols'))
    Assert 'settings: no power plan' (-not (Test-Path "$Store\settings\power.pow"))
} catch { Assert "settings: $_" $false }
try { Export-Databases $Store; Assert 'databases: the server keeps running' $true } catch { Assert "databases: $_" $false }

$limits = @(Get-OldPcLimits)
Assert "limits 8.1: $($limits.Count) lines" (($limits -match '^Start pins') -and ($limits -match '^Taskbar') -and ($limits -match '^Apps:') -and ($limits -match '^PostgreSQL'))
$m = [pscustomobject]@{ Computer = 'OLD'; Limits = $limits }
Assert 'checklist shows them' ((Get-Content (Write-Checklist $Store $m @{}) -Raw) -match 'older Windows\r?\n- \[ \] Start pins')

# ---------- Windows 10 22H2, Windows 11, a manifest of an earlier Hopover ----------
$script:gone = @()
$script:build = 19045; Assert 'limits 10: Start pins only' (@(Get-OldPcLimits).Count -eq 1)
$script:build = 26100; Assert 'limits 11: none' (@(Get-OldPcLimits).Count -eq 0)
Assert 'checklist without limits' ((Get-Content (Write-Checklist $Store ([pscustomobject]@{ Computer = 'OLD' }) @{}) -Raw) -notmatch 'older Windows')

# ---------- Chocolatey before and after 2.0 ----------
$fakeChoco = "$Store\choco.cmd"
foreach ($v in '0.12.1', '2.4.0') {
    "@if ""%1""==""--version"" (echo $v) else (echo %*)" | Set-Content $fakeChoco -Encoding ASCII
    $out = "$(Get-ChocoLocal $fakeChoco)"
    Assert "choco $v`: $out" (($out -match '--local-only') -eq ($v -like '0.*'))
}

Remove-Item -LiteralPath $Store -Recurse -Force
if ($script:bad) { Write-Host "$($script:bad) failed" -ForegroundColor Red; exit 1 }
Write-Host 'all ok' -ForegroundColor Green
