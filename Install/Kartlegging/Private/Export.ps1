# Export-PP365Tenant: reads the hubs and sample sites in a manifest to an export folder. Only
# Connect-PnPOnline and Get-/Read- cmdlets are used; Tests/Safety.Tests.ps1 checks that.

$script:TemplateHandlers = @('Fields', 'ContentTypes', 'Lists', 'Navigation', 'PageContents', 'CustomActions', 'WebSettings')

# Libraries the PnP template export stops on, and SharePoint's own catalogs.
$script:TemplateSkippedUrls = '^(PreservationHoldLibrary|FormServerTemplates|Style Library|_catalogs/.*)$'

<#
.SYNOPSIS
    Leser hubene og eksempelområdene i et manifest til en eksportmappe. Endrer ingenting.

.DESCRIPTION
    Skriver en mappe per hub under exportFolder i manifestet, <hub>-<tidspunkt>/, med
    export.json, installLog.json, lists.json, rows/, files/, termSets.json, hub.xml og sites/.
    Personer, kommandolinjen i installasjonsloggen og innholdet i prosjektlistene leses ikke.
    En del som feiler, stopper ikke resten, og står i export.json.

.PARAMETER Manifest
    Manifestfilen i kundens repo.

.PARAMETER Hub
    Hubene som leses, med id fra manifestet. Uten parameteren leses alle.

.PARAMETER Part
    All (standard), Rows (installasjonslogg, lister, rader, filer og termsett, tar under et
    minutt) eller Structure (PnP-malen for huben og eksempelområdene).

.PARAMETER ConnectParameters
    Andre parametere til Connect-PnPOnline enn -Interactive, for eksempel @{ DeviceLogin = $true }.

.EXAMPLE
    Import-Module ./Kartlegging/Kartlegging.psd1
    Export-PP365Tenant -Manifest ../kunde/pp365-kartlegging.json -Hub prod -Part Rows
#>
function Export-PP365Tenant {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][string]$Manifest,
        [string[]]$Hub,
        [ValidateSet('All', 'Rows', 'Structure')][string]$Part = 'All',
        [hashtable]$ConnectParameters
    )

    $definition = Read-PP365Manifest -Path $Manifest
    $exportRoot = Assert-PP365ExportFolder -Path $definition.ExportFolder

    $selected = @($definition.Hubs)
    if ($Hub) {
        $unknown = @($Hub | Where-Object { $definition.Hubs.Id -notcontains $_.ToLowerInvariant() })
        if ($unknown.Count -gt 0) { throw "Manifestet har ikke hubene $($unknown -join ', '). Det har $($definition.Hubs.Id -join ', ')." }
        $selected = @($definition.Hubs | Where-Object { $Hub.ToLowerInvariant() -contains $_.Id })
    }

    $connect = if ($ConnectParameters) { $ConnectParameters.Clone() } else { @{ Interactive = $true } }
    if (-not $connect.ContainsKey('ClientId')) { $connect['ClientId'] = $definition.ClientId }

    foreach ($hubDefinition in $selected) {
        Export-PP365Hub -Definition $definition -HubDefinition $hubDefinition -ExportRoot $exportRoot -Part $Part -Connect $connect
    }
}

function Export-PP365Hub {
    param($Definition, $HubDefinition, [string]$ExportRoot, [string]$Part, [hashtable]$Connect)

    $folder = Join-Path $ExportRoot "$($HubDefinition.Id)-$(Get-Date -Format 'yyyy-MM-dd-HHmmss')"
    # Two exports in the same second (Rows, then Structure, from a script) get their own folders.
    $suffix = 1
    $base = $folder
    while (Test-Path -LiteralPath $folder) { $folder = "$base-$((++$suffix))" }
    New-Item -ItemType Directory -Path $folder -Force | Out-Null
    $script:Redactions = 0
    $pnpVersion = "$((Get-Command Connect-PnPOnline -ErrorAction SilentlyContinue).Version)"
    $state = [ordered]@{
        schema           = 'pp365-kartlegging/export@1'
        customer         = $Definition.Customer
        hub              = [ordered]@{ id = $HubDefinition.Id; url = $HubDefinition.Url; role = $HubDefinition.Role; channel = $HubDefinition.Channel; language = $HubDefinition.Language }
        installedVersion = $null
        installedChannel = $null
        readAt           = (Get-Date).ToUniversalTime().ToString('o')
        part             = $Part
        tool             = [ordered]@{ module = (Get-PP365ToolVersion); pnp = $pnpVersion; powershell = "$($PSVersionTable.PSVersion)" }
        parts            = [ordered]@{}
        sites            = [System.Collections.Generic.List[object]]::new()
        templateHandlers = [ordered]@{}
        redactions       = 0
        errors           = [System.Collections.Generic.List[object]]::new()
        warnings         = [System.Collections.Generic.List[string]]::new()
    }
    # Shared with the parts, which run in a child scope and can only change what they share.
    $context = @{
        SiteUrl               = $HubDefinition.Url
        SiteServerRelativeUrl = $null
        HubSiteId             = $null
        StemByListId          = @{}
        UrlByListId           = @{}
        KeysById              = @{}
        Inventory             = @()
        RowSets               = @()
    }

    Write-Host ''
    Write-Host "$($HubDefinition.Id): $($HubDefinition.Url) -> $folder" -ForegroundColor Cyan

    $connected = Invoke-PP365Part -PartKey 'connect' -PartLabel 'Pålogging og huben' -PartState $state -PartAction {
        Connect-PnPOnline -Url $HubDefinition.Url @Connect
        $web = Get-PnPWeb -Includes Language, ServerRelativeUrl, Url, Title
        $site = Get-PnPSite -Includes Id, IsHubSite
        $context.SiteServerRelativeUrl = "$($web.ServerRelativeUrl)".TrimEnd('/')
        # On a hub the hub ID is the site's ID.
        $context.HubSiteId = "$($site.Id)".ToLowerInvariant()
        $webLanguage = $script:WebLanguages[[int]$web.Language]
        $state.hub.webLanguage = if ($webLanguage) { $webLanguage } else { "$($web.Language)" }
        $state.hub.hubSiteId = $context.HubSiteId
        $state.hub.isHubSite = [bool]$site.IsHubSite
        if ($webLanguage -ne $HubDefinition.Language) { Add-PP365Warning -State $state -Text "Huben har språket $($state.hub.webLanguage), men manifestet sier $($HubDefinition.Language)." }
        if (-not $site.IsHubSite) { Add-PP365Warning -State $state -Text 'Området er ikke en hub.' }
        $state.hub.webLanguage
    }

    if ($connected -and $Part -in 'All', 'Rows') {
        Invoke-PP365Part -PartKey 'lists' -PartLabel 'Listene' -PartState $state -PartAction {
            $lists = @(Read-PP365Lists -WebServerRelativeUrl $context.SiteServerRelativeUrl)
            foreach ($entry in $lists) {
                if ($entry.stem) { $context.StemByListId[$entry.id] = $entry.stem }
                $context.UrlByListId[$entry.id] = $entry.url
            }
            $context.Inventory = $lists
            Write-PP365Json -InputObject $lists -Path (Join-Path $folder 'lists.json')
            if (-not ($lists | Where-Object { $_.stem -ceq (Get-PP365ConfigLists).installLog.stem })) {
                Add-PP365Warning -State $state -Text 'Fant ikke installasjonsloggen. Er området en hub for Prosjektportalen?'
            }
            "$($lists.Count) lister, $(@($lists | Where-Object stem).Count) standard"
        } | Out-Null

        Invoke-PP365Part -PartKey 'installLog' -PartLabel 'Installasjonsloggen' -PartState $state -PartAction {
            $log = @(Read-PP365InstallLog -Inventory $context.Inventory)
            Write-PP365Json -InputObject @($log) -Path (Join-Path $folder 'installLog.json')
            if ($log.Count -gt 0) {
                $state.installedVersion = $log[0].version
                $state.installedChannel = $log[0].channel
                "nyeste: $($log[0].version), kanal $($log[0].channel)"
            }
        } | Out-Null

        Invoke-PP365Part -PartKey 'rows' -PartLabel 'Radene i konfigurasjonslistene' -PartState $state -PartAction {
            $errorsBefore = $state.errors.Count
            $rowSets = @(Read-PP365ConfigRows -Inventory $context.Inventory -Context $context -State $state)
            $context.RowSets = $rowSets
            foreach ($rowSet in $rowSets) { Write-PP365Json -InputObject $rowSet -Path (Join-Path $folder "rows/$($rowSet.list).json") }
            $count = [int]($rowSets | ForEach-Object { $_.items.Count } | Measure-Object -Sum).Sum
            if ($state.errors.Count -gt $errorsBefore) { throw "$($state.errors.Count - $errorsBefore) lister feilet, se errors i export.json" }
            "$($rowSets.Count) lister, $count rader"
        } | Out-Null

        Invoke-PP365Part -PartKey 'files' -PartLabel 'Prosjektmalene og tilleggene' -PartState $state -PartAction {
            $errorsBefore = $state.errors.Count
            $saved = Save-PP365LibraryFiles -RowSets $context.RowSets -Folder $folder -State $state
            if ($state.errors.Count -gt $errorsBefore) { throw "$($state.errors.Count - $errorsBefore) filer feilet, se errors i export.json" }
            "$saved filer"
        } | Out-Null

        Invoke-PP365Part -PartKey 'termSets' -PartLabel 'Termgrupper og termsett' -PartState $state -PartAction {
            $sets = @(Read-PP365TermSets)
            Write-PP365Json -InputObject $sets -Path (Join-Path $folder 'termSets.json')
            "$($sets.Count) termsett"
        } | Out-Null
    }

    if ($connected -and $Part -in 'All', 'Structure') {
        $read = Invoke-PP365Part -PartKey 'structure' -PartLabel 'PnP-malen for huben (tar noen minutter)' -PartState $state -PartAction {
            Add-PP365TemplateResult -State $state -Key 'structure' -Result (Save-PP365SiteTemplate -WebServerRelativeUrl $context.SiteServerRelativeUrl -Path (Join-Path $folder 'hub.xml'))
        }
        if ($read -and $state.templateHandlers.structure.Count -lt $script:TemplateHandlers.Count) { $state.parts.structure = 'partial' }

        foreach ($siteUrl in $HubDefinition.SampleSites) {
            $siteName = ([System.Uri]$siteUrl).AbsolutePath.TrimEnd('/').Split('/')[-1]
            $read = Invoke-PP365Part -PartKey "site:$siteName" -PartLabel "PnP-malen for $siteName" -PartState $state -PartAction {
                Connect-PnPOnline -Url $siteUrl @Connect
                $siteWeb = Get-PnPWeb -Includes Language, ServerRelativeUrl, Url, Title
                $relative = "$($siteWeb.ServerRelativeUrl)".TrimEnd('/')
                $state.sites.Add([ordered]@{ name = $siteName; url = $siteUrl; webLanguage = $script:WebLanguages[[int]$siteWeb.Language] })
                Add-PP365TemplateResult -State $state -Key "site:$siteName" -Result (Save-PP365SiteTemplate -WebServerRelativeUrl $relative -Path (Join-Path $folder "sites/$siteName.xml"))
            }
            if ($read -and $state.templateHandlers["site:$siteName"].Count -lt $script:TemplateHandlers.Count) { $state.parts["site:$siteName"] = 'partial' }
        }
    }

    # How many people were replaced by {user} or {email} in what was written.
    $state.redactions = $script:Redactions
    Write-PP365Json -InputObject $state -Path (Join-Path $folder 'export.json')
    $failed = $state.errors.Count
    if ($failed -gt 0) { Write-Host "  $failed deler feilet, se errors i export.json." -ForegroundColor Yellow }
    Write-Host "  Ferdig: $folder" -ForegroundColor Green

    [pscustomobject]@{
        Hub              = $HubDefinition.Id
        Folder           = $folder
        InstalledVersion = $state.installedVersion
        Errors           = $failed
        Warnings         = $state.warnings.Count
    }
}

# Every list on the connected web, with its resource stem when it is a PP365 standard list.
function Read-PP365Lists {
    param([string]$WebServerRelativeUrl)
    $prefix = "$WebServerRelativeUrl".TrimEnd('/')
    @(Get-PnPList -Includes RootFolder, IsSystemList | ForEach-Object {
            $serverRelative = "$($_.RootFolder.ServerRelativeUrl)"
            $relative = if ($prefix -and $serverRelative.StartsWith("$prefix/", [System.StringComparison]::OrdinalIgnoreCase)) { $serverRelative.Substring($prefix.Length + 1) } else { $serverRelative.TrimStart('/') }
            [pscustomobject][ordered]@{
                id           = "$($_.Id)".ToLowerInvariant()
                url          = $relative
                stem         = Resolve-PP365ListStem -WebRelativeUrl $relative
                title        = "$($_.Title)"
                templateType = [int]$_.BaseTemplate
                hidden       = [bool]$_.Hidden
                system       = [bool]$_.IsSystemList
                itemCount    = [int]$_.ItemCount
            }
        } | Sort-Object url)
}

# The rows of the install log, newest first. Only the columns in config-lists.json are asked for,
# so the command line and the user who ran it are never fetched.
function Read-PP365InstallLog {
    param([object[]]$Inventory)
    $definition = (Get-PP365ConfigLists).installLog
    $list = $Inventory | Where-Object { $_.stem -ceq $definition.stem } | Select-Object -First 1
    if (-not $list) { throw 'fant ikke installasjonsloggen. Er området en hub for Prosjektportalen?' }
    $rows = foreach ($item in @(Get-PnPListItem -List $list.id -PageSize 500 -Fields @($definition.fields))) {
        $created = Get-PP365FieldValue $item 'Created'
        [pscustomobject][ordered]@{
            title   = Protect-PP365Identities "$(Get-PP365FieldValue $item 'Title')"
            version = "$(Get-PP365FieldValue $item 'InstallVersion')"
            channel = "$(Get-PP365FieldValue $item 'InstallChannel')"
            start   = ConvertTo-PP365DateText (Get-PP365FieldValue $item 'InstallStartTime')
            end     = ConvertTo-PP365DateText (Get-PP365FieldValue $item 'InstallEndTime')
            created = ConvertTo-PP365DateText $created
            sortKey = if ($created -is [datetime]) { $created } else { [datetime]::MinValue }
        }
    }
    @($rows | Sort-Object sortKey -Descending | Select-Object title, version, channel, start, end, created)
}

function ConvertTo-PP365DateText {
    param($Value)
    if ($null -eq $Value) { return $null }
    if ($Value -is [datetime]) { return $Value.ToString('o') }
    "$Value"
}

# The text files in the libraries marked with files in config-lists.json, written as they are.
function Save-PP365LibraryFiles {
    param([object[]]$RowSets, [string]$Folder, [System.Collections.IDictionary]$State)
    $config = Get-PP365ConfigLists
    $saved = 0
    foreach ($definition in @($config.lists | Where-Object files)) {
        $rowSet = $RowSets | Where-Object { $_.list -ceq $definition.stem } | Select-Object -First 1
        if (-not $rowSet) { continue }
        foreach ($row in $rowSet.items) {
            $name = "$($row.key)"
            $extension = [System.IO.Path]::GetExtension($name).ToLowerInvariant()
            if ($config.fileExtensions -notcontains $extension) { continue }
            try {
                $content = Protect-PP365Identities "$(Get-PnPFile -Url (Get-PP365ServerRelativeFileUrl -Row $row -State $State) -AsString)"
                if ([System.Text.Encoding]::UTF8.GetByteCount("$content") -gt $config.maxFileBytes) {
                    Add-PP365Warning -State $State -Text "$($definition.stem)/$($name) er større enn $($config.maxFileBytes) byte og er ikke lagret."
                    continue
                }
                $path = Join-Path $Folder "files/$($definition.stem)/$name"
                $directory = Split-Path -Parent $path
                if (-not (Test-Path -LiteralPath $directory)) { New-Item -ItemType Directory -Path $directory -Force | Out-Null }
                Set-Content -LiteralPath $path -Value $content -Encoding utf8NoBOM -NoNewline
                $saved++
            }
            catch {
                $State.errors.Add([ordered]@{ part = "files:$($definition.stem)/$name"; message = $_.Exception.Message })
            }
        }
    }
    $saved
}

# The row's fileRef has the site address as {site}; the cmdlet needs the server-relative address.
function Get-PP365ServerRelativeFileUrl {
    param($Row, [System.Collections.IDictionary]$State)
    $siteRelative = ([System.Uri]$State.hub.url).AbsolutePath.TrimEnd('/')
    "$($Row.fileRef)" -replace '^\{site\}', $siteRelative
}

# Term group and term set names and IDs, not the terms.
function Read-PP365TermSets {
    foreach ($group in @(Get-PnPTermGroup)) {
        foreach ($set in @(Get-PnPTermSet -TermGroup $group.Id)) {
            [pscustomobject][ordered]@{ group = "$($group.Name)"; groupId = "$($group.Id)".ToLowerInvariant(); name = "$($set.Name)"; id = "$($set.Id)".ToLowerInvariant() }
        }
    }
}

# The PnP template of the connected web: columns, content types, lists (also hidden, without
# items), pages, navigation, custom actions and settings. Groups and members are not included, but
# the role assignments of lists with unique permissions name users, so people in the file are
# replaced before anything else reads it.
#
# One call with every handler can fail as a whole (a customer hub gave «Sequence contains no matching
# element» with PnP.PowerShell 3.3.0). The template is then taken one handler at a time, to
# <name>-<Handler>.xml, so one handler that fails does not take the rest. Gives back the handlers
# read and the ones that failed, with the error.
function Save-PP365SiteTemplate {
    param([string]$WebServerRelativeUrl, [string]$Path)
    $directory = Split-Path -Parent $Path
    if (-not (Test-Path -LiteralPath $directory)) { New-Item -ItemType Directory -Path $directory -Force | Out-Null }
    $inventory = @(Read-PP365Lists -WebServerRelativeUrl $WebServerRelativeUrl)
    $listObjects = @($inventory | Where-Object { -not $_.system -and $_.url -notmatch $script:TemplateSkippedUrls })
    $lists = @($listObjects | ForEach-Object { $_.id })
    $before = $script:Redactions
    $failed = [ordered]@{}
    $warnings = [System.Collections.Generic.List[string]]::new()
    try {
        Get-PnPSiteTemplate -Out $Path -Handlers $script:TemplateHandlers -IncludeHiddenLists -IncludeAllPages -ListsToExtract $lists -Force | Out-Null
        Protect-PP365TemplateFile -Path $Path
        $handlers = @($script:TemplateHandlers)
    }
    catch {
        $whole = $_.Exception.Message
        Remove-Item -LiteralPath $Path -Force -ErrorAction SilentlyContinue
        $handlers = foreach ($handler in $script:TemplateHandlers) {
            $handlerPath = Join-Path $directory "$([System.IO.Path]::GetFileNameWithoutExtension($Path))-$handler.xml"
            try {
                Get-PnPSiteTemplate -Out $handlerPath -Handlers $handler -IncludeHiddenLists -IncludeAllPages -ListsToExtract $lists -Force | Out-Null
                Protect-PP365TemplateFile -Path $handlerPath
                $handler
            }
            catch {
                # PnP stops on one broken column or list (a customer hub: Fields «Sequence contains no
                # matching element», Lists «Ugyldig feltnavn» on one list). Read those another way.
                $message = $_.Exception.Message
                $saved = switch ($handler) {
                    'Fields' { Save-PP365FieldsDirectly -Path $handlerPath -Inventory $inventory }
                    'Lists' { Save-PP365ListsOneByOne -Path $handlerPath -Lists $listObjects }
                    default { $null }
                }
                if ($saved) {
                    $warnings.Add("PnP-malen feilet for $($handler): $message $($saved.Note)")
                    foreach ($warning in $saved.Warnings) { $warnings.Add($warning) }
                    $handler
                }
                else { $failed[$handler] = $message }
            }
        }
        $handlers = @($handlers)
        if ($handlers.Count -eq 0) { throw "Alle handlerne feilet. Med alle i ett kall: $whole" }
    }
    [pscustomobject]@{
        Handlers = $handlers
        Failed   = $failed
        Warnings = @($warnings)
        Note     = "$($lists.Count) lister, $($script:Redactions - $before) personer byttet ut$(if ($failed.Count) { ", feilet: $($failed.Keys -join ', ')" })$(if ($warnings.Count) { ", $($warnings.Count) advarsler" })"
    }
}

# The site columns read with Get-PnPField when the Fields handler fails, as a template with only
# SiteFields. Only the web's own columns (not SharePoint's, whose SourceID is the SharePoint
# namespace). A lookup to a list the web does not have is the likely cause, and is named.
function Save-PP365FieldsDirectly {
    param([string]$Path, [object[]]$Inventory)
    try { $fields = @(Get-PnPField) } catch { return $null }
    $warnings = [System.Collections.Generic.List[string]]::new()
    $listIds = @($Inventory | ForEach-Object { "$($_.id)".ToLowerInvariant() })
    $listUrls = @($Inventory | ForEach-Object { ConvertTo-PP365AsciiUrlKey $_.url })
    $schemas = foreach ($field in $fields) {
        $schema = "$($field.SchemaXml)"
        if (-not $schema -or $schema -match 'SourceID="http://schemas\.microsoft\.com') { continue }
        try { [void]([xml]$schema) } catch { $warnings.Add("Kolonnen $($field.InternalName) har et skjema som ikke er gyldig XML, og er ikke med."); continue }
        if ("$($field.TypeAsString)" -match '^Lookup') {
            $target = [regex]::Match($schema, '\sList="([^"]*)"').Groups[1].Value
            $id = [guid]::Empty
            $missing = if (-not $target) { $true }
            elseif ($target -eq 'Self') { $false }
            elseif ([guid]::TryParse($target.Trim('{', '}'), [ref]$id)) { $id -eq [guid]::Empty -or "$id" -notin $listIds }
            else { (ConvertTo-PP365AsciiUrlKey ($target -replace '^\{site\}/', '')) -notin $listUrls }
            if ($missing) { $warnings.Add("Kolonnen $($field.InternalName) («$($field.Title)») er et oppslag til en liste som ikke finnes (List=«$target»).") }
        }
        $schema
    }
    $text = "<?xml version=`"1.0`"?>`n<pnp:Provisioning xmlns:pnp=`"http://schemas.dev.office.com/PnP/2022/09/ProvisioningSchema`"><pnp:Templates ID=`"KARTLEGGING`"><pnp:ProvisioningTemplate ID=`"FIELDS`" Version=`"1`"><pnp:SiteFields>`n$(@($schemas) -join "`n")`n</pnp:SiteFields></pnp:ProvisioningTemplate></pnp:Templates></pnp:Provisioning>"
    Set-Content -LiteralPath $Path -Value (Protect-PP365Identities $text) -Encoding utf8NoBOM -NoNewline
    [pscustomobject]@{ Note = "Kolonnene er lest med Get-PnPField ($(@($schemas).Count))."; Warnings = @($warnings) }
}

# The lists taken one at a time when the Lists handler fails, merged into one template, so only the
# list with the error is left out.
function Save-PP365ListsOneByOne {
    param([string]$Path, [object[]]$Lists)
    $warnings = [System.Collections.Generic.List[string]]::new()
    $merged = $null
    $parent = $null
    $read = 0
    $part = "$Path.part"
    foreach ($list in $Lists) {
        try {
            Get-PnPSiteTemplate -Out $part -Handlers 'Lists' -IncludeHiddenLists -ListsToExtract @($list.id) -Force | Out-Null
            $document = [System.Xml.XmlDocument]::new()
            $document.Load($part)
            $instances = @($document.SelectNodes("//*[local-name()='ListInstance']"))
            if (-not $merged) {
                $merged = $document
                $parent = if ($instances.Count) { $instances[0].ParentNode } else { $document.DocumentElement }
            }
            else {
                foreach ($instance in $instances) { [void]$parent.AppendChild($merged.ImportNode($instance, $true)) }
            }
            $read++
        }
        catch { $warnings.Add("Listen $($list.url) kunne ikke leses av PnP: $($_.Exception.Message)") }
        finally { Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue }
    }
    if (-not $merged) { return $null }
    $merged.Save($Path)
    Protect-PP365TemplateFile -Path $Path
    [pscustomobject]@{ Note = "Listene er lest én og én ($read av $($Lists.Count))."; Warnings = @($warnings) }
}

function Protect-PP365TemplateFile {
    param([string]$Path)
    Set-Content -LiteralPath $Path -Value (Protect-PP365Identities (Get-Content -Raw -LiteralPath $Path)) -Encoding utf8NoBOM -NoNewline
}

# Records the handlers a template export read and the ones that failed, in export.json.
function Add-PP365TemplateResult {
    param([System.Collections.IDictionary]$State, [string]$Key, $Result)
    $State.templateHandlers[$Key] = @($Result.Handlers)
    foreach ($handler in $Result.Failed.Keys) {
        $State.errors.Add([ordered]@{ part = "$($Key):$handler"; message = $Result.Failed[$handler] })
    }
    foreach ($warning in @($Result.Warnings)) { if ($warning) { Add-PP365Warning -State $State -Text "$($Key): $warning" } }
    $Result.Note
}
