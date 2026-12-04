# The list stems in config-lists.json exist in both resource files, and a list address resolves to
# the same stem on a Norwegian and an English hub.

. (Join-Path $PSScriptRoot 'TestHarness.ps1')
Import-Module (Join-Path $PSScriptRoot '../Kartlegging.psd1') -Force

function Invoke-InModule {
    param([scriptblock]$Body, [object[]]$Arguments)
    & (Get-Module Kartlegging) $Body @Arguments
}

Test-Case 'Hver liste i config-lists.json har en adresse i begge ressursfilene' {
    $config = Get-Content -Raw (Join-Path $PSScriptRoot '../Data/config-lists.json') | ConvertFrom-Json
    $stems = @($config.lists.stem) + @($config.installLog.stem)
    foreach ($language in 'nb-NO', 'en-US') {
        $resx = Invoke-InModule { param($l) Read-PP365Resx -Language $l } $language
        foreach ($stem in $stems) {
            Assert-True ($resx.ContainsKey("Lists_$($stem)_Url") -and $resx["Lists_$($stem)_Url"]) "Lists_$($stem)_Url mangler i ressursfilen for $language"
        }
    }
}

Test-Case 'Adressene gir samme liste på norsk og engelsk' {
    $cases = [ordered]@{
        'Lists/Maloppsett'           = 'TemplateOptions'
        'Lists/TemplateOptions'      = 'TemplateOptions'
        'lists/MALOPPSETT/'          = 'TemplateOptions'
        'Prosjektmaler'              = 'ProjectTemplates'
        'ProjectTemplates'           = 'ProjectTemplates'
        'Lists/Porteføljevisninger'  = 'PortfolioViews'
        'Lists/Portefljevisninger'   = 'PortfolioViews'
        'Lists/Globale innstillinger' = 'Global_Settings'
        'Lists/Installasjonslogg'    = 'InstallationLog'
    }
    foreach ($url in $cases.Keys) {
        $stem = Invoke-InModule { param($u) Resolve-PP365ListStem -WebRelativeUrl $u } $url
        Assert-Equal $cases[$url] $stem "Listen for $url"
    }
    Assert-Equal $null (Invoke-InModule { param($u) Resolve-PP365ListStem -WebRelativeUrl $u } 'Lists/ContosoEgen') 'En liste kunden har laget selv'
}

Complete-Tests
