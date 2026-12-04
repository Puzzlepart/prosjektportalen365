# The report: Markdown shaped like the "Funn i produksjon" chapter of an upgrade plan, and the
# findings as JSON beside it.

$script:SeverityOrder = @{ high = 0; medium = 1; low = 2; info = 3 }
$script:SeverityLabels = @{ high = 'høy'; medium = 'middels'; low = 'lav'; info = 'info' }
$script:KindLabels = [ordered]@{
    siteField    = 'Områdekolonner'
    contentType  = 'Innholdstyper'
    list         = 'Lister'
    row          = 'Rader i konfigurasjonslistene'
    page         = 'Sider'
    navigation   = 'Menypunkter'
    customAction = 'Egendefinerte handlinger'
    file         = 'Prosjektmaler og tillegg'
}

function ConvertTo-PP365MarkdownText {
    param([string]$Text)
    if (-not $Text) { return '' }
    ($Text -replace '\r?\n', ' ') -replace '\|', '\|'
}

function Format-PP365Finding {
    param([System.Collections.IDictionary]$Finding, [int]$MaxItems = 20)
    $lines = [System.Collections.Generic.List[string]]::new()
    $lines.Add("### $($Finding.title)")
    $lines.Add('')
    $lines.Add("*Alvorlighet: $($script:SeverityLabels[$Finding.severity]). Regel: ``$($Finding.id)``.*")
    $lines.Add('')
    # The consequence repeats the first items; the list below has them all.
    $lines.Add(($Finding.consequence -replace ':\s[^:]*$', '.'))
    $lines.Add('')
    foreach ($item in @($Finding.items | Select-Object -First $MaxItems)) { $lines.Add("- $(ConvertTo-PP365MarkdownText $item)") }
    if (@($Finding.items).Count -gt $MaxItems) { $lines.Add("- … og $(@($Finding.items).Count - $MaxItems) til, se funn.json") }
    $lines.Add('')
    if ($Finding.fix) { $lines.Add("**Tiltak:** $($Finding.fix)"); $lines.Add('') }
    $lines
}

function Format-PP365CompareSection {
    param([object[]]$Entries, [string]$Intro, [int]$MaxPerKind = 15)
    $lines = [System.Collections.Generic.List[string]]::new()
    if ($Entries.Count -eq 0) { $lines.Add('Ingen.'); $lines.Add(''); return $lines }
    $lines.Add($Intro)
    $lines.Add('')
    foreach ($kind in $script:KindLabels.Keys) {
        $group = @($Entries | Where-Object { $_.kind -eq $kind })
        if ($group.Count -eq 0) { continue }
        $lines.Add("**$($script:KindLabels[$kind])** ($($group.Count))")
        $lines.Add('')
        foreach ($entry in @($group | Select-Object -First $MaxPerKind)) {
            $label = if ($entry.list) { "$($entry.list): $($entry.key)" } else { "$($entry.key)" }
            $note = Get-PP365CompareNote $entry
            $lines.Add("- $(ConvertTo-PP365MarkdownText $label)$(if ($note) { " – $(ConvertTo-PP365MarkdownText $note)" })")
        }
        if ($group.Count -gt $MaxPerKind) { $lines.Add("- … og $($group.Count - $MaxPerKind) til, se comparison.json") }
        $lines.Add('')
    }
    $lines
}

function Get-PP365CompareNote {
    param($Entry)
    $detail = $Entry.detail
    if (-not $detail) { return $null }
    if ($detail.olderStandard) { return "standardtekst i $(@($detail.olderStandard)[0].from)–$(@($detail.olderStandard)[0].to)$(if ($detail.removedFromStandard) { ', tatt ut av standarden senere' })" }
    if ($detail.changed) { return "endret: $(@($detail.changed.Keys) -join ', ')" }
    if ($detail.properties) { return "endret: $(@($detail.properties) -join ', ')" }
    if ($detail.addedFields -or $detail.removedFields) { return "kolonner lagt til: $(@($detail.addedFields) -join ', '); tatt ut: $(@($detail.removedFields) -join ', ')" }
    if ($detail.customRow) { return 'egen rad' }
    if ($detail.name) { return "$($detail.name)" }
    if ($detail.displayName) { return "$($detail.displayName)" }
    if ($detail.url) { return "$($detail.url)" }
    $null
}

<#
.SYNOPSIS
    Skriver rapporten (rapport.md) og funnene (funn.json).
#>
function Write-PP365Report {
    [CmdletBinding()]
    param(
        [Parameter(Mandatory)][System.Collections.IDictionary]$Findings,
        [Parameter(Mandatory)][System.Collections.IDictionary]$Comparison,
        [Parameter(Mandatory)][System.Collections.IDictionary]$Tenant,
        [Parameter(Mandatory)][string]$Folder
    )
    $sorted = @($Findings.findings | Sort-Object { $script:SeverityOrder["$($_.severity)"] }, { $_.id })
    $lines = [System.Collections.Generic.List[string]]::new()
    $source = $Tenant.source
    $lines.Add("# Kartlegging før oppgradering: $($source.hub)")
    $lines.Add('')
    $lines.Add('| | |')
    $lines.Add('|---|---|')
    $lines.Add("| Hub | $($source.url) |")
    $lines.Add("| Fra versjon | $($Findings.fromVersion)$(if ($source.channel) { ", kanal $($source.channel)" }) |")
    $lines.Add("| Til versjon | $($Findings.toVersion) |")
    $lines.Add("| Språk | $($source.language) |")
    $readAt = if ($source.readAt -is [datetime]) { $source.readAt.ToUniversalTime().ToString('yyyy-MM-dd HH:mm') + ' UTC' } else { "$($source.readAt)" }
    $lines.Add("| Eksportert | $readAt |")
    $lines.Add("| Verktøy | $(Get-PP365ToolVersion) |")
    $lines.Add('')
    $phaseLabels = [ordered]@{ before = 'før'; after = 'etter'; info = 'til opplysning' }
    $counts = foreach ($phase in $phaseLabels.Keys) {
        $count = @($sorted | Where-Object { $_.phase -eq $phase }).Count
        if ($count) { "$count $($phaseLabels[$phase])" }
    }
    $lines.Add("$($sorted.Count) funn$(if ($counts.Count) { ": $($counts -join ', ')" }). Reglene som ble kontrollert uten funn, står i vedlegget.")
    $lines.Add('')

    foreach ($section in @(@('before', 'Må gjøres før oppgraderingen'), @('after', 'Må gjøres etter oppgraderingen'), @('info', 'Til opplysning'))) {
        $lines.Add("## $($section[1])")
        $lines.Add('')
        $group = @($sorted | Where-Object { $_.phase -eq $section[0] })
        if ($group.Count -eq 0) { $lines.Add('Ingen funn.'); $lines.Add('') }
        foreach ($finding in $group) { foreach ($line in (Format-PP365Finding $finding)) { $lines.Add($line) } }
    }

    $entries = @($Comparison.entries)
    $lines.Add('## Ukjente tilpasninger')
    $lines.Add('')
    foreach ($line in (Format-PP365CompareSection -Entries @($entries | Where-Object { $_.outcome -eq 'unknown' }) -Intro 'Det som bare finnes i tenanten, eller er endret der, og som ikke står i kundens repo. Det bør inn i repoet, eller i ownedRows i manifestet, så repoet er fasit.')) { $lines.Add($line) }
    $lines.Add('## Avvik mellom repoet og tenanten')
    $lines.Add('')
    foreach ($line in (Format-PP365CompareSection -Entries @($entries | Where-Object { $_.outcome -eq 'drift' }) -Intro 'Står i kundens repo, men er annerledes i tenanten.')) { $lines.Add($line) }
    $lines.Add('## Eldre standard')
    $lines.Add('')
    foreach ($line in (Format-PP365CompareSection -Entries @($entries | Where-Object { $_.outcome -eq 'olderStandard' }) -Intro 'Standardtekster og -kolonner fra en eldre versjon. Oppgraderingen endrer dem ikke.' -MaxPerKind 10)) { $lines.Add($line) }

    $lines.Add('## Vedlegg: kontrollert uten funn')
    $lines.Add('')
    $quiet = @($Findings.checked | Where-Object { $_.outcome -ne 'finding' })
    if ($quiet.Count -eq 0) { $lines.Add('Ingen.') }
    foreach ($rule in $quiet) {
        $lines.Add("- ``$($rule.id)``: $($rule.title)$(if ($rule.outcome -eq 'error') { " – **kunne ikke kontrolleres:** $(ConvertTo-PP365MarkdownText $rule.message)" })")
    }
    $lines.Add('')
    $lines.Add('## Vedlegg: sammenligningen')
    $lines.Add('')
    $lines.Add('| Type | standard | eldre standard | kjent | ukjent | avvik | mangler |')
    $lines.Add('|---|---|---|---|---|---|---|')
    foreach ($kind in $script:KindLabels.Keys) {
        if (-not $Comparison.summary.Contains($kind)) { continue }
        $row = $Comparison.summary[$kind]
        $cells = foreach ($outcome in 'standard', 'olderStandard', 'known', 'unknown', 'drift', 'missing') { if ($row.Contains($outcome)) { $row[$outcome] } else { 0 } }
        $lines.Add("| $($script:KindLabels[$kind]) | $($cells -join ' | ') |")
    }
    $lines.Add('')

    if (-not (Test-Path -LiteralPath $Folder)) { New-Item -ItemType Directory -Path $Folder -Force | Out-Null }
    $reportPath = Join-Path $Folder 'rapport.md'
    Set-Content -LiteralPath $reportPath -Value ($lines -join "`n") -Encoding utf8NoBOM
    Write-PP365Json -InputObject $Findings -Path (Join-Path $Folder 'funn.json')
    $reportPath
}
