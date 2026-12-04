# Phase 3: the three-way compare with small models made by hand, and the standard per version
# built from the git tags (skipped without the tags v1.10.0 and v1.15.0).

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

#region Compare
$standard = New-Model 'standard' @{ version = '1.15.0' }
$standard.siteFields.GtGainsResponsible = New-Field 'Nytteeier'
$standard.siteFields.GtStd = New-Field 'Standard'
$standard.siteFields.GtGone = New-Field 'Mangler på huben'
$standard.contentTypes['0x0100AA'] = [ordered]@{ name = 'Prosjekt'; fieldLinks = @([ordered]@{ field = 'GtStd' }) }
$standard.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); keyColumn = 'GtDataSourceId'; updateBehavior = 'Skip'; items = @(
        (New-Row 'Alle|Kat' @{ Title = 'Alle'; GtDataSourceCategory = 'Kat'; GtDataSourceId = 'id-1'; GtSearchQuery = 'DepartmentId:{{sitecollectionid}}'; GtShow = '1' } -Position 1)
        (New-Row 'Slettet|Kat' @{ Title = 'Slettet'; GtDataSourceCategory = 'Kat'; GtDataSourceId = 'id-2' } -Position 2)
    )
}

$tenant = New-Model 'tenant' @{ version = '1.15.0'; url = 'https://contoso.sharepoint.com/sites/pp' }
$tenant.siteFields.GtGainsResponsible = New-Field 'Gevinstansvarlig'
$tenant.siteFields.GtStd = New-Field 'Standard'
$tenant.siteFields.GtOld = New-Field 'Gammel kolonne'
$tenant.siteFields.GtCustomer = New-Field 'Kundens kolonne'
$tenant.siteFields.GtRepo = New-Field 'I repoet'
$tenant.siteFields.GtDrift = New-Field 'Endret på huben'
$tenant.siteFields['a1b2c3d4e5f60718293a4b5c6d7e8f90'] = New-Field 'Fase_0' 'Note'
$tenant.contentTypes['0x0100AA'] = [ordered]@{ name = 'Prosjekt'; fieldLinks = @([ordered]@{ field = 'GtStd' }, [ordered]@{ field = 'ContentType' }) }
$tenant.contentTypes['0x0100BB'] = [ordered]@{ name = 'Gammel type'; fieldLinks = @() }
$tenant.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); columns = [ordered]@{ Title = 'Text'; GtDataSourceCategory = 'Choice'; GtSearchQuery = 'Note'; GtShow = 'Boolean'; GtDataSourceId = 'Text' }; items = @(
        (New-Row 'Alle|Kat' @{ Title = 'Alle'; GtDataSourceCategory = 'Kat'; GtDataSourceId = 'id-1'; GtSearchQuery = 'DepartmentId:{hubsiteid}'; GtShow = $true } -Id 5)
        (New-Row 'Kundens|Kat' @{ Title = 'Kundens'; GtDataSourceCategory = 'Kat' } -Id 6)
        (New-Row 'Eid|Kat' @{ Title = 'Eid'; GtDataSourceCategory = 'Kat' } -Id 7)
    )
}

$repo = New-Model 'repo'
$repo.siteFields.GtRepo = New-Field 'I repoet'
$repo.siteFields.GtDrift = New-Field 'Slik repoet har den'
$repo.ownedRows = @([ordered]@{ list = 'DataSources'; keys = @('Eid*') })

$comparison = Compare-PP365Model -Tenant $tenant -Standard $standard -Repo $repo -History $history
function Get-Outcome { param([string]$Kind, [string]$Key) "$(($comparison.entries | Where-Object { $_.kind -eq $Kind -and $_.key -eq $Key } | Select-Object -First 1).outcome)" }

Test-Case 'Kolonner: standard, eldre standard, kjent, avvik, ukjent og mangler' {
    Assert-Equal 1 $comparison.summary.siteField.standard 'GtStd telles som standard'
    Assert-Equal 'olderStandard' (Get-Outcome 'siteField' 'GtGainsResponsible') 'En standardtekst fra 1.13.1'
    Assert-Equal 'olderStandard' (Get-Outcome 'siteField' 'GtOld') 'En kolonne standarden har tatt ut'
    Assert-Equal 'known' (Get-Outcome 'siteField' 'GtRepo') 'I repoet'
    Assert-Equal 'drift' (Get-Outcome 'siteField' 'GtDrift') 'Annerledes enn i repoet'
    Assert-Equal 'unknown' (Get-Outcome 'siteField' 'GtCustomer') 'Bare i tenanten'
    Assert-Equal 'missing' (Get-Outcome 'siteField' 'GtGone') 'I standarden, ikke i tenanten'
    Assert-Equal '' (Get-Outcome 'siteField' 'a1b2c3d4e5f60718293a4b5c6d7e8f90') 'Notatkolonnen til et taksonomifelt telles ikke'
}

Test-Case 'Innholdstyper: ContentType-feltet i eksporten teller ikke, og en uttatt type er eldre standard' {
    Assert-Equal 1 $comparison.summary.contentType.standard 'Standardtypen er lik'
    Assert-Equal 'olderStandard' (Get-Outcome 'contentType' '0x0100BB') 'Typen fra en eldre versjon'
}

Test-Case 'Rader: tokens og ja/nei sammenlignes likt, egne rader og eide rader skilles, slettede mangler' {
    Assert-Equal 1 $comparison.summary.row.standard 'Raden med {{sitecollectionid}} og 1 er lik raden med {hubsiteid} og true'
    Assert-Equal 'unknown' (Get-Outcome 'row' 'Kundens|Kat') 'En egen rad'
    Assert-Equal 'known' (Get-Outcome 'row' 'Eid|Kat') 'En rad i ownedRows'
    Assert-Equal 'missing' (Get-Outcome 'row' 'Slettet|Kat') 'En standardrad som er slettet'
}
#endregion

Test-Case 'Fra første kundekjøring: lister på adressen, innholdstype, kolonner som ikke leses, flervalg, standardfiler og eldre rader' {
    $std = New-Model 'standard' @{ version = '1.10.0' }
    $std.lists.ChartConfiguration = [ordered]@{ url = 'Lists/Grafkonfigurasjon'; title = 'Grafkonfigurasjon' }
    $std.files['ProjectExtensions/Fasesider.txt'] = [ordered]@{ pages = @(); lists = @(); links = @() }
    $std.rows.TemplateOptions = [ordered]@{ identityKey = @('Title'); keyColumn = 'Title'; updateBehavior = 'Overwrite'; items = @((New-Row 'Standardmal' @{ Title = 'Standardmal'; Order = '1'; ContentTypeId = '0x0100AB' } -Position 1)) }
    $std.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); keyColumn = 'Title'; updateBehavior = 'Skip'; items = @((New-Row 'Alle|Kat' @{ Title = 'Alle'; GtDataSourceCategory = 'Kat'; GtDataSourceLevel = 'Portefølje;#Overordnet/Program' } -Position 1)) }
    $std.rows.TimelineConfiguration = [ordered]@{ identityKey = @('Title'); keyColumn = 'Title'; updateBehavior = 'Skip'; items = @((New-Row 'Fase' @{ Title = 'Fase'; GtSortOrder = '10' } -Position 1)) }

    $hub = New-Model 'tenant' @{ version = '1.10.0'; url = 'https://contoso.sharepoint.com/sites/pp' }
    $hub.listInventory['url:Lists/Grafkonfigurasjon'] = [ordered]@{ url = 'Lists/Grafkonfigurasjon'; title = 'Grafkonfigurasjon'; system = $false; itemCount = 3 }
    $hub.listInventory['url:Delte dokumenter'] = [ordered]@{ url = 'Delte dokumenter'; title = 'Dokumenter'; templateType = 101; system = $false; itemCount = 0 }
    $templateRow = New-Row 'Standardmal' @{ Title = 'Standardmal' } -Id 4
    $templateRow.contentType = [ordered]@{ id = '0x0100AB00CD'; name = 'Kundens maloppsett' }
    $hub.rows.TemplateOptions = [ordered]@{ identityKey = @('Title'); columns = [ordered]@{ Title = 'Text' }; items = @($templateRow) }
    $hub.rows.DataSources = [ordered]@{ identityKey = @('Title', 'GtDataSourceCategory'); columns = [ordered]@{ Title = 'Text'; GtDataSourceCategory = 'Choice'; GtDataSourceLevel = 'MultiChoice' }; items = @(
            (New-Row 'Alle|Kat' @{ Title = 'Alle'; GtDataSourceCategory = 'Kat'; GtDataSourceLevel = [string[]]@('Portefølje', 'Overordnet/Program') } -Id 1)
            (New-Row 'Alle risikoelementer|Risikooversikt' @{ Title = 'Alle risikoelementer'; GtDataSourceCategory = 'Risikooversikt' } -Id 2)
        )
    }
    $hub.rows.TimelineConfiguration = [ordered]@{ identityKey = @('Title'); columns = [ordered]@{ Title = 'Text'; GtSortOrder = 'Number' }; items = @((New-Row 'Fase' @{ Title = 'Fase'; GtSortOrder = 20 } -Id 1)) }
    $hub.rows.ProjectExtensions = [ordered]@{ identityKey = @('FileLeafRef'); columns = [ordered]@{ FileLeafRef = 'File' }; items = @((New-Row 'Fasesider.txt' @{ FileLeafRef = 'Fasesider.txt' } -Id 1)) }
    $rowHistory = @{ lists = @{
            DataSources           = @{ 'Alle risikoelementer|Risikooversikt' = @(@{ from = '1.0.0'; to = '1.7.3'; values = @{ Title = 'Alle risikoelementer'; GtDataSourceCategory = 'Risikooversikt' } }) }
            TimelineConfiguration = @{ 'Fase' = @(@{ from = '1.0.0'; to = '1.8.4'; values = @{ Title = 'Fase'; GtSortOrder = '20' } }) }
        }
    }

    $result = Compare-PP365Model -Tenant $hub -Standard $std -RowHistory $rowHistory
    $outcome = { param($kind, $key) "$(($result.entries | Where-Object { $_.kind -eq $kind -and $_.key -eq $key } | Select-Object -First 1).outcome)" }
    Assert-Equal 1 $result.summary.list.standard 'En liste fra en eldre versjon er standard på adressen'
    Assert-Equal '' (& $outcome 'list' 'ChartConfiguration') 'og står ikke som manglende'
    Assert-Equal '' (& $outcome 'list' 'url:Delte dokumenter') 'SharePoints eget bibliotek er ikke en tilpasning'
    Assert-Equal '' (& $outcome 'row' 'Standardmal') 'Order leses ikke, og en undertype av standardtypen er standard'
    Assert-Equal '' (& $outcome 'row' 'Alle|Kat') 'Flervalg med ;# er det samme som en liste'
    Assert-Equal '' (& $outcome 'row' 'Fasesider.txt') 'Standardtillegget er standard'
    Assert-Equal 'olderStandard' (& $outcome 'row' 'Alle risikoelementer|Risikooversikt') 'En standardrad fra 1.0–1.7'
    Assert-Equal 'olderStandard' (& $outcome 'row' 'Fase') 'En verdi fra en eldre mal'
}

#region The standard from the git tags
$repoRoot = (& git -C $PSScriptRoot rev-parse --show-toplevel 2>$null)
if (-not ($repoRoot -and (& git -C $repoRoot tag --list v1.10.0 v1.15.0).Count -eq 2)) {
    Write-Host '  Hoppet over standarden: taggene v1.10.0 og v1.15.0 finnes ikke i klonen (git fetch --tags).' -ForegroundColor Yellow
    Complete-Tests
}
$cache = New-TestFolder
$from = New-PP365Baseline -Version '1.10.0' -Language 'nb-NO' -CacheFolder $cache
$to = New-PP365Baseline -Version '1.15.0' -Language 'nb-NO' -CacheFolder $cache
$tagHistory = Invoke-InModule { param($c) Get-PP365ResxHistory -UpTo '1.15.0' -CacheFolder $c } @($cache)

Test-Case 'Standarden i 1.10.0 og 1.15.0 fra taggene' {
    Assert-Equal 'Title' $from.rows.DataSources.keyColumn 'Datakilder fant radene på tittelen i 1.10.0'
    Assert-Equal 'GtDataSourceId' $to.rows.DataSources.keyColumn 'og på GtDataSourceId i 1.15.0'
    Assert-Equal 'GtStatusScope' (@($to.rows.ProjectColumns.items) | Where-Object { $_.position -eq 43 }).key 'Rad 43 på en ny 1.15.0-hub'
    Assert-True ($from.files['ProjectTemplates/Standardmal.txt'].pages -contains 'sitepages/gevinstoversikt.aspx') 'Nye prosjekter fikk Gevinstoversikt.aspx i 1.10.0'
    Assert-True ($to.files['ProjectTemplates/Standardmal.txt'].pages -contains 'sitepages/nytteoversikt.aspx') 'og Nytteoversikt.aspx i 1.15.0'
    Assert-True (@($to.termSets | Where-Object { $_.id -eq 'ada56f97-348e-4ece-86bf-fcb39426bcf4' }).Count -eq 1) 'Interessentgrupper i termsettmalen'
    Assert-True ($from.lists.Contains('TemplateOptions') -and $to.lists.Contains('TemplateOptions')) 'Listene har ressursnøkkelen i begge versjonene'
    $description = @($tagHistory.languages.'nb-NO'.SiteFields_GtGainsResponsible_Description)
    Assert-Equal 'Ansvarlig for realisering av gevinst' $description[0].value 'Historikken har teksten fra 1.0 (resx uten Resources-prefiks)'
    Assert-Equal '1.13.1' (@($tagHistory.languages.'nb-NO'.SiteFields_GtGainsResponsible_DisplayName) | Where-Object { $_.value -eq 'Gevinstansvarlig' } | Select-Object -Last 1).to 'Gevinstansvarlig var standard til 1.13.1'
    Assert-True $from.files.Contains('ProjectExtensions/Fasesider.txt') 'Standardtillegget fra innholdsmalen i 1.10.0'
    Assert-True ($from.files['ProjectTemplates/Standardmal.txt'].texts -contains 'Gevinstarbeid') 'Menypunktet som står rett i JSON-malen i 1.10.0'
}

Test-Case 'Radene i en eldre mal (1.7.3) fra taggen' {
    $rows = Invoke-InModule { param($c) Get-PP365RowHistory -UpTo '1.10.0' -Versions '1.7.3' -CacheFolder $c } @($cache)
    Assert-Equal @('1.7.3') @($rows.versions) 'Versjonen'
    Assert-True ($rows.lists.DataSources.Contains('Alle risikoelementer|Risikooversikt')) 'Datakilden i kategorien Risikooversikt'
    Assert-Equal 'Risikooversikt' @($rows.lists.DataSources['Alle risikoelementer|Risikooversikt'])[0].values.GtDataSourceCategory 'med verdiene'
}
#endregion

Complete-Tests
