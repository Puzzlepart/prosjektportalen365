<#
.SYNOPSIS
    Kjører alle testene for kartleggingen, uten SharePoint.

.DESCRIPTION
    Hver testfil (*.Tests.ps1) kjøres i sin egen pwsh-prosess, så de falske PnP-cmdletene ikke
    lekker mellom filene. Avslutter med 1 hvis en test feilet.

.PARAMETER Filter
    Bare testfilene med navn som inneholder teksten, for eksempel Manifest.

.EXAMPLE
    pwsh -NoProfile -File Install/Kartlegging/Tests/Run-Tests.ps1
#>
[CmdletBinding()]
param([string]$Filter)

$ErrorActionPreference = 'Stop'
$pwsh = (Get-Process -Id $PID).Path
$files = @(Get-ChildItem -Path $PSScriptRoot -Filter '*.Tests.ps1' | Where-Object { -not $Filter -or $_.Name -like "*$Filter*" } | Sort-Object Name)
if ($files.Count -eq 0) { throw "Fant ingen testfiler$(if ($Filter) { " med «$Filter»" })." }

$failed = [System.Collections.Generic.List[string]]::new()
foreach ($file in $files) {
    Write-Host ''
    Write-Host $file.Name -ForegroundColor Cyan
    & $pwsh -NoProfile -NonInteractive -File $file.FullName
    if ($LASTEXITCODE -ne 0) { $failed.Add($file.Name) }
}

Write-Host ''
if ($failed.Count -gt 0) {
    Write-Host "$($failed.Count) av $($files.Count) testfiler feilet: $($failed -join ', ')" -ForegroundColor Red
    exit 1
}
Write-Host "Alle $($files.Count) testfilene er grønne." -ForegroundColor Green
exit 0
