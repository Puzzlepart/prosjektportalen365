@{
    RootModule        = 'Kartlegging.psm1'
    ModuleVersion     = '0.2.0'
    GUID              = 'b7c0f1da-6695-45a7-a2ee-9f8d2c23e484'
    Author            = 'Prosjektportalen-teamet'
    CompanyName       = 'Puzzlepart'
    Copyright         = 'MIT'
    Description       = 'Kartlegger en kundes tilpasninger av Prosjektportalen 365 før en oppgradering. Leser bare, og endrer ingenting i tenanten.'
    PowerShellVersion = '7.4'
    FunctionsToExport = @('Read-PP365Manifest', 'Export-PP365Tenant', 'ConvertTo-PP365Model', 'New-PP365Baseline', 'Compare-PP365Model', 'Invoke-PP365UpgradeRules', 'Write-PP365Report', 'Start-PP365Kartlegging')
    CmdletsToExport   = @()
    VariablesToExport = @()
    AliasesToExport   = @()
}
