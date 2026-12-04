# Reads the tool's code: it calls no PnP cmdlet that changes anything, and every PnP call it makes
# exists with those parameters, in one parameter set, in the PnP.PowerShell the release ships.

. (Join-Path $PSScriptRoot 'TestHarness.ps1')

$toolRoot = Split-Path -Parent $PSScriptRoot
$sources = @(Get-ChildItem -Path (Join-Path $toolRoot 'Private') -Filter '*.ps1') + @(Get-Item (Join-Path $toolRoot 'Kartlegging.psm1'))

# Every PnP call in the code, with its named parameters and whether it splats.
function Get-PnPCalls {
    foreach ($source in $sources) {
        $ast = [System.Management.Automation.Language.Parser]::ParseFile($source.FullName, [ref]$null, [ref]$null)
        foreach ($call in $ast.FindAll({ param($node) $node -is [System.Management.Automation.Language.CommandAst] }, $true)) {
            $name = $call.GetCommandName()
            if ($name -notmatch '^[A-Za-z]+-PnP') { continue }
            [pscustomobject]@{
                Name       = $name
                File       = $source.Name
                Line       = $call.Extent.StartLineNumber
                Parameters = @($call.CommandElements | Where-Object { $_ -is [System.Management.Automation.Language.CommandParameterAst] } | ForEach-Object ParameterName)
                Splatted   = [bool]($call.CommandElements | Where-Object { $_ -is [System.Management.Automation.Language.VariableExpressionAst] -and $_.Splatted })
            }
        }
    }
}

$calls = @(Get-PnPCalls)

Test-Case 'Koden kaller PnP-cmdleter' {
    Assert-True ($calls.Count -ge 10) "Fant bare $($calls.Count) PnP-kall. Leser testen riktig kode?"
}

Test-Case 'Bare Connect-, Get- og Read-cmdleter fra PnP' {
    $allowed = @('Connect', 'Get', 'Read', 'Disconnect')
    $other = @($calls | Where-Object { $allowed -notcontains ($_.Name -split '-')[0] })
    Assert-Equal 0 $other.Count "Cmdleter som kan endre noe: $(($other | ForEach-Object { "$($_.Name) ($($_.File):$($_.Line))" }) -join ', ')"
}

Test-Case 'Hvert PnP-kall finnes med de parameterne i PnP.PowerShell som følger med pakken' {
    $module = Join-Path $toolRoot '../PnP.PowerShell/3.2.0/PnP.PowerShell.psd1'
    if (-not (Test-Path -LiteralPath $module)) {
        Write-Host '        Hoppet over: Install/PnP.PowerShell/3.2.0 finnes ikke her.' -ForegroundColor Yellow
        return
    }
    # The calls go to a child process, which loads the module and checks them, so the module stays
    # out of this process. The splat in Connect-PnPOnline carries Interactive and ClientId.
    $folder = New-TestFolder
    $callsPath = Join-Path $folder 'calls.json'
    @($calls | ForEach-Object {
            $parameters = $_.Parameters
            if ($_.Splatted -and $_.Name -eq 'Connect-PnPOnline') { $parameters = @($parameters) + @('Interactive', 'ClientId') }
            [pscustomobject]@{ Name = $_.Name; Where = "$($_.File):$($_.Line)"; Parameters = @($parameters) }
        }) | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $callsPath -Encoding utf8NoBOM
    $checkPath = Join-Path $folder 'check.ps1'
    Set-Content -LiteralPath $checkPath -Encoding utf8NoBOM -Value @'
param($ModulePath, $CallsPath)
$ErrorActionPreference = 'Stop'
Import-Module $ModulePath -WarningAction SilentlyContinue
$module = Get-Module PnP.PowerShell
$common = [System.Management.Automation.Cmdlet]::CommonParameters + [System.Management.Automation.Cmdlet]::OptionalCommonParameters
foreach ($call in @(Get-Content -Raw $CallsPath | ConvertFrom-Json)) {
    $command = $module.ExportedCommands[$call.Name]
    if (-not $command) { "$($call.Where) $($call.Name) finnes ikke"; continue }
    $names = [System.Collections.Generic.List[string]]::new()
    foreach ($parameter in @($call.Parameters)) {
        $match = @($command.Parameters.Keys | Where-Object { $_ -like "$parameter*" })
        if ($match.Count -eq 0) { "$($call.Where) $($call.Name) -$parameter finnes ikke"; continue }
        $name = if ($match -contains $parameter) { $parameter } else { $match[0] }
        # A dynamic parameter, such as -Includes on the retrieval cmdlets, is in no parameter set.
        if ($common -notcontains $name -and -not $command.Parameters[$name].IsDynamic) { $names.Add($name) }
    }
    $sets = @($command.ParameterSets | Where-Object { $set = @($_.Parameters.Name); -not ($names | Where-Object { $set -notcontains $_ }) })
    if ($sets.Count -eq 0) { "$($call.Where) $($call.Name): -$($names -join ', -') er ikke i samme parametersett" }
}
"PnP $($module.Version)"
'@
    $pwsh = (Get-Process -Id $PID).Path
    $output = @(& $pwsh -NoProfile -NonInteractive -File $checkPath -ModulePath $module -CallsPath $callsPath 2>&1 | ForEach-Object { "$_" })
    if ($LASTEXITCODE -ne 0) { throw "Kunne ikke laste PnP.PowerShell: $($output -join ' ')" }
    $problems = @($output | Where-Object { $_ -notmatch '^PnP ' })
    Assert-True ([bool]($output | Where-Object { $_ -match '^PnP 3\.2\.0' })) "Kontrollen kjørte ikke mot 3.2.0: $($output -join ' | ')"
    Assert-Equal 0 $problems.Count "Problemer:`n        $($problems -join "`n        ")"
}

Complete-Tests
