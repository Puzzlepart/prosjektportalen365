# The readiness check for a hub on 1.10.0 upgrading to 1.15.0: a model shaped like a 1.10.0 hub,
# made from the standard at the tag with customisations on top, run through the whole rule catalog
# and the report. Also checks the rule catalog itself. Needs the git tags v1.10.0 and v1.15.0;
# Compare.Tests.ps1 checks the two standards themselves.

. (Join-Path $PSScriptRoot 'TestHarness.ps1')
Import-Module (Join-Path $PSScriptRoot '../Kartlegging.psd1') -Force

$toolRoot = Split-Path -Parent $PSScriptRoot
$repoRoot = (& git -C $PSScriptRoot rev-parse --show-toplevel 2>$null)

function Invoke-InModule {
    param([scriptblock]$Body, [object[]]$Arguments = @())
    & (Get-Module Kartlegging) $Body @Arguments
}

#region The catalog
Test-Case 'Regelkatalogen: unike ID-er, gyldige felt, regeltyper som finnes og kildefiler i repoet' {
    $rules = @(Invoke-InModule { Get-PP365Rules })
    Assert-True ($rules.Count -ge 30) "Fant bare $($rules.Count) regler"
    $ids = @($rules | ForEach-Object { $_.id })
    Assert-Equal $ids.Count @($ids | Select-Object -Unique).Count 'Unike ID-er'
    foreach ($rule in $rules) {
        Assert-True ($rule.id -match '^(generic|\d+\.\d+\.\d+)/[a-z0-9-]+$') "ID-en $($rule.id)"
        Assert-True ($rule.phase -in 'before', 'after', 'info') "Fasen i $($rule.id)"
        Assert-True ($rule.severity -in 'high', 'medium', 'low', 'info') "Alvorligheten i $($rule.id)"
        Assert-True ($rule.when -eq 'everyUpgrade' -or $rule.introducedIn -match '^\d+\.\d+\.\d+$') "Når $($rule.id) gjelder"
        Assert-True ($rule.title -and $rule.consequence -and $rule.fix) "Tekstene i $($rule.id)"
        Assert-True ([bool](Invoke-InModule { param($t) Get-Command "Invoke-PP365RuleType$t" -CommandType Function -ErrorAction SilentlyContinue } @($rule.type))) "Regeltypen $($rule.type) i $($rule.id)"
        if ($rule.introducedIn) { Assert-True ($rule.id.StartsWith("$($rule.introducedIn)/")) "ID-en til $($rule.id) begynner med versjonen" }
        if ($repoRoot) {
            foreach ($source in @($rule.source)) {
                if ($source) { Assert-True (Test-Path -LiteralPath (Join-Path $repoRoot $source)) "Kildefilen $source i $($rule.id) finnes" }
            }
        }
    }
}

Test-Case 'Termene for interessentgrupper i regelen er de samme som i oppgraderingsmalen for 1.14.0' {
    if (-not $repoRoot) { return }
    $rule = Invoke-InModule { Get-PP365Rules | Where-Object { $_.id -eq '1.14.0/stakeholder-group-choices' } }
    $terms = @([regex]::Matches((Get-Content -Raw -LiteralPath (Join-Path $repoRoot 'Templates/Upgrade/1.14.0/1.14.0.xml')), '<pnp:Term [^>]*Name="([^"]+)"') | ForEach-Object { $_.Groups[1].Value } | Sort-Object)
    Assert-Equal $terms @($rule.params.known | Sort-Object) 'Termene'
}
#endregion

$hasTags = $repoRoot -and (& git -C $repoRoot tag --list v1.10.0 v1.15.0).Count -eq 2
if (-not $hasTags) {
    Write-Host '  Hoppet over resten: taggene v1.10.0 og v1.15.0 finnes ikke i klonen (git fetch --tags).' -ForegroundColor Yellow
    Complete-Tests
}

$cache = New-TestFolder
$from = New-PP365Baseline -Version '1.10.0' -Language 'nb-NO' -CacheFolder $cache
$to = New-PP365Baseline -Version '1.15.0' -Language 'nb-NO' -CacheFolder $cache
$history = Invoke-InModule { param($c) Get-PP365ResxHistory -UpTo '1.15.0' -CacheFolder $c } @($cache)

# A tenant model as an export of a hub installed with 1.10.0 would give: the standard's rows with
# IDs in template order and lookups as keys, the lists with item counts, one install log row.
function ConvertTo-TenantModel {
    param($Standard)
    $tenant = (ConvertTo-Json -InputObject $Standard -Depth 64) | ConvertFrom-Json -AsHashtable -Depth 64
    $tenant.source = [ordered]@{ kind = 'tenant'; hub = 'prod'; url = 'https://contoso.sharepoint.com/sites/pp'; language = 'nb-NO'; channel = 'main'; version = '1.10.0'; readAt = '2026-12-04T10:00:00Z' }
    foreach ($stem in @($tenant.rows.Keys)) {
        $columns = [ordered]@{}
        foreach ($item in @($tenant.rows[$stem].items)) {
            $item.id = $item.position
            foreach ($column in @($item.values.Keys)) {
                $columns[$column] = 'Text'
                $value = $item.values[$column]
                if (Invoke-InModule { param($v) Test-PP365IdLookup $v } @(, $value)) {
                    $item.values[$column] = @($value | ForEach-Object {
                            $lookup = $_
                            $target = @($tenant.rows["$($lookup.list)"].items) | Where-Object { $_.position -eq $lookup.id } | Select-Object -First 1
                            if ($target) { [ordered]@{ list = $lookup.list; key = $target.key } } else { [ordered]@{ list = $lookup.list; id = $lookup.id; unresolved = $true } }
                        })
                }
            }
        }
        $tenant.rows[$stem].columns = $columns
    }
    $tenant.listInventory = [ordered]@{}
    foreach ($key in $tenant.lists.Keys) {
        $count = if ($tenant.rows.Contains($key)) { @($tenant.rows[$key].items).Count } else { 0 }
        $tenant.listInventory[$key] = [ordered]@{ url = $tenant.lists[$key].url; title = $tenant.lists[$key].title; templateType = $tenant.lists[$key].templateType; hidden = $tenant.lists[$key].hidden; system = $false; itemCount = $count }
    }
    $tenant.installLog = @([ordered]@{ title = 'Installasjon 1.10.0'; version = '1.10.0'; channel = 'main' })
    $tenant
}

$hub = ConvertTo-TenantModel $from

#region Customisations like the ones found by hand, and the 1.10-specific state
# F1: two data sources from before GtDataSourceId.
foreach ($row in @($hub.rows.DataSources.items | Select-Object -First 2)) { $row.values.Remove('GtDataSourceId') }
# F3 and F4: the customer's repo has a menu extension to the old benefit page and a template that overwrites rows.
$repo = Invoke-InModule { New-PP365EmptyModel -Kind 'repo' }
$repo.files['ProjectExtensions/Kundemeny.txt'] = [ordered]@{ source = 'Maler/Tillegg/Kundemeny.txt'; pages = @(); lists = @(); links = @('sitepages/gevinstoversikt.aspx', 'lists/gevinstanalyse og gevinstrealiseringsplan') }
$repo.rows.TemplateOptions = [ordered]@{ source = 'Maler/Portfolio/Portfolio.xml'; keyColumn = 'Title'; updateBehavior = 'Overwrite'; items = @([ordered]@{ key = 'Kundens standardmal'; values = [ordered]@{ Title = 'Kundens standardmal' } }) }
# F5: a customer content type with a column 1.15.0 no longer has.
$removedField = @($from.siteFields.Keys | Where-Object { -not $to.siteFields.Contains($_) }) | Select-Object -First 1
$repo.contentTypes['0x0100C0FFEE'] = [ordered]@{ name = 'Kundens statustype'; fieldLinks = @([ordered]@{ field = 'Title' }, [ordered]@{ field = $removedField }) }
# F6: an own quick launch and welcome page.
$hub.navigation.quickLaunch = @([ordered]@{ title = 'Kundens forside'; url = 'https://contoso.sharepoint.com/sites/pp/SitePages/Forside.aspx'; children = @() })
$hub.webSettings.WelcomePage = 'SitePages/Forside.aspx'
# 1.13.0: content in the chart lists, a duplicate role and two AvailableProgramHubs rows.
foreach ($key in @($hub.listInventory.Keys)) { if ("$($hub.listInventory[$key].url)" -match '^(Lists/Grafkonfigurasjon|CustomCharts)$') { $hub.listInventory[$key].itemCount = 7 } }
if (-not @($hub.listInventory.Values | Where-Object { $_.url -eq 'Lists/Grafkonfigurasjon' })) { $hub.listInventory['url:Lists/Grafkonfigurasjon'] = [ordered]@{ url = 'Lists/Grafkonfigurasjon'; title = 'Grafkonfigurasjon'; system = $false; itemCount = 7 } }
$hub.rows.ProjectAdminRoles.items = @($hub.rows.ProjectAdminRoles.items) + @([ordered]@{ id = 900; key = 'SP områdeadministrator'; values = [ordered]@{ Title = 'SP områdeadministrator' } })
$hub.rows.Global_Settings.items = @($hub.rows.Global_Settings.items) + @(
    [ordered]@{ id = 901; key = 'AvailableProgramHubs'; values = [ordered]@{ GtSettingsKey = 'AvailableProgramHubs'; GtSettingsValue = '/sites/program' } }
    [ordered]@{ id = 902; key = 'AvailableProgramHubs'; values = [ordered]@{ GtSettingsKey = 'AvailableProgramHubs'; GtSettingsValue = '' } }
)
# 1.14.0: a phase checklist with an own title, and the term store with a conflict.
foreach ($key in @($hub.listInventory.Keys)) { if ($hub.listInventory[$key].url -eq 'Lists/Fasesjekkliste') { $hub.listInventory[$key].title = 'Sjekkpunkter' } }
$hub.termSets = @($hub.termSets) + @([ordered]@{ group = 'Prosjektportalen'; groupId = 'c56bb677-f782-4cf6-a6d6-17685ee9f19d'; name = 'Interessentgrupper'; id = '11111111-0000-0000-0000-000000000000' })
# F7: a sample site created on 1.10.0 with the old benefit texts.
$hub.sites = [ordered]@{ prosjekt2023 = [ordered]@{ siteFields = [ordered]@{ GtGainsResponsible = [ordered]@{ type = 'User'; displayName = 'Gevinstansvarlig' } }; contentTypes = [ordered]@{}; lists = [ordered]@{ 'url:Lists/Gevinstoppflging' = [ordered]@{ url = 'Lists/Gevinstoppflging'; title = 'Gevinstoppfølging'; views = [ordered]@{}; fields = [ordered]@{} } }; pages = [ordered]@{}; navigation = [ordered]@{ quickLaunch = @(); topNavigation = @() } } }
#endregion

$comparison = Compare-PP365Model -Tenant $hub -Standard $from -Repo $repo -History $history
$result = Invoke-PP365UpgradeRules -Context @{ Tenant = $hub; Repo = $repo; From = $from; To = $to; FromVersion = '1.10.0'; ToVersion = '1.15.0'; History = $history; Comparison = $comparison }
$found = @($result.findings | ForEach-Object { $_.id })
function Get-Finding { param([string]$Id) $result.findings | Where-Object { $_.id -eq $Id } | Select-Object -First 1 }

Test-Case 'Alle reglene kunne kjøres' {
    $errors = @($result.checked | Where-Object { $_.outcome -eq 'error' })
    Assert-Equal 0 $errors.Count "Regler som feilet: $(($errors | ForEach-Object { "$($_.id): $($_.message)" }) -join ' | ')"
}

Test-Case 'Funnene fra håndkartleggingen (F1–F7) på en 1.10.0-hub' {
    foreach ($id in 'generic/rows-missing-upgrade-key', 'generic/fixed-lookup-mismatch', 'generic/custom-links-to-missing-targets', 'generic/custom-template-overwrites-rows', 'generic/custom-types-use-removed-fields', 'generic/hub-navigation-reset', 'generic/standard-value-renamed') {
        Assert-True ($id -in $found) "$id mangler. Funn: $($found -join ', ')"
    }
    Assert-True ("$((Get-Finding 'generic/fixed-lookup-mismatch').items)" -match 'GtStatusScope') 'F2: Status omfang peker på en annen kolonne enn GtStatusScope'
    Assert-True ("$((Get-Finding 'generic/standard-value-renamed').items)" -match 'prosjekt2023') 'F7: eksempelområdet har de gamle tekstene'
    Assert-True ("$((Get-Finding 'generic/custom-links-to-missing-targets').items)" -match 'gevinstoversikt\.aspx') 'F3: lenken til gevinstsiden'
}

Test-Case 'Stegene som bare en hub på 1.10–1.13 får' {
    foreach ($id in '1.11.1/install-command-note', '1.13.0/portfolio-insights-lists-deleted', '1.13.0/portfolio-insights-page-left', '1.13.0/site-admin-role', '1.13.0/available-program-hubs-duplicate', '1.13.0/available-program-hubs-relative', '1.14.0/term-set-stakeholder-groups', '1.14.0/v6-list-titles', '1.14.0/benefit-data-sources', '1.14.0/hub-navigation-benefits', 'generic/usage-statistics-level') {
        Assert-True ($id -in $found) "$id mangler. Funn: $($found -join ', ')"
    }
    Assert-Equal 'high' (Get-Finding '1.13.0/portfolio-insights-lists-deleted').severity 'Slettingen er alvorlig'
    Assert-True ("$((Get-Finding '1.13.0/portfolio-insights-page-left').items)" -match 'Porteføljeinnsikt\.aspx') 'Siden med ø'
}

Test-Case 'En hub som står på 1.15.0, får ikke stegene fra 1.11–1.15' {
    $same = Invoke-PP365UpgradeRules -Context @{ Tenant = $hub; Repo = $repo; From = $to; To = $to; FromVersion = '1.15.0'; ToVersion = '1.15.0'; History = $history }
    $versioned = @($same.findings | Where-Object { $_.id -notlike 'generic/*' })
    Assert-Equal 0 $versioned.Count "Versjonsregler: $(($versioned | ForEach-Object { $_.id }) -join ', ')"
}

Test-Case 'Rapporten for 1.10.0 → 1.15.0' {
    $folder = New-TestFolder
    $path = Write-PP365Report -Findings $result -Comparison $comparison -Tenant $hub -Folder $folder
    $text = Get-Content -Raw -LiteralPath $path
    Assert-True ($text.Contains('| Fra versjon | 1.10.0, kanal main |') -and $text.Contains('| Til versjon | 1.15.0 |')) 'Versjonene i hodet'
    Assert-True ($text.Contains('Grafkonfigurasjonen og de egne diagrammene slettes for godt')) 'Slettingen står i rapporten'
    Assert-True ($text.IndexOf('Grafkonfigurasjonen og de egne') -lt $text.IndexOf('## Må gjøres etter oppgraderingen')) 'under før oppgraderingen'
}

Complete-Tests
