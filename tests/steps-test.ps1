<#
.SYNOPSIS
  The steps the user switches off stay off: first move, restart, catch-up, data of an earlier run in the store.
  Runs the real Invoke-Export and Invoke-Import of hopover.ps1 with stand-ins for everything that reads or changes a PC.
  Only lib\Common.ps1 loads, so a call without a stand-in is an error, not a real export. Writes only to a temp folder.
#>
param([string]$Root = (Split-Path $PSScriptRoot -Parent))
$ErrorActionPreference = 'Stop'
. "$Root\lib\Common.ps1"
$T = Join-Path $env:TEMP "hopover-steps-$PID"
$oldStore = "$T\old"; $newStore = "$T\new"
New-Item -ItemType Directory -Path "$oldStore\logs", "$newStore\logs" -Force | Out-Null
$fails = 0
function Ok([string]$Name, $Cond, [string]$Info = '') {
    Write-Host ('{0} {1} {2}' -f $(if ($Cond) { 'PASS' } else { 'FAIL' }), $Name, $Info)
    if (-not $Cond) { $script:fails++ }
}
function Get-Functions([string]$File, [string[]]$Names) {
    $ast = [Management.Automation.Language.Parser]::ParseFile($File, [ref]$null, [ref]$null)
    foreach ($n in $Names) {
        $f = $ast.FindAll({ param($x) $x -is [Management.Automation.Language.FunctionDefinitionAst] -and $x.Name -eq $n }, $true)[0]
        if (-not $f) { throw "$n is not in $File" }
        $f.Extent.Text
    }
}
. ([scriptblock]::Create((Get-Functions "$Root\hopover.ps1" 'Use-Step', 'Invoke-Phase', 'Save-StepDone', 'Invoke-Export', 'Invoke-Import') -join "`n"))
. ([scriptblock]::Create(((Get-Functions "$Root\lib\System.ps1" 'Import-Base') -replace 'function Import-Base', 'function Import-BaseReal')))

# ---------- stand-ins ----------
$script:ran = @()
$script:notes = @()
function Write-Note([string]$Text, $Color) { $script:notes += $Text }
function Write-Step { }
function Write-Warn([string]$Text) { $script:notes += "WARN $Text" }
function Send-Event { }
$manifest = [pscustomobject]@{ Profile = 'C:\Users\old'; User = $env:USERNAME; Plan = @(); Certs = @('x'); Junctions = @(); Excludes = @(); NodeLink = $null; DriveLabels = $null; Distros = @('Ubuntu') }
foreach ($n in 'Assert-Admin', 'Invoke-Inventory', 'Publish-Tool', 'Invoke-Share', 'Connect-OldPc', 'Wait-BackgroundApps', 'Test-BackgroundApps', 'Import-UserUninstall', 'Restore-Junctions',
               'Get-SyncNotes', 'Restore-NodeLink', 'Import-Fonts', 'Write-Checklist', 'Invoke-Verify', 'Get-CertPassword', 'Write-Preview') {
    Set-Item "function:$n" { }
}
function Get-ExportManifest { Write-Json $manifest "$Store\manifest.json"; $manifest }
function Get-WindowsBuild { 26100 }
function Test-RestartPending { $script:restart }
function Get-AppSkip { }
foreach ($p in @{ 'Export-Apps' = 'apps'; 'Export-EnvVars' = 'env'; 'Export-System' = 'system'; 'Export-Settings' = 'settings'; 'Export-Certs' = 'certs'; 'Export-Tasks' = 'tasks'
                  'Export-Wsl' = 'wsl'; 'Export-WslDelta' = 'wsl'; 'Export-DockerVolumes' = 'docker'; 'Export-Databases' = 'databases'
                  'Import-EnvVars' = 'env'; 'Import-System' = 'system'; 'Import-Base' = 'base'; 'Start-BackgroundApps' = 'apps'; 'Copy-Plan' = 'files'; 'Import-Certs' = 'certs'; 'Import-Wsl' = 'wsl'
                  'Import-Settings' = 'settings'; 'Import-DockerVolumes' = 'docker'; 'Import-Databases' = 'databases'; 'Import-Tasks' = 'tasks'; 'Import-Startup' = 'startup' }.GetEnumerator()) {
    Set-Item "function:$($p.Key)" ([scriptblock]::Create("`$script:ran += '$($p.Value)'"))
}
# The link: the lists of the old PC arrive, without the files that the real copy leaves out.
function Invoke-LinkCopy { Get-ChildItem $oldStore -Force | Where-Object { $_.Name -notlike 'state-*' -and $_.Name -ne 'logs' } | Copy-Item -Destination $newStore -Recurse -Force; 1 }
function Request-OldPcRefresh { $script:refreshed = Run 'export' $oldStore @() -Refresh }

function Run([string]$Cmd, [string]$At, [string[]]$On, [switch]$Refresh, [switch]$Catchup, [switch]$WhatIf) {
    $keep = $script:Command, $script:Store, $script:Only, $script:Skip, $script:Refresh, $script:Catchup, $script:WhatIf, $script:ran
    $script:Command = $Cmd; $script:Store = $At; $script:Only = @($On); $script:Skip = @(); $script:ran = @(); $script:FailedPhases = @(); $script:RestartWait = $false
    $script:Refresh = $Refresh; $script:Catchup = $Catchup; $script:WhatIf = $WhatIf
    try { if ($Cmd -eq 'export') { $null = Invoke-Export } else { $null = Invoke-Import }; $r = @($script:ran | Sort-Object -Unique) }
    finally { $script:Command, $script:Store, $script:Only, $script:Skip, $script:Refresh, $script:Catchup, $script:WhatIf, $script:ran = $keep }
    , $r
}
function Same($A, $B) { (@($A | Sort-Object) -join ',') -eq (@($B | Sort-Object) -join ',') }
$env:HOPOVER_GUI = '1'
$script:restart = $false
$allOld = 'apps', 'env', 'system', 'settings', 'certs', 'tasks', 'wsl', 'docker', 'databases'
$allNew = 'env', 'system', 'base', 'apps', 'files', 'certs', 'wsl', 'settings', 'docker', 'databases', 'tasks', 'startup'
$caught = 'env', 'system', 'apps', 'files', 'wsl', 'settings', 'docker', 'databases', 'tasks'
$Config = [pscustomobject]@{ baseApps = @('^Git\.Git$', '^Docker\.DockerDesktop$'); appSkip = @() }

try {
    # An earlier run with everything on: its data stays in both stores.
    $r = Run 'export' $oldStore ($allOld + 'none')
    Ok 'all on: the old PC prepares everything' (Same $r $allOld) ($r -join ',')
    Ok 'all on: nothing is switched off' (@(Get-StepsOff $oldStore).Count -eq 0)
    New-Item -ItemType Directory -Path "$oldStore\certs" -Force | Out-Null
    'x' | Set-Content "$oldStore\certs\a.pfx"
    Write-Json ([pscustomobject]@{ Sources = @([pscustomobject]@{ Packages = @([pscustomobject]@{ PackageIdentifier = 'Git.Git' }) }) }) "$oldStore\apps\winget.json"
    Write-Json @([pscustomobject]@{ Name = 'Ubuntu' }) "$oldStore\wsl\distros.json"
    $r = Run 'import' $newStore $allNew
    Ok 'all on: the new PC does everything' (Same $r $allNew) ($r -join ',')
    $r = Run 'import' $newStore @() -Catchup
    Ok 'all on: the catch-up takes everything' (Same $r $caught) ($r -join ',')
    Ok 'all on: the old PC refreshes everything but certificates' (Same $script:refreshed ($allOld | Where-Object { $_ -ne 'certs' })) ($script:refreshed -join ',')

    # The reported case: only the folders and the certificates stay on, and the store still holds the earlier data.
    Remove-Item "$newStore\state-*.json"
    $r = Run 'export' $oldStore 'certs', 'none'
    Ok 'old PC off: it prepares the certificates only' (Same $r 'certs') ($r -join ',')
    $off = Get-StepsOff $oldStore
    Ok 'old PC off: first installs and startup go with them' ($off -contains 'base' -and $off -contains 'startup' -and $off -notcontains 'certs') ($off -join ',')
    $r = Run 'import' $newStore $allNew
    Ok 'old PC off: the new PC moves files and certificates only' (Same $r 'files', 'certs') ($r -join ',')
    Ok 'old PC off: a skipped step is not "done"' (Same (Read-Json "$newStore\state-import.json").Done 'files', 'certs')
    Ok 'old PC off: that is no choice of the new PC' (@(Get-ImportStepsOff $newStore).Count -eq 0)
    $r = Run 'import' $newStore ($allNew + 'refresh') -Catchup
    Ok 'old PC off: the catch-up moves files only' (Same $r 'files') ($r -join ',')
    Ok 'old PC off: the refresh prepares nothing that is off' ($script:refreshed.Count -eq 0) ($script:refreshed -join ',')

    # First installs with half of their sources off, from the same old lists.
    $script:notes = @(); Import-BaseReal $newStore $Config -Off @() -WhatIf
    Ok 'first installs: WSL and Git' ($script:notes[-1] -match 'WSL, Git\.Git$') $script:notes[-1]
    Import-BaseReal $newStore $Config -Off 'apps' -WhatIf
    Ok 'first installs: apps off leaves WSL' ($script:notes[-1] -match ': WSL$') $script:notes[-1]
    Import-BaseReal $newStore $Config -Off 'wsl' -WhatIf
    Ok 'first installs: WSL off leaves Git' ($script:notes[-1] -match ': Git\.Git$') $script:notes[-1]

    # Switched off on the new PC, with a Windows restart in between.
    Remove-Item "$newStore\state-*.json"
    $null = Run 'export' $oldStore ($allOld + 'none')
    $script:restart = $true
    $on = $allNew | Where-Object { $_ -notin 'tasks', 'settings' }
    $null = Run 'import' $newStore $on -WhatIf
    Ok 'new PC off: a preview saves no choice' (-not (Test-Path "$newStore\state-choices.json"))
    $r = Run 'import' $newStore $on
    Ok 'new PC off: stops for the restart' (Same $r 'env', 'system', 'base') ($r -join ',')
    $script:restart = $false
    Ok 'new PC off: the choice is saved' (Same (Get-ImportStepsOff $newStore) 'tasks', 'settings') ((Get-ImportStepsOff $newStore) -join ',')
    # After the restart the switches of the finished steps are off as well.
    $r = Run 'import' $newStore ($on | Where-Object { $_ -notin 'env', 'system' })
    Ok 'new PC off: finished steps are not a "no"' (Same (Get-ImportStepsOff $newStore) 'tasks', 'settings') ((Get-ImportStepsOff $newStore) -join ',')
    $r = Run 'import' $newStore @() -Catchup
    Ok 'new PC off: the catch-up leaves them out' (Same $r ($caught | Where-Object { $_ -notin 'tasks', 'settings' })) ($r -join ',')
    $r = Run 'import' $newStore ($caught + 'refresh') -Catchup
    Ok 'new PC on again: the catch-up takes them' (Same $r $caught) ($r -join ',')

    # An old PC with an earlier Hopover sends no list.
    Remove-Item "$oldStore\steps.json", "$newStore\steps.json"
    $r = Run 'import' $newStore $allNew
    Ok 'earlier Hopover on the old PC: as before' (Same $r $allNew) ($r -join ',')
    # One step by hand is not a new choice.
    $null = Run 'export' $oldStore ($allOld + 'none')
    $env:HOPOVER_GUI = ''
    $null = Run 'export' $oldStore 'docker'
    Ok 'command line: "-Only docker" changes no choice' (@(Get-StepsOff $oldStore).Count -eq 0)
} finally {
    $env:HOPOVER_GUI = ''
    Remove-Item -LiteralPath $T -Recurse -Force -ErrorAction SilentlyContinue
}
Write-Host $(if ($fails) { "$fails FAILED" } else { 'all passed' })
exit $fails
