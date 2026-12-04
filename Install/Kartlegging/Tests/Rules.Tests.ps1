# Phase 4 with small models made by hand: when a rule applies, the generic rule types, and the
# report.

. (Join-Path $PSScriptRoot 'TestHarness.ps1')
Import-Module (Join-Path $PSScriptRoot '../Kartlegging.psd1') -Force

function Invoke-InModule {
    param([scriptblock]$Body, [object[]]$Arguments = @())
    & (Get-Module Kartlegging) $Body @Arguments
}

function New-Model {
    param([string]$Kind, [hashtable]$Source = @{})
    $model = Invoke-InModule { param($k) New-PP365EmptyModel -Kind $k } @($Kind)
    foreach ($key in $Source.Keys) { $model.source[$key] = $Source[$key] }
    $model.listInventory = [ordered]@{}
    $model
}

function New-Field { param([string]$DisplayName, [string]$Type = 'Text', [string]$Description) [ordered]@{ type = $Type; displayName = $DisplayName; description = $Description } }
function New-Row { param([string]$Key, [hashtable]$Values, [int]$Id = 0, [int]$Position = 0) [ordered]@{ id = $Id; position = $Position; key = $Key; values = [ordered]@{} + $Values } }

# A history where «Gevinstansvarlig» was the standard text from 1.2.3 to 1.13.1.
$history = [ordered]@{ upTo = '1.15.0'; languages = [ordered]@{ 'nb-NO' = [ordered]@{
            SiteFields_GtGainsResponsible_DisplayName = @([ordered]@{ value = 'Gevinstansvarlig'; from = '1.2.3'; to = '1.13.1' }, [ordered]@{ value = 'Nytteeier'; from = '1.14.0'; to = '1.15.0' })
            SiteFields_GtOld_DisplayName              = @([ordered]@{ value = 'Gammel kolonne'; from = '1.0.0'; to = '1.12.1' })
            ContentTypes_Old_Name                     = @([ordered]@{ value = 'Gammel type'; from = '1.0.0'; to = '1.12.1' })
        }
    }
}

#region Rules
Test-Case 'En regel gjelder når oppgraderingen krysser versjonen, som portene i oppgraderingsskriptene' {
    $applies = { param($rule, $from, $to) Invoke-InModule { param($r, $f, $t) Test-PP365RuleApplies -Rule $r -From $f -To $t } @($rule, [version]$from, [version]$to) }
    Assert-True (& $applies @{ introducedIn = '1.13.0' } '1.10.0' '1.15.0') '1.10 til 1.15 krysser 1.13'
    Assert-True (-not (& $applies @{ introducedIn = '1.13.0' } '1.13.0' '1.15.0')) 'En hub på 1.13.0 har steget'
    Assert-True (-not (& $applies @{ introducedIn = '1.16.0' } '1.10.0' '1.15.0')) 'Et steg i en senere versjon'
    Assert-True (& $applies @{ when = 'everyUpgrade' } '1.15.0' '1.15.0') 'Hver oppgradering'
    Assert-True (-not (& $applies @{ introducedIn = '1.12.0'; fixedIn = '1.14.0' } '1.10.0' '1.15.0')) 'Rettet før tilversjonen'
}

$from = New-Model 'standard' @{ version = '1.10.0' }
$to = New-Model 'standard' @{ version = '1.15.0' }
$to.siteFields.GtNew = New-Field 'Ny'
$from.siteFields.GtBA = New-Field 'Bygg'
$to.webSettings.WelcomePage = 'SitePages/Home.aspx'
$from.files['ProjectTemplates/Standardmal.txt'] = [ordered]@{ pages = @('sitepages/gevinstoversikt.aspx'); lists = @('lists/gevinstoppflging'); links = @() }
$to.files['ProjectTemplates/Standardmal.txt'] = [ordered]@{ pages = @('sitepages/nytteoversikt.aspx'); lists = @('lists/nytteoppflging'); links = @() }
$from.rows.ProjectColumns = [ordered]@{ identityKey = @('GtInternalName'); keyColumn = 'GtInternalName'; updateBehavior = 'Skip'; items = @((New-Row 'Title' @{ GtInternalName = 'Title' } -Position 1), (New-Row 'GtGammel' @{ GtInternalName = 'GtGammel' } -Position 2)) }
$to.rows.ProjectColumns = [ordered]@{ identityKey = @('GtInternalName'); keyColumn = 'GtInternalName'; updateBehavior = 'Skip'; items = @((New-Row 'Title' @{ GtInternalName = 'Title' } -Position 1), (New-Row 'GtGammel' @{ GtInternalName = 'GtGammel' } -Position 2), (New-Row 'GtStatusScope' @{ GtInternalName = 'GtStatusScope' } -Position 3)) }
$to.rows.ProjectColumnConfiguration = [ordered]@{ identityKey = @('Title'); keyColumn = 'Title'; updateBehavior = 'Skip'; items = @((New-Row 'Status omfang (Lav)' @{ Title = 'Status omfang (Lav)'; GtPortfolioColumn = @([ordered]@{ list = 'ProjectColumns'; id = 3 }) } -Position 1)) }
$to.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); keyColumn = 'GtDataSourceId'; updateBehavior = 'Skip'; items = @((New-Row 'Alle risikoelementer|Risiko' @{ Title = 'Alle risikoelementer'; GtDataSourceCategory = 'Risiko'; GtDataSourceId = 'd0b1' } -Position 1)) }
$to.rows.Permission_Configuration = [ordered]@{ identityKey = @('GtSPGroupName'); keyColumn = 'GtSPGroupName'; updateBehavior = 'Overwrite'; items = @((New-Row 'Porteføljeadministratorer' @{ GtSPGroupName = 'Porteføljeadministratorer'; GtPermissionLevel = 'Full kontroll' } -Position 1)) }
$from.rows.Permission_Configuration = $to.rows.Permission_Configuration
$to.termSets = @([ordered]@{ group = 'Prosjektportalen'; groupId = 'g1'; name = 'Interessentgrupper'; id = 'ada56f97' })

$hub = New-Model 'tenant' @{ version = '1.10.0'; language = 'nb-NO' }
$hub.rows.ProjectColumns = [ordered]@{ identityKey = @('GtInternalName'); items = @((New-Row 'Title' @{ GtInternalName = 'Title' } -Id 1), (New-Row 'GtKunde' @{ GtInternalName = 'GtKunde' } -Id 3)) }
$hub.rows.ProjectColumnConfiguration = [ordered]@{ identityKey = @('Title'); items = @() }
$hub.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); items = @((New-Row 'Alle risikoelementer|Risiko' @{ Title = 'Alle risikoelementer'; GtDataSourceCategory = 'Risiko' } -Id 12)) }
$hub.rows.Permission_Configuration = [ordered]@{ identityKey = @('GtSPGroupName'); columns = [ordered]@{ GtSPGroupName = 'Text'; GtPermissionLevel = 'Choice' }; items = @((New-Row 'Porteføljeadministratorer' @{ GtSPGroupName = 'Porteføljeadministratorer'; GtPermissionLevel = 'Lese' } -Id 1)) }
$hub.navigation.quickLaunch = @([ordered]@{ title = 'Kundens lenke'; url = 'https://contoso.no'; children = @() })
$hub.webSettings.WelcomePage = 'SitePages/Forside.aspx'
$hub.contentTypes['0x0100CC'] = [ordered]@{ name = 'Kundens type'; fieldLinks = @([ordered]@{ field = 'GtBA' }) }
$hub.files['ProjectExtensions/Meny.txt'] = [ordered]@{ pages = @(); lists = @(); links = @('sitepages/gevinstoversikt.aspx', 'lists/egen') }
$hub.termSets = @([ordered]@{ group = 'Kundens gruppe'; groupId = 'g9'; name = 'Interessentgrupper'; id = 'ada56f97' })
$hub.sites.prosjekt1 = Invoke-InModule { New-PP365EmptyModel -Kind 'site' }
$hub.sites.prosjekt1.siteFields.GtGainsResponsible = New-Field 'Gevinstansvarlig'

$customerRepo = New-Model 'repo'
$customerRepo.rows.TemplateOptions = [ordered]@{ source = 'Maler/Portfolio/Portfolio.xml'; updateBehavior = 'Overwrite'; items = @((New-Row 'Kundens mal' @{ Title = 'Kundens mal' })) }

$result = Invoke-PP365UpgradeRules -Context @{ Tenant = $hub; Repo = $customerRepo; From = $from; To = $to; FromVersion = '1.10.0'; ToVersion = '1.15.0'; History = $history }
function Get-Finding { param([string]$Id) $result.findings | Where-Object { $_.id -eq $Id } | Select-Object -First 1 }
$comparison = Compare-PP365Model -Tenant $hub -Standard $from -Repo $customerRepo -History $history


Test-Case 'F1: rader uten nøkkelverdien malen finner dem på' {
    $finding = Get-Finding 'generic/rows-missing-upgrade-key'
    Assert-True ($null -ne $finding) 'Funnet finnes'
    Assert-True ("$($finding.items)" -match 'Alle risikoelementer / Risiko.*ikke GtDataSourceId') "Raden: $($finding.items)"
    Assert-Equal 'before' $finding.phase 'Før oppgraderingen'
}

Test-Case 'F2: en ny rad peker på en annen kolonne enn på en ny hub' {
    $finding = Get-Finding 'generic/fixed-lookup-mismatch'
    Assert-True ("$($finding.items)" -match 'ID 3 er «GtKunde» her. Malen mener «GtStatusScope», som kommer med oppgraderingen') "Raden: $($finding.items)"
}

Test-Case 'F3: lenker til sider og lister nye prosjekter ikke får' {
    $finding = Get-Finding 'generic/custom-links-to-missing-targets'
    Assert-Equal @('sitepages/gevinstoversikt.aspx i huben (ProjectExtensions/Meny.txt)') $finding.items 'Bare lenken til siden standarden tok ut'
}

Test-Case 'F4, F5 og F6: kundens maler, uttatte kolonner, menyen og velkomstsiden' {
    Assert-True ("$((Get-Finding 'generic/custom-template-overwrites-rows').items)" -match 'TemplateOptions, 1 rader') 'F4'
    Assert-Equal @('Kundens type (0x0100CC): GtBA') (Get-Finding 'generic/custom-types-use-removed-fields').items 'F5'
    $navigation = @((Get-Finding 'generic/hub-navigation-reset').items)
    Assert-Equal 2 $navigation.Count 'F6: menyen og velkomstsiden'
}

Test-Case 'F7, termsett og overskrevne standardrader' {
    Assert-True ("$((Get-Finding 'generic/standard-value-renamed').items)" -match '«Gevinstansvarlig» blir «Nytteeier» \(prosjekt1: kolonnen GtGainsResponsible\)') 'F7 på eksempelområdet'
    Assert-True ("$((Get-Finding 'generic/term-set-id-conflict').items)" -match 'Kundens gruppe') 'Termsettet i en annen gruppe'
    Assert-True ("$((Get-Finding 'generic/standard-rows-overwritten').items)" -match 'GtPermissionLevel «Lese»') 'Tillatelsesraden skrives over'
}

Test-Case 'Rapporten har funnene i riktig del og reglene uten funn i vedlegget' {
    $folder = New-TestFolder
    $path = Write-PP365Report -Findings $result -Comparison $comparison -Tenant $hub -Folder $folder
    $text = Get-Content -Raw -LiteralPath $path
    $before = $text.IndexOf('## Må gjøres før oppgraderingen')
    $after = $text.IndexOf('## Må gjøres etter oppgraderingen')
    Assert-True ($text.IndexOf('Rader uten nøkkelverdien') -gt $before -and $text.IndexOf('Rader uten nøkkelverdien') -lt $after) 'F1 står under før'
    Assert-True ($text.IndexOf('Nye rader med oppslag på faste ID-er') -gt $after) 'F2 står under etter'
    Assert-True ($text.Contains('## Ukjente tilpasninger') -and $text.Contains('ProjectColumns: GtKunde')) 'De ukjente tilpasningene'
    Assert-True ($text.Contains('## Vedlegg: kontrollert uten funn') -and $text.Contains('generic/rows-return-by-key')) 'Regelen uten funn står i vedlegget'
    Assert-True (Test-Path -LiteralPath (Join-Path $folder 'funn.json')) 'funn.json'
}

Test-Case 'Fra første kundekjøring: F2 følger rekkefølgen raden ble skrevet for, og en ID som ikke finnes, står tydelig' {
    # The earlier standard has the data source with IDs in its own order; a new hub in the new version
    # has a row inserted before them.
    $earlier = New-Model 'standard' @{ version = '1.10.0' }
    $later = New-Model 'standard' @{ version = '1.15.0' }
    $earlier.rows.ProjectContentColumns = [ordered]@{ identityKey = @('GtInternalName', 'GtDataSourceCategory'); keyColumn = 'GtInternalName'; updateBehavior = 'Skip'; items = @((New-Row 'Title|' @{ GtInternalName = 'Title' } -Position 1), (New-Row 'GtRiskActionOWSMTXT|Risiko' @{ GtInternalName = 'GtRiskActionOWSMTXT' } -Position 2)) }
    $later.rows.ProjectContentColumns = [ordered]@{ identityKey = @('GtInternalName', 'GtDataSourceCategory'); keyColumn = 'GtInternalName'; updateBehavior = 'Skip'; items = @((New-Row 'Title|' @{ GtInternalName = 'Title' } -Position 1), (New-Row 'GtRiskAction|Risiko' @{ GtInternalName = 'GtRiskAction' } -Position 2), (New-Row 'GtRiskActionOWSMTXT|Risiko' @{ GtInternalName = 'GtRiskActionOWSMTXT' } -Position 3)) }
    $source = @{ Title = 'Alle risikoelementer'; GtDataSourceCategory = 'Risiko'; GtDataSourceId = 'r1'; GtProjectContentColumns = @([ordered]@{ list = 'ProjectContentColumns'; id = 2 }) }
    $earlier.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); keyColumn = 'Title'; updateBehavior = 'Skip'; items = @((New-Row 'Alle risikoelementer|Risiko' $source -Position 1)) }
    $later.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); keyColumn = 'GtDataSourceId'; updateBehavior = 'Skip'; items = @(
            (New-Row 'Alle risikoelementer|Risiko' $source -Position 1)
            (New-Row 'Ny kilde|Risiko' @{ Title = 'Ny kilde'; GtDataSourceCategory = 'Risiko'; GtDataSourceId = 'r2'; GtProjectContentColumns = @([ordered]@{ list = 'ProjectContentColumns'; id = 9 }) } -Position 2)
        )
    }
    $site = New-Model 'tenant' @{ version = '1.10.0'; language = 'nb-NO' }
    $site.rows.ProjectContentColumns = [ordered]@{ identityKey = @('GtInternalName', 'GtDataSourceCategory'); items = @((New-Row 'Title|' @{ GtInternalName = 'Title' } -Id 1), (New-Row 'GtRiskActionOWSMTXT|Risiko' @{ GtInternalName = 'GtRiskActionOWSMTXT' } -Id 2)) }
    # The data source is there without its ID, so the upgrade adds it again (F1), with the IDs from 1.10.0.
    $site.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); items = @((New-Row 'Alle risikoelementer|Risiko' @{ Title = 'Alle risikoelementer'; GtDataSourceCategory = 'Risiko' } -Id 1)) }
    $site.installLog = @([ordered]@{ title = 'PP365 1.10.0.abc'; version = '1.10.0' }, [ordered]@{ title = ''; version = '1.9.1' }, [ordered]@{ title = ''; version = '1.8.4' })
    $site.source.kind = 'tenant'
    $site.sites.prosjekt = Invoke-InModule { New-PP365EmptyModel -Kind 'site' }
    $site.sites.prosjekt.navigation.quickLaunch = @([ordered]@{ title = 'Gevinstarbeid'; url = 'SitePages/Gevinstoversikt.aspx'; children = @() })
    $earlier.files['ProjectTemplates/Standardmal.txt'] = [ordered]@{ pages = @(); lists = @(); links = @(); texts = @('Gevinstarbeid', 'Hjem') }
    $later.files['ProjectTemplates/Standardmal.txt'] = [ordered]@{ pages = @(); lists = @(); links = @(); texts = @('Nyttearbeid', 'Hjem') }

    $run = Invoke-PP365UpgradeRules -Context @{ Tenant = $site; From = $earlier; To = $later; FromVersion = '1.10.0'; ToVersion = '1.15.0'; History = $history }
    $lookups = @(($run.findings | Where-Object { $_.id -eq 'generic/fixed-lookup-mismatch' }).items)
    Assert-True (-not ($lookups -match 'Alle risikoelementer')) "En rad skrevet for rekkefølgen i 1.10.0 er riktig på huben: $($lookups -join ' | ')"
    Assert-True ([bool]($lookups -match 'Ny kilde.*ID 9 peker på en rad som ikke finnes på huben')) "En ID som ikke finnes: $($lookups -join ' | ')"
    $renamed = @(($run.findings | Where-Object { $_.id -eq 'generic/standard-value-renamed' }).items)
    Assert-True ([bool]($renamed -match '«Gevinstarbeid» er ikke en standardtekst i 1.15.0 lenger \(prosjekt: menypunktet Gevinstarbeid\)')) "Teksten fra JSON-malen: $($renamed -join ' | ')"
    $log = @(($run.findings | Where-Object { $_.id -eq 'generic/install-log' }).items)
    Assert-True ([bool]($log -match 'Bare 1 av 3 rader har tittelen Install.ps1 skriver')) "Installasjonsloggen: $($log -join ' | ')"

    $report = Get-Content -Raw -LiteralPath (Write-PP365Report -Findings $run -Comparison (Compare-PP365Model -Tenant $site -Standard $earlier) -Tenant $site -Folder (New-TestFolder))
    Assert-True (-not ($report -match ';\s*[A-Za-z_]+\.\s*$' -or $report.Contains('; ProjectColumnConfiguration.'))) 'Ingen avkuttet rest etter oppsummeringen'
    $notice = $report.Substring($report.IndexOf('### Kjør UpgradeAllSitesToLatest.ps1'))
    $notice = $notice.Substring(0, $notice.IndexOf('**Tiltak:**'))
    Assert-True ($notice.Contains('UpgradeAllSitesToLatest.ps1 tar stegene') -and -not ($notice -match '(?m)^- ')) 'En melding står som tekst, ikke som eneste punkt'
}
#endregion

Complete-Tests
