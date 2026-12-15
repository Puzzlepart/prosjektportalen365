# The normalised model (pp365-kartlegging/model@1) for a tenant export and for a customer's repo,
# and what a JSON project template or extension creates and links to.

function New-PP365EmptyModel {
    param([string]$Kind, [System.Collections.IDictionary]$Source = [ordered]@{})
    $merged = [ordered]@{ kind = $Kind }
    foreach ($key in $Source.Keys) { $merged[$key] = $Source[$key] }
    $merged.tool = Get-PP365ToolVersion
    [ordered]@{
        schema        = 'pp365-kartlegging/model@1'
        source        = $merged
        siteFields    = [ordered]@{}
        contentTypes  = [ordered]@{}
        lists         = [ordered]@{}
        rows          = [ordered]@{}
        pages         = [ordered]@{}
        navigation    = [ordered]@{ quickLaunch = @(); topNavigation = @() }
        customActions = @()
        webSettings   = [ordered]@{}
        files         = [ordered]@{}
        termSets      = @()
        installLog    = @()
        sites         = [ordered]@{}
    }
}

# Copies the structure parts of a normalised template into a model; later templates win.
function Merge-PP365Structure {
    param([System.Collections.IDictionary]$Model, [System.Collections.IDictionary]$Structure, [string]$SourceLabel)
    foreach ($part in 'siteFields', 'contentTypes', 'lists', 'pages', 'webSettings') {
        foreach ($key in $Structure[$part].Keys) { $Model[$part][$key] = $Structure[$part][$key] }
    }
    foreach ($key in $Structure.rows.Keys) {
        $rowSet = $Structure.rows[$key]
        if ($SourceLabel) { $rowSet.source = $SourceLabel }
        if ($Model.rows.Contains($key) -and $Model.rows[$key].items) {
            $rowSet.items = @($Model.rows[$key].items) + @($rowSet.items)
        }
        $Model.rows[$key] = $rowSet
    }
    if ($Structure.navigation.quickLaunch.Count -gt 0) { $Model.navigation.quickLaunch = $Structure.navigation.quickLaunch }
    if ($Structure.navigation.topNavigation.Count -gt 0) { $Model.navigation.topNavigation = $Structure.navigation.topNavigation }
    if ($Structure.customActions.Count -gt 0) { $Model.customActions = @($Model.customActions) + @($Structure.customActions) }
    if ($Structure.termSets.Count -gt 0) { $Model.termSets = @($Model.termSets) + @($Structure.termSets) }
}

#region Links
# A link as a comparable key: no scheme, host, site token or leading slash, no query, decoded, lower
# case, and only ASCII letters, as SharePoint makes a list address from a title. $null for a link
# outside the site (another host, mailto:, #).
function ConvertTo-PP365LinkKey {
    param([string]$Url, [string]$SiteServerRelativeUrl)
    if ([string]::IsNullOrWhiteSpace($Url)) { return $null }
    $value = $Url.Trim()
    if ($value -match '^(mailto:|tel:|#|javascript:)') { return $null }
    $value = $value -replace '^\{(site|sitecollection|hubsiteurl)\}/?', ''
    if ($value -match '^https?://[^/]+(/.*)?$') {
        $path = "$($Matches[1])"
        if ($SiteServerRelativeUrl -and $path.StartsWith("$SiteServerRelativeUrl/", [System.StringComparison]::OrdinalIgnoreCase)) { $value = $path.Substring($SiteServerRelativeUrl.Length + 1) }
        else { return $null }
    }
    elseif ($value -match '^/(sites|teams)/[^/]+/(.*)$') { $value = $Matches[2] }
    $value = ($value -split '[?#]')[0]
    try { $value = [System.Uri]::UnescapeDataString($value) } catch { }
    $key = ConvertTo-PP365AsciiUrlKey $value
    if (-not $key) { return $null }
    $key
}

# What a JSON project template or extension creates and links to: pages, lists and navigation.
function Read-PP365JsonTemplateInfo {
    param([string]$Text, $Resx)
    $resolved = if ($Resx) { Resolve-PP365Tokens -Text $Text -Resx $Resx -Mustache } else { $Text }
    $hash = [System.BitConverter]::ToString([System.Security.Cryptography.SHA256]::HashData([System.Text.Encoding]::UTF8.GetBytes($resolved))).Replace('-', '').ToLowerInvariant()
    $info = [ordered]@{ hash = "sha256:$hash"; pages = @(); lists = @(); links = @(); texts = @() }
    $json = ConvertFrom-PP365JsonText ($resolved.TrimStart([char]0xFEFF))
    if ($null -eq $json -or $json -isnot [System.Collections.IDictionary]) {
        $info.parseError = $true
        $info.links = @([regex]::Matches($resolved, '"Url"\s*:\s*"([^"]+)"') | ForEach-Object { ConvertTo-PP365LinkKey $_.Groups[1].Value } | Where-Object { $_ } | Select-Object -Unique)
        return $info
    }
    $info.pages = @(@($json['ClientSidePages']) | Where-Object { $_ -and $_['Name'] } | ForEach-Object { ConvertTo-PP365LinkKey "SitePages/$($_['Name'])" } | Select-Object -Unique)
    $info.lists = @(@($json['Lists']) | Where-Object { $_ } | ForEach-Object {
            $url = if ($_['Url']) { "$($_['Url'])" } else { "Lists/$($_['Title'])" }
            ConvertTo-PP365LinkKey $url
        } | Where-Object { $_ } | Select-Object -Unique)
    $links = [System.Collections.Generic.List[string]]::new()
    $texts = [System.Collections.Generic.List[string]]::new()
    $navigation = $json['Navigation']
    if ($navigation -is [System.Collections.IDictionary]) {
        foreach ($location in $navigation.Keys) { Add-PP365NavigationLinks -Nodes $navigation[$location] -Links $links -Texts $texts }
    }
    $info.links = @($links | Select-Object -Unique)
    # The texts a new site gets from the template: menu titles, list and page titles, column names.
    # A text the old version wrote straight into the template is found here, not in the resource files.
    foreach ($list in @($json['Lists'])) { if ($list -and $list['Title']) { $texts.Add("$($list['Title'])") } }
    foreach ($page in @($json['ClientSidePages'])) { if ($page -and $page['Title']) { $texts.Add("$($page['Title'])") } }
    foreach ($field in @($json['SiteFields'])) {
        $match = [regex]::Match("$field", '\sDisplayName="([^"]+)"')
        if ($match.Success) { $texts.Add([System.Net.WebUtility]::HtmlDecode($match.Groups[1].Value)) }
    }
    $info.texts = @($texts | Where-Object { $_ -and $_ -notmatch '\{\{' } | ForEach-Object { $_.Trim() } | Select-Object -Unique)
    $info
}

function Add-PP365NavigationLinks {
    param($Nodes, [System.Collections.Generic.List[string]]$Links, [System.Collections.Generic.List[string]]$Texts)
    foreach ($node in @($Nodes)) {
        if ($node -isnot [System.Collections.IDictionary]) { continue }
        $key = ConvertTo-PP365LinkKey "$($node['Url'])"
        if ($key) { $Links.Add($key) }
        # An empty list is false in PowerShell, so test for $null.
        if ($null -ne $Texts -and $node['Title']) { $Texts.Add("$($node['Title'])") }
        foreach ($childKey in 'Children', 'children') { if ($node.Contains($childKey)) { Add-PP365NavigationLinks -Nodes $node[$childKey] -Links $Links -Texts $Texts } }
    }
}
#endregion

<#
    The model of a tenant export from Export-PP365Tenant: rows and files as exported, the hub's and
    the sample sites' PnP templates normalised, the list inventory with item counts.
#>
function ConvertFrom-PP365Export {
    param([Parameter(Mandatory)][string]$Folder)
    $exportFile = Join-Path $Folder 'export.json'
    if (-not (Test-Path -LiteralPath $exportFile)) { throw "$Folder er ikke en eksport fra Export-PP365Tenant (export.json mangler)." }
    $export = Get-Content -Raw -LiteralPath $exportFile | ConvertFrom-Json -AsHashtable
    $model = New-PP365EmptyModel -Kind 'tenant' -Source ([ordered]@{
            hub      = $export.hub.id
            url      = $export.hub.url
            language = $(if ($export.hub.webLanguage) { $export.hub.webLanguage } else { $export.hub.language })
            channel  = $export.installedChannel
            version  = (ConvertTo-PP365Version $export.installedVersion)
            readAt   = $export.readAt
            folders  = @($Folder)
        })
    $model.listInventory = [ordered]@{}

    # What the export has, so rules that need a part it lacks are reported as not checked.
    $available = [System.Collections.Generic.List[string]]::new()
    foreach ($part in 'lists', 'installLog', 'rows', 'files', 'termSets') {
        if ($export.parts -and $export.parts[$part] -in 'ok', 'partial') { $available.Add($part) }
    }
    $hubHandlers = if ($export.templateHandlers -and $export.templateHandlers.structure) { @($export.templateHandlers.structure) }
    elseif ($export.parts -and $export.parts.structure -eq 'ok') { @('Fields', 'ContentTypes', 'Lists', 'Navigation', 'PageContents', 'CustomActions', 'WebSettings') }
    else { @() }
    foreach ($handler in $hubHandlers) { $available.Add("structure:$handler") }
    $model.source.available = @($available)
    $model.source.exportErrors = @($export.errors)
    $model.source.exportWarnings = @($export.warnings)

    foreach ($file in @(Get-PP365TemplateFiles -Folder $Folder -Name 'hub')) {
        Merge-PP365Structure -Model $model -Structure (ConvertFrom-PP365TemplateDocument -Document (Read-PP365TemplateXml -Path $file) -Resx $null)
    }
    $listsFile = Join-Path $Folder 'lists.json'
    if (Test-Path -LiteralPath $listsFile) {
        foreach ($list in @(Get-Content -Raw -LiteralPath $listsFile | ConvertFrom-Json -AsHashtable)) {
            $key = if ($list.stem) { $list.stem } else { "url:$($list.url)" }
            $model.listInventory[$key] = [ordered]@{ url = $list.url; title = $list.title; templateType = $list.templateType; hidden = $list.hidden; system = $list.system; itemCount = $list.itemCount }
        }
    }
    foreach ($file in @(Get-ChildItem -LiteralPath (Join-Path $Folder 'rows') -Filter '*.json' -ErrorAction SilentlyContinue)) {
        $rowSet = Get-Content -Raw -LiteralPath $file.FullName | ConvertFrom-Json -AsHashtable
        $model.rows[$rowSet.list] = [ordered]@{ identityKey = @($rowSet.identityKey); columns = $rowSet.columns; items = @($rowSet.items) }
    }
    foreach ($directory in @(Get-ChildItem -LiteralPath (Join-Path $Folder 'files') -Directory -ErrorAction SilentlyContinue)) {
        foreach ($file in @(Get-ChildItem -LiteralPath $directory.FullName -File)) {
            $model.files["$($directory.Name)/$($file.Name)"] = Read-PP365JsonTemplateInfo -Text (Get-Content -Raw -LiteralPath $file.FullName)
        }
    }
    foreach ($name in 'installLog', 'termSets') {
        $path = Join-Path $Folder "$name.json"
        if (Test-Path -LiteralPath $path) { $model[$name] = @(Get-Content -Raw -LiteralPath $path | ConvertFrom-Json -AsHashtable) }
    }
    $siteNames = @(Get-ChildItem -LiteralPath (Join-Path $Folder 'sites') -Filter '*.xml' -ErrorAction SilentlyContinue | ForEach-Object { $_.BaseName -replace '-(Fields|ContentTypes|Lists|Navigation|PageContents|CustomActions|WebSettings)$', '' } | Select-Object -Unique)
    foreach ($name in $siteNames) {
        $site = New-PP365EmptyModel -Kind 'site'
        foreach ($file in @(Get-PP365TemplateFiles -Folder (Join-Path $Folder 'sites') -Name $name)) {
            Merge-PP365Structure -Model $site -Structure (ConvertFrom-PP365TemplateDocument -Document (Read-PP365TemplateXml -Path $file) -Resx $null)
        }
        $model.sites[$name] = $site
    }
    $model
}

# The template files of a web in an export: <name>.xml, or <name>-<Handler>.xml when the template
# was taken one handler at a time.
function Get-PP365TemplateFiles {
    param([string]$Folder, [string]$Name)
    $whole = Join-Path $Folder "$Name.xml"
    if (Test-Path -LiteralPath $whole) { return @($whole) }
    @(Get-ChildItem -LiteralPath $Folder -Filter "$Name-*.xml" -ErrorAction SilentlyContinue |
        Where-Object { $_.BaseName -match "^$([regex]::Escape($Name))-(Fields|ContentTypes|Lists|Navigation|PageContents|CustomActions|WebSettings)$" } |
        ForEach-Object { $_.FullName })
}

# Merges a rows-only export into a model that has the structure from another export of the same hub.
function Merge-PP365ExportModel {
    param([System.Collections.IDictionary]$Model, [System.Collections.IDictionary]$Other)
    foreach ($part in 'siteFields', 'contentTypes', 'lists', 'pages', 'webSettings', 'rows', 'files', 'listInventory', 'sites') {
        if (-not $Other.Contains($part)) { continue }
        if (-not $Model.Contains($part)) { $Model[$part] = [ordered]@{} }
        foreach ($key in $Other[$part].Keys) { if (-not $Model[$part].Contains($key)) { $Model[$part][$key] = $Other[$part][$key] } }
    }
    foreach ($part in 'customActions', 'termSets', 'installLog') {
        if (@($Model[$part]).Count -eq 0 -and @($Other[$part]).Count -gt 0) { $Model[$part] = $Other[$part] }
    }
    if ($Model.navigation.quickLaunch.Count -eq 0 -and $Model.navigation.topNavigation.Count -eq 0) { $Model.navigation = $Other.navigation }
    if (-not $Model.source.version) { $Model.source.version = $Other.source.version }
    $Model.source.folders = @($Model.source.folders) + @($Other.source.folders)
    $Model.source.available = @(@($Model.source.available) + @($Other.source.available) | Where-Object { $_ } | Select-Object -Unique)
    $Model.source.exportErrors = @($Model.source.exportErrors) + @($Other.source.exportErrors) | Where-Object { $_ }
    $Model.source.exportWarnings = @(@($Model.source.exportWarnings) + @($Other.source.exportWarnings) | Where-Object { $_ } | Select-Object -Unique)
}

# The top file of a template folder: Portfolio.xml, or the one XML file at the root that is a
# provisioning template.
function Find-PP365TemplateFile {
    param([string]$Path)
    if (Test-Path -LiteralPath $Path -PathType Leaf) { return (Resolve-Path -LiteralPath $Path).Path }
    $named = Join-Path $Path 'Portfolio.xml'
    if (Test-Path -LiteralPath $named) { return $named }
    $candidates = @(Get-ChildItem -LiteralPath $Path -Filter '*.xml' -File | Where-Object { (Get-Content -LiteralPath $_.FullName -TotalCount 5) -join ' ' -match 'Provisioning' })
    if ($candidates.Count -eq 1) { return $candidates[0].FullName }
    throw "Fant ikke malfilen i $Path. Pek på XML-filen i manifestet."
}

<#
    The model of a customer's repo for one hub: the hub templates the manifest gives for it, with the
    PP365 resource file for the hub's language, and the project templates and extensions.
#>
function ConvertFrom-PP365CustomerRepo {
    param([Parameter(Mandatory)]$Manifest, [Parameter(Mandatory)][string]$HubId)
    $hub = $Manifest.Hubs | Where-Object Id -eq $HubId | Select-Object -First 1
    if (-not $hub) { throw "Manifestet har ikke huben $HubId." }
    $model = New-PP365EmptyModel -Kind 'repo' -Source ([ordered]@{ hub = $HubId; language = $hub.Language; manifest = $Manifest.Path })
    $resx = Read-PP365Resx -Language $hub.Language
    foreach ($template in @($Manifest.Sources.HubTemplates | Where-Object { $_.Hubs.Count -eq 0 -or $_.Hubs -contains $HubId })) {
        $file = Find-PP365TemplateFile -Path $template.Path
        $label = [System.IO.Path]::GetRelativePath($Manifest.Directory, $file)
        Merge-PP365Structure -Model $model -Structure (ConvertFrom-PP365TemplateDocument -Document (Read-PP365TemplateXml -Path $file) -Resx $resx) -SourceLabel $label
    }
    foreach ($pair in @(@('ProjectTemplates', $Manifest.Sources.ProjectTemplates), @('ProjectExtensions', $Manifest.Sources.Extensions))) {
        foreach ($path in @($pair[1])) {
            if (-not $path) { continue }
            $info = Read-PP365JsonTemplateInfo -Text (Get-Content -Raw -LiteralPath $path) -Resx $resx
            $info.source = [System.IO.Path]::GetRelativePath($Manifest.Directory, $path)
            $model.files["$($pair[0])/$(Split-Path -Leaf $path)"] = $info
        }
    }
    $model.ownedRows = @($Manifest.OwnedRows | ForEach-Object { [ordered]@{ list = $_.List; keys = @($_.Keys) } })
    $model
}

function ConvertTo-PP365Version {
    param([string]$Text)
    if ($Text -match '(\d+)\.(\d+)\.(\d+)') { return "$($Matches[1]).$($Matches[2]).$($Matches[3])" }
    $null
}

<#
.SYNOPSIS
    Gjør en eksport, kundens repo eller en PnP-mal om til den normaliserte modellen.

.PARAMETER ExportFolder
    En mappe fra Export-PP365Tenant. Flere mapper fra samme hub (for eksempel -Part Rows og -Part
    Structure) slås sammen.

.PARAMETER Manifest
    Manifestet. Med -Hub blir det modellen av kundens repo for den huben.

.PARAMETER TemplatePath
    En PnP-mal (XML-fil eller mappe med Portfolio.xml), med ressursfilen for -Language.

.PARAMETER OutFile
    Skriver modellen som JSON hit også.
#>
function ConvertTo-PP365Model {
    [CmdletBinding(DefaultParameterSetName = 'Export')]
    param(
        [Parameter(Mandatory, ParameterSetName = 'Export')][string[]]$ExportFolder,
        [Parameter(Mandatory, ParameterSetName = 'Repo')][string]$Manifest,
        [Parameter(Mandatory, ParameterSetName = 'Repo')][string]$Hub,
        [Parameter(Mandatory, ParameterSetName = 'Template')][string]$TemplatePath,
        [Parameter(ParameterSetName = 'Template')][ValidateSet('nb-NO', 'en-US')][string]$Language = 'nb-NO',
        [string]$OutFile
    )
    $model = switch ($PSCmdlet.ParameterSetName) {
        'Export' {
            $first = ConvertFrom-PP365Export -Folder $ExportFolder[0]
            foreach ($folder in @($ExportFolder | Select-Object -Skip 1)) { Merge-PP365ExportModel -Model $first -Other (ConvertFrom-PP365Export -Folder $folder) }
            $first
        }
        'Repo' { ConvertFrom-PP365CustomerRepo -Manifest (Read-PP365Manifest -Path $Manifest) -HubId $Hub.ToLowerInvariant() }
        'Template' {
            $result = New-PP365EmptyModel -Kind 'template' -Source ([ordered]@{ path = $TemplatePath; language = $Language })
            Merge-PP365Structure -Model $result -Structure (ConvertFrom-PP365TemplateDocument -Document (Read-PP365TemplateXml -Path (Find-PP365TemplateFile -Path $TemplatePath)) -Resx (Read-PP365Resx -Language $Language))
            $result
        }
    }
    if ($OutFile) { Write-PP365Json -InputObject $model -Path $OutFile }
    $model
}
