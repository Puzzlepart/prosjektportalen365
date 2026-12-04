# PnP provisioning templates as XML: reading one with xi:include resolved, and normalising it to
# the model. The same code reads a tenant export (Get-PnPSiteTemplate), a customer's template folder
# and the PP365 hub template at a tag, so the three compare like for like.

$script:XIncludeNamespace = 'http://www.w3.org/2001/XInclude'

<#
    Loads a template file and replaces every xi:include with the file it points to. PP365 writes the
    href relative to the template folder (Objects/Lists/Idea/... also inside Objects/Lists/@.xml), so
    the template folder is tried first and the including file's folder second.
#>
# -Lenient leaves out an include whose file is missing: some old tags (1.7.3) include a file that is
# not in the tag. The standard for the versions of an upgrade is read strictly.
function Read-PP365TemplateXml {
    param([Parameter(Mandatory)][string]$Path, [switch]$Lenient)
    $full = (Resolve-Path -LiteralPath $Path).Path
    $document = [System.Xml.XmlDocument]::new()
    $document.Load($full)
    Resolve-PP365XInclude -Document $document -Root (Split-Path -Parent $full) -Current (Split-Path -Parent $full) -Depth 0 -Lenient:$Lenient
    $document
}

function Resolve-PP365XInclude {
    param([System.Xml.XmlDocument]$Document, [string]$Root, [string]$Current, [int]$Depth, [switch]$Lenient)
    if ($Depth -gt 20) { throw 'xi:include går i ring eller er dypere enn 20 nivåer.' }
    $includes = @($Document.SelectNodes("//*[local-name()='include' and namespace-uri()='$script:XIncludeNamespace']"))
    foreach ($include in $includes) {
        $href = $include.GetAttribute('href')
        $candidates = @((Join-Path $Root $href), (Join-Path $Current $href))
        $file = $candidates | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
        # 1.15.0 includes FasesjekklisteV6.xml for the file Fasesjekklistev6.xml; Linux tells them apart.
        if (-not $file) { $file = $candidates | ForEach-Object { Find-PP365FileIgnoringCase -Path $_ } | Where-Object { $_ } | Select-Object -First 1 }
        if (-not $file -and $Lenient) { [void]$include.ParentNode.RemoveChild($include); continue }
        if (-not $file) { throw "xi:include finner ikke $href (fra $Root)." }
        $included = [System.Xml.XmlDocument]::new()
        $included.Load((Resolve-Path -LiteralPath $file).Path)
        Resolve-PP365XInclude -Document $included -Root $Root -Current (Split-Path -Parent $file) -Depth ($Depth + 1) -Lenient:$Lenient
        $imported = $Document.ImportNode($included.DocumentElement, $true)
        [void]$include.ParentNode.ReplaceChild($imported, $include)
    }
}

function Find-PP365FileIgnoringCase {
    param([string]$Path)
    $directory = Split-Path -Parent $Path
    if (-not (Test-Path -LiteralPath $directory -PathType Container)) { return $null }
    $leaf = Split-Path -Leaf $Path
    Get-ChildItem -LiteralPath $directory -File | Where-Object { $_.Name -ieq $leaf } | Select-Object -First 1 -ExpandProperty FullName
}

# {resource:Key} in a hub template, or {{Key}} in a JSON project template, replaced from a resource
# table. A token without a value is left as it is.
function Resolve-PP365Tokens {
    param([string]$Text, $Resx, [switch]$Mustache)
    if ([string]::IsNullOrEmpty($Text) -or $null -eq $Resx) { return $Text }
    $pattern = if ($Mustache) { '\{\{([A-Za-z0-9_.-]+)\}\}' } else { '\{resource:([A-Za-z0-9_.-]+)\}' }
    $table = $Resx
    [regex]::Replace($Text, $pattern, {
            param($match)
            $key = $match.Groups[1].Value
            if ($table.ContainsKey($key)) { $table[$key] } else { $match.Value }
        }.GetNewClosure())
}

function Get-PP365ResourceKey {
    param([string]$Raw)
    if ($Raw -match '^\{resource:([A-Za-z0-9_.-]+)\}$') { return $Matches[1] }
    $null
}

function Get-PP365Attribute {
    param([System.Xml.XmlElement]$Element, [string]$Name, $Resx)
    if (-not $Element.HasAttribute($Name)) { return $null }
    Resolve-PP365Tokens -Text $Element.GetAttribute($Name) -Resx $Resx
}

function Test-PP365True {
    param([string]$Value)
    $Value -match '^(true|1)$'
}

function Select-PP365Nodes {
    param($Node, [string]$XPath)
    @($Node.SelectNodes($XPath))
}

# The stem of the list a reference points to: a web-relative address, or {listid:<title>} after the
# resource tokens are resolved. $null for a list that is not a PP365 standard list.
function Resolve-PP365ListReference {
    param([string]$Reference)
    if ([string]::IsNullOrWhiteSpace($Reference)) { return $null }
    $value = $Reference.Trim('{', '}')
    if ($Reference -match '^\{+listid:(.+?)\}+$') { return Resolve-PP365ListStemFromTitle -Title $Matches[1] }
    $value = $Reference -replace '^\{site\}/', ''
    Resolve-PP365ListStem -WebRelativeUrl $value
}

function Resolve-PP365ListStemFromTitle {
    param([string]$Title)
    if (-not $script:ListTitleTable) {
        $table = @{}
        foreach ($language in $script:SupportedLanguages) {
            $resx = Read-PP365Resx -Language $language
            foreach ($name in $resx.Keys) {
                if ($name -match '^Lists_(.+)_Title$' -and $resx[$name] -and -not $table.ContainsKey($resx[$name].ToLowerInvariant())) {
                    $table[$resx[$name].ToLowerInvariant()] = $Matches[1]
                }
            }
        }
        $script:ListTitleTable = $table
    }
    $script:ListTitleTable["$Title".ToLowerInvariant()]
}

function ConvertFrom-PP365FieldElement {
    param([System.Xml.XmlElement]$Field, $Resx)
    $name = $Field.GetAttribute('Name')
    if (-not $name) { $name = $Field.GetAttribute('StaticName') }
    $entry = [ordered]@{
        id          = ($Field.GetAttribute('ID').Trim('{', '}').ToLowerInvariant())
        type        = $Field.GetAttribute('Type')
        displayName = Get-PP365Attribute $Field 'DisplayName' $Resx
    }
    $resource = Get-PP365ResourceKey $Field.GetAttribute('DisplayName')
    if ($resource) { $entry.displayNameResource = $resource }
    $description = Get-PP365Attribute $Field 'Description' $Resx
    if ($description) { $entry.description = $description }
    $resource = Get-PP365ResourceKey $Field.GetAttribute('Description')
    if ($resource) { $entry.descriptionResource = $resource }
    $group = Get-PP365Attribute $Field 'Group' $Resx
    if ($group) { $entry.group = $group }
    if (Test-PP365True $Field.GetAttribute('Required')) { $entry.required = $true }
    if (Test-PP365True $Field.GetAttribute('Hidden')) { $entry.hidden = $true }
    $choices = @(Select-PP365Nodes $Field ".//*[local-name()='CHOICE']" | ForEach-Object { Resolve-PP365Tokens -Text $_.InnerText -Resx $Resx })
    if ($choices.Count -gt 0) { $entry.choices = $choices }
    $default = $Field.SelectSingleNode("*[local-name()='Default']")
    if ($default -and $default.InnerText) { $entry.default = Resolve-PP365Tokens -Text $default.InnerText -Resx $Resx }
    if ($entry.type -match '^Lookup') {
        $list = Get-PP365Attribute $Field 'List' $Resx
        $entry.lookupList = $list
        $stem = Resolve-PP365ListReference $list
        if ($stem) { $entry.lookupStem = $stem }
    }
    [pscustomobject]@{ Name = $name; Entry = $entry }
}

function ConvertFrom-PP365NavigationNodes {
    param($Parent, $Resx)
    @(Select-PP365Nodes $Parent "*[local-name()='NavigationNode']" | ForEach-Object {
            [ordered]@{
                title    = Get-PP365Attribute $_ 'Title' $Resx
                url      = Get-PP365Attribute $_ 'Url' $Resx
                children = @(ConvertFrom-PP365NavigationNodes -Parent $_ -Resx $Resx)
            }
        })
}

function ConvertFrom-PP365JsonText {
    param([string]$Text)
    if ([string]::IsNullOrWhiteSpace($Text)) { return $null }
    try { return ($Text | ConvertFrom-Json -AsHashtable -Depth 64) } catch { return $null }
}

<#
    Normalises a loaded template to the model's structure: site fields, content types, lists with
    their fields, views and content types, data rows, pages with web part properties, navigation,
    custom actions, web settings and term sets. $Resx resolves {resource:...}; a tenant export has
    the values already and passes $null.
#>
function ConvertFrom-PP365TemplateDocument {
    param([Parameter(Mandatory)][System.Xml.XmlDocument]$Document, $Resx)
    $model = [ordered]@{
        siteFields    = [ordered]@{}
        contentTypes  = [ordered]@{}
        lists         = [ordered]@{}
        rows          = [ordered]@{}
        pages         = [ordered]@{}
        navigation    = [ordered]@{ quickLaunch = @(); topNavigation = @() }
        customActions = @()
        webSettings   = [ordered]@{}
        termSets      = @()
    }

    foreach ($field in Select-PP365Nodes $Document "//*[local-name()='SiteFields']/*[local-name()='Field']") {
        $converted = ConvertFrom-PP365FieldElement -Field $field -Resx $Resx
        if ($converted.Name) { $model.siteFields[$converted.Name] = $converted.Entry }
    }

    foreach ($contentType in Select-PP365Nodes $Document "//*[local-name()='ContentTypes']/*[local-name()='ContentType']") {
        $id = ConvertTo-PP365ContentTypeId $contentType.GetAttribute('ID')
        $model.contentTypes[$id] = [ordered]@{
            name       = Get-PP365Attribute $contentType 'Name' $Resx
            group      = Get-PP365Attribute $contentType 'Group' $Resx
            fieldLinks = @(Select-PP365Nodes $contentType ".//*[local-name()='FieldRef']" | ForEach-Object {
                    $link = [ordered]@{ field = $_.GetAttribute('Name') }
                    if (-not $link.field) { $link.field = $_.GetAttribute('ID').Trim('{', '}').ToLowerInvariant() }
                    if (Test-PP365True $_.GetAttribute('Hidden')) { $link.hidden = $true }
                    if (Test-PP365True $_.GetAttribute('Required')) { $link.required = $true }
                    $link
                })
        }
    }

    $configLists = Get-PP365ConfigLists
    $position = 0
    foreach ($listInstance in Select-PP365Nodes $Document "//*[local-name()='ListInstance']") {
        $url = Get-PP365Attribute $listInstance 'Url' $Resx
        $stem = Resolve-PP365ListStem -WebRelativeUrl $url
        $key = if ($stem) { $stem } else { "url:$url" }
        $listFields = [ordered]@{}
        foreach ($field in Select-PP365Nodes $listInstance "*[local-name()='Fields']/*[local-name()='Field']") {
            $converted = ConvertFrom-PP365FieldElement -Field $field -Resx $Resx
            if ($converted.Name) { $listFields[$converted.Name] = $converted.Entry }
        }
        $views = [ordered]@{}
        foreach ($view in Select-PP365Nodes $listInstance "*[local-name()='Views']/*[local-name()='View']") {
            $title = Get-PP365Attribute $view 'DisplayName' $Resx
            if (-not $title) { continue }
            $views[$title] = [ordered]@{
                fields  = @(Select-PP365Nodes $view "*[local-name()='ViewFields']/*[local-name()='FieldRef']" | ForEach-Object { $_.GetAttribute('Name') })
                default = (Test-PP365True $view.GetAttribute('DefaultView'))
            }
        }
        $model.lists[$key] = [ordered]@{
            url          = $url
            title        = Get-PP365Attribute $listInstance 'Title' $Resx
            templateType = [int]("0$($listInstance.GetAttribute('TemplateType'))")
            hidden       = (Test-PP365True $listInstance.GetAttribute('Hidden'))
            contentTypes = @(Select-PP365Nodes $listInstance ".//*[local-name()='ContentTypeBinding']" | ForEach-Object { ConvertTo-PP365ContentTypeId $_.GetAttribute('ContentTypeID') })
            fields       = $listFields
            views        = $views
        }

        $dataRows = $listInstance.SelectSingleNode("*[local-name()='DataRows']")
        if (-not $dataRows) { continue }
        $definition = $configLists.lists | Where-Object { $_.stem -ceq $stem } | Select-Object -First 1
        $keyColumn = $dataRows.GetAttribute('KeyColumn')
        $identity = if ($definition) { @($definition.identityKey) } elseif ($keyColumn) { @($keyColumn) } else { @('Title') }
        $position = 0
        $items = foreach ($row in Select-PP365Nodes $dataRows "*[local-name()='DataRow']") {
            $position++
            $values = [ordered]@{}
            foreach ($value in Select-PP365Nodes $row "*[local-name()='DataValue']") {
                $name = $value.GetAttribute('FieldName')
                $text = Resolve-PP365Tokens -Text $value.InnerText -Resx $Resx
                $field = if ($listFields.Contains($name)) { $listFields[$name] } elseif ($model.siteFields.Contains($name)) { $model.siteFields[$name] } else { $null }
                if ($field -and $field.type -match '^Lookup' -and $text -match '^\s*\d+(\s*[,;]\s*\d+)*\s*$') {
                    $target = if ($field.lookupStem) { $field.lookupStem } else { $field.lookupList }
                    $values[$name] = @($text -split '[,;]' | ForEach-Object { [ordered]@{ list = $target; id = [int]$_.Trim() } })
                }
                else {
                    $values[$name] = $text
                }
            }
            $rowKey = ($identity | ForEach-Object { if ($values.Contains($_)) { "$($values[$_])".Trim() } else { '' } }) -join '|'
            [ordered]@{ position = $position; key = $rowKey; values = $values }
        }
        $model.rows[$key] = [ordered]@{
            identityKey    = $identity
            keyColumn      = $keyColumn
            updateBehavior = $dataRows.GetAttribute('UpdateBehavior')
            items          = @($items)
        }
    }

    foreach ($page in Select-PP365Nodes $Document "//*[local-name()='ClientSidePage']") {
        $name = Get-PP365Attribute $page 'PageName' $Resx
        if (-not $name) { continue }
        $webParts = foreach ($control in Select-PP365Nodes $page ".//*[local-name()='CanvasControl']") {
            $data = ConvertFrom-PP365JsonText (Resolve-PP365Tokens -Text $control.GetAttribute('JsonControlData') -Resx $Resx)
            $properties = if ($data -and $data.ContainsKey('properties')) { $data['properties'] } else { $data }
            [ordered]@{
                type       = $control.GetAttribute('WebPartType')
                controlId  = $control.GetAttribute('ControlId').ToLowerInvariant()
                properties = $properties
            }
        }
        $model.pages[$name] = [ordered]@{
            title    = Get-PP365Attribute $page 'Title' $Resx
            layout   = $page.GetAttribute('Layout')
            webParts = @($webParts)
        }
    }

    $global = $Document.SelectSingleNode("//*[local-name()='GlobalNavigation']//*[local-name()='StructuralNavigation']")
    if ($global) { $model.navigation.topNavigation = @(ConvertFrom-PP365NavigationNodes -Parent $global -Resx $Resx) }
    $current = $Document.SelectSingleNode("//*[local-name()='CurrentNavigation']//*[local-name()='StructuralNavigation']")
    if ($current) { $model.navigation.quickLaunch = @(ConvertFrom-PP365NavigationNodes -Parent $current -Resx $Resx) }

    $model.customActions = @(Select-PP365Nodes $Document "//*[local-name()='CustomAction']" | ForEach-Object {
            [ordered]@{
                name        = $_.GetAttribute('Name')
                location    = $_.GetAttribute('Location')
                title       = Get-PP365Attribute $_ 'Title' $Resx
                url         = Get-PP365Attribute $_ 'Url' $Resx
                componentId = $_.GetAttribute('ClientSideComponentId').Trim('{', '}').ToLowerInvariant()
                properties  = Get-PP365Attribute $_ 'ClientSideComponentProperties' $Resx
            }
        })

    $settings = $Document.SelectSingleNode("//*[local-name()='WebSettings']")
    if ($settings) {
        foreach ($attribute in $settings.Attributes) {
            if ($attribute.Name -notmatch '^xmlns') { $model.webSettings[$attribute.Name] = Resolve-PP365Tokens -Text $attribute.Value -Resx $Resx }
        }
    }

    $model.termSets = @(Select-PP365Nodes $Document "//*[local-name()='TermGroup']" | ForEach-Object {
            $group = $_
            Select-PP365Nodes $group ".//*[local-name()='TermSet']" | ForEach-Object {
                [ordered]@{ group = $group.GetAttribute('Name'); groupId = $group.GetAttribute('ID').ToLowerInvariant(); name = $_.GetAttribute('Name'); id = $_.GetAttribute('ID').ToLowerInvariant() }
            }
        })

    $model
}
