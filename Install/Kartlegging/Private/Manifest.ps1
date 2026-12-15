# The customer manifest: reading, checking and resolving it, and the check that an export folder
# is safe to write to (never in the PP365 repo, and only in a folder git ignores).

$script:ManifestProperties = @('$schema', 'manifestVersion', 'customer', 'tenant', 'clientId', 'exportFolder', 'hubs', 'sources', 'ownedRows')
$script:HubProperties = @('id', 'url', 'role', 'channel', 'language', 'sampleSites')
$script:HubRoles = @('production', 'test', 'course', 'other')
$script:KnownChannels = @('main', 'test', 'i18n', 'kurs')

<#
.SYNOPSIS
    Leser og kontrollerer et kartleggingsmanifest.

.DESCRIPTION
    Samler alle feilene i manifestet og stopper med dem samlet. Advarsler skrives med
    Write-Warning. Gir tilbake manifestet med fulle stier og standardverdier.

.PARAMETER Path
    Manifestfilen i kundens repo.
#>
function Read-PP365Manifest {
    [CmdletBinding()]
    param([Parameter(Mandatory)][string]$Path)

    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) { throw "Fant ikke manifestet $Path." }
    $fullPath = (Resolve-Path -LiteralPath $Path).Path
    $directory = Split-Path -Parent $fullPath
    try {
        $raw = Get-Content -Raw -LiteralPath $fullPath | ConvertFrom-Json -Depth 32
    }
    catch {
        throw "Manifestet $fullPath er ikke gyldig JSON: $($_.Exception.Message)"
    }
    if ($raw -isnot [pscustomobject]) { throw "Manifestet $fullPath må være et JSON-objekt." }

    $errors = [System.Collections.Generic.List[string]]::new()
    $warnings = [System.Collections.Generic.List[string]]::new()
    $names = @($raw.PSObject.Properties.Name)

    foreach ($unknown in @($names | Where-Object { $script:ManifestProperties -notcontains $_ })) {
        $warnings.Add("Ukjent felt i manifestet: $unknown.")
    }

    if ($names -notcontains 'manifestVersion') { $errors.Add('manifestVersion mangler.') }
    elseif ($raw.manifestVersion -ne 1) { $errors.Add("manifestVersion $($raw.manifestVersion) er ukjent. Verktøyet kjenner versjon 1.") }

    $customer = "$($raw.customer)"
    if ($customer -notmatch '^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$') {
        $errors.Add('customer må være et kortnavn med bokstaver, tall, - og _ (høyst 64 tegn).')
    }

    $tenant = "$($raw.tenant)".Trim().ToLowerInvariant()
    if ($tenant -notmatch '^[a-z0-9-]+(\.[a-z0-9-]+)+$') {
        $errors.Add('tenant må være vertsnavnet, for eksempel contoso.sharepoint.com.')
        $tenant = $null
    }
    elseif ($tenant -notmatch '\.sharepoint\.') {
        $warnings.Add("tenant $tenant er ikke en sharepoint-adresse.")
    }

    $clientId = $script:DefaultClientId
    if ($names -contains 'clientId' -and $null -ne $raw.clientId) {
        $parsed = [guid]::Empty
        if ([guid]::TryParse("$($raw.clientId)", [ref]$parsed)) { $clientId = "$parsed" }
        else { $errors.Add("clientId «$($raw.clientId)» er ikke en GUID.") }
    }

    $exportFolder = $null
    if ([string]::IsNullOrWhiteSpace("$($raw.exportFolder)")) { $errors.Add('exportFolder mangler.') }
    else { $exportFolder = Resolve-PP365ManifestPath -Directory $directory -Path "$($raw.exportFolder)" }

    $hubs = [System.Collections.Generic.List[object]]::new()
    $hubIds = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::OrdinalIgnoreCase)
    if ($raw.hubs -isnot [array] -or @($raw.hubs).Count -eq 0) {
        $errors.Add('hubs må være en liste med minst én hub.')
    }
    else {
        $index = 0
        foreach ($hub in @($raw.hubs)) {
            $index++
            $hubLabel = "hubs[$index]"
            if ($hub -isnot [pscustomobject]) { $errors.Add("$hubLabel må være et objekt."); continue }
            $hubNames = @($hub.PSObject.Properties.Name)
            foreach ($unknown in @($hubNames | Where-Object { $script:HubProperties -notcontains $_ })) {
                $warnings.Add("Ukjent felt i $($hubLabel): $unknown.")
            }

            $id = "$($hub.id)".ToLowerInvariant()
            if ($id -notmatch '^[a-z0-9][a-z0-9-]{0,31}$') { $errors.Add("$($hubLabel).id må være et kort navn med små bokstaver, tall og - (høyst 32 tegn).") }
            elseif (-not $hubIds.Add($id)) { $errors.Add("$($hubLabel).id «$id» er brukt før.") }
            else { $hubLabel = "hub «$id»" }

            $url = ConvertTo-PP365SiteUrl -Url "$($hub.url)" -Tenant $tenant
            if (-not $url) { $errors.Add("$($hubLabel): url må være https://$(if ($tenant) { $tenant } else { '<tenant>' })/sites/<navn> eller /teams/<navn>.") }

            $role = "$($hub.role)"
            if ($script:HubRoles -notcontains $role) { $errors.Add("$($hubLabel): role må være $($script:HubRoles -join ', ').") }

            $channel = "$($hub.channel)"
            if (-not $channel) { $errors.Add("$($hubLabel): channel mangler.") }
            elseif ($script:KnownChannels -notcontains $channel) { $warnings.Add("$($hubLabel): kanalen «$channel» er ikke en av $($script:KnownChannels -join ', ').") }

            $language = "$($hub.language)"
            if ($script:SupportedLanguages -notcontains $language) { $errors.Add("$($hubLabel): language må være $($script:SupportedLanguages -join ' eller ').") }

            $sampleSites = [System.Collections.Generic.List[string]]::new()
            foreach ($site in @($hub.sampleSites | Where-Object { $null -ne $_ })) {
                $siteUrl = ConvertTo-PP365SiteUrl -Url "$site" -Tenant $tenant
                if (-not $siteUrl) { $errors.Add("$($hubLabel): eksempelområdet «$site» er ikke et område i tenanten.") }
                elseif ($url -and $siteUrl -eq $url) { $warnings.Add("$($hubLabel): eksempelområdet er huben selv, og hoppes over.") }
                else { $sampleSites.Add($siteUrl) }
            }

            $hubs.Add([pscustomobject]@{
                    Id          = $id
                    Url         = $url
                    Role        = $role
                    Channel     = $channel
                    Language    = $language
                    SampleSites = @($sampleSites)
                })
        }
    }

    $sources = Read-PP365ManifestSources -Raw $raw.sources -Directory $directory -HubIds $hubIds -Errors $errors -Warnings $warnings
    $ownedRows = Read-PP365ManifestOwnedRows -Raw $raw.ownedRows -Errors $errors

    if ($errors.Count -gt 0) {
        throw "Manifestet $fullPath har $($errors.Count) feil:`n - $($errors -join "`n - ")"
    }
    foreach ($warning in $warnings) { Write-Warning $warning }

    [pscustomobject]@{
        PSTypeName      = 'PP365.Kartlegging.Manifest'
        Path            = $fullPath
        Directory       = $directory
        ManifestVersion = 1
        Customer        = $customer
        Tenant          = $tenant
        ClientId        = $clientId
        ExportFolder    = $exportFolder
        Hubs            = @($hubs)
        Sources         = $sources
        OwnedRows       = @($ownedRows)
        Warnings        = @($warnings)
    }
}

function Resolve-PP365ManifestPath {
    param([string]$Directory, [string]$Path)
    if ([System.IO.Path]::IsPathRooted($Path)) { return [System.IO.Path]::GetFullPath($Path) }
    [System.IO.Path]::GetFullPath((Join-Path $Directory $Path))
}

# The site address without a trailing slash, or $null when it is not a site under the tenant.
function ConvertTo-PP365SiteUrl {
    param([string]$Url, [string]$Tenant)
    $match = [regex]::Match($Url.Trim(), '^https://([^/]+)/(sites|teams)/([^/?#]+)/?$', 'IgnoreCase')
    if (-not $match.Success) { return $null }
    $hostName = $match.Groups[1].Value.ToLowerInvariant()
    if ($Tenant -and $hostName -ne $Tenant) { return $null }
    "https://$hostName/$($match.Groups[2].Value.ToLowerInvariant())/$($match.Groups[3].Value)"
}

function Resolve-PP365SourcePattern {
    param([string]$Directory, [string]$Pattern, [string]$Label, $Warnings)
    $full = Resolve-PP365ManifestPath -Directory $Directory -Path $Pattern
    $matched = @(Resolve-Path -Path $full -ErrorAction SilentlyContinue | ForEach-Object { $_.Path })
    if ($matched.Count -eq 0) { $Warnings.Add("$($Label): «$Pattern» treffer ingen filer.") }
    $matched
}

function Read-PP365ManifestSources {
    param($Raw, [string]$Directory, $HubIds, $Errors, $Warnings)
    $result = [pscustomobject]@{ HubTemplates = @(); ProjectTemplates = @(); Extensions = @(); Scripts = @() }
    if ($null -eq $Raw) { return $result }
    if ($Raw -isnot [pscustomobject]) { $Errors.Add('sources må være et objekt.'); return $result }
    foreach ($unknown in @($Raw.PSObject.Properties.Name | Where-Object { @('hubTemplates', 'projectTemplates', 'extensions', 'scripts') -notcontains $_ })) {
        $Warnings.Add("Ukjent felt i sources: $unknown.")
    }

    $templates = foreach ($template in @($Raw.hubTemplates | Where-Object { $null -ne $_ })) {
        if ([string]::IsNullOrWhiteSpace("$($template.path)")) { $Errors.Add('sources.hubTemplates: hver mal må ha path.'); continue }
        $path = Resolve-PP365ManifestPath -Directory $Directory -Path "$($template.path)"
        if (-not (Test-Path -LiteralPath $path)) { $Warnings.Add("sources.hubTemplates: «$($template.path)» finnes ikke.") }
        $templateHubs = @($template.hubs | Where-Object { $_ } | ForEach-Object { "$_".ToLowerInvariant() })
        foreach ($unknownHub in @($templateHubs | Where-Object { -not $HubIds.Contains($_) })) {
            $Errors.Add("sources.hubTemplates: «$($template.path)» viser til huben «$unknownHub», som ikke står i hubs.")
        }
        [pscustomobject]@{ Path = $path; Hubs = $templateHubs }
    }
    $result.HubTemplates = @($templates)

    foreach ($pair in @(@('projectTemplates', 'ProjectTemplates'), @('extensions', 'Extensions'), @('scripts', 'Scripts'))) {
        $files = foreach ($pattern in @($Raw.($pair[0]) | Where-Object { $_ })) {
            Resolve-PP365SourcePattern -Directory $Directory -Pattern "$pattern" -Label "sources.$($pair[0])" -Warnings $Warnings
        }
        $result.($pair[1]) = @($files | Select-Object -Unique)
    }
    $result
}

function Read-PP365ManifestOwnedRows {
    param($Raw, $Errors)
    if ($null -eq $Raw) { return @() }
    $configStems = @((Get-PP365ConfigLists).lists.stem)
    $index = 0
    foreach ($entry in @($Raw)) {
        $index++
        $list = "$($entry.list)"
        if ($configStems -cnotcontains $list) {
            $Errors.Add("ownedRows[$index]: listen «$list» er ikke en konfigurasjonsliste. Bruk navnet fra ressursfilene, for eksempel $($configStems[0]).")
            continue
        }
        $keys = @($entry.keys | Where-Object { -not [string]::IsNullOrWhiteSpace("$_") } | ForEach-Object { "$_" })
        if ($keys.Count -eq 0) { $Errors.Add("ownedRows[$index]: keys må ha minst én nøkkel."); continue }
        [pscustomobject]@{ List = $list; Keys = $keys }
    }
}

#region Export folder
# The nearest folder of the path that exists, so git can be asked about a folder not made yet.
function Get-PP365ExistingAncestor {
    param([string]$Path)
    $current = [System.IO.Path]::GetFullPath($Path)
    while ($current -and -not (Test-Path -LiteralPath $current -PathType Container)) {
        $current = Split-Path -Parent $current
    }
    $current
}

function Test-PP365GitAvailable {
    [bool](Get-Command git -CommandType Application -ErrorAction SilentlyContinue)
}

# The top of the git work tree the folder is in, as git spells it, or $null outside a work tree.
function Get-PP365GitRoot {
    param([string]$Directory)
    $root = & git -C $Directory rev-parse --show-toplevel 2>$null
    if ($LASTEXITCODE -ne 0 -or -not $root) { return $null }
    [System.IO.Path]::GetFullPath("$root".Trim())
}

# True for a clone of prosjektportalen365 (or a fork): it has rush.json and the hub template.
function Test-PP365SourceRepo {
    param([string]$Root)
    (Test-Path -LiteralPath (Join-Path $Root 'rush.json')) -and (Test-Path -LiteralPath (Join-Path $Root 'Templates/Portfolio/Portfolio.xml'))
}

function Find-PP365DotGit {
    param([string]$Directory)
    $current = $Directory
    while ($current) {
        if (Test-Path -LiteralPath (Join-Path $current '.git')) { return $current }
        $current = Split-Path -Parent $current
    }
    $null
}

<#
    Stops unless the export folder is safe: not in prosjektportalen365, and in another git repo only
    when git ignores it. Gives back the full path.
#>
function Assert-PP365ExportFolder {
    param([Parameter(Mandatory)][string]$Path)
    $full = [System.IO.Path]::GetFullPath($Path)
    $ancestor = Get-PP365ExistingAncestor -Path $full

    if (-not (Test-PP365GitAvailable)) {
        $dotGit = Find-PP365DotGit -Directory $ancestor
        if ($dotGit) { throw "Eksportmappen $full ligger i git-repoet $dotGit, men git finnes ikke her, så verktøyet kan ikke kontrollere at mappen er ignorert." }
        return $full
    }

    $toolRepo = Get-PP365GitRoot -Directory $script:ToolRoot
    $exportRepo = Get-PP365GitRoot -Directory $ancestor
    if (-not $exportRepo) { return $full }

    if ((Test-PP365SourceRepo -Root $exportRepo) -or ($toolRepo -and (Test-PP365SourceRepo -Root $toolRepo) -and $exportRepo -eq $toolRepo)) {
        throw "Eksportmappen $full ligger i prosjektportalen365-repoet ($exportRepo). Eksporter har kundedata og skal ligge i kundens repo, i en mappe git ignorerer."
    }

    # Ask about a file inside the folder: a pattern for the folder itself ('Eksport/') only matches
    # a path git knows is a folder, and the folder may not exist yet.
    $relative = [System.IO.Path]::GetRelativePath($ancestor, $full)
    $probe = if ($relative -eq '.') { '.kartlegging' } else { (Join-Path $relative '.kartlegging') }
    & git -C $ancestor check-ignore -q --no-index -- $probe 2>$null
    if ($LASTEXITCODE -ne 0) {
        throw "Eksportmappen $full ligger i git-repoet $exportRepo, men git ignorerer den ikke. Legg mappen i .gitignore i kundens repo først."
    }
    $full
}
#endregion
