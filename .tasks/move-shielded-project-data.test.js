/**
 * Tests for Install/Scripts/MoveShieldedProjectData.ps1, which copies a shielded project's status
 * reports, their files and its archive log from the hub to the project site, and can then move
 * the hub's copies to its recycle bin: what a run copies, what a second run completes after a run
 * that stopped, and above all when nothing is removed from the hub. pwsh runs the script itself
 * from a made-up release package, over stand-ins for the PnP cmdlets against a hub and a project
 * kept in memory. Nothing here signs in anywhere. Run with `npm run test:tasks`; skipped with a
 * notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const SCRIPTS = path.join(ROOT, 'Install', 'Scripts')
const HUB = 'https://contoso.sharepoint.com/sites/pp'
const PROJECT = 'https://contoso.sharepoint.com/sites/skjermet'
const HUB_ID = '000000aa-0000-0000-0000-000000000000'
const PROJECT_ID = '000000bb-0000-0000-0000-000000000000'
const OTHER_ID = '000000cc-0000-0000-0000-000000000000'
const KARI = 'kari@contoso.no'
const OLA = 'ola@contoso.no'

/** The titles the script finds the lists by, from the release's Norwegian resources. */
const TITLES = Object.fromEntries(
    Object.entries({
        status: 'Lists_ProjectStatus_Title',
        files: 'Lists_ProjectStatusAttachments_Title',
        archive: 'Lists_ArchiveLog_Title',
        projects: 'Lists_Projects_Title',
        timeline: 'Lists_TimelineContent_Title'
    }).map(([name, key]) => {
        const resx = fs.readFileSync(path.join(ROOT, 'Templates', 'Portfolio', 'Resources.no-NB.resx'), 'utf8')
        const match = resx.match(new RegExp(`<data name="${key}"[^>]*>\\s*<value>([^<]*)</value>`))
        assert.ok(match, `${key} is not in Resources.no-NB.resx`)
        return [name, match[1]]
    })
)

/** A report's two files, as the status page stores them. */
const files = (id) => [
    { name: 'Snapshot.png', content: `snapshot of ${id}`, created: '2026-11-03T09:00:05Z', modified: '2026-11-03T09:00:06Z', author: KARI, editor: KARI },
    { name: 'PersistedSectionDataJson.json', content: `sections of ${id}`, created: '2026-11-03T09:00:07Z', modified: '2026-11-03T09:00:08Z', author: KARI, editor: OLA }
]

/** A status report on the hub. */
const report = (id, title, siteId, day, withFiles = true) => ({
    id,
    title,
    siteId,
    created: `2026-11-${day}T09:00:00Z`,
    modified: `2026-11-${day}T10:30:00Z`,
    author: KARI,
    editor: OLA,
    files: withFiles ? files(id) : []
})

/**
 * The hub every scenario starts from: three reports of the project, one in a report series and one
 * a draft without files, and beside them a report, an archive log entry and an entry in Prosjekter
 * that are another project's.
 */
const HUB_STATE = {
    reports: [
        report(11, 'Status november', PROJECT_ID, '03'),
        report(12, 'En annens rapport', OTHER_ID, '04'),
        report(14, 'Status desember', `${PROJECT_ID}-delprosjekt`, '05'),
        report(15, 'Utkast uten filer', PROJECT_ID, '06', false)
    ],
    entries: [
        { id: 3, title: 'Faseovergang', webUrl: PROJECT, created: '2026-11-07T08:00:00Z', modified: '2026-11-07T08:00:00Z', author: OLA, editor: OLA },
        { id: 4, title: 'En annens oppføring', webUrl: 'https://contoso.sharepoint.com/sites/annet', created: '2026-11-08T08:00:00Z', modified: '2026-11-08T08:00:00Z', author: OLA, editor: OLA }
    ],
    rows: [
        { id: 54, siteId: PROJECT_ID },
        { id: 55, siteId: OTHER_ID }
    ]
}

/** A project that is shielded and has nothing from the hub yet. */
const EMPTY_PROJECT = { reports: [], entries: [] }

/** The project's own copy of the hub's report `id`, as a run leaves it, with the files it got. */
const copyOf = (id, projectId, copiedFiles) => {
    const original = HUB_STATE.reports.find((candidate) => candidate.id === id)
    return { ...original, id: projectId, files: copiedFiles ?? original.files }
}

const SCENARIOS = [
    { name: 'what if', runs: [{ whatIf: true }] },
    { name: 'what if with removal', runs: [{ whatIf: true, switches: ['RemoveFromHub'] }] },
    {
        name: 'what if with removal, no entry in Prosjekter',
        hub: { ...HUB_STATE, rows: HUB_STATE.rows.filter((row) => row.siteId !== PROJECT_ID) },
        runs: [{ whatIf: true, switches: ['RemoveFromHub'] }]
    },
    { name: 'copy', runs: [{}] },
    { name: 'second run', runs: [{}, {}] },
    // The upload of one file fails: the report's copy is whole, and one of its files is missing.
    { name: 'a file is not uploaded', runs: [{ fail: { addFile: 'PersistedSectionDataJson.json', inFolder: '2' } }, {}] },
    // The file is uploaded, but its times and people cannot be set.
    { name: "a file's times are not set", runs: [{ fail: { fileSystemValues: true } }, {}] },
    // As the script's first version left it when a file failed: the next run then stopped for good.
    {
        name: 'a copy from an earlier run lacks a file',
        project: { reports: [copyOf(11, 1, files(11).slice(0, 1))], entries: [] },
        runs: [{ switches: ['RemoveFromHub'] }]
    },
    { name: 'copy and remove', runs: [{ switches: ['RemoveFromHub'] }] },
    { name: 'remove after an earlier copy', runs: [{}, { switches: ['RemoveFromHub'] }] },
    // The second read of the hub's library, in the check before the removal.
    { name: "the hub's files cannot be read before the removal", runs: [{}, { switches: ['RemoveFromHub'], fail: { readLibrary: 'hub', call: 2 } }] },
    { name: "the project's files cannot be read before the removal", runs: [{}, { switches: ['RemoveFromHub'], fail: { readLibrary: 'project', call: 2 } }] },
    { name: 'removal under -Confirm', runs: [{}, { switches: ['RemoveFromHub'], confirm: true }] },
    {
        name: 'a report made on the project',
        project: { reports: [{ ...report(1, 'Laget i prosjektet', PROJECT_ID, '20', false) }], entries: [] },
        runs: [{}]
    }
].map((scenario) => ({ hub: HUB_STATE, project: EMPTY_PROJECT, ...scenario }))

/**
 * Builds the hub and the project of each scenario, runs the script once per run over the stand-ins,
 * and writes what each run called, said and ended with, and what the two sites hold afterwards.
 * `$global:Fail` is what the scenario makes fail in the run. A stand-in takes -ErrorAction and
 * -WarningAction as parameters of its own, as a function that is no cmdlet has no common ones.
 */
const RUNNER = String.raw`
param([string]$Script, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'

# A time in UTC, as Get-PnPListItem gives it. ConvertFrom-Json has made a date of the scenario's text already.
function ConvertTo-Date($Value) {
    if ($Value -is [datetime]) { return $Value.ToUniversalTime() }
    [datetime]::Parse("$Value", [cultureinfo]::InvariantCulture, [System.Globalization.DateTimeStyles]::RoundtripKind).ToUniversalTime()
}
function ConvertTo-Text($Date) { if ($Date) { ([datetime]$Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ') } }
function New-UserValue($Email) { if ($Email) { [pscustomobject]@{ Email = "$Email"; LookupValue = "$Email" } } }
function New-Field($Name, $Type = 'Text', [bool]$ReadOnly = $false, [bool]$FromBase = $false) {
    [pscustomobject]@{ InternalName = $Name; Title = $Name; TypeAsString = $Type; ReadOnlyField = $ReadOnly; FromBaseType = $FromBase; Hidden = $false }
}
function New-StandInList($Title, $Root, $Fields = @(), $ContentTypes = @()) {
    [pscustomobject]@{
        Title = $Title; RootFolder = [pscustomobject]@{ ServerRelativeUrl = $Root }; NextId = 1
        Items = [System.Collections.Generic.List[object]]::new(); Fields = $Fields; ContentTypes = $ContentTypes
    }
}
function Add-StandInItem($List, [hashtable]$Values, $Id) {
    if (-not $Id) { $Id = $List.NextId }
    $List.NextId = [Math]::Max([int]$List.NextId, [int]$Id + 1)
    $Item = [pscustomobject]@{ Id = [int]$Id; FieldValues = $Values }
    $List.Items.Add($Item)
    return $Item
}
function Get-SystemValues($Spec) {
    @{ Created = (ConvertTo-Date $Spec.created); Modified = (ConvertTo-Date $Spec.modified); Author = (New-UserValue $Spec.author); Editor = (New-UserValue $Spec.editor) }
}
# A file in a files library, in the folder of the report with the given ID; the folder is made with it.
function Add-StandInFile($Library, $FolderName, $Name, $Content, [hashtable]$System) {
    $Root = $Library.RootFolder.ServerRelativeUrl
    $FolderUrl = "$Root/$FolderName"
    if (-not ($Library.Items | Where-Object { $_.FieldValues.FSObjType -eq '1' -and $_.FieldValues.FileRef -eq $FolderUrl })) {
        [void](Add-StandInItem $Library @{ FSObjType = '1'; FileRef = $FolderUrl; FileLeafRef = "$FolderName"; FileDirRef = $Root })
    }
    $Values = @{ FSObjType = '0'; FileRef = "$FolderUrl/$Name"; FileLeafRef = "$Name"; FileDirRef = $FolderUrl; Content = "$Content" }
    foreach ($Key in $System.Keys) { $Values[$Key] = $System[$Key] }
    return Add-StandInItem $Library $Values
}
function New-Site($Name, $Url, $Id, $HubSiteId, $State, $Titles) {
    $Path = ([uri]$Url).AbsolutePath
    $System = @((New-Field 'Created' 'DateTime' $true $true), (New-Field 'Modified' 'DateTime' $true $true), (New-Field 'Author' 'User' $true $true), (New-Field 'Editor' 'User' $true $true))
    $StatusType = [pscustomobject]@{ Id = [pscustomobject]@{ StringValue = '0x010022252E35737A413FB56A1BA53862F6D5' }; Name = 'Prosjektstatus' }
    $Site = [pscustomobject]@{
        Name = $Name; Url = $Url; ServerRelativeUrl = $Path; Id = [guid]$Id; HubSiteId = [guid]$HubSiteId
        Lists = @{}; Recycled = [System.Collections.Generic.List[string]]::new(); LibraryReads = 0
    }
    $Site.Lists[$Titles.status] = New-StandInList $Titles.status "$Path/Lists/Prosjektstatus" (@((New-Field 'Title' 'Text' $false $true), (New-Field 'GtSiteId')) + $System) @($StatusType)
    $Site.Lists[$Titles.files] = New-StandInList $Titles.files "$Path/Prosjektstatusvedlegg" $System
    $Site.Lists[$Titles.archive] = New-StandInList $Titles.archive "$Path/Lists/Arkiveringslogg" (@((New-Field 'Title' 'Text' $false $true), (New-Field 'GtLogWebUrl')) + $System)
    foreach ($Report in @($State.reports)) {
        $Values = Get-SystemValues $Report
        $Values.Title = "$($Report.title)"; $Values.GtSiteId = "$($Report.siteId)"; $Values.Attachments = $false
        $Values.ContentTypeId = [pscustomobject]@{ StringValue = $StatusType.Id.StringValue }
        [void](Add-StandInItem $Site.Lists[$Titles.status] $Values $Report.id)
        foreach ($File in @($Report.files)) {
            [void](Add-StandInFile $Site.Lists[$Titles.files] $Report.id $File.name $File.content (Get-SystemValues $File))
        }
    }
    foreach ($Entry in @($State.entries)) {
        $Values = Get-SystemValues $Entry
        $Values.Title = "$($Entry.title)"; $Values.GtLogWebUrl = "$($Entry.webUrl)"
        [void](Add-StandInItem $Site.Lists[$Titles.archive] $Values $Entry.id)
    }
    if ($Name -eq 'hub') {
        $Site.Lists[$Titles.projects] = New-StandInList $Titles.projects "$Path/Lists/Prosjekter"
        $Site.Lists[$Titles.timeline] = New-StandInList $Titles.timeline "$Path/Lists/Tidslinjeinnhold"
        foreach ($Row in @($State.rows)) { [void](Add-StandInItem $Site.Lists[$Titles.projects] @{ GtSiteId = "$($Row.siteId)" } $Row.id) }
    }
    return $Site
}
function Export-Site($Site, $Titles) {
    $Library = $Site.Lists[$Titles.files]
    $FilesOf = {
        param($Id)
        @($Library.Items | Where-Object { $_.FieldValues.FSObjType -eq '0' -and $_.FieldValues.FileDirRef -eq "$($Library.RootFolder.ServerRelativeUrl)/$Id" } | ForEach-Object {
                $File = $_.FieldValues
                [ordered]@{
                    name = $File.FileLeafRef; content = $File.Content
                    created = (ConvertTo-Text $File.Created); modified = (ConvertTo-Text $File.Modified)
                    author = $File.Author.Email; editor = $File.Editor.Email
                }
            })
    }
    [ordered]@{
        reports  = @($Site.Lists[$Titles.status].Items | ForEach-Object {
                $Report = $_.FieldValues
                [ordered]@{
                    id = $_.Id; title = $Report.Title; siteId = $Report.GtSiteId
                    created = (ConvertTo-Text $Report.Created); modified = (ConvertTo-Text $Report.Modified)
                    author = $Report.Author.Email; editor = $Report.Editor.Email; files = @(& $FilesOf $_.Id)
                }
            })
        folders  = @($Library.Items | Where-Object { $_.FieldValues.FSObjType -eq '1' } | ForEach-Object { $_.FieldValues.FileLeafRef })
        files    = @($Library.Items | Where-Object { $_.FieldValues.FSObjType -eq '0' } | ForEach-Object { $_.FieldValues.FileRef.Substring($Library.RootFolder.ServerRelativeUrl.Length + 1) })
        entries  = @($Site.Lists[$Titles.archive].Items | ForEach-Object {
                [ordered]@{ id = $_.Id; title = $_.FieldValues.Title; created = (ConvertTo-Text $_.FieldValues.Created); author = $_.FieldValues.Author.Email }
            })
        rows     = @(if ($Site.Lists.ContainsKey($Titles.projects)) { $Site.Lists[$Titles.projects].Items | ForEach-Object { $_.Id } })
        recycled = @($Site.Recycled)
    }
}

function Add-Call([string]$Call) { $global:Calls.Add($Call) }
function Get-SiteOf($Connection) { $global:Sites | Where-Object { $_.Url -eq $Connection.Url } }
function Get-ListOf($Connection, $Title) { (Get-SiteOf $Connection).Lists["$Title"] }

function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object") }
function Connect-PnPOnline { param($Url, $ClientId, [switch]$ReturnConnection, $ErrorAction, $WarningAction) [pscustomobject]@{ Url = "$Url" } }
function Get-PnPWeb { param($Includes, $Connection) $Site = Get-SiteOf $Connection; [pscustomobject]@{ Language = [uint32]1044; ServerRelativeUrl = $Site.ServerRelativeUrl; Url = $Site.Url } }
function Get-PnPSite { param($Includes, $Connection) $Site = Get-SiteOf $Connection; [pscustomobject]@{ Id = $Site.Id; HubSiteId = $Site.HubSiteId } }
function Get-PnPList { param($Identity, $Includes, $Connection) Get-ListOf $Connection $Identity }
function Get-PnPField { param($List, $Connection) @((Get-ListOf $Connection $List).Fields) }
function Get-PnPContentType { param($List, $Connection) @((Get-ListOf $Connection $List).ContentTypes) }
function Get-PnPListItem {
    param($List, $PageSize, $Id, $Connection)
    $Site = Get-SiteOf $Connection
    if ("$List" -eq $global:S.titles.files) {
        $Site.LibraryReads++
        if ($global:Fail.readLibrary -eq $Site.Name -and $Site.LibraryReads -eq [int]$global:Fail.call) { throw "The request to [$List] was throttled" }
    }
    $Items = @($Site.Lists["$List"].Items)
    if ($Id) { return $Items | Where-Object { $_.Id -eq [int]$Id } }
    return $Items
}
function New-PnPUser {
    param($LoginName, $Connection)
    Add-Call "New-PnPUser $((Get-SiteOf $Connection).Name) $LoginName"
    [pscustomobject]@{ LoginName = "i:0#.f|membership|$LoginName" }
}
function Add-PnPListItem {
    param($List, $ContentType, $Values, $Connection)
    $Site = Get-SiteOf $Connection
    Add-Call "Add-PnPListItem $($Site.Name) $List"
    $Now = [datetime]::SpecifyKind([datetime]'2026-12-22T12:00:00', 'Utc')
    $Item = Add-StandInItem $Site.Lists["$List"] @{ Created = $Now; Modified = $Now; Author = (New-UserValue 'admin@contoso.no'); Editor = (New-UserValue 'admin@contoso.no') }
    if ($Values) { foreach ($Key in $Values.Keys) { $Item.FieldValues[$Key] = $Values[$Key] } }
    return $Item
}
function Set-PnPListItem {
    param($List, $Identity, $Values, $UpdateType, $Connection)
    $Site = Get-SiteOf $Connection
    if ("$List" -eq $global:S.titles.files -and $global:Fail.fileSystemValues) { throw 'The item could not be updated' }
    Add-Call "Set-PnPListItem $($Site.Name) $List $Identity"
    $Item = $Site.Lists["$List"].Items | Where-Object { $_.Id -eq [int]$Identity }
    foreach ($Key in $Values.Keys) {
        $Value = $Values[$Key]
        if ($Key -in 'Author', 'Editor') { $Value = New-UserValue ("$Value" -replace '^.*\|', '') }
        $Item.FieldValues[$Key] = $Value
    }
}
function Get-PnPFile {
    param($Url, [switch]$AsMemoryStream, [switch]$AsListItem, $Connection)
    $Site = Get-SiteOf $Connection
    $Item = $Site.Lists[$global:S.titles.files].Items | Where-Object { $_.FieldValues.FileRef -eq "$Url" }
    if (-not $Item) { throw "File Not Found: $Url" }
    if ($AsMemoryStream) { return , [System.IO.MemoryStream]::new([System.Text.Encoding]::UTF8.GetBytes($Item.FieldValues.Content)) }
    return $Item
}
function Add-PnPFile {
    param($Folder, $FileName, $Stream, $Connection)
    $Site = Get-SiteOf $Connection
    $FolderName = "$Folder".Split('/')[-1]
    if ($global:Fail.addFile -eq "$FileName" -and $global:Fail.inFolder -eq $FolderName) { throw "The file [$FileName] could not be saved" }
    Add-Call "Add-PnPFile $($Site.Name) $Folder/$FileName"
    $Content = [System.Text.Encoding]::UTF8.GetString($Stream.ToArray())
    $Now = [datetime]::SpecifyKind([datetime]'2026-12-22T12:00:00', 'Utc')
    $System = @{ Created = $Now; Modified = $Now; Author = (New-UserValue 'admin@contoso.no'); Editor = (New-UserValue 'admin@contoso.no') }
    $Item = Add-StandInFile $Site.Lists[$global:S.titles.files] $FolderName $FileName $Content $System
    [pscustomobject]@{ ServerRelativeUrl = $Item.FieldValues.FileRef }
}
function Remove-PnPFile {
    param($ServerRelativeUrl, [switch]$Recycle, [switch]$Force, $Connection)
    $Site = Get-SiteOf $Connection
    $Library = $Site.Lists[$global:S.titles.files]
    $Item = $Library.Items | Where-Object { $_.FieldValues.FileRef -eq "$ServerRelativeUrl" }
    if (-not $Item) { throw "File Not Found: $ServerRelativeUrl" }
    [void]$Library.Items.Remove($Item)
    $Site.Recycled.Add("file $("$ServerRelativeUrl".Substring($Library.RootFolder.ServerRelativeUrl.Length + 1))")
}
function Remove-PnPFolder {
    param($Name, $Folder, [switch]$Recycle, [switch]$Force, $Connection)
    $Site = Get-SiteOf $Connection
    $Library = $Site.Lists[$global:S.titles.files]
    $Url = "$($Library.RootFolder.ServerRelativeUrl)/$Name"
    if ($Library.Items | Where-Object { $_.FieldValues.FileDirRef -eq $Url }) { throw 'You must delete all the items in this folder before you can delete the folder' }
    $Item = $Library.Items | Where-Object { $_.FieldValues.FSObjType -eq '1' -and $_.FieldValues.FileRef -eq $Url }
    [void]$Library.Items.Remove($Item)
    $Site.Recycled.Add("folder $Name")
}
function Remove-PnPListItem {
    param($List, $Identity, [switch]$Recycle, [switch]$Force, $Connection)
    $Site = Get-SiteOf $Connection
    $Item = $Site.Lists["$List"].Items | Where-Object { $_.Id -eq [int]$Identity }
    [void]$Site.Lists["$List"].Items.Remove($Item)
    $Site.Recycled.Add("$List $Identity")
}

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $Hub = New-Site 'hub' $Scenario.hubUrl $Scenario.hubId $Scenario.hubId $Scenario.hub $Scenario.titles
    $Project = New-Site 'project' $Scenario.projectUrl $Scenario.projectId $Scenario.hubId $Scenario.project $Scenario.titles
    $global:Sites = @($Hub, $Project)
    $Runs = foreach ($Run in @($Scenario.runs)) {
        $global:Calls = [System.Collections.Generic.List[string]]::new()
        $global:Messages = [System.Collections.Generic.List[string]]::new()
        $global:Fail = if ($Run.fail) { $Run.fail } else { [pscustomobject]@{} }
        $Hub.LibraryReads = 0; $Project.LibraryReads = 0
        $Parameters = @{ HubUrl = $Scenario.hubUrl; ProjectUrl = $Scenario.projectUrl }
        foreach ($Switch in @($Run.switches | Where-Object { $_ })) { $Parameters[$Switch] = $true }
        if ($Run.whatIf) { $Parameters.WhatIf = $true }
        if ($Run.confirm) { $Parameters.Confirm = $true }
        $global:LASTEXITCODE = 0
        $Failure = ''
        try { [void](& $Script @Parameters) } catch { $Failure = "$_" }
        [ordered]@{ exitCode = $global:LASTEXITCODE; failure = $Failure; calls = @($global:Calls); messages = @($global:Messages) }
    }
    [ordered]@{ name = $Scenario.name; runs = @($Runs); hub = (Export-Site $Hub $Scenario.titles); project = (Export-Site $Project $Scenario.titles) }
}
ConvertTo-Json -InputObject @($Results) -Depth 8 -Compress | Set-Content -Path $Result -Encoding utf8
`

/** The package's shared functions, as far as the script needs them: no module is loaded here. */
const SHARED_FUNCTIONS = `
function Get-PnPVersion { return [version]"3.2.0" }
function LoadBundle { param([string]$Version) return [version]"3.2.0" }
`

/** Whether pwsh can be started here. */
function hasPwsh() {
    const probe = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.Major'], {
        encoding: 'utf8'
    })
    return !probe.error && probe.status === 0
}

const skip = hasPwsh() ? false : 'pwsh is not installed here: MoveShieldedProjectData.ps1 is not run'

/** Every scenario's result, by name; empty where pwsh is missing. */
const results = skip ? new Map() : runScenarios()

/**
 * Lays the script out as in a release package (`Scripts/` beside the resource files, which it reads
 * the lists' titles from), runs the scenarios in one pwsh process and reads what it wrote.
 */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-move-shielded-'))
    const scripts = path.join(dir, 'Scripts')
    const files = { runner: path.join(dir, 'runner.ps1'), scenarios: path.join(dir, 'scenarios.json'), result: path.join(dir, 'result.json') }
    try {
        fs.mkdirSync(scripts)
        for (const name of ['MoveShieldedProjectData.ps1', 'Resources.ps1']) fs.copyFileSync(path.join(SCRIPTS, name), path.join(scripts, name))
        fs.writeFileSync(path.join(scripts, 'SharedFunctions.ps1'), SHARED_FUNCTIONS)
        for (const language of ['no-NB', 'en-US']) {
            fs.copyFileSync(path.join(ROOT, 'Templates', 'Portfolio', `Resources.${language}.resx`), path.join(dir, `Resources.${language}.resx`))
        }
        fs.writeFileSync(files.runner, RUNNER)
        fs.writeFileSync(
            files.scenarios,
            JSON.stringify(SCENARIOS.map((scenario) => ({ hubUrl: HUB, projectUrl: PROJECT, hubId: HUB_ID, projectId: PROJECT_ID, titles: TITLES, ...scenario })))
        )
        const run = spawnSync(
            'pwsh',
            ['-NoProfile', '-NonInteractive', '-File', files.runner, '-Script', path.join(scripts, 'MoveShieldedProjectData.ps1'), '-Scenarios', files.scenarios, '-Result', files.result],
            { encoding: 'utf8' }
        )
        if (run.status !== 0) {
            throw new Error(`pwsh exited ${run.status}: ${run.stderr || run.stdout}`)
        }
        return new Map(JSON.parse(fs.readFileSync(files.result, 'utf8')).map((result) => [result.name, result]))
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

/** One scenario's result. */
function resultOf(name) {
    const result = results.get(name)
    assert.ok(result, `pwsh gave no result for "${name}"`)
    return result
}

/** The calls of a run that would change a site. */
const writes = (run) => run.calls.filter((call) => !call.startsWith('New-PnPUser'))

/** Fails unless the run ended as a run without an error does. */
function assertRanToTheEnd(run, name) {
    assert.equal(run.failure, '', `${name}: ${run.failure}`)
    assert.equal(run.exitCode, 0, `${name}: ${run.messages.join('\n')}`)
}

/** The project's reports as copies of the hub's, apart from their IDs. */
const withoutIds = (reports) => reports.map(({ id: _id, ...rest }) => rest)

/** What the hub has of the project, and of another project, before anything is removed. */
const HUB_BEFORE = {
    reports: [11, 12, 14, 15],
    folders: ['11', '12', '14'],
    entries: [3, 4],
    rows: [54, 55]
}

/** Fails unless the hub still has everything it started with. */
function assertHubUntouched(result) {
    assert.deepEqual(result.hub.recycled, [], 'something of the hub went to its recycle bin')
    assert.deepEqual(result.hub.reports.map((item) => item.id), HUB_BEFORE.reports)
    assert.deepEqual(result.hub.folders, HUB_BEFORE.folders)
    assert.deepEqual(result.hub.entries.map((item) => item.id), HUB_BEFORE.entries)
    assert.deepEqual(result.hub.rows, HUB_BEFORE.rows)
}

/** Fails unless the project has the hub's three reports of it, the files of two, and the entry. */
function assertEverythingCopied(result) {
    const originals = HUB_STATE.reports.filter((item) => item.siteId.startsWith(PROJECT_ID))
    assert.deepEqual(withoutIds(result.project.reports), withoutIds(originals))
    assert.deepEqual(
        result.project.entries.map(({ title, created, author }) => ({ title, created, author })),
        [{ title: 'Faseovergang', created: '2026-11-07T08:00:00Z', author: OLA }]
    )
    assert.deepEqual(result.project.recycled, [])
}

test('-WhatIf changes nothing on either site, with or without the removal', { skip }, () => {
    for (const name of ['what if', 'what if with removal']) {
        const result = resultOf(name)
        const [run] = result.runs
        assertRanToTheEnd(run, name)
        assert.deepEqual(writes(run), [])
        assert.deepEqual(result.project.reports, [])
        assertHubUntouched(result)
        assert.ok(run.messages.some((message) => message.includes('Nothing was changed (-WhatIf)')))
    }
})

test('-WhatIf with the removal tells what would go, and names the entry in Prosjekter only when the project has one', { skip }, () => {
    const told = (name) => resultOf(name).runs[0].messages.find((message) => message.startsWith('[INFO] -RemoveFromHub:')) ?? ''
    const copies = '3 report(s) with their files, 1 archive log entry(ies)'
    assert.ok(told('what if with removal').includes(`${copies} and the project's entry in [${TITLES.projects}] go to`))
    assert.ok(told('what if with removal, no entry in Prosjekter').includes(`${copies} go to`))
})

test('a run copies the reports oldest first with their times and people, each file to the folder of its copy, and the archive log entry', { skip }, () => {
    const result = resultOf('copy')
    assertRanToTheEnd(result.runs[0], 'copy')
    assertEverythingCopied(result)
    // The folder is named by the copy's ID, as the project's status page looks for it.
    assert.deepEqual(result.project.folders, ['1', '2'])
    assert.deepEqual(result.project.files, ['1/Snapshot.png', '1/PersistedSectionDataJson.json', '2/Snapshot.png', '2/PersistedSectionDataJson.json'])
    assertHubUntouched(result)
    assert.ok(result.runs[0].messages.some((message) => message.includes('The hub keeps its copies')))
})

test('a second run copies nothing', { skip }, () => {
    const result = resultOf('second run')
    assertRanToTheEnd(result.runs[1], 'second run')
    assert.deepEqual(writes(result.runs[1]), [])
    assertEverythingCopied(result)
})

test('a run that stopped at a file is completed by the next, which copies that file, the archive log entry the first run never reached, and no report', { skip }, () => {
    const result = resultOf('a file is not uploaded')
    const [first, second] = result.runs
    assert.match(first.failure, /could not be saved/)
    assertRanToTheEnd(second, 'a file is not uploaded')
    assert.deepEqual(writes(second), [
        `Add-PnPFile project Prosjektstatusvedlegg/2/PersistedSectionDataJson.json`,
        `Set-PnPListItem project ${TITLES.files} 6`,
        `Add-PnPListItem project ${TITLES.archive}`,
        `Set-PnPListItem project ${TITLES.archive} 1`
    ])
    assertEverythingCopied(result)
})

test('a file whose times and people cannot be set goes to the recycle bin, and the next run copies it again', { skip }, () => {
    const result = resultOf("a file's times are not set")
    const [first, second] = result.runs
    assert.equal(first.exitCode, 1)
    assert.ok(first.messages.some((message) => message.includes("The half-made copy went to the project's recycle bin")))
    assert.deepEqual(result.project.recycled, ['file 1/Snapshot.png'])
    assertRanToTheEnd(second, "a file's times are not set")
    assert.deepEqual(withoutIds(result.project.reports), withoutIds(HUB_STATE.reports.filter((item) => item.siteId.startsWith(PROJECT_ID))))
})

test('a copy an earlier run left without one of its files gets the file, and the removal then goes through', { skip }, () => {
    const result = resultOf('a copy from an earlier run lacks a file')
    assertRanToTheEnd(result.runs[0], 'a copy from an earlier run lacks a file')
    assert.ok(result.runs[0].calls.includes('Add-PnPFile project Prosjektstatusvedlegg/1/PersistedSectionDataJson.json'))
    assert.ok(!result.runs[0].calls.includes('Add-PnPFile project Prosjektstatusvedlegg/1/Snapshot.png'))
    assertEverythingCopied(result)
    assert.deepEqual(result.hub.reports.map((item) => item.id), [12])
})

for (const name of ['copy and remove', 'remove after an earlier copy']) {
    test(`${name}: -RemoveFromHub moves what the hub has of the project to its recycle bin, files before their folder, and nothing of another project`, { skip }, () => {
        const result = resultOf(name)
        result.runs.forEach((run) => assertRanToTheEnd(run, name))
        assertEverythingCopied(result)
        assert.deepEqual(result.hub.recycled, [
            'file 11/Snapshot.png',
            'file 11/PersistedSectionDataJson.json',
            'folder 11',
            `${TITLES.status} 11`,
            'file 14/Snapshot.png',
            'file 14/PersistedSectionDataJson.json',
            'folder 14',
            `${TITLES.status} 14`,
            `${TITLES.status} 15`,
            `${TITLES.archive} 3`,
            `${TITLES.projects} 54`
        ])
        assert.deepEqual(result.hub.reports.map((item) => item.id), [12])
        assert.deepEqual(result.hub.files, ['12/Snapshot.png', '12/PersistedSectionDataJson.json'])
        assert.deepEqual(result.hub.entries.map((item) => item.id), [4])
        assert.deepEqual(result.hub.rows, [55])
    })
}

for (const name of ["the hub's files cannot be read before the removal", "the project's files cannot be read before the removal"]) {
    test(`${name}: the script stops, and nothing is removed from the hub`, { skip }, () => {
        const result = resultOf(name)
        const [, removal] = result.runs
        // A library that could not be read once passed as one without files, and the reports went.
        assert.match(removal.failure, /was throttled/)
        assertHubUntouched(result)
        assert.ok(!removal.messages.some((message) => message.includes('Every report, file and archive log entry')))
    })
}

test('under -Confirm the removal is asked for: where no one can answer, nothing is removed', { skip }, () => {
    const result = resultOf('removal under -Confirm')
    const [, removal] = result.runs
    assert.match(removal.failure, /NonInteractive/)
    assertHubUntouched(result)
})

test('stops before copying when the project has a report of its own, which the copies would show as newer than', { skip }, () => {
    const result = resultOf('a report made on the project')
    const [run] = result.runs
    assert.equal(run.exitCode, 1)
    assert.deepEqual(writes(run), [])
    assert.ok(run.messages.some((message) => message.includes('report(s) made on the project (1)')))
    assertHubUntouched(result)
})
