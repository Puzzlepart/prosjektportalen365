# The three-way compare: tenant (T), customer repo (R) and the standard in the tenant's version (S).
# Outcomes: standard, olderStandard, known, unknown, drift, missing (see the plan).

# Libraries every SharePoint site has, which are not customisations.
$script:SharePointLibraries = @('shared documents', 'delte dokumenter', 'documents', 'dokumenter', 'siteassets', 'sitepages', 'style library', 'formservertemplates')

# PnP tokens in a template and the tool's tokens in an export mean the same on a hub, where the site
# collection ID is the hub ID.
function ConvertTo-PP365NeutralTokens {
    param([string]$Text)
    $Text = [regex]::Replace($Text, '\{\{?(sitecollectionid|siteid|hubsiteid)\}\}?', '{hubsiteid}', 'IgnoreCase')
    [regex]::Replace($Text, '\{\{?(sitecollection|site|hubsiteurl)\}\}?', '{site}', 'IgnoreCase')
}

function ConvertTo-PP365CompareText {
    param($Value)
    if ($null -eq $Value) { return '' }
    if ($Value -is [bool]) { return "$Value".ToLowerInvariant() }
    if ($Value -is [datetime]) { return $Value.ToUniversalTime().ToString('o') }
    if ($Value -is [string]) {
        $text = ConvertTo-PP365NeutralTokens $Value.Trim()
        # A multi-choice value in a template is A;#B, in the export A;B.
        if ($text.Contains(';#')) { $text = (@($text -split ';#') | Where-Object { $_ -ne '' }) -join ';' }
        if ($text -match '^(true|false)$') { return $text.ToLowerInvariant() }
        return $text
    }
    if ($Value -is [System.Collections.IDictionary]) {
        if ($Value.Contains('key')) { return "$($Value['list'])/$($Value['key'])" }
        if ($Value.Contains('termId')) { return "$($Value['label'])" }
        if ($Value.Contains('url')) { return "$($Value['url'])" }
        if ($Value.Contains('id')) { return "$($Value['list'])#$($Value['id'])" }
    }
    if ($Value -is [System.Collections.IEnumerable]) { return ((@($Value) | ForEach-Object { ConvertTo-PP365CompareText $_ }) -join ';') }
    "$Value"
}

# Whether the export read a column of a list. System columns (Order, ContentTypeId) and people are
# not read, so the template's value for them cannot be compared.
function Test-PP365ColumnRead {
    param([System.Collections.IDictionary]$Model, [string]$Stem, [string]$Column)
    if ($Column -in 'ContentTypeId', 'ID') { return $false }
    if (-not $Model.rows.Contains($Stem)) { return $false }
    $columns = $Model.rows[$Stem].columns
    if (-not $columns) { return $true }
    $columns.Contains($Column)
}

function Test-PP365IdLookup {
    param($Value)
    if ($Value -is [string] -or $Value -isnot [System.Collections.IEnumerable]) { return $false }
    $first = @($Value)[0]
    $first -is [System.Collections.IDictionary] -and $first.Contains('id') -and -not $first.Contains('key')
}

# The standard's lookups to a row ID, as the key of the row with that ID on a new hub: rows get IDs
# in the order of the template.
function Resolve-PP365StandardLookups {
    param($Value, [System.Collections.IDictionary]$Standard)
    if ($Value -isnot [System.Collections.IEnumerable] -or $Value -is [string]) { return $Value }
    $resolved = foreach ($item in @($Value)) {
        if ($item -is [System.Collections.IDictionary] -and $item.Contains('id') -and -not $item.Contains('key') -and $Standard.rows.Contains("$($item['list'])")) {
            $target = @($Standard.rows["$($item['list'])"].items) | Where-Object { $_.position -eq $item['id'] } | Select-Object -First 1
            if ($target) { [ordered]@{ list = $item['list']; key = $target.key } } else { $item }
        }
        else { $item }
    }
    , @($resolved)
}

function Test-PP365KeyMatch {
    param([string]$Key, [string[]]$Patterns)
    foreach ($pattern in @($Patterns)) { if ($Key -like $pattern) { return $true } }
    $false
}

function Find-PP365OlderStandard {
    param([string]$Value, $Index)
    if (-not $Index -or [string]::IsNullOrWhiteSpace($Value)) { return $null }
    $Index[$Value.Trim()]
}

function New-PP365CompareEntry {
    param([string]$Kind, [string]$Key, [string]$Outcome, $Detail, [string]$List)
    $entry = [ordered]@{ kind = $Kind; key = $Key; outcome = $Outcome }
    if ($List) { $entry.list = $List }
    if ($null -ne $Detail) { $entry.detail = $Detail }
    $entry
}

# The properties of a column that are compared, as text.
function Get-PP365FieldSignature {
    param($Field)
    [ordered]@{
        type        = "$($Field.type)"
        displayName = "$($Field.displayName)".Trim()
        description = "$($Field.description)".Trim()
        required    = [bool]$Field.required
        hidden      = [bool]$Field.hidden
        choices     = (@($Field.choices) | Where-Object { $_ } | ForEach-Object { "$_".Trim() } | Sort-Object) -join ';'
    }
}

# A column SharePoint makes for another: the hidden note behind a taxonomy column (a name of 32
# letters and digits, the display name ending in _0) and the taxonomy catch-all columns.
function Test-PP365HelperField {
    param([string]$Name, $Field)
    if ($Name -like 'TaxCatchAll*') { return $true }
    $Field.type -eq 'Note' -and ($Name -match '^[a-z0-9]{32}$' -or "$($Field.displayName)" -like '*_0')
}

# Columns every content type has in an export but not in a template.
$script:ImplicitFieldLinks = @('ContentType', 'ContentTypeId')

function Compare-PP365Signature {
    param($Actual, $Expected)
    @($Actual.Keys | Where-Object { "$($Actual[$_])" -cne "$($Expected[$_])" })
}

<#
.SYNOPSIS
    Sammenligner tenanten med kundens repo og standarden i tenantens versjon.

.DESCRIPTION
    Gir hvert element et utfall: standard, olderStandard (en standardtekst fra en eldre versjon),
    known (står i repoet eller i ownedRows), unknown (bare i tenanten), drift (repoet og tenanten er
    forskjellige) eller missing (i standarden eller repoet, men ikke i tenanten). Elementer som er
    standard, telles bare.
#>
function Compare-PP365Model {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][System.Collections.IDictionary]$Tenant,
        [Parameter(Mandatory)][System.Collections.IDictionary]$Standard,
        [System.Collections.IDictionary]$Repo,
        $History,
        $RowHistory
    )
    if (-not $Repo) { $Repo = New-PP365EmptyModel -Kind 'repo' }
    $index = if ($History) { Get-PP365StandardValueIndex -History $History } else { $null }
    $entries = [System.Collections.Generic.List[object]]::new()
    $counts = @{}
    $add = {
        param($entry)
        $countKey = "$($entry.kind)|$($entry.outcome)"
        $counts[$countKey] = 1 + $(if ($counts.ContainsKey($countKey)) { $counts[$countKey] } else { 0 })
        if ($entry.outcome -ne 'standard') { $entries.Add($entry) }
    }

    #region Site fields
    $structureRead = $Tenant.siteFields.Count -gt 0
    foreach ($name in $Tenant.siteFields.Keys) {
        if (Test-PP365HelperField -Name $name -Field $Tenant.siteFields[$name]) { continue }
        $actual = Get-PP365FieldSignature $Tenant.siteFields[$name]
        $standardField = $Standard.siteFields[$name]
        $repoField = $Repo.siteFields[$name]
        if ($standardField) {
            $differs = @(Compare-PP365Signature $actual (Get-PP365FieldSignature $standardField))
            if ($differs.Count -eq 0) { & $add (New-PP365CompareEntry 'siteField' $name 'standard'); continue }
            $older = @($differs | Where-Object { $_ -in 'displayName', 'description' } | ForEach-Object { Find-PP365OlderStandard $actual[$_] $index } | Where-Object { $_ })
            $detail = [ordered]@{ properties = $differs; tenant = [ordered]@{}; standard = [ordered]@{} }
            foreach ($property in $differs) { $detail.tenant[$property] = $actual[$property]; $detail.standard[$property] = (Get-PP365FieldSignature $standardField)[$property] }
            if ($older.Count -gt 0 -and $older.Count -eq @($differs | Where-Object { $_ -in 'displayName', 'description' }).Count -and @($differs | Where-Object { $_ -notin 'displayName', 'description' }).Count -eq 0) {
                $detail.olderStandard = $older
                & $add (New-PP365CompareEntry 'siteField' $name 'olderStandard' $detail)
            }
            elseif ($repoField -and @(Compare-PP365Signature $actual (Get-PP365FieldSignature $repoField)).Count -eq 0) { & $add (New-PP365CompareEntry 'siteField' $name 'known' $detail) }
            elseif ($repoField) { & $add (New-PP365CompareEntry 'siteField' $name 'drift' $detail) }
            else { & $add (New-PP365CompareEntry 'siteField' $name 'unknown' $detail) }
            continue
        }
        if ($repoField) {
            $differs = @(Compare-PP365Signature $actual (Get-PP365FieldSignature $repoField))
            & $add (New-PP365CompareEntry 'siteField' $name $(if ($differs.Count -eq 0) { 'known' } else { 'drift' }) $(if ($differs.Count) { [ordered]@{ properties = $differs } }))
            continue
        }
        $older = Find-PP365OlderStandard $actual.displayName $index
        if ($older -and "$($older.key)" -eq "SiteFields_$($name)_DisplayName") {
            & $add (New-PP365CompareEntry 'siteField' $name 'olderStandard' ([ordered]@{ removedFromStandard = $true; olderStandard = @($older) }))
        }
        else { & $add (New-PP365CompareEntry 'siteField' $name 'unknown' ([ordered]@{ displayName = $actual.displayName; group = "$($Tenant.siteFields[$name].group)" })) }
    }
    if ($structureRead) {
        foreach ($name in $Standard.siteFields.Keys) { if (-not $Tenant.siteFields.Contains($name)) { & $add (New-PP365CompareEntry 'siteField' $name 'missing') } }
    }
    #endregion

    #region Content types
    foreach ($id in $Tenant.contentTypes.Keys) {
        $actual = $Tenant.contentTypes[$id]
        $actualFields = @($actual.fieldLinks | ForEach-Object { "$($_.field)" } | Where-Object { $_ -notin $script:ImplicitFieldLinks } | Sort-Object -Unique)
        $expected = if ($Standard.contentTypes.Contains($id)) { $Standard.contentTypes[$id] } elseif ($Repo.contentTypes.Contains($id)) { $Repo.contentTypes[$id] } else { $null }
        if (-not $expected) {
            $older = Find-PP365OlderStandard "$($actual.name)" $index
            if ($older -and "$($older.key)" -like 'ContentTypes_*') { & $add (New-PP365CompareEntry 'contentType' $id 'olderStandard' ([ordered]@{ name = $actual.name; removedFromStandard = $true; olderStandard = @($older) })) }
            else { & $add (New-PP365CompareEntry 'contentType' $id 'unknown' ([ordered]@{ name = $actual.name; fields = $actualFields })) }
            continue
        }
        $expectedFields = @($expected.fieldLinks | ForEach-Object { "$($_.field)" } | Where-Object { $_ -notin $script:ImplicitFieldLinks } | Sort-Object -Unique)
        $added = @($actualFields | Where-Object { $_ -notin $expectedFields })
        $removed = @($expectedFields | Where-Object { $_ -notin $actualFields })
        $isStandard = $Standard.contentTypes.Contains($id)
        $repoType = $Repo.contentTypes[$id]
        if ($added.Count -eq 0 -and $removed.Count -eq 0 -and "$($actual.name)" -eq "$($expected.name)") {
            & $add (New-PP365CompareEntry 'contentType' $id $(if ($isStandard) { 'standard' } else { 'known' }))
            continue
        }
        $detail = [ordered]@{ name = $actual.name; addedFields = $added; removedFields = $removed }
        $outcome = if ($repoType) {
            $repoFields = @($repoType.fieldLinks | ForEach-Object { "$($_.field)" } | Sort-Object -Unique)
            if ((Compare-Object $actualFields $repoFields).Count -eq 0) { 'known' } else { 'drift' }
        }
        else { 'unknown' }
        & $add (New-PP365CompareEntry 'contentType' $id $outcome $detail)
    }
    #endregion

    #region Lists
    # A list from an older version has no stem in the export (its key is gone from today's resource
    # files) but has one in the older standard, so lists also match on their address.
    $tenantLists = if ($Tenant.Contains('listInventory') -and $Tenant.listInventory.Count -gt 0) { $Tenant.listInventory } else { $Tenant.lists }
    $standardByUrl = @{}
    foreach ($key in $Standard.lists.Keys) { $standardByUrl[(ConvertTo-PP365AsciiUrlKey "$($Standard.lists[$key].url)")] = $key }
    $repoByUrl = @{}
    foreach ($key in $Repo.lists.Keys) { $repoByUrl[(ConvertTo-PP365AsciiUrlKey "$($Repo.lists[$key].url)")] = $key }
    $matchedStandard = [System.Collections.Generic.HashSet[string]]::new()
    foreach ($key in $tenantLists.Keys) {
        $list = $tenantLists[$key]
        $urlKey = ConvertTo-PP365AsciiUrlKey "$($list.url)"
        $standardKey = if ($Standard.lists.Contains($key)) { $key } else { $standardByUrl[$urlKey] }
        # SharePoint marks many of PP365's hidden lists as system lists, so match before skipping them.
        if ($standardKey) { [void]$matchedStandard.Add($standardKey); & $add (New-PP365CompareEntry 'list' $key 'standard'); continue }
        if ($list.system -or $urlKey -in $script:SharePointLibraries) { continue }
        $outcome = if ($Repo.lists.Contains($key) -or $repoByUrl.ContainsKey($urlKey)) { 'known' } else { 'unknown' }
        & $add (New-PP365CompareEntry 'list' $key $outcome ([ordered]@{ url = $list.url; title = $list.title; itemCount = $list.itemCount }))
    }
    if ($tenantLists.Count -gt 0 -and (Test-PP365Available -Model $Tenant -Part 'lists')) {
        foreach ($key in $Standard.lists.Keys) { if ($key -notlike 'url:*' -and -not $matchedStandard.Contains($key)) { & $add (New-PP365CompareEntry 'list' $key 'missing') } }
    }
    #endregion

    #region Rows
    foreach ($stem in $Tenant.rows.Keys) {
        $tenantRows = @($Tenant.rows[$stem].items)
        $standardRows = if ($Standard.rows.Contains($stem)) { @($Standard.rows[$stem].items) } else { @() }
        $repoRows = if ($Repo.rows.Contains($stem)) { @($Repo.rows[$stem].items) } else { @() }
        $owned = @($Repo.ownedRows | Where-Object { $_.list -ceq $stem } | ForEach-Object { $_.keys })
        $olderRows = if ($RowHistory -and $RowHistory.lists.Contains($stem)) { $RowHistory.lists[$stem] } else { @{} }
        foreach ($row in $tenantRows) {
            $key = "$($row.key)"
            $standardRow = $standardRows | Where-Object { "$($_.key)" -eq $key } | Select-Object -First 1
            $repoRow = $repoRows | Where-Object { "$($_.key)" -eq $key } | Select-Object -First 1
            if ($standardRow) {
                $differs = [ordered]@{}
                foreach ($column in $standardRow.values.Keys) {
                    if ($column -eq 'ContentTypeId') {
                        # The export has the content type beside the values; a child of the standard type is the standard.
                        $expectedType = ConvertTo-PP365ContentTypeId "$($standardRow.values[$column])"
                        $actualType = "$($row.contentType.id)"
                        if ($actualType -and $expectedType -and -not $actualType.StartsWith($expectedType, [StringComparison]::OrdinalIgnoreCase)) { $differs[$column] = [ordered]@{ tenant = $actualType; standard = $expectedType } }
                        continue
                    }
                    # A lookup in the template is a row ID, which depends on the order rows came to
                    # this hub. The rule fixedLookupMismatch handles the rows an upgrade adds.
                    if ((Test-PP365IdLookup $standardRow.values[$column]) -or -not (Test-PP365ColumnRead $Tenant $stem $column)) { continue }
                    $expected = ConvertTo-PP365CompareText $standardRow.values[$column]
                    $actual = ConvertTo-PP365CompareText $row.values[$column]
                    # The template writes yes/no as 1/0 or TRUE/FALSE; the export has a boolean.
                    if ($row.values[$column] -is [bool] -or ($null -eq $row.values[$column] -and $expected -match '^(0|false)$')) {
                        $expected = "$($expected -match '^(1|true|yes)$')".ToLowerInvariant()
                        $actual = "$([bool]$row.values[$column])".ToLowerInvariant()
                    }
                    if ($expected -cne $actual) { $differs[$column] = [ordered]@{ tenant = $actual; standard = $expected } }
                }
                if ($differs.Count -eq 0) { & $add (New-PP365CompareEntry 'row' $key 'standard' $null $stem); continue }
                # Older standard when each changed value is a standard text from an older version, or
                # the value the row had in an older version's template.
                $olderEntries = @($olderRows[$key] | Where-Object { $_ })
                $older = @($differs.Keys | Where-Object {
                        $column = $_
                        (Find-PP365OlderStandard $differs[$column].tenant $index) -or
                        @($olderEntries | Where-Object { $_.values.Contains($column) -and (ConvertTo-PP365CompareText $_.values[$column]) -ceq $differs[$column].tenant }).Count -gt 0
                    })
                $outcome = if ($older.Count -eq $differs.Count) { 'olderStandard' }
                elseif ($repoRow) { 'known' }
                elseif (Test-PP365KeyMatch $key $owned) { 'known' }
                else { 'unknown' }
                & $add (New-PP365CompareEntry 'row' $key $outcome ([ordered]@{ id = $row.id; changed = $differs }) $stem)
                continue
            }
            if ($repoRow -or (Test-PP365KeyMatch $key $owned)) { & $add (New-PP365CompareEntry 'row' $key 'known' ([ordered]@{ id = $row.id }) $stem); continue }
            # A file the standard puts in the library (a project template or extension) is the standard.
            if ($Standard.files.Contains("$stem/$key")) { & $add (New-PP365CompareEntry 'row' $key 'standard' $null $stem); continue }
            $olderEntry = @($olderRows[$key]) | Select-Object -Last 1
            if ($olderEntry) {
                & $add (New-PP365CompareEntry 'row' $key 'olderStandard' ([ordered]@{ id = $row.id; removedFromStandard = $true; olderStandard = @([ordered]@{ key = $key; from = $olderEntry.from; to = $olderEntry.to }) }) $stem)
                continue
            }
            & $add (New-PP365CompareEntry 'row' $key 'unknown' ([ordered]@{ id = $row.id; customRow = $true }) $stem)
        }
        foreach ($standardRow in $standardRows) {
            if (-not ($tenantRows | Where-Object { "$($_.key)" -eq "$($standardRow.key)" })) { & $add (New-PP365CompareEntry 'row' "$($standardRow.key)" 'missing' $null $stem) }
        }
    }
    #endregion

    #region Pages, navigation, custom actions and files
    foreach ($name in $Tenant.pages.Keys) {
        $outcome = if ($Standard.pages.Contains($name)) { 'standard' } elseif ($Repo.pages.Contains($name)) { 'known' } else { 'unknown' }
        & $add (New-PP365CompareEntry 'page' $name $outcome)
    }
    $standardLinks = @($Standard.navigation.quickLaunch + $Standard.navigation.topNavigation | ForEach-Object { ConvertTo-PP365LinkKey "$($_.url)" })
    $repoLinks = @($Repo.navigation.quickLaunch + $Repo.navigation.topNavigation | ForEach-Object { ConvertTo-PP365LinkKey "$($_.url)" })
    $sitePath = if ("$($Tenant.source.url)" -match '^https?://') { ([System.Uri]"$($Tenant.source.url)").AbsolutePath.TrimEnd('/') } else { $null }
    foreach ($location in 'quickLaunch', 'topNavigation') {
        foreach ($node in @($Tenant.navigation[$location])) {
            $link = ConvertTo-PP365LinkKey "$($node.url)" -SiteServerRelativeUrl $sitePath
            $outcome = if ($link -and $link -in $standardLinks) { 'standard' } elseif ($link -and $link -in $repoLinks) { 'known' } else { 'unknown' }
            & $add (New-PP365CompareEntry 'navigation' "$($location): $($node.title)" $outcome ([ordered]@{ url = $node.url }))
        }
    }
    $standardActions = @($Standard.customActions | ForEach-Object { "$($_.name)$($_.componentId)" })
    foreach ($action in @($Tenant.customActions)) {
        $outcome = if ("$($action.name)$($action.componentId)" -in $standardActions) { 'standard' } else { 'unknown' }
        & $add (New-PP365CompareEntry 'customAction' "$($action.title)" $outcome ([ordered]@{ name = $action.name; location = $action.location }))
    }
    foreach ($name in $Tenant.files.Keys) {
        $outcome = if ($Standard.files.Contains($name)) { 'standard' }
        elseif ($Repo.files.Contains($name)) { if ($Repo.files[$name].hash -eq $Tenant.files[$name].hash) { 'known' } else { 'drift' } }
        else { 'unknown' }
        & $add (New-PP365CompareEntry 'file' $name $outcome)
    }
    foreach ($name in $Repo.files.Keys) { if (-not $Tenant.files.Contains($name) -and $Tenant.files.Count -gt 0) { & $add (New-PP365CompareEntry 'file' $name 'missing' ([ordered]@{ source = $Repo.files[$name].source })) } }
    #endregion

    $summary = [ordered]@{}
    foreach ($countKey in ($counts.Keys | Sort-Object)) {
        $kind, $outcome = $countKey -split '\|'
        if (-not $summary.Contains($kind)) { $summary[$kind] = [ordered]@{} }
        $summary[$kind][$outcome] = $counts[$countKey]
    }
    [ordered]@{
        schema   = 'pp365-kartlegging/comparison@1'
        tenant   = $Tenant.source
        standard = $Standard.source
        repo     = $Repo.source
        summary  = $summary
        entries  = @($entries)
    }
}
