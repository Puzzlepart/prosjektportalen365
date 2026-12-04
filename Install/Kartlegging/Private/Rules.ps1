# The rule catalog: rules are data in Rules/*.json, rule types are the functions below, named
# Invoke-PP365RuleType<Type>. A rule type gets the context and the rule's params, and gives back the
# affected items; the engine turns a non-empty result into a finding.

function Get-PP365Rules {
    param([string]$Folder = (Join-Path $script:ToolRoot 'Rules'))
    foreach ($file in @(Get-ChildItem -LiteralPath $Folder -Filter '*.json' | Sort-Object Name)) {
        foreach ($rule in @((Get-Content -Raw -LiteralPath $file.FullName | ConvertFrom-Json -AsHashtable -Depth 32).rules)) {
            $rule.file = $file.Name
            $rule
        }
    }
}

# A rule applies when the upgrade crosses its version: from < introducedIn <= to, as the gates in
# PreInstallUpgrade.ps1 and PostInstallUpgrade.ps1 ($PreviousVersion -lt [version]"x"). A rule with
# when = everyUpgrade applies to every Install.ps1 -Upgrade. fixedIn ends it.
function Test-PP365RuleApplies {
    param([System.Collections.IDictionary]$Rule, [version]$From, [version]$To)
    if ($Rule.fixedIn -and $To -ge [version]$Rule.fixedIn) { return $false }
    # since: an every-upgrade step that came with a version, for upgrades to it or later.
    if ($Rule.since -and $To -lt [version]$Rule.since) { return $false }
    if ($Rule.when -eq 'everyUpgrade') { return $true }
    if (-not $Rule.introducedIn) { return $false }
    $introduced = [version]$Rule.introducedIn
    $From -lt $introduced -and $To -ge $introduced
}

function Format-PP365RuleText {
    param([string]$Text, [System.Collections.IDictionary]$Values)
    if (-not $Text) { return $Text }
    [regex]::Replace($Text, '\{([A-Za-z]+)\}', {
            param($match)
            $name = $match.Groups[1].Value
            if ($Values.Contains($name)) { "$($Values[$name])" } else { $match.Value }
        }.GetNewClosure())
}

<#
.SYNOPSIS
    Kjører regelkatalogen for en oppgradering og gir tilbake funnene.

.PARAMETER Context
    Tenant, Repo, From (standarden i fraversjonen), To (standarden i tilversjonen), FromVersion,
    ToVersion og History (ressurshistorikken).
#>
function Invoke-PP365UpgradeRules {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][System.Collections.IDictionary]$Context,
        [string]$RulesFolder = (Join-Path $script:ToolRoot 'Rules')
    )
    $from = [version](ConvertTo-PP365Version $Context.FromVersion)
    $to = [version](ConvertTo-PP365Version $Context.ToVersion)
    if (-not $Context.Repo) { $Context.Repo = New-PP365EmptyModel -Kind 'repo' }
    $findings = [System.Collections.Generic.List[object]]::new()
    $checked = [System.Collections.Generic.List[object]]::new()
    $rules = @(Get-PP365Rules -Folder $RulesFolder | Where-Object { Test-PP365RuleApplies -Rule $_ -From $from -To $to })

    # The scripts change rows before the template is applied (PreInstallUpgrade.ps1 gives benefit rows
    # new titles and categories). The generic rules, which read what the template does, see the hub
    # as it is after those steps; the version rules see it as it is now.
    $templateContext = @{} + $Context
    $transforms = @($rules | Where-Object { $_.type -eq 'Transform' })
    if ($transforms.Count -gt 0) {
        $templateContext.Tenant = Copy-PP365Model $Context.Tenant
        foreach ($rule in $transforms) {
            $changed = Invoke-PP365Transform -Model $templateContext.Tenant -Transforms @($rule.params.transforms)
            $checked.Add([ordered]@{ id = $rule.id; title = $rule.title; outcome = 'transform'; count = $changed })
        }
    }

    foreach ($rule in @($rules | Where-Object { $_.type -ne 'Transform' })) {
        $command = Get-Command "Invoke-PP365RuleType$($rule.type)" -CommandType Function -ErrorAction SilentlyContinue
        if (-not $command) { throw "Regelen $($rule.id) bruker regeltypen $($rule.type), som ikke finnes." }
        $params = if ($rule.params) { $rule.params } else { @{} }
        # A rule that needs a part the export lacks is not checked, and says so, rather than passing.
        $missing = @(Get-PP365RuleRequirements -Rule $rule | Where-Object { -not (Test-PP365Available -Model $Context.Tenant -Part $_) })
        if ($missing.Count -gt 0) {
            $checked.Add([ordered]@{ id = $rule.id; title = $rule.title; outcome = 'notChecked'; missing = $missing })
            continue
        }
        $ruleContext = if ("$($rule.id)" -like 'generic/*') { $templateContext } else { $Context }
        try {
            $result = & $command -Context $ruleContext -Params $params
        }
        catch {
            $checked.Add([ordered]@{ id = $rule.id; title = $rule.title; outcome = 'error'; message = $_.Exception.Message })
            continue
        }
        $items = @($result.items | Where-Object { $_ })
        $checked.Add([ordered]@{ id = $rule.id; title = $rule.title; outcome = $(if ($items.Count) { 'finding' } else { 'none' }); count = $items.Count })
        if ($items.Count -eq 0) { continue }
        $values = [ordered]@{ count = $items.Count; items = (($items | Select-Object -First 8) -join '; ') + $(if ($items.Count -gt 8) { "; og $($items.Count - 8) til" }) }
        if ($result.values) { foreach ($key in $result.values.Keys) { $values[$key] = $result.values[$key] } }
        # The report shows the items as a list, so its summary leaves them out of the text; a notice
        # has its one item as the text.
        $isNotice = $rule.type -eq 'Notice'
        $summary = if ($isNotice) { Format-PP365RuleText $rule.consequence $values } else { Format-PP365RuleText ($rule.consequence -replace '[:\s]*\{items\}\.?', '.') $values }
        $findings.Add([ordered]@{
                id          = $rule.id
                title       = Format-PP365RuleText $rule.title $values
                phase       = $rule.phase
                severity    = $rule.severity
                notice      = $isNotice
                summary     = $summary
                consequence = Format-PP365RuleText $rule.consequence $values
                fix         = Format-PP365RuleText $rule.fix $values
                items       = $items
                source      = @($rule.source)
            })
    }
    [ordered]@{
        schema      = 'pp365-kartlegging/findings@1'
        fromVersion = "$from"
        toVersion   = "$to"
        findings    = @($findings)
        checked     = @($checked)
    }
}

# The parts of an export each rule type reads: lists, rows, files, termSets, installLog, and
# structure:<Handler> for the hub's PnP template.
$script:RuleTypeRequirements = @{
    RowsMissingUpgradeKey       = @('rows')
    RowsReturnByKey             = @('rows')
    StandardRowsOverwritten     = @('rows')
    FixedLookupMismatch         = @('rows')
    RowsRemovedFromStandard     = @('rows')
    StandardChangesNotApplied   = @('rows')
    RowValue                    = @('rows')
    DuplicateRows               = @('rows')
    MissingRow                  = @('rows')
    CustomLinksToMissingTargets = @('files')
    FileLinks                   = @('files')
    StandardFilesChanged        = @('files')
    CustomTypesUseRemovedFields = @('structure:ContentTypes')
    StandardValueRenamed        = @('structure:Fields')
    FieldChoices                = @('structure:Fields')
    TermSetIdConflict           = @('termSets')
    TermSetConflict             = @('termSets')
    HubNavigationReset          = @('structure:Navigation', 'structure:WebSettings')
    NavigationLink              = @('structure:Navigation')
    PageExists                  = @('structure:PageContents')
    PagesWithWebPart            = @('structure:PageContents')
    ListHasContent              = @('lists')
    ListTitle                   = @('lists')
    InstallLogCheck             = @('installLog')
}

function Get-PP365RuleRequirements {
    param([System.Collections.IDictionary]$Rule)
    if ($Rule.type -eq 'Notice' -and $Rule.params -and $Rule.params.requires) {
        switch ($Rule.params.requires.kind) {
            'list' { return @('lists') }
            'page' { return @('structure:PageContents') }
            'field' { return @('structure:Fields') }
        }
    }
    @($script:RuleTypeRequirements[$Rule.type] | Where-Object { $_ })
}

# A model without source.available (made by hand, or from an export before the tool recorded it)
# counts as having every part.
function Test-PP365Available {
    param([System.Collections.IDictionary]$Model, [string]$Part)
    if (-not $Model.source -or -not $Model.source.Contains('available') -or $null -eq $Model.source.available) { return $true }
    $Part -in @($Model.source.available)
}

$script:PartLabels = @{
    lists                    = 'listene'
    rows                     = 'radene i konfigurasjonslistene'
    files                    = 'prosjektmalene og tilleggene'
    termSets                 = 'termsettene'
    installLog               = 'installasjonsloggen'
    'structure:Fields'       = 'kolonnene i PnP-malen'
    'structure:ContentTypes' = 'innholdstypene i PnP-malen'
    'structure:Lists'        = 'listene i PnP-malen'
    'structure:Navigation'   = 'menyen i PnP-malen'
    'structure:PageContents' = 'sidene i PnP-malen'
    'structure:CustomActions' = 'de egendefinerte handlingene i PnP-malen'
    'structure:WebSettings'  = 'innstillingene i PnP-malen'
}

function Copy-PP365Model {
    param([System.Collections.IDictionary]$Model)
    (ConvertTo-Json -InputObject $Model -Depth 64 -Compress) | ConvertFrom-Json -AsHashtable -Depth 64
}

<#
    Applies the row changes of an upgrade step to a model: params.transforms is a list of
    { list, keyPattern, keyReplace, set }. A row whose key matches keyPattern (a regular expression)
    gets the key keyReplace ($1 for groups) and the column values in set. Gives back the number of rows.
#>
function Invoke-PP365Transform {
    param([System.Collections.IDictionary]$Model, [object[]]$Transforms)
    $count = 0
    foreach ($transform in $Transforms) {
        if (-not $Model.rows.Contains($transform.list)) { continue }
        foreach ($row in @($Model.rows[$transform.list].items)) {
            $key = "$($row.key)"
            if ($key -notmatch $transform.keyPattern) { continue }
            $row.key = [regex]::Replace($key, $transform.keyPattern, $transform.keyReplace)
            if ($transform.set) { foreach ($column in $transform.set.Keys) { $row.values[$column] = $transform.set[$column] } }
            $count++
        }
    }
    $count
}

# A transform gives no finding; the engine applies it before the template rules (Invoke-PP365Transform).
function Invoke-PP365RuleTypeTransform {
    param($Context, $Params)
    @{ items = @() }
}

#region Helpers for rule types
function Get-PP365RowSet {
    param([System.Collections.IDictionary]$Model, [string]$Stem)
    if ($Model.rows.Contains($Stem)) { return @($Model.rows[$Stem].items) }
    @()
}

function Get-PP365RowValueText {
    param($Row, [string]$Column)
    ConvertTo-PP365CompareText $Row.values[$Column]
}

# The value a resource key had in a version, from the history.
function Get-PP365ResourceValueAt {
    param($History, [string]$Language, [string]$Key, [version]$Version)
    foreach ($entry in @($History.languages[$Language][$Key])) {
        if ([version]$entry.from -le $Version -and [version]$entry.to -ge $Version) { return $entry.value }
    }
    $null
}

# Every display text in a model, with where it is: column names and descriptions, content type names,
# list titles, page titles, navigation titles. Used to find texts the upgrade renames.
function Get-PP365DisplayTexts {
    param([System.Collections.IDictionary]$Model, [string]$Prefix)
    foreach ($name in $Model.siteFields.Keys) {
        $field = $Model.siteFields[$name]
        if ($field.displayName) { [pscustomobject]@{ Text = "$($field.displayName)".Trim(); Where = "$($Prefix)kolonnen $name" } }
        if ($field.description) { [pscustomobject]@{ Text = "$($field.description)".Trim(); Where = "$($Prefix)beskrivelsen av $name" } }
    }
    foreach ($id in $Model.contentTypes.Keys) { [pscustomobject]@{ Text = "$($Model.contentTypes[$id].name)".Trim(); Where = "$($Prefix)innholdstypen $id" } }
    foreach ($key in $Model.lists.Keys) {
        $list = $Model.lists[$key]
        if ($list.title) { [pscustomobject]@{ Text = "$($list.title)".Trim(); Where = "$($Prefix)listen $($list.url)" } }
        foreach ($view in @($list.views.Keys)) { [pscustomobject]@{ Text = "$view".Trim(); Where = "$($Prefix)visningen $view i $($list.url)" } }
        foreach ($fieldName in @($list.fields.Keys)) {
            $field = $list.fields[$fieldName]
            if ($field.displayName) { [pscustomobject]@{ Text = "$($field.displayName)".Trim(); Where = "$($Prefix)kolonnen $fieldName i $($list.url)" } }
        }
    }
    if ($Model.Contains('listInventory')) {
        foreach ($key in $Model.listInventory.Keys) { [pscustomobject]@{ Text = "$($Model.listInventory[$key].title)".Trim(); Where = "$($Prefix)listen $($Model.listInventory[$key].url)" } }
    }
    foreach ($name in $Model.pages.Keys) { if ($Model.pages[$name].title) { [pscustomobject]@{ Text = "$($Model.pages[$name].title)".Trim(); Where = "$($Prefix)siden $name" } } }
    foreach ($node in @($Model.navigation.quickLaunch) + @($Model.navigation.topNavigation)) {
        if ($node.title) { [pscustomobject]@{ Text = "$($node.title)".Trim(); Where = "$($Prefix)menypunktet $($node.title)" } }
    }
}
#endregion

#region Generic rule types: read from the difference between the two standards
# F1: rows the template finds on a key column the tenant's row lacks, so the upgrade adds them again.
function Invoke-PP365RuleTypeRowsMissingUpgradeKey {
    param($Context, $Params)
    $items = foreach ($stem in $Context.To.rows.Keys) {
        $toSet = $Context.To.rows[$stem]
        $keyColumn = "$($toSet.keyColumn)"
        if (-not $keyColumn -or $keyColumn -in @($toSet.identityKey)) { continue }
        $tenantRows = Get-PP365RowSet $Context.Tenant $stem
        foreach ($toRow in @($toSet.items)) {
            $expected = Get-PP365RowValueText $toRow $keyColumn
            if (-not $expected) { continue }
            if ($tenantRows | Where-Object { (Get-PP365RowValueText $_ $keyColumn) -eq $expected }) { continue }
            foreach ($tenantRow in @($tenantRows | Where-Object { "$($_.key)" -eq "$($toRow.key)" })) {
                $actual = Get-PP365RowValueText $tenantRow $keyColumn
                "$($stem): «$($toRow.key -replace '\|', ' / ')» (ID $($tenantRow.id)) har $(if ($actual) { "$keyColumn «$actual»" } else { "ikke $keyColumn" }), standarden har «$expected»"
            }
        }
    }
    @{ items = @($items) }
}

# Standard rows the customer has deleted or renamed, which a template keyed on that column puts back.
function Invoke-PP365RuleTypeRowsReturnByKey {
    param($Context, $Params)
    $items = foreach ($stem in $Context.To.rows.Keys) {
        $toSet = $Context.To.rows[$stem]
        if ($toSet.updateBehavior -ne 'Skip' -or -not $Context.Tenant.rows.Contains($stem)) { continue }
        $keyColumn = if ($toSet.keyColumn) { "$($toSet.keyColumn)" } else { 'Title' }
        $tenantRows = @(Get-PP365RowSet $Context.Tenant $stem)
        $tenantValues = @($tenantRows | ForEach-Object { Get-PP365RowValueText $_ $keyColumn })
        $tenantIdentities = @($tenantRows | ForEach-Object { "$($_.key)" })
        $fromKeys = @(Get-PP365RowSet $Context.From $stem | ForEach-Object { Get-PP365RowValueText $_ $keyColumn })
        foreach ($toRow in @($toSet.items)) {
            $value = Get-PP365RowValueText $toRow $keyColumn
            # A row that is there without the key value is the rule rowsMissingUpgradeKey.
            if ($value -and $value -notin $tenantValues -and $value -in $fromKeys -and "$($toRow.key)" -notin $tenantIdentities) { "$($stem): «$value»" }
        }
    }
    @{ items = @($items) }
}

# Standard rows the template overwrites (UpdateBehavior Overwrite) where the customer has changed a
# column the template sets.
function Invoke-PP365RuleTypeStandardRowsOverwritten {
    param($Context, $Params)
    $items = foreach ($stem in $Context.To.rows.Keys) {
        $toSet = $Context.To.rows[$stem]
        if ($toSet.updateBehavior -ne 'Overwrite') { continue }
        $keyColumn = if ($toSet.keyColumn) { "$($toSet.keyColumn)" } else { 'Title' }
        $tenantRows = Get-PP365RowSet $Context.Tenant $stem
        $fromRows = Get-PP365RowSet $Context.From $stem
        foreach ($toRow in @($toSet.items)) {
            $keyValue = Get-PP365RowValueText $toRow $keyColumn
            $tenantRow = $tenantRows | Where-Object { (Get-PP365RowValueText $_ $keyColumn) -eq $keyValue } | Select-Object -First 1
            if (-not $tenantRow) { continue }
            $fromRow = $fromRows | Where-Object { (Get-PP365RowValueText $_ $keyColumn) -eq $keyValue } | Select-Object -First 1
            $changed = foreach ($column in $toRow.values.Keys) {
                if ((Test-PP365IdLookup $toRow.values[$column]) -or -not (Test-PP365ColumnRead $Context.Tenant $stem $column)) { continue }
                $actual = Get-PP365RowValueText $tenantRow $column
                $baseline = if ($fromRow) { Get-PP365RowValueText $fromRow $column } else { Get-PP365RowValueText $toRow $column }
                if ($tenantRow.values[$column] -is [bool]) { $baseline = "$($baseline -match '^(1|true)$')".ToLowerInvariant() }
                if ($actual -ne $baseline) { "$column «$actual»" }
            }
            if ($changed) { "$($stem): «$keyValue»: $(@($changed) -join ', ')" }
        }
    }
    @{ items = @($items) }
}

# Standard rows that got another title in the new version (Alle program became Alle programmer):
# the hub keeps the old row, and the new one is added beside it. A pair is an old row only in the
# earlier standard and a new row only in the new one, with the same start (at least 6 letters).
function Invoke-PP365RuleTypeRowsRemovedFromStandard {
    param($Context, $Params)
    $items = foreach ($stem in $Context.From.rows.Keys) {
        if (-not $Context.To.rows.Contains($stem) -or -not $Context.Tenant.rows.Contains($stem)) { continue }
        $fromKeys = @(Get-PP365RowSet $Context.From $stem | ForEach-Object { "$($_.key)" })
        $toKeys = @(Get-PP365RowSet $Context.To $stem | ForEach-Object { "$($_.key)" })
        $tenantKeys = @(Get-PP365RowSet $Context.Tenant $stem | ForEach-Object { "$($_.key)" })
        $added = @($toKeys | Where-Object { $_ -notin $fromKeys -and $_ -notin $tenantKeys })
        foreach ($old in @($fromKeys | Where-Object { $_ -notin $toKeys -and $_ -in $tenantKeys })) {
            $prefix = ($old -split '\|')[0]
            $new = $added | Where-Object {
                $candidate = ($_ -split '\|')[0]
                $length = [Math]::Min($prefix.Length, $candidate.Length)
                $length -ge 6 -and ($candidate.StartsWith($prefix, [StringComparison]::OrdinalIgnoreCase) -or $prefix.StartsWith($candidate, [StringComparison]::OrdinalIgnoreCase))
            } | Select-Object -First 1
            if ($new) { "$($stem): «$($old -replace '\|', ' / ')» står igjen ved siden av nye «$($new -replace '\|', ' / ')»" }
        }
    }
    @{ items = @($items) }
}

# Changes the new version makes to standard rows in lists the template only adds to (Skip): the hub
# still has the old standard value and never gets the new one.
function Invoke-PP365RuleTypeStandardChangesNotApplied {
    param($Context, $Params)
    $items = foreach ($stem in $Context.To.rows.Keys) {
        $toSet = $Context.To.rows[$stem]
        if ($toSet.updateBehavior -ne 'Skip' -or -not $Context.From.rows.Contains($stem) -or -not $Context.Tenant.rows.Contains($stem)) { continue }
        $fromRows = Get-PP365RowSet $Context.From $stem
        $tenantRows = Get-PP365RowSet $Context.Tenant $stem
        foreach ($toRow in @($toSet.items)) {
            $fromRow = $fromRows | Where-Object { "$($_.key)" -eq "$($toRow.key)" } | Select-Object -First 1
            $tenantRow = $tenantRows | Where-Object { "$($_.key)" -eq "$($toRow.key)" } | Select-Object -First 1
            if (-not $fromRow -or -not $tenantRow) { continue }
            $columns = foreach ($column in $toRow.values.Keys) {
                if ((Test-PP365IdLookup $toRow.values[$column]) -or -not (Test-PP365ColumnRead $Context.Tenant $stem $column)) { continue }
                $old = Get-PP365RowValueText $fromRow $column
                $new = Get-PP365RowValueText $toRow $column
                if ($old -ceq $new) { continue }
                $actual = Get-PP365RowValueText $tenantRow $column
                if ($tenantRow.values[$column] -is [bool]) { $old = "$($old -match '^(1|true)$')".ToLowerInvariant(); $new = "$($new -match '^(1|true)$')".ToLowerInvariant() }
                if ($old -ne $new -and $actual -eq $old) { $column }
            }
            if ($columns) { "$($stem): «$($toRow.key -replace '\|', ' / ')»: $(@($columns) -join ', ')" }
        }
    }
    @{ items = @($items) }
}

# F2: rows the upgrade adds with lookups to fixed row IDs, where the row with that ID on this hub is
# not the one a new hub has there.
function Invoke-PP365RuleTypeFixedLookupMismatch {
    param($Context, $Params)
    $items = foreach ($stem in $Context.To.rows.Keys) {
        $toSet = $Context.To.rows[$stem]
        if (-not $Context.Tenant.rows.Contains($stem)) { continue }
        $keyColumn = if ($toSet.keyColumn) { "$($toSet.keyColumn)" } else { 'Title' }
        $tenantRows = Get-PP365RowSet $Context.Tenant $stem
        $tenantKeys = @($tenantRows | ForEach-Object { Get-PP365RowValueText $_ $keyColumn })
        $fromKeys = @(Get-PP365RowSet $Context.From $stem | ForEach-Object { "$($_.key)" })
        foreach ($toRow in @($toSet.items)) {
            if ((Get-PP365RowValueText $toRow $keyColumn) -in $tenantKeys) { continue }
            # A row the earlier standard had too was written for the order rows had then; a row new in
            # this version was written for a new hub in it.
            $rowIsNew = "$($toRow.key)" -notin $fromKeys
            foreach ($column in $toRow.values.Keys) {
                $value = $toRow.values[$column]
                if (-not (Test-PP365IdLookup $value)) { continue }
                foreach ($lookup in @($value)) {
                    $target = "$($lookup.list)"
                    if (-not $Context.Tenant.rows.Contains($target)) { continue }
                    $targetRows = Get-PP365RowSet $Context.Tenant $target
                    $here = $targetRows | Where-Object { [int]$_.id -eq [int]$lookup.id } | Select-Object -First 1
                    $fresh = Get-PP365RowSet $Context.To $target | Where-Object { [int]$_.position -eq [int]$lookup.id } | Select-Object -First 1
                    $earlier = Get-PP365RowSet $Context.From $target | Where-Object { [int]$_.position -eq [int]$lookup.id } | Select-Object -First 1
                    $hereKey = if ($here) { "$($here.key)" } else { $null }
                    $freshKey = if ($fresh) { "$($fresh.key)" } else { $null }
                    $earlierKey = if ($earlier) { "$($earlier.key)" } else { $null }
                    $label = "$($stem): «$($toRow.key -replace '\|', ' / ')», $column ID $($lookup.id)"
                    if (-not $here) {
                        "$label peker på en rad som ikke finnes på huben (på en ny hub er det «$($freshKey -replace '\|', ' / ')»)"
                        continue
                    }
                    $fromTargetKeys = @(Get-PP365RowSet $Context.From $target | ForEach-Object { "$($_.key)" })
                    $freshIsNew = $freshKey -and $freshKey -notin $fromTargetKeys -and -not ($targetRows | Where-Object { "$($_.key)" -eq $freshKey })
                    if ($rowIsNew -and $freshIsNew) {
                        "$label er «$($hereKey -replace '\|', ' / ')» her. Malen mener «$($freshKey -replace '\|', ' / ')», som kommer med oppgraderingen og får en annen ID"
                        continue
                    }
                    # Otherwise only a row that is neither the one a new hub has there nor the one the
                    # earlier template had there. The part before | is compared, since an upgrade step
                    # can move a row to another category.
                    $first = { param($k) "$k".Split('|')[0] }
                    if ((& $first $hereKey) -ne (& $first $freshKey) -and (& $first $hereKey) -ne (& $first $earlierKey)) {
                        "$label er «$($hereKey -replace '\|', ' / ')» her, men «$($freshKey -replace '\|', ' / ')» på en ny hub og «$($earlierKey -replace '\|', ' / ')» i $($Context.FromVersion)"
                    }
                }
            }
        }
    }
    @{ items = @($items) }
}

# F3: links in the customer's extensions and project templates to pages and lists a new project in
# the earlier version got, but no longer gets.
function Invoke-PP365RuleTypeCustomLinksToMissingTargets {
    param($Context, $Params)
    $targets = {
        param($Model)
        @($Model.files.Keys | Where-Object { $_ -like 'ProjectTemplates/*' } | ForEach-Object { @($Model.files[$_].pages) + @($Model.files[$_].lists) } | Where-Object { $_ })
    }
    $before = & $targets $Context.From
    $after = & $targets $Context.To
    $removed = @($before | Where-Object { $_ -notin $after } | Select-Object -Unique)
    $standardFiles = @($Context.From.files.Keys) + @($Context.To.files.Keys)
    $sources = [ordered]@{}
    foreach ($name in $Context.Repo.files.Keys) { $sources["repo:$name"] = $Context.Repo.files[$name] }
    foreach ($name in $Context.Tenant.files.Keys) { if ($name -notin $standardFiles) { $sources["tenant:$name"] = $Context.Tenant.files[$name] } }
    $items = foreach ($label in $sources.Keys) {
        $file = $sources[$label]
        $own = @($file.pages) + @($file.lists)
        foreach ($link in @($file.links)) {
            if ($link -in $removed -and $link -notin $own) {
                $where = if ($label -like 'repo:*') { "repoet ($($file.source))" } else { "huben ($($label.Substring(7)))" }
                "$($link) i $where"
            }
        }
    }
    @{ items = @($items | Select-Object -Unique) }
}

# F4: data rows in the customer's templates with UpdateBehavior Overwrite. PnP applies data rows
# even when the template runs without the Lists handler.
function Invoke-PP365RuleTypeCustomTemplateOverwritesRows {
    param($Context, $Params)
    $items = foreach ($stem in $Context.Repo.rows.Keys) {
        $set = $Context.Repo.rows[$stem]
        if ($set.updateBehavior -ne 'Overwrite') { continue }
        $keys = @($set.items | ForEach-Object { "$($_.key)" })
        "$($set.source): $stem, $($keys.Count) rader ($(($keys | Select-Object -First 5) -join ', ')$(if ($keys.Count -gt 5) { ', …' }))"
    }
    @{ items = @($items) }
}

# F5: columns the customer's content types use that the standard in the new version no longer has.
# A hub that is upgraded keeps them; a new hub does not have them.
function Invoke-PP365RuleTypeCustomTypesUseRemovedFields {
    param($Context, $Params)
    $types = [ordered]@{}
    foreach ($id in $Context.Repo.contentTypes.Keys) { $types[$id] = $Context.Repo.contentTypes[$id] }
    # The tenant's own content types: not in either standard (an older standard type, such as the
    # 1.10.0 chart types, is the product's, not the customer's).
    foreach ($id in $Context.Tenant.contentTypes.Keys) { if (-not $Context.To.contentTypes.Contains($id) -and -not $Context.From.contentTypes.Contains($id) -and -not $types.Contains($id)) { $types[$id] = $Context.Tenant.contentTypes[$id] } }
    $builtIn = @('Title', 'ContentType', 'ContentTypeId', 'FileLeafRef', 'Name', 'LinkTitle')
    $items = foreach ($id in $types.Keys) {
        $missing = @($types[$id].fieldLinks | ForEach-Object { "$($_.field)" } | Where-Object {
                $_ -notin $builtIn -and -not $Context.To.siteFields.Contains($_) -and -not $Context.Repo.siteFields.Contains($_) -and $Context.From.siteFields.Contains($_)
            })
        if ($missing.Count) { "$($types[$id].name) ($id): $($missing -join ', ')" }
    }
    @{ items = @($items) }
}

# F7: standard texts the new version renames, which the hub or the sample sites still have. The
# upgrade gives only new sites the new texts.
function Invoke-PP365RuleTypeStandardValueRenamed {
    param($Context, $Params)
    if (-not $Context.History) { return @{ items = @() } }
    $language = if ($Context.Tenant.source.language) { "$($Context.Tenant.source.language)" } else { 'nb-NO' }
    $from = [version](ConvertTo-PP365Version $Context.FromVersion)
    $to = [version](ConvertTo-PP365Version $Context.ToVersion)
    $renamed = @{}
    foreach ($key in $Context.History.languages[$language].Keys) {
        $old = Get-PP365ResourceValueAt $Context.History $language $key $from
        $new = Get-PP365ResourceValueAt $Context.History $language $key $to
        if ($old -and $new -and $old -cne $new -and -not $renamed.ContainsKey($old.Trim())) { $renamed[$old.Trim()] = [pscustomobject]@{ Key = $key; New = $new } }
    }
    # Texts the earlier version's project templates wrote straight into the JSON (the menu item
    # «Gevinstarbeid» in 1.10.0), which the new version's templates do not have.
    $newTexts = @($Context.To.files.Keys | ForEach-Object { @($Context.To.files[$_].texts) } | Where-Object { $_ })
    foreach ($name in @($Context.From.files.Keys | Where-Object { $_ -like 'ProjectTemplates/*' -or $_ -like 'ProjectExtensions/*' })) {
        foreach ($text in @($Context.From.files[$name].texts | Where-Object { $_ })) {
            if ($text -notin $newTexts -and -not $renamed.ContainsKey($text)) { $renamed[$text] = [pscustomobject]@{ Key = $name; New = $null } }
        }
    }
    $texts = @(Get-PP365DisplayTexts -Model $Context.Tenant -Prefix 'huben: ')
    foreach ($site in $Context.Tenant.sites.Keys) { $texts += @(Get-PP365DisplayTexts -Model $Context.Tenant.sites[$site] -Prefix "$($site): ") }
    $items = foreach ($text in $texts) {
        if ($renamed.ContainsKey($text.Text)) {
            $new = $renamed[$text.Text].New
            if ($new) { "«$($text.Text)» blir «$new» ($($text.Where))" } else { "«$($text.Text)» er ikke en standardtekst i $($Context.ToVersion) lenger ($($text.Where))" }
        }
    }
    @{ items = @($items | Select-Object -Unique); values = @{ renamedKeys = $renamed.Count } }
}

# Term sets the new version creates with an ID that the term store has in another term group. The
# upgrade stops on them.
function Invoke-PP365RuleTypeTermSetIdConflict {
    param($Context, $Params)
    $items = foreach ($set in @($Context.To.termSets)) {
        $existing = @($Context.Tenant.termSets | Where-Object { "$($_.id)" -eq "$($set.id)" })
        foreach ($other in $existing) {
            if ("$($other.groupId)" -ne "$($set.groupId)" -and "$($other.group)" -ne "$($set.group)") {
                "$($set.name) ($($set.id)) ligger i termgruppen «$($other.group)», ikke «$($set.group)»"
            }
        }
    }
    @{ items = @($items) }
}
#endregion

#region Rule types with params: what the upgrade scripts do outside the template
# The hub's quick launch and welcome page, which Install.ps1 and the template reset.
function Invoke-PP365RuleTypeHubNavigationReset {
    param($Context, $Params)
    $items = [System.Collections.Generic.List[string]]::new()
    $nodes = @($Context.Tenant.navigation.quickLaunch)
    if ($nodes.Count -gt 0) { $items.Add("Hurtigstartmenyen har $($nodes.Count) punkter: $(($nodes | ForEach-Object { $_.title }) -join ', ')") }
    $welcome = "$($Context.Tenant.webSettings.WelcomePage)"
    $standard = if ($Context.To.webSettings.WelcomePage) { "$($Context.To.webSettings.WelcomePage)" } else { 'SitePages/Home.aspx' }
    if ($welcome -and $welcome -ne $standard) { $items.Add("Velkomstsiden er $welcome, ikke $standard") }
    @{ items = @($items) }
}

# Lists the upgrade deletes or empties, with how many items they have on this hub.
function Invoke-PP365RuleTypeListHasContent {
    param($Context, $Params)
    $inventory = if ($Context.Tenant.Contains('listInventory')) { $Context.Tenant.listInventory } else { @{} }
    $items = foreach ($list in @($Params.lists)) {
        $key = if ($inventory.Contains($list)) { $list } else { $inventory.Keys | Where-Object { "$($inventory[$_].url)" -eq $list -or (ConvertTo-PP365AsciiUrlKey $inventory[$_].url) -eq (ConvertTo-PP365AsciiUrlKey $list) } | Select-Object -First 1 }
        if (-not $key) { continue }
        $count = [int]$inventory[$key].itemCount
        if ($count -gt 0 -or $Params.reportEmpty) { "$($inventory[$key].url) ($count elementer)" }
    }
    @{ items = @($items) }
}

# Pages the upgrade removes or rebuilds, when the hub has them.
function Invoke-PP365RuleTypePageExists {
    param($Context, $Params)
    $pages = @($Context.Tenant.pages.Keys)
    $items = foreach ($page in @($Params.pages)) {
        $match = $pages | Where-Object { $_ -eq $page -or (ConvertTo-PP365AsciiUrlKey $_) -eq (ConvertTo-PP365AsciiUrlKey $page) } | Select-Object -First 1
        if ($match) { "SitePages/$match" }
    }
    @{ items = @($items) }
}

# A value in a configuration row: params list, key (a wildcard pattern, default *), column and match
# (a regular expression the value must match to give a finding); excludeKeys leaves rows out.
function Invoke-PP365RuleTypeRowValue {
    param($Context, $Params)
    $pattern = if ($Params.key) { "$($Params.key)" } else { '*' }
    $items = foreach ($row in @(Get-PP365RowSet $Context.Tenant $Params.list | Where-Object { "$($_.key)" -like $pattern })) {
        if (Test-PP365KeyMatch "$($row.key)" @($Params.excludeKeys)) { continue }
        $value = Get-PP365RowValueText $row $Params.column
        if ($value -match $Params.match) { "$($Params.list): «$($row.key -replace '\|', ' / ')», $($Params.column) = «$value»" }
    }
    @{ items = @($items) }
}

# More than one row with the same key, which a script indexes as one row and stops on; with
# requirePresent also a key that is missing.
function Invoke-PP365RuleTypeDuplicateRows {
    param($Context, $Params)
    if (-not $Context.Tenant.rows.Contains($Params.list)) { return @{ items = @() } }
    $rows = @(Get-PP365RowSet $Context.Tenant $Params.list | Where-Object { "$($_.key)" -like "$($Params.key)" })
    $items = @()
    if ($rows.Count -gt 1) { $items += "$($Params.list): $($rows.Count) rader med «$($Params.key)» (ID $(($rows | ForEach-Object { $_.id }) -join ', '))" }
    if ($rows.Count -eq 0 -and $Params.requirePresent) { $items += "$($Params.list): «$($Params.key)» finnes ikke" }
    @{ items = $items }
}

# A row the upgrade adds when it is missing, with a value the customer should choose first.
function Invoke-PP365RuleTypeMissingRow {
    param($Context, $Params)
    if (-not $Context.Tenant.rows.Contains($Params.list)) { return @{ items = @() } }
    if (@(Get-PP365RowSet $Context.Tenant $Params.list | Where-Object { "$($_.key)" -like "$($Params.key)" }).Count -gt 0) { return @{ items = @() } }
    @{ items = @("$($Params.list): «$($Params.key)» finnes ikke") }
}

# A term set an upgrade step creates: its ID in another term group, a set with its name in its group
# but another ID, or its term group with another ID. checkId = false leaves the ID to the generic rule.
function Invoke-PP365RuleTypeTermSetConflict {
    param($Context, $Params)
    $sets = @($Context.Tenant.termSets)
    if ($sets.Count -eq 0) { return @{ items = @() } }
    $items = [System.Collections.Generic.List[string]]::new()
    if ($Params.checkId -ne $false) {
        foreach ($other in @($sets | Where-Object { "$($_.id)" -eq "$($Params.id)" -and "$($_.group)" -ne "$($Params.group)" })) { $items.Add("$($Params.name) ($($Params.id)) ligger i termgruppen «$($other.group)»") }
    }
    foreach ($other in @($sets | Where-Object { "$($_.name)" -eq "$($Params.name)" -and "$($_.group)" -eq "$($Params.group)" -and "$($_.id)" -ne "$($Params.id)" })) { $items.Add("Termgruppen «$($Params.group)» har et annet termsett som heter $($Params.name) ($($other.id))") }
    if ($Params.groupId) {
        foreach ($other in @($sets | Where-Object { "$($_.group)" -eq "$($Params.group)" -and "$($_.groupId)" -and "$($_.groupId)" -ne "$($Params.groupId)" } | Select-Object -First 1)) { $items.Add("Termgruppen «$($Params.group)» har ID $($other.groupId), ikke $($Params.groupId)") }
    }
    @{ items = @($items) }
}

# Navigation nodes on the hub whose address matches params.pattern.
function Invoke-PP365RuleTypeNavigationLink {
    param($Context, $Params)
    $items = foreach ($location in 'topNavigation', 'quickLaunch') {
        foreach ($node in @($Context.Tenant.navigation[$location])) {
            foreach ($candidate in @($node) + @($node.children)) {
                if ($candidate -and "$($candidate.url)" -match $Params.pattern) { "$(@{ topNavigation = 'Toppmenyen'; quickLaunch = 'Hurtigstartmenyen' }[$location]): «$($candidate.title)» → $($candidate.url)" }
            }
        }
    }
    @{ items = @($items) }
}

# Links in the customer's files (repo, and the hub's own extensions and templates) that match
# params.pattern.
function Invoke-PP365RuleTypeFileLinks {
    param($Context, $Params)
    $standardFiles = @($Context.From.files.Keys) + @($Context.To.files.Keys)
    $items = foreach ($pair in @(@('repoet', $Context.Repo.files), @('huben', $Context.Tenant.files))) {
        foreach ($name in @($pair[1].Keys)) {
            if ($pair[0] -eq 'huben' -and $name -in $standardFiles) { continue }
            foreach ($link in @($pair[1][$name].links) + @($pair[1][$name].lists)) {
                if ("$link" -match $Params.pattern) { "$link i $($pair[0]) ($name)" }
            }
        }
    }
    @{ items = @($items | Select-Object -Unique) }
}

# Standard lists (by address) the customer has given another title. params.lists: [{ url, titles }].
function Invoke-PP365RuleTypeListTitle {
    param($Context, $Params)
    if (-not $Context.Tenant.Contains('listInventory')) { return @{ items = @() } }
    $items = foreach ($expected in @($Params.lists)) {
        foreach ($list in @($Context.Tenant.listInventory.Values | Where-Object { (ConvertTo-PP365AsciiUrlKey $_.url) -eq (ConvertTo-PP365AsciiUrlKey $expected.url) })) {
            if ("$($list.title)" -notin @($expected.titles)) { "$($list.url) heter «$($list.title)»" }
        }
    }
    @{ items = @($items) }
}

# The choices of a column on the hub and the sample sites, which a site step turns into terms.
function Invoke-PP365RuleTypeFieldChoices {
    param($Context, $Params)
    $items = foreach ($model in @($Context.Tenant) + @($Context.Tenant.sites.Values)) {
        $field = $model.siteFields[$Params.field]
        if (-not $field -or -not $field.choices) { continue }
        $extra = @($field.choices | Where-Object { $_ -notin @($Params.known) })
        if ($extra.Count) { "$($Params.field): $($extra -join ', ')" }
    }
    @{ items = @($items | Select-Object -Unique) }
}

# Pages on the hub with a web part, by its component ID.
function Invoke-PP365RuleTypePagesWithWebPart {
    param($Context, $Params)
    $id = "$($Params.componentId)".ToLowerInvariant()
    $items = foreach ($name in $Context.Tenant.pages.Keys) {
        if (@($Context.Tenant.pages[$name].webParts | Where-Object { "$($_.controlId)" -eq $id }).Count) { "SitePages/$name" }
    }
    @{ items = @($items) }
}

# The standard project templates on the hub, compared with the standard in the hub's version by what
# they create and link to. The content template overwrites them on every upgrade.
function Invoke-PP365RuleTypeStandardFilesChanged {
    param($Context, $Params)
    $items = foreach ($name in $Context.From.files.Keys) {
        if (-not $Context.Tenant.files.Contains($name)) { continue }
        $actual = $Context.Tenant.files[$name]
        $expected = $Context.From.files[$name]
        $differs = foreach ($part in 'pages', 'lists', 'links') {
            $a = @($actual[$part] | Sort-Object -Unique)
            $e = @($expected[$part] | Sort-Object -Unique)
            if ((Compare-Object $a $e).Count) { $part }
        }
        if ($differs) { "$name ($(@($differs) -join ', '))" }
    }
    @{ items = @($items) }
}

# The install log the upgrade reads its start version from.
function Invoke-PP365RuleTypeInstallLogCheck {
    param($Context, $Params)
    $log = @($Context.Tenant.installLog)
    if ($Context.Tenant.source.kind -ne 'tenant') { return @{ items = @() } }
    if ($log.Count -eq 0) { return @{ items = @('Installasjonsloggen er tom eller ble ikke lest: oppgraderingen hopper over alle versjonsstegene') } }
    $newest = $log[0]
    $items = @()
    if (-not (ConvertTo-PP365Version "$($newest.version)")) { $items += "Nyeste rad, «$($newest.title)», har versjonen «$($newest.version)», som ikke kan leses" }
    elseif ("$($newest.title)" -match 'UpgradeAllSitesToLatest') { $items += "Nyeste rad er fra UpgradeAllSitesToLatest ($($newest.version)), ikke fra Install.ps1" }
    # Get-PPInstallationInfo counts only rows titled «PP365 x.y.z.<build>»; with fewer than two it
    # takes the two newest rows of any title, which UpgradeAllSitesToLatest.ps1 then works from.
    $native = @($log | Where-Object { "$($_.title)" -match 'PP365\s+\d+\.\d+\.\d+\.[A-Za-z0-9]+' })
    if ($native.Count -lt 2 -and $log.Count -ge 2) {
        $items += "Bare $($native.Count) av $($log.Count) rader har tittelen Install.ps1 skriver («PP365 x.y.z.…»). UpgradeAllSitesToLatest.ps1 regner da fra de to nyeste radene uansett tittel, så stegene for områdene i tidligere oppgraderinger har trolig ikke kjørt"
    }
    @{ items = $items }
}

# A step that cannot be seen in an export, reported for information. With params.requires (a list
# stem, a page, or a column), only when the hub has it.
function Invoke-PP365RuleTypeNotice {
    param($Context, $Params)
    $requires = $Params.requires
    if ($requires) {
        $has = switch ($requires.kind) {
            'list' { $Context.Tenant.rows.Contains($requires.name) -or ($Context.Tenant.Contains('listInventory') -and ($Context.Tenant.listInventory.Contains($requires.name) -or @($Context.Tenant.listInventory.Values | Where-Object { (ConvertTo-PP365AsciiUrlKey $_.url) -eq (ConvertTo-PP365AsciiUrlKey $requires.name) }).Count -gt 0)) }
            'page' { $Context.Tenant.pages.Contains($requires.name) }
            'field' { $Context.Tenant.siteFields.Contains($requires.name) }
            default { $true }
        }
        if (-not $has) { return @{ items = @() } }
    }
    @{ items = @($(if ($Params.item) { $Params.item } else { 'Gjelder denne huben' })) }
}
#endregion
