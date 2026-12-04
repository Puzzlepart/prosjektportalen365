#Requires -Version 7.4
# Loads the private parts and exports the commands listed in Kartlegging.psd1. See
# docs/plans/kartlegging-av-kundetilpasninger.md for the design.

$ErrorActionPreference = 'Stop'

foreach ($file in @(Get-ChildItem -Path (Join-Path $PSScriptRoot 'Private') -Filter '*.ps1' | Sort-Object Name)) {
    . $file.FullName
}

Export-ModuleMember -Function 'Read-PP365Manifest', 'Export-PP365Tenant', 'ConvertTo-PP365Model', 'New-PP365Baseline', 'Compare-PP365Model', 'Invoke-PP365UpgradeRules', 'Write-PP365Report', 'Start-PP365Kartlegging'
