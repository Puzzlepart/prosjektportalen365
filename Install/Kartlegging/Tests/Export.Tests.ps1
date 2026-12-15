# Export-PP365Tenant against the fake tenant: what is written, what is translated to keys, and what
# is never read (people, the install command, project data).

. (Join-Path $PSScriptRoot 'TestHarness.ps1')
. (Join-Path $PSScriptRoot 'MockPnP.ps1')
Import-Module (Join-Path $PSScriptRoot '../Kartlegging.psd1') -Force

$hubUrl = 'https://contoso.sharepoint.com/sites/pp'
$sampleUrl = 'https://contoso.sharepoint.com/sites/prosjekt1'

function New-TestManifest {
    param([string]$Folder, [string]$Language = 'nb-NO')
    $content = [ordered]@{
        manifestVersion = 1
        customer        = 'contoso'
        tenant          = 'contoso.sharepoint.com'
        exportFolder    = 'Eksport'
        hubs            = @([ordered]@{ id = 'prod'; url = $hubUrl; role = 'production'; channel = 'main'; language = $Language; sampleSites = @($sampleUrl) })
    }
    $path = Join-Path $Folder 'pp365-kartlegging.json'
    ConvertTo-Json -InputObject $content -Depth 10 | Set-Content -LiteralPath $path -Encoding utf8NoBOM
    $path
}

# A fresh tenant with the hub and a sample site, an export of it, and the files it wrote.
function Invoke-TestExport {
    param([string]$Language = 'nb-NO', [string]$ManifestLanguage, [string]$Part = 'All', [scriptblock]$Arrange)
    Reset-MockTenant
    [void](New-MockHub -Language $Language -Url $hubUrl)
    $sample = New-MockSite -Url $sampleUrl
    [void](New-MockList -Site $sample -Title 'Prosjektegenskaper' -Url 'Lists/Prosjektegenskaper')
    if ($Arrange) { & $Arrange }
    $folder = New-TestFolder
    $manifest = New-TestManifest -Folder $folder -Language $(if ($ManifestLanguage) { $ManifestLanguage } else { $Language })
    $result = Export-PP365Tenant -Manifest $manifest -Part $Part 6>$null
    [pscustomobject]@{ Result = $result; Folder = $result.Folder; Export = (Read-TestJson $result.Folder 'export.json') }
}

function Read-TestJson {
    param([string]$Folder, [string]$Name)
    $path = Join-Path $Folder $Name
    if (-not (Test-Path -LiteralPath $path)) { return $null }
    Get-Content -Raw -LiteralPath $path | ConvertFrom-Json -Depth 32
}

function Get-TestRow {
    param($RowSet, [string]$Key)
    $RowSet.items | Where-Object { $_.key -eq $Key } | Select-Object -First 1
}

$norsk = Invoke-TestExport

Test-Case 'Eksporten av en norsk hub har alle delene' {
    Assert-Equal 0 $norsk.Result.Errors 'Ingen feil'
    Assert-Equal '1.13.1' $norsk.Result.InstalledVersion 'Versjonen fra nyeste rad i installasjonsloggen'
    Assert-Equal 'pp365-kartlegging/export@1' $norsk.Export.schema 'Skjemaet'
    Assert-Equal 'nb-NO' $norsk.Export.hub.webLanguage 'Språket på huben'
    Assert-Equal $global:MockHubSiteId $norsk.Export.hub.hubSiteId 'Hub-ID-en'
    Assert-Equal 'main' $norsk.Export.installedChannel 'Kanalen'
    foreach ($part in 'connect', 'lists', 'installLog', 'rows', 'files', 'termSets', 'structure', 'site:prosjekt1') {
        Assert-Equal 'ok' $norsk.Export.parts.$part "Delen $part"
    }
    foreach ($file in 'lists.json', 'installLog.json', 'termSets.json', 'hub.xml', 'sites/prosjekt1.xml', 'rows/TemplateOptions.json') {
        Assert-True (Test-Path -LiteralPath (Join-Path $norsk.Folder $file)) "$file finnes"
    }
    Assert-True ((Split-Path -Leaf $norsk.Folder) -match '^prod-\d{4}-\d{2}-\d{2}-\d{6}(-\d+)?$') "Mappenavnet $(Split-Path -Leaf $norsk.Folder)"
}

Test-Case 'Konfigurasjonslister som mangler, gir en advarsel' {
    Assert-True (@($norsk.Export.warnings) -contains 'Konfigurasjonslisten StatusSections finnes ikke på huben.') "Advarslene: $($norsk.Export.warnings -join ' | ')"
}

Test-Case 'Installasjonsloggen har ikke kommandolinjen eller brukeren' {
    $log = Read-TestJson $norsk.Folder 'installLog.json'
    Assert-Equal @('1.13.1', '1.11.0') @($log.version) 'Nyeste først'
    Assert-Equal @('title', 'version', 'channel', 'start', 'end', 'created') @($log[0].PSObject.Properties.Name) 'Kolonnene'
    $call = Get-MockCalls 'Get-PnPListItem' | Where-Object { $_.Arguments.ListUrl -eq 'Lists/Installasjonslogg' }
    Assert-True ($call.Arguments.Fields -notcontains 'InstallCommand' -and $call.Arguments.Fields -notcontains 'InstallUser') 'Kommandolinjen og brukeren hentes aldri'
}

Test-Case 'Listene får ressursnøkkelen, og kundens egne lister står uten' {
    $lists = Read-TestJson $norsk.Folder 'lists.json'
    Assert-Equal 'TemplateOptions' ($lists | Where-Object url -eq 'Lists/Maloppsett').stem 'Maloppsett'
    Assert-Equal 'ProjectTemplates' ($lists | Where-Object url -eq 'Prosjektmaler').stem 'Prosjektmaler'
    Assert-Equal $null ($lists | Where-Object url -eq 'Lists/ContosoEgen').stem 'Kundens egen liste'
}

Test-Case 'Oppslagene i porteføljevisningene blir nøkler' {
    $views = Read-TestJson $norsk.Folder 'rows/PortfolioViews.json'
    $all = Get-TestRow $views 'Alle prosjekter'
    Assert-Equal @([ordered]@{ list = 'ProjectColumns'; key = 'Title' }, [ordered]@{ list = 'ProjectColumns'; key = 'GtProjectPhase' }) $all.values.GtPortfolioColumns 'Oppslag med adresse i skjemaet'
    Assert-Equal @([ordered]@{ list = 'ProjectColumns'; key = 'GtProjectPhase' }) $all.values.GtPortfolioRefiners 'Oppslag med liste-ID i skjemaet'
    Assert-Equal @(
        [ordered]@{ list = 'ProjectColumns'; key = 'GtProjectPhase' }
        [ordered]@{ list = 'ProjectColumns'; key = 'Title' }
        [ordered]@{ list = 'ProjectColumns'; id = 99; unresolved = $true }
    ) $all.values.GtPortfolioColumnOrder 'Kolonnerekkefølgen, med en ID som ikke finnes'
    Assert-Equal 'DepartmentId:{hubsiteid} Path:{site}/Lists' $all.values.GtPortfolioSearchQuery 'Hub-ID-en og adressen blir tokens'
    Assert-Equal $true $all.values.GtPortfolioIsDefaultView 'Ja/nei'
    Assert-True ($null -eq $all.values.GtViewOwner) 'Personkolonnen er ikke med'
    Assert-True (@($views.excludedColumns) -contains 'GtViewOwner') 'Personkolonnen står som utelatt'
    $mine = Get-TestRow $views 'Mine prosjekter'
    Assert-Equal 'ikke json' $mine.values.GtPortfolioColumnOrder 'En kolonnerekkefølge som ikke er JSON, beholdes som tekst'
    Assert-Equal $false $mine.values.GtPortfolioIsDefaultView 'Nei er en verdi'
}

Test-Case 'Fargerader peker på kolonnens nøkkel, eller på en ID som ikke finnes' {
    $colors = Read-TestJson $norsk.Folder 'rows/ProjectColumnConfiguration.json'
    Assert-Equal ([ordered]@{ list = 'ProjectColumns'; key = 'GtStatusOpportunities' }) (Get-TestRow $colors 'Status omfang (Lav)').values.GtPortfolioColumn 'ID 43 er Status muligheter på denne huben'
    $old = Get-TestRow $colors 'Status gammel'
    Assert-Equal ([ordered]@{ list = 'ProjectColumns'; id = 77; unresolved = $true }) $old.values.GtPortfolioColumn 'En ID som ikke finnes'
    Assert-Equal 2 $old.id 'Rad-ID-en er med'
}

Test-Case 'Maloppsett: bibliotek, taksonomi, innholdstype og oppslag utenfor konfigurasjonslistene' {
    $options = Read-TestJson $norsk.Folder 'rows/TemplateOptions.json'
    $standard = Get-TestRow $options 'Standardmal'
    Assert-Equal ([ordered]@{ list = 'ProjectTemplates'; key = 'Standardmal.txt' }) $standard.values.GtProjectTemplate 'Malen på filnavnet'
    Assert-Equal @([ordered]@{ list = 'ProjectExtensions'; key = 'Navigasjon.txt' }, [ordered]@{ list = 'ProjectExtensions'; key = 'Logo.png' }) $standard.values.GtProjectExtensions 'Tilleggene på filnavnet'
    Assert-Equal @([ordered]@{ list = 'ListContent'; key = 'Fasesjekkliste' }) $standard.values.ListContentConfigLookup 'Listeinnholdet'
    Assert-Equal ([ordered]@{ label = 'Standard'; termId = '5c2a5b1e-0d3f-4e36-9e0a-6f3b9c1d2e4f' }) $standard.values.GtTemplateCategory 'Termen'
    Assert-True ($null -eq $standard.values.GtTemplateCategory_0) 'Den skjulte notatkolonnen til taksonomifeltet er ikke med'
    Assert-Equal ([ordered]@{ list = 'Projects'; id = 7; value = 'Prosjekt A' }) $standard.values.GtSiteIdLookup 'Oppslag til en prosjektliste beholder ID og visningsverdi'
    Assert-Equal '0x0100B8B4EE61A547B247B49CFC21B67D5B7D' $standard.contentType.id 'Områdeinnholdstypen, ikke listens'
    Assert-Equal 'Maloppsett' $standard.contentType.name 'Navnet på innholdstypen'
    Assert-Equal ([ordered]@{ list = 'ProjectExtensions'; id = 3; unresolved = $true }) @((Get-TestRow $options 'Contoso mal').values.GtProjectExtensions)[0] 'Et tillegg som er slettet'
}

Test-Case 'Datakildene har tittel og kategori som nøkkel' {
    $sources = Read-TestJson $norsk.Folder 'rows/DataSources.json'
    Assert-Equal @('Title', 'GtDataSourceCategory') @($sources.identityKey) 'Identitetsnøkkelen'
    $risk = Get-TestRow $sources 'Alle risikoelementer|Risikooversikt'
    Assert-True ($null -ne $risk) 'Raden finnes på nøkkelen'
    Assert-True ($null -eq $risk.values.GtDataSourceId) 'Tom GtDataSourceId er ikke med'
    Assert-Equal @('Portefølje') @($risk.values.GtDataSourceLevel) 'Flervalg er en liste'
}

Test-Case 'Prosjektmalene og tilleggene lagres som tekst, ikke bildene' {
    $template = Get-Content -Raw -LiteralPath (Join-Path $norsk.Folder 'files/ProjectTemplates/Standardmal.txt')
    Assert-True ($template.Contains('ProvisionSiteFields')) 'Prosjektmalen'
    Assert-True (Test-Path -LiteralPath (Join-Path $norsk.Folder 'files/ProjectExtensions/Navigasjon.txt')) 'Menytillegget'
    Assert-True (-not (Test-Path -LiteralPath (Join-Path $norsk.Folder 'files/ProjectExtensions/Logo.png'))) 'Bildet er ikke lagret'
    Assert-True (-not (Get-MockCalls 'Get-PnPFile' | Where-Object { $_.Arguments.Url -like '*Logo.png' })) 'Bildet er ikke hentet'
}

Test-Case 'Termsettene har navn og ID, ikke termene' {
    $sets = Read-TestJson $norsk.Folder 'termSets.json'
    Assert-Equal @('Fase', 'Interessentgrupper') @($sets.name) 'Termsettene'
    Assert-Equal @('group', 'groupId', 'name', 'id') @($sets[0].PSObject.Properties.Name) 'Kolonnene'
}

Test-Case 'PnP-malen tas med de rette handlerne og uten systembibliotekene' {
    $calls = Get-MockCalls 'Get-PnPSiteTemplate'
    Assert-Equal 2 $calls.Count 'Huben og eksempelområdet'
    $hub = $calls[0].Arguments
    Assert-Equal @('Fields', 'ContentTypes', 'Lists', 'Navigation', 'PageContents', 'CustomActions', 'WebSettings') $hub.Handlers 'Handlerne'
    Assert-True ($hub.IncludeHiddenLists -and $hub.IncludeAllPages -and $hub.Force) 'Skjulte lister og alle sider'
    $site = $global:MockPnP.Sites[$hubUrl]
    $idOf = { param($url) ($site.Lists | Where-Object Url -eq $url).Id }
    Assert-True ($hub.ListsToExtract -contains (& $idOf 'Lists/Maloppsett')) 'Maloppsett er med'
    Assert-True ($hub.ListsToExtract -notcontains (& $idOf 'PreservationHoldLibrary')) 'Oppbevaringsbiblioteket er ikke med'
    Assert-True ($hub.ListsToExtract -notcontains (& $idOf '_catalogs/masterpage')) 'Systemlister er ikke med'
    Assert-Equal $sampleUrl $calls[1].Site 'Malen for eksempelområdet tas der'
}

Test-Case 'Bare konfigurasjonslistene leses rad for rad, og aldri personene' {
    $read = @(Get-MockCalls 'Get-PnPListItem' | ForEach-Object { $_.Arguments.ListUrl } | Sort-Object -Unique)
    Assert-Equal @('Lists/Datakilder', 'Lists/Installasjonslogg', 'Lists/Listeinnhold', 'Lists/Maloppsett', 'Lists/Porteføljevisninger', 'Lists/Prosjektkolonnekonfigurasjon', 'Lists/Prosjektkolonner', 'Prosjektmaler', 'Prosjekttillegg') $read 'Listene som leses'
    foreach ($call in Get-MockCalls 'Get-PnPListItem') {
        foreach ($field in 'Author', 'Editor', 'InstallCommand', 'InstallUser', 'GtViewOwner') {
            Assert-True ($call.Arguments.Fields -notcontains $field) "$field hentes ikke fra $($call.Arguments.ListUrl)"
        }
        Assert-True ($null -ne $call.Arguments.Fields) "$($call.Arguments.ListUrl) leses med -Fields"
    }
}

Test-Case 'Ingen cmdlet som endrer noe, er kalt' {
    $changed = @($global:MockPnP.Calls | Where-Object { $global:MockMutatingCmdlets -contains $_.Name })
    Assert-Equal 0 $changed.Count "Endrende kall: $($changed.Name -join ', ')"
}

Test-Case 'Påloggingen bruker app-ID-en fra Install.ps1 og er interaktiv' {
    $connect = (Get-MockCalls 'Connect-PnPOnline')[0].Arguments
    Assert-Equal 'da6c31a6-b557-4ac3-9994-7315da06ea3a' $connect.ClientId 'App-ID-en'
    Assert-True $connect.Interactive 'Interaktiv'
}

Test-Case 'Personer i malen, filene og tekstkolonnene byttes ut, gruppene står' {
    $template = Get-Content -Raw -LiteralPath (Join-Path $norsk.Folder 'hub.xml')
    Assert-True ($template.Contains('Principal="{user}"')) 'Brukeren i rolletildelingen er {user}'
    Assert-True ($template.Contains('Principal="{associatedownergroupid}"') -and $template.Contains('Principal="Porteføljeadministratorer"')) 'Gruppene står'
    Assert-True ($template.Contains('Skriv til {email}')) 'Adressen i sideteksten er {email}'
    Assert-True ($template.Contains('logo@2x.png')) 'Et filnavn med @ er ikke en adresse'
    Assert-True ($template.Contains('&quot;authors&quot;:[]') -and $template.Contains('&quot;authorByline&quot;:[]')) 'Forfatterne til sidetittelen er tømt'
    Assert-True ($template.Contains('&quot;title&quot;:&quot;Hjem&quot;') -and $template.Contains('&quot;showPublishDate&quot;:false')) 'Resten av webdelen står'
    $navigation = Get-Content -Raw -LiteralPath (Join-Path $norsk.Folder 'files/ProjectExtensions/Navigasjon.txt')
    Assert-True ($navigation.Contains('mailto:{email}')) 'Adressen i menytillegget er {email}'
    $views = Read-TestJson $norsk.Folder 'rows/PortfolioViews.json'
    Assert-Equal 'GtProjectManagerOWSUSER:{email}' (Get-TestRow $views 'Mine prosjekter').values.GtPortfolioSearchQuery 'Adressen i en tekstkolonne er {email}'
    # Per template: the user, the two author lists (the empty persons list is not counted) and the
    # address in the text; two templates (hub and sample site), plus the menu and the column.
    Assert-Equal 10 $norsk.Export.redactions 'Antallet står i export.json'
}

Test-Case 'Eksporten har ingen hemmeligheter, personer eller prosjektdata' {
    $text = (Get-ChildItem -LiteralPath $norsk.Folder -Recurse -File | ForEach-Object { Get-Content -Raw -LiteralPath $_.FullName }) -join "`n"
    foreach ($word in $global:MockSecret, 'ola.nordmann', 'kari.nordmann', 'Kari Nordmann', 'Hemmelig prosjekt', 'Install.ps1 -Upgrade') {
        Assert-True (-not $text.Contains($word)) "Eksporten inneholder «$word»"
    }
}

Test-Case 'En engelsk hub gir de samme listene, nøklene og verdiene' {
    $engelsk = Invoke-TestExport -Language 'en-US'
    Assert-Equal 0 $engelsk.Result.Errors 'Ingen feil'
    Assert-Equal 'en-US' $engelsk.Export.hub.webLanguage 'Språket'
    $norwegianFiles = @(Get-ChildItem -LiteralPath (Join-Path $norsk.Folder 'rows') | ForEach-Object Name | Sort-Object)
    $englishFiles = @(Get-ChildItem -LiteralPath (Join-Path $engelsk.Folder 'rows') | ForEach-Object Name | Sort-Object)
    Assert-Equal $norwegianFiles $englishFiles 'De samme listene'
    foreach ($name in $norwegianFiles) {
        $a = Read-TestJson (Join-Path $norsk.Folder 'rows') $name
        $b = Read-TestJson (Join-Path $engelsk.Folder 'rows') $name
        $strip = { param($rows) @($rows.items | ForEach-Object { [ordered]@{ key = $_.key; values = $_.values } }) }
        Assert-Equal (& $strip $a) (& $strip $b) "Radene i $name"
    }
}

Test-Case '-Part Rows tar ikke malene' {
    $rows = Invoke-TestExport -Part Rows
    Assert-Equal 0 (Get-MockCalls 'Get-PnPSiteTemplate').Count 'Ingen mal'
    Assert-True (-not (Test-Path -LiteralPath (Join-Path $rows.Folder 'hub.xml'))) 'Ingen hub.xml'
    Assert-True ($null -eq $rows.Export.parts.structure) 'Ingen del for malen'
    Assert-Equal 'ok' $rows.Export.parts.rows 'Radene er lest'
}

Test-Case 'En del som feiler, stopper ikke resten' {
    $failing = Invoke-TestExport -Arrange { $global:MockPnP.FailTermStore = $true }
    Assert-Equal 1 $failing.Result.Errors 'Én feil'
    Assert-Equal 'failed' $failing.Export.parts.termSets 'Termsettene feilet'
    Assert-Equal 'termSets' $failing.Export.errors[0].part 'Feilen står i export.json'
    Assert-Equal 'ok' $failing.Export.parts.structure 'Malen er tatt etterpå'
}

Test-Case 'En liste som feiler, stopper ikke de andre listene' {
    $failing = Invoke-TestExport -Arrange { ($global:MockPnP.Sites[$hubUrl].Lists | Where-Object Url -eq 'Lists/Porteføljevisninger').FailItems = $true }
    Assert-Equal 'failed' $failing.Export.parts.rows 'Radene feilet'
    Assert-True (@($failing.Export.errors.part) -contains 'rows:PortfolioViews') 'Listen står i feilene'
    Assert-True (Test-Path -LiteralPath (Join-Path $failing.Folder 'rows/TemplateOptions.json')) 'De andre listene er skrevet'
    Assert-Equal 'ok' $failing.Export.parts.files 'Filene er lagret'
}

Test-Case 'Feil språk i manifestet gir en advarsel' {
    $wrong = Invoke-TestExport -ManifestLanguage 'en-US'
    Assert-True (@($wrong.Export.warnings) -contains 'Huben har språket nb-NO, men manifestet sier en-US.') "Advarslene: $($wrong.Export.warnings -join ' | ')"
}

Test-Case 'En hub som ikke står i manifestet, stopper før pålogging' {
    Reset-MockTenant
    $folder = New-TestFolder
    $manifest = New-TestManifest -Folder $folder
    Assert-Throws { Export-PP365Tenant -Manifest $manifest -Hub 'test' 6>$null } 'har ikke hubene test' 'Ukjent hub'
    Assert-Equal 0 (Get-MockCalls 'Connect-PnPOnline').Count 'Ingen pålogging'
}

Test-Case 'Når malen feiler i ett kall, hentes den én handler om gangen, og reglene som mangler en del, kontrolleres ikke' {
    $split = Invoke-TestExport -Arrange { $global:MockPnP.FailWholeTemplate = $true; $global:MockPnP.FailHandler = 'Navigation' }
    Assert-Equal 'partial' $split.Export.parts.structure 'Malen er delvis lest'
    Assert-Equal @('Fields', 'ContentTypes', 'Lists', 'PageContents', 'CustomActions', 'WebSettings') @($split.Export.templateHandlers.structure) 'Handlerne som ble lest'
    Assert-True (@($split.Export.errors.part) -contains 'structure:Navigation') 'Handleren som feilet, står i feilene'
    Assert-True (-not (Test-Path -LiteralPath (Join-Path $split.Folder 'hub.xml'))) 'Ingen hub.xml'
    Assert-True ((Test-Path -LiteralPath (Join-Path $split.Folder 'hub-Fields.xml')) -and -not (Test-Path -LiteralPath (Join-Path $split.Folder 'hub-Navigation.xml'))) 'En fil per handler som virket'
    Assert-True (Test-Path -LiteralPath (Join-Path $split.Folder 'sites/prosjekt1-Lists.xml')) 'Eksempelområdet på samme måte'

    $model = ConvertTo-PP365Model -ExportFolder $split.Folder
    Assert-True ($model.source.available -contains 'structure:Lists' -and $model.source.available -notcontains 'structure:Navigation') 'Modellen vet hvilke deler som finnes'
    Assert-True $model.lists.Contains('TemplateOptions') 'Listene fra hub-Lists.xml er med'
    Assert-True $model.sites.Contains('prosjekt1') 'Eksempelområdet er satt sammen av filene sine'

    $empty = & (Get-Module Kartlegging) { New-PP365EmptyModel -Kind 'standard' }
    $result = Invoke-PP365UpgradeRules -Context @{ Tenant = $model; From = $empty; To = $empty; FromVersion = '1.13.1'; ToVersion = '1.15.0' }
    $navigation = $result.checked | Where-Object { $_.id -eq 'generic/hub-navigation-reset' }
    Assert-Equal 'notChecked' $navigation.outcome 'Regelen om menyen er ikke kontrollert'
    Assert-Equal @('structure:Navigation') @($navigation.missing) 'og sier hva som mangler'
    $comparison = Compare-PP365Model -Tenant $model -Standard $empty
    $report = Get-Content -Raw -LiteralPath (Write-PP365Report -Findings $result -Comparison $comparison -Tenant $model -Folder (New-TestFolder))
    Assert-True ($report.Contains('**Eksporten er ikke komplett.**') -and $report.Contains('structure:Navigation')) 'Feilen står øverst i rapporten'
    Assert-True ($report.Contains('## Ikke kontrollert') -and $report.Contains('mangler menyen i PnP-malen')) 'og regelen under «Ikke kontrollert»'
    $quiet = $report.Substring($report.IndexOf('## Vedlegg: kontrollert uten funn'))
    Assert-True (-not $quiet.Contains('generic/hub-navigation-reset')) 'ikke under «kontrollert uten funn»'
}

Test-Case 'Når Fields og Lists feiler i PnP, leses kolonnene direkte og listene én og én, og det ødelagte oppslaget får navn' {
    $fallback = Invoke-TestExport -Arrange { $global:MockPnP.FailWholeTemplate = $true; $global:MockPnP.FailHandler = 'Fields'; $global:MockPnP.FailListUrl = 'Lists/Prosjekter' }
    Assert-Equal 7 @($fallback.Export.templateHandlers.structure).Count 'Alle sju delene av malen finnes'
    Assert-Equal 'ok' $fallback.Export.parts.structure 'Malen regnes som lest'
    $warnings = @($fallback.Export.warnings) -join "`n"
    Assert-True ($warnings.Contains('Kolonnen GtBrokenLookup («Ødelagt oppslag») er et oppslag til en liste som ikke finnes (List=«{00000000-0000-0000-0000-000000000000}»)')) "Det ødelagte oppslaget: $warnings"
    Assert-True ($warnings.Contains('Listen Lists/Prosjekter kunne ikke leses av PnP: Ugyldig feltnavn')) "Listen som feilet: $warnings"
    $fields = Get-Content -Raw -LiteralPath (Join-Path $fallback.Folder 'hub-Fields.xml')
    Assert-True ($fields.Contains('Name="GtProjectPhase"') -and -not $fields.Contains('SourceID="http://schemas.microsoft.com')) 'Hubens egne kolonner, ikke SharePoints'
    Assert-True (Test-Path -LiteralPath (Join-Path $fallback.Folder 'hub-Lists.xml')) 'Listene i én fil'
    $model = ConvertTo-PP365Model -ExportFolder $fallback.Folder
    Assert-True ($model.siteFields.Contains('GtProjectPhase') -and $model.siteFields.Contains('GtBrokenLookup')) 'Kolonnene er i modellen'
    Assert-True ($model.source.available -contains 'structure:Fields' -and $model.source.available -contains 'structure:Lists') 'og regnes som lest'
    $empty = & (Get-Module Kartlegging) { New-PP365EmptyModel -Kind 'standard' }
    $result = Invoke-PP365UpgradeRules -Context @{ Tenant = $model; From = $empty; To = $empty; FromVersion = '1.13.1'; ToVersion = '1.15.0' }
    $report = Get-Content -Raw -LiteralPath (Write-PP365Report -Findings $result -Comparison (Compare-PP365Model -Tenant $model -Standard $empty) -Tenant $model -Folder (New-TestFolder))
    Assert-True ($report.Contains('## Vedlegg: advarsler fra eksporten') -and $report.Contains('GtBrokenLookup')) 'Advarselen står i rapporten'
}

Test-Case 'En eksportmappe git ikke ignorerer, stopper før pålogging' {
    if (-not (Get-Command git -CommandType Application -ErrorAction SilentlyContinue)) { return }
    Reset-MockTenant
    $folder = New-TestFolder
    & git -C $folder init --quiet 2>&1 | Out-Null
    $manifest = New-TestManifest -Folder $folder
    Assert-Throws { Export-PP365Tenant -Manifest $manifest 6>$null } 'git ignorerer den ikke' 'Ikke ignorert'
    Assert-Equal 0 (Get-MockCalls 'Connect-PnPOnline').Count 'Ingen pålogging'
}

Complete-Tests
