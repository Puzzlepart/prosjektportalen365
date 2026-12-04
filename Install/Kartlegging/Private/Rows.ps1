# The rows of the configuration lists: which columns are read, and how each value is written so
# it is the same on every hub (lookups as keys, the site address and hub ID as tokens).

# System columns and columns not needed to compare configuration.
$script:SystemColumns = @(
    'ID', 'GUID', 'UniqueId', 'ContentType', 'ContentTypeId', 'Author', 'Editor', 'AppAuthor', 'AppEditor',
    'Created', 'Modified', 'Attachments', 'FileRef', 'FileDirRef', 'FSObjType', 'File_x0020_Type', 'LinkTitle',
    'LinkTitleNoMenu', 'LinkFilename', 'LinkFilenameNoMenu', 'Edit', 'DocIcon', 'ComplianceAssetId', 'MetaInfo',
    'InstanceID', 'Order', 'WorkflowVersion', 'WorkflowInstanceID', 'ItemChildCount', 'FolderChildCount',
    'SortBehavior', 'PermMask', 'ScopeId', 'SyncClientId', 'ProgId', 'Restricted', 'OriginatorId', 'NoExecute',
    'ContentVersion', 'AccessPolicy', 'owshiddenversion', 'TaxCatchAll', 'TaxCatchAllLabel', 'SMTotalSize',
    'SMLastModifiedDate', 'SMTotalFileStreamSize', 'SMTotalFileCount', 'CheckoutUser', 'CheckedOutUserId',
    'IsCheckedoutToLocal', 'VirusStatus', 'CheckedOutTitle', 'LinkCheckedOutTitle', 'File_x0020_Size',
    'ParentVersionString', 'ParentLeafName', 'DocConcurrencyNumber', 'ParentUniqueId', 'StreamHash',
    '_UIVersionString', 'Created_x0020_By', 'Modified_x0020_By', 'Created_x0020_Date', 'Last_x0020_Modified'
)

# Columns that are never read: people, and the install command, which can hold secrets.
$script:ExcludedFieldTypes = @('User', 'UserMulti')
$script:ExcludedFieldNames = @('InstallCommand', 'InstallUser')
$script:SkippedFieldTypes = @('Computed', 'Calculated', 'Counter', 'File', 'Attachments', 'ContentTypeId', 'Guid', 'ModStat', 'WorkflowStatus', 'WorkflowEventType')

# The columns of a list that are read, and the ones left out with the reason. FileLeafRef is kept
# in libraries, where it is the key.
function Get-PP365ReadableFields {
    param([object[]]$Fields, [bool]$IsLibrary)
    $taxonomyNotes = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
    foreach ($field in $Fields) {
        # SharePoint writes the Value element with namespace attributes.
        foreach ($match in [regex]::Matches("$($field.SchemaXml)", '<Name>TextField</Name>\s*<Value[^>]*>\{?([0-9a-fA-F-]{36})\}?</Value>')) {
            [void]$taxonomyNotes.Add($match.Groups[1].Value)
        }
    }
    $kept = [ordered]@{}
    $excluded = [System.Collections.Generic.List[string]]::new()
    foreach ($field in $Fields) {
        $name = "$($field.InternalName)"
        $type = "$($field.TypeAsString)"
        if ($script:ExcludedFieldTypes -contains $type -or $script:ExcludedFieldNames -contains $name) {
            $excluded.Add($name)
            continue
        }
        if ($IsLibrary -and $name -eq 'FileLeafRef') {
            $kept[$name] = [pscustomobject]@{ Name = $name; Type = 'File'; Lookup = $null }
            continue
        }
        if ($script:SystemColumns -contains $name -or $name.StartsWith('_') -or $script:SkippedFieldTypes -contains $type -or $field.ReadOnlyField) { continue }
        if ($taxonomyNotes.Contains("$($field.Id)")) { continue }
        $kept[$name] = [pscustomobject]@{ Name = $name; Type = $type; Lookup = (Get-PP365LookupTarget -SchemaXml "$($field.SchemaXml)") }
    }
    [pscustomobject]@{ Kept = $kept; Excluded = @($excluded) }
}

# Where a lookup points: a list ID, a web-relative address, or the list itself.
function Get-PP365LookupTarget {
    param([string]$SchemaXml)
    if ($SchemaXml -notmatch '\sType="Lookup(Multi)?"') { return $null }
    $match = [regex]::Match($SchemaXml, '\sList="([^"]+)"')
    if (-not $match.Success) { return $null }
    $value = $match.Groups[1].Value
    $id = [guid]::Empty
    if ([guid]::TryParse($value.Trim('{', '}'), [ref]$id)) { return [pscustomobject]@{ ListId = "$id"; Url = $null; Self = $false } }
    if ($value -eq 'Self') { return [pscustomobject]@{ ListId = $null; Url = $null; Self = $true } }
    [pscustomobject]@{ ListId = $null; Url = $value; Self = $false }
}

# The site address and hub ID in a text become {site} and {hubsiteid}, and people {user} or {email}.
function ConvertTo-PP365TokenizedText {
    param([string]$Text, $Context)
    if ([string]::IsNullOrEmpty($Text)) { return $Text }
    $result = $Text
    $end = '(?=$|[/?#"''\s<>,;)\]])'
    if ($Context.SiteUrl) {
        $result = [regex]::Replace($result, [regex]::Escape($Context.SiteUrl) + $end, '{site}', 'IgnoreCase')
    }
    if ($Context.SiteServerRelativeUrl -and $Context.SiteServerRelativeUrl -ne '/') {
        $result = [regex]::Replace($result, '(?<![\w.:/-])' + [regex]::Escape($Context.SiteServerRelativeUrl) + $end, '{site}', 'IgnoreCase')
    }
    if ($Context.HubSiteId) {
        $result = [regex]::Replace($result, '\{?' + [regex]::Escape($Context.HubSiteId) + '\}?', '{hubsiteid}', 'IgnoreCase')
    }
    Protect-PP365Identities $result
}

# The stem of the list a lookup column points to, or a label for a list that is not a standard list.
function Resolve-PP365LookupList {
    param($Field, [string]$OwnStem, $Context)
    $target = $Field.Lookup
    if (-not $target) { return @{ Stem = $null; Label = '{list:?}' } }
    if ($target.Self) { return @{ Stem = $OwnStem; Label = $OwnStem } }
    if ($target.ListId) {
        $stem = $Context.StemByListId["$($target.ListId)".ToLowerInvariant()]
        if ($stem) { return @{ Stem = $stem; Label = $stem } }
        $url = $Context.UrlByListId["$($target.ListId)".ToLowerInvariant()]
        return @{ Stem = $null; Label = $(if ($url) { $url } else { "{list:$($target.ListId)}" }) }
    }
    $stem = Resolve-PP365ListStem -WebRelativeUrl $target.Url
    @{ Stem = $stem; Label = $(if ($stem) { $stem } else { $target.Url }) }
}

# A lookup as a key in a configuration list. A list outside the configuration lists is not read,
# so the reference keeps the ID and the value SharePoint shows.
function ConvertTo-PP365LookupRef {
    param($Target, $LookupId, $LookupValue, $Context)
    $id = [int]$LookupId
    if ($Target.Stem -and $Context.KeysById.ContainsKey($Target.Stem)) {
        $key = $Context.KeysById[$Target.Stem][$id]
        if ($null -ne $key) { return [ordered]@{ list = $Target.Stem; key = $key } }
        return [ordered]@{ list = $Target.Stem; id = $id; unresolved = $true }
    }
    [ordered]@{ list = $Target.Label; id = $id; value = "$LookupValue" }
}

function ConvertTo-PP365RowValue {
    param($Value, $Field, [string]$OwnStem, $Context)
    switch -Regex ($Field.Type) {
        '^Lookup(Multi)?$' {
            $target = Resolve-PP365LookupList -Field $Field -OwnStem $OwnStem -Context $Context
            $refs = @(@($Value) | Where-Object { $null -ne $_ } | ForEach-Object { ConvertTo-PP365LookupRef -Target $target -LookupId $_.LookupId -LookupValue $_.LookupValue -Context $Context })
            if ($Field.Type -eq 'Lookup') { return $refs[0] }
            return , $refs
        }
        '^TaxonomyFieldType(Multi)?$' {
            $terms = @(@($Value) | Where-Object { $null -ne $_ } | ForEach-Object { [ordered]@{ label = "$($_.Label)"; termId = "$($_.TermGuid)".ToLowerInvariant() } })
            if ($Field.Type -eq 'TaxonomyFieldType') { return $terms[0] }
            return , $terms
        }
        '^URL$' { return [ordered]@{ url = (ConvertTo-PP365TokenizedText -Text "$($Value.Url)" -Context $Context); description = "$($Value.Description)" } }
        '^DateTime$' { if ($Value -is [datetime]) { return $Value.ToString('o') }; return "$Value" }
        '^Boolean$' { return [bool]$Value }
        '^MultiChoice$' { return , @(@($Value) | ForEach-Object { "$_" }) }
    }
    if ($Value -is [string]) { return ConvertTo-PP365TokenizedText -Text $Value -Context $Context }
    if ($Value -is [ValueType]) { return $Value }
    ConvertTo-PP365TokenizedText -Text "$Value" -Context $Context
}

# A text column holding a JSON list of IDs in the list another lookup column points to, such as
# the column order in a portfolio view.
function ConvertTo-PP365IdListValue {
    param([string]$Value, $TargetField, [string]$OwnStem, $Context)
    try { $ids = @($Value | ConvertFrom-Json) } catch { return $null }
    if ($ids | Where-Object { $_ -isnot [long] -and $_ -isnot [int] }) { return $null }
    $target = Resolve-PP365LookupList -Field $TargetField -OwnStem $OwnStem -Context $Context
    , @($ids | ForEach-Object { ConvertTo-PP365LookupRef -Target $target -LookupId $_ -LookupValue '' -Context $Context })
}

function ConvertTo-PP365KeyPart {
    param($Value)
    if ($null -eq $Value) { return '' }
    if ($Value -is [string]) { return $Value.Trim() }
    if ($Value -is [System.Collections.IEnumerable]) { return (@($Value) | ForEach-Object { ConvertTo-PP365KeyPart $_ }) -join ',' }
    $names = @($Value.PSObject.Properties.Name)
    if ($names -contains 'LookupValue') { return "$($Value.LookupValue)" }
    if ($names -contains 'Label') { return "$($Value.Label)" }
    "$Value"
}

function Get-PP365IdentityKey {
    param($Item, [string[]]$KeyColumns)
    ($KeyColumns | ForEach-Object { ConvertTo-PP365KeyPart (Get-PP365FieldValue $Item $_) }) -join '|'
}

# A list content type is the site content type with 00 and a GUID added, so the site content type
# is the one compared between hubs.
function Get-PP365SiteContentTypeId {
    param([string]$ListContentTypeId)
    $id = ConvertTo-PP365ContentTypeId $ListContentTypeId
    if ($id -match '^(0x[0-9A-F]+)00[0-9A-F]{32}$') { return $Matches[1] }
    $id
}

# Content type IDs as SharePoint writes them: 0x and upper-case hex digits.
function ConvertTo-PP365ContentTypeId {
    param([string]$Id)
    if ($Id -notmatch '^0[xX][0-9A-Fa-f]+$') { return $Id }
    '0x' + $Id.Substring(2).ToUpperInvariant()
}

<#
    Reads the rows of every configuration list on the connected hub. Two passes: first every list's
    items, to know which key each ID has, then the values, with the lookups translated.
    $Inventory is the list inventory from Read-PP365Lists. Gives back one object per list, and
    records a failing list in $State without stopping the others.
#>
function Read-PP365ConfigRows {
    param([object[]]$Inventory, $Context, [System.Collections.IDictionary]$State)
    $config = Get-PP365ConfigLists
    $read = [System.Collections.Generic.List[object]]::new()

    foreach ($definition in $config.lists) {
        $list = $Inventory | Where-Object { $_.stem -ceq $definition.stem } | Select-Object -First 1
        if (-not $list) {
            Add-PP365Warning -State $State -Text "Konfigurasjonslisten $($definition.stem) finnes ikke på huben."
            continue
        }
        try {
            $isLibrary = [bool]$definition.library
            $fields = Get-PP365ReadableFields -Fields @(Get-PnPField -List $list.id) -IsLibrary $isLibrary
            $contentTypes = @{}
            foreach ($contentType in @(Get-PnPContentType -List $list.id)) {
                $contentTypes[(ConvertTo-PP365ContentTypeId "$($contentType.Id.StringValue)")] = "$($contentType.Name)"
            }
            # Ask only for the columns that are kept, so people and secrets are never fetched.
            $requested = @($fields.Kept.Keys) + @('ContentTypeId') + $(if ($isLibrary) { @('FileLeafRef', 'FileRef') } else { @() })
            $items = @(Get-PnPListItem -List $list.id -PageSize 500 -Fields ($requested | Select-Object -Unique))
            $keys = @{}
            foreach ($item in $items) { $keys[[int]$item.Id] = Get-PP365IdentityKey -Item $item -KeyColumns $definition.identityKey }
            $Context.KeysById[$definition.stem] = $keys
            $read.Add([pscustomobject]@{ Definition = $definition; List = $list; Fields = $fields; ContentTypes = $contentTypes; Items = $items; IsLibrary = $isLibrary })
        }
        catch {
            $State.errors.Add([ordered]@{ part = "rows:$($definition.stem)"; message = $_.Exception.Message })
            Write-Host "  [FEIL] Radene i $($definition.stem): $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }

    foreach ($entry in $read) {
        $stem = $entry.Definition.stem
        $idListColumns = @{}
        foreach ($idList in @($config.idListColumns)) {
            if ($entry.Fields.Kept.Contains($idList.column) -and $entry.Fields.Kept.Contains($idList.sameTargetAs)) {
                $idListColumns[$idList.column] = $entry.Fields.Kept[$idList.sameTargetAs]
            }
        }
        $rows = foreach ($item in $entry.Items) {
            $values = [ordered]@{}
            foreach ($name in @($entry.Fields.Kept.Keys | Sort-Object)) {
                $value = Get-PP365FieldValue $item $name
                if (Test-PP365Empty $value) { continue }
                if ($idListColumns.ContainsKey($name)) {
                    $converted = ConvertTo-PP365IdListValue -Value "$value" -TargetField $idListColumns[$name] -OwnStem $stem -Context $Context
                    if ($null -ne $converted) { $values[$name] = $converted; continue }
                    Add-PP365Warning -State $State -Text "$stem, ID $($item.Id), $($name): «$value» er ikke en liste med ID-er og er tatt med som tekst."
                }
                $values[$name] = ConvertTo-PP365RowValue -Value $value -Field $entry.Fields.Kept[$name] -OwnStem $stem -Context $Context
            }
            $row = [ordered]@{ id = [int]$item.Id; key = $Context.KeysById[$stem][[int]$item.Id] }
            $contentTypeId = ConvertTo-PP365ContentTypeId "$((Get-PP365FieldValue $item 'ContentTypeId').StringValue)"
            if ($contentTypeId) {
                $row.contentType = [ordered]@{ id = (Get-PP365SiteContentTypeId $contentTypeId); name = $entry.ContentTypes[$contentTypeId] }
            }
            if ($entry.IsLibrary) { $row.fileRef = ConvertTo-PP365TokenizedText -Text "$(Get-PP365FieldValue $item 'FileRef')" -Context $Context }
            $row.values = $values
            [pscustomobject]$row
        }
        $columns = [ordered]@{}
        foreach ($name in @($entry.Fields.Kept.Keys | Sort-Object)) { $columns[$name] = $entry.Fields.Kept[$name].Type }
        [pscustomobject][ordered]@{
            list            = $stem
            url             = $entry.List.url
            title           = $entry.List.title
            identityKey     = @($entry.Definition.identityKey)
            columns         = $columns
            excludedColumns = @($entry.Fields.Excluded)
            items           = @($rows | Sort-Object { $_.key }, { $_.id })
        }
    }
}
