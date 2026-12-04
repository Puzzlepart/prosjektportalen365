# Start-PP365Kartlegging: the whole chain for one hub, from the export to the report.

# The version the repo or the release package is at: package.json in a clone, the version stamp in
# Install.ps1 in a package.
function Get-PP365ProductVersion {
    param([string]$Repo)
    foreach ($candidate in @($(if ($Repo) { Join-Path $Repo 'package.json' }), (Join-Path $script:ToolRoot '../../package.json'))) {
        if ($candidate -and (Test-Path -LiteralPath $candidate)) {
            $version = ConvertTo-PP365Version (Get-Content -Raw -LiteralPath $candidate | ConvertFrom-Json).version
            if ($version) { return $version }
        }
    }
    $install = Join-Path $script:ToolRoot '../Install.ps1'
    if (Test-Path -LiteralPath $install) {
        $match = [regex]::Match((Get-Content -Raw -LiteralPath $install), 'InstallVersion\s*=\s*"(\d+\.\d+\.\d+)')
        if ($match.Success) { return $match.Groups[1].Value }
    }
    $null
}

<#
.SYNOPSIS
    Kartlegger én hub før en oppgradering og skriver rapporten.

.DESCRIPTION
    Leser huben (eller bruker eksporter som finnes), lager modellene av tenanten og kundens repo,
    standarden i fra- og tilversjonen fra git-taggene, sammenligner, kjører regelkatalogen og
    skriver rapport.md, funn.json, comparison.json og model.json i eksportmappen. Endrer ingenting i
    tenanten.

.PARAMETER Manifest
    Manifestet i kundens repo.

.PARAMETER Hub
    Huben, med id fra manifestet.

.PARAMETER ExportFolder
    Eksporter fra Export-PP365Tenant som skal brukes, for eksempel én med -Part Rows og én med
    -Part Structure. Uten parameteren leses huben først.

.PARAMETER FromVersion
    Versjonen huben står på. Standard er versjonen i installasjonsloggen.

.PARAMETER ToVersion
    Versjonen det oppgraderes til. Standard er versjonen i repoet eller utgivelsespakken.

.PARAMETER Repo
    En klone av prosjektportalen365 med taggene. Standard er repoet verktøyet ligger i.

.PARAMETER ConnectParameters
    Sendes til Export-PP365Tenant når huben leses.
#>
function Start-PP365Kartlegging {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Manifest,
        [Parameter(Mandatory)][string]$Hub,
        [string[]]$ExportFolder,
        [string]$FromVersion,
        [string]$ToVersion,
        [string]$Repo,
        [string]$CacheFolder = (Get-PP365DefaultCacheFolder),
        [hashtable]$ConnectParameters
    )
    $definition = Read-PP365Manifest -Path $Manifest
    $hubId = $Hub.ToLowerInvariant()
    $hubDefinition = $definition.Hubs | Where-Object Id -eq $hubId | Select-Object -First 1
    if (-not $hubDefinition) { throw "Manifestet har ikke huben $Hub." }
    [void](Assert-PP365ExportFolder -Path $definition.ExportFolder)

    if (-not $ExportFolder) {
        $exported = Export-PP365Tenant -Manifest $Manifest -Hub $hubId -Part All -ConnectParameters $ConnectParameters
        $ExportFolder = @($exported.Folder)
    }
    foreach ($folder in $ExportFolder) { [void](Assert-PP365ExportFolder -Path $folder) }

    Write-Host "Modellene ... " -NoNewline
    $tenant = ConvertTo-PP365Model -ExportFolder $ExportFolder
    $repoModel = ConvertFrom-PP365CustomerRepo -Manifest $definition -HubId $hubId
    Write-Host 'ok' -ForegroundColor Green

    $from = if ($FromVersion) { ConvertTo-PP365Version $FromVersion } else { $tenant.source.version }
    if (-not $from) { throw 'Fant ikke versjonen huben står på i installasjonsloggen. Gi den med -FromVersion.' }
    $to = if ($ToVersion) { ConvertTo-PP365Version $ToVersion } else { Get-PP365ProductVersion -Repo $Repo }
    if (-not $to) { throw 'Fant ikke versjonen det oppgraderes til. Gi den med -ToVersion.' }
    $language = if ($tenant.source.language -in $script:SupportedLanguages) { $tenant.source.language } else { $hubDefinition.Language }

    Write-Host "Standarden i $from og $to ($language) ... " -NoNewline
    $fromStandard = New-PP365Baseline -Version $from -Language $language -Repo $Repo -CacheFolder $CacheFolder
    $toStandard = New-PP365Baseline -Version $to -Language $language -Repo $Repo -CacheFolder $CacheFolder
    $history = Get-PP365ResxHistory -Repo $Repo -UpTo $to -CacheFolder $CacheFolder
    Write-Host 'ok' -ForegroundColor Green
    Write-Host "Radene i eldre maler, til $from (første gang et minutt) ... " -NoNewline
    $rowHistory = Get-PP365RowHistory -Repo $Repo -UpTo $from -Language $language -CacheFolder $CacheFolder
    Write-Host 'ok' -ForegroundColor Green

    Write-Host 'Sammenligning og regler ... ' -NoNewline
    $comparison = Compare-PP365Model -Tenant $tenant -Standard $fromStandard -Repo $repoModel -History $history -RowHistory $rowHistory
    $findings = Invoke-PP365UpgradeRules -Context @{
        Tenant = $tenant; Repo = $repoModel; From = $fromStandard; To = $toStandard
        FromVersion = $from; ToVersion = $to; History = $history; Comparison = $comparison
    }
    Write-Host "ok ($(@($findings.findings).Count) funn)" -ForegroundColor Green

    $out = $ExportFolder[0]
    Write-PP365Json -InputObject $tenant -Path (Join-Path $out 'model.json')
    Write-PP365Json -InputObject $comparison -Path (Join-Path $out 'comparison.json')
    $report = Write-PP365Report -Findings $findings -Comparison $comparison -Tenant $tenant -Folder $out
    Write-Host "Rapport: $report" -ForegroundColor Green
    [pscustomobject]@{
        Hub         = $hubId
        FromVersion = $from
        ToVersion   = $to
        Findings    = @($findings.findings).Count
        Report      = $report
        Folder      = $out
    }
}
