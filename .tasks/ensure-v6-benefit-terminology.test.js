/**
 * Tests for Install/Scripts/UpgradeAllSitesToLatest/EnsureV6BenefitTerminology.ps1, the step that
 * gives a project site made before 1.14.0 the benefit terminology (gevinst to nytte) when
 * `UpgradeAllSitesToLatest.ps1` runs with -GevinstTilNytte: which titles, help texts, views,
 * content types and menu items it changes on a site of each age and language, that it leaves an
 * organization's own texts alone, that a second run changes nothing, and what it does when
 * SharePoint refuses a change. pwsh dot-sources the step inside a function, as
 * `UpgradeAllSitesToLatest.ps1` does for each site, over stand-ins for the PnP cmdlets that keep
 * the site in memory, with the texts of the release's own resource files. Run with
 * `npm run test:tasks`; skipped with a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const STEP = path.join(ROOT, 'Install', 'Scripts', 'UpgradeAllSitesToLatest', 'EnsureV6BenefitTerminology.ps1')
const STEP_SOURCE = fs.readFileSync(STEP, 'utf8')

/** Every text of a language's resource file, by key. */
function resources(language) {
    const resx = fs.readFileSync(path.join(ROOT, 'Templates', 'Portfolio', `Resources.${language}.resx`), 'utf8')
    const unescape = (text) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&')
    return Object.fromEntries([...resx.matchAll(/<data name="([^"]+)"[^>]*>\s*<value>([\s\S]*?)<\/value>/g)].map((match) => [match[1], unescape(match[2])]))
}

/** The keys the step asks the resources for. */
const KEYS = [...new Set([...STEP_SOURCE.matchAll(/(?:Get-Resource -Name|Resource\s*=)\s*"([A-Za-z0-9_]+)"/g)].map((match) => match[1]))]
const pick = (all) => Object.fromEntries(KEYS.map((key) => [key, all[key]]))
const NO = pick(resources('no-NB'))
const EN = pick(resources('en-US'))

const BENEFIT_TYPE = '0x01004F466123309D46BAB9D5C6DE89A6CF67'
const FOLLOWUP_TYPE = '0x010039EAFDC2A1624C1BA1A444FC8FE85DEC'

/** The help text of `GtGainsOwner` from 1.2.7 to 1.13.1; up to 1.2.6 it had «forlengede arm» in quotes. */
const OWNER_HELP =
    'Dersom gevinstene skal realiseres i ulike deler av organisasjonen (eller i flere virksomheter) anbefales det å oppnevne en gevinsteier i de ulike delene av linjeorganisasjonen (eller virksomhetene) som eier ulike deler av de planlagte gevinstene. Gevinsteiere har da et distribuert ansvar for sin del av gevinstene, og har en viktig rolle som den gevinstansvarliges forlengede arm og lokale støttespiller.'
const OWNER_HELP_EN =
    "If the benefits are to be realized in different parts of the organization (or in several businesses), it is recommended to appoint a benefit owner in the different parts of the line organization (or the businesses) that own different parts of the planned benefits. Benefit owners then have a distributed responsibility for their part of the benefits, and play an important role as the benefit responsible's extended arm and local supporter."

const field = (name, title, description = '') => ({ name, title, description })
const node = (title, url, children = []) => ({ title, url, children })
const list = (url, title, parts = {}) => ({ id: `id:${url}`, url, title, fields: [], views: [], types: [], ...parts })
const view = (id, title) => ({ id, title })
const type = (id, name) => ({ id, name })

/** The benefit columns as a Norwegian site got them from a hub on 1.2.7 to 1.13.1. */
const fields113 = () => [
    field('GtGainsResponsible', 'Gevinstansvarlig', 'Hvem er gevinstansvarlig for prosjektet?'),
    field('GtGainsOwner', 'Gevinsteier', OWNER_HELP),
    field('GtGainsTurnover', 'Gevinstomsetting', 'Hvordan skal gevinsten realiseres?'),
    field('GtGainsType', 'Gevinsttype', 'Direkte (økonomiske - NOK), Indirekte (frigjort tid - årsverk), Kvalitative (f.eks. omdømme)'),
    field('GtPrereqProfitAchievement', 'Forutsetninger for gevinstoppnåelse', 'Hvilke forutsetninger må ligge til grunn for gevinstoppnåelse?'),
    field('GtRealizationTime', 'Realiseringstidspunkt', 'Forventet tidspunkt for realisering av gevinsten'),
    field('GtDesiredValue', 'Ønsket verdi', 'Oppgi verdien når gevinsten anses som realisert')
]

/** A Norwegian project site made with 1.12.1 to 1.13.1: the lists at the old addresses, the menu of those versions. */
function site113() {
    const columns = fields113()
    const named = (names) => columns.filter((column) => names.includes(column.name)).map((column) => ({ ...column }))
    return {
        resources: NO,
        switch: true,
        fields: [...columns.map((column) => ({ ...column })), field('GtProjectPhase', 'Fase')],
        types: [type(BENEFIT_TYPE, 'Gevinst'), type(FOLLOWUP_TYPE, 'Gevinstoppfølging'), type('0x0100D7B74DE815F946D3B0F99D19F9B36B68', 'Prosjektleveranse')],
        lists: [
            list('Lists/Gevinstanalyse og gevinstrealiseringsplan', 'Gevinstanalyse og gevinstrealiseringsplan', {
                fields: [
                    field('Title', 'Gevinst'),
                    ...named(['GtGainsResponsible', 'GtGainsOwner', 'GtGainsTurnover', 'GtGainsType', 'GtPrereqProfitAchievement', 'GtRealizationTime']),
                    field('GtChangeLookup', 'Endring', 'Hvilken endring fra endringsanalysen skal gevinsten knyttes mot?')
                ],
                views: [view('v1', 'Alle elementer'), view('v2', 'Etter gevinsttype')],
                types: [type(`${BENEFIT_TYPE}00A1B2`, 'Gevinst')]
            }),
            list('Lists/Gevinstoppflging', 'Gevinstoppfølging', {
                fields: [field('Title', 'Tittel'), field('GtMeasureIndicatorLookup', 'Måleindikator')],
                views: [view('v1', 'Alle elementer')],
                types: [type(`${FOLLOWUP_TYPE}00C3D4`, 'Gevinstoppfølging')]
            }),
            list('Lists/Mleindikatorer', 'Måleindikatorer', {
                fields: [field('Title', 'Tittel'), field('GtGainLookup', 'Gevinst'), field('GtGainLookup_ID', 'Gevinst-ID'), ...named(['GtDesiredValue'])],
                types: [type('0x010073043EFE3E814A2BBEF96B8457623F9500E5F6', 'Måleindikator')]
            }),
            list('Lists/Properties', 'Prosjektegenskaper', { fields: [field('Title', 'Tittel'), ...named(['GtGainsResponsible'])] })
        ],
        nav: {
            QuickLaunch: [
                node('Hjem', 'SitePages/ProjectHome.aspx'),
                node('Gevinstoversikt', 'SitePages/Gevinstoversikt.aspx', [
                    node('Endringsanalyse', 'Lists/Endringsanalyse/AllItems.aspx'),
                    node('Gevinstanalyse og gevinstrealiseringsplan', 'Lists/Gevinstanalyse og gevinstrealiseringsplan/AllItems.aspx'),
                    node('Måleindikatorer', 'Lists/Mleindikatorer/AllItems.aspx'),
                    node('Gevinstoppfølging', 'Lists/Gevinstoppflging/AllItems.aspx'),
                    node('Gevinstoversikt', 'SitePages/Gevinstoversikt.aspx')
                ]),
                node('Gevinster (vår side)', 'SitePages/VareGevinster.aspx')
            ],
            TopNavigationBar: []
        }
    }
}

/** Changes a site built above: `change(site)` edits it in place. */
const made = (build, change) => {
    const site = build()
    change(site)
    return site
}
const listAt = (site, url) => site.lists.find((entry) => entry.url === url)
const fieldOf = (fields, name) => fields.find((entry) => entry.name === name)

/** A Norwegian site as 1.14.0 or later makes it: today's texts, the lists at today's addresses. */
function siteNew() {
    const site = site113()
    const texts = (fields) => {
        for (const entry of fields) {
            const title = NO[`SiteFields_${entry.name}_DisplayName`]
            const description = NO[`SiteFields_${entry.name}_Description`]
            if (title) entry.title = title
            if (description) entry.description = description
        }
    }
    texts(site.fields)
    site.types[0].name = NO.ContentTypes_Benefit_Name
    site.types[1].name = NO.ContentTypes_BenefitFollowup_Name
    const [analysis, followup, indicators, properties] = site.lists
    Object.assign(analysis, { url: 'Lists/Nytteanalyse og plan for nyttestyring', id: 'id:analysis', title: NO.Lists_BenefitsAnalysis_Title })
    Object.assign(followup, { url: 'Lists/Nytteoppflging', id: 'id:followup', title: NO.Lists_BenefitsFollowup_Title })
    for (const entry of [analysis, indicators, properties]) texts(entry.fields)
    fieldOf(analysis.fields, 'Title').title = NO.ListFields_Benefit_DisplayName
    fieldOf(analysis.fields, 'GtChangeLookup').description = NO.ListFields_ChangeLookup_Description
    analysis.views[1].title = NO.View_ByBenefitType_DisplayName
    analysis.types[0].name = NO.ContentTypes_Benefit_Name
    followup.types[0].name = NO.ContentTypes_BenefitFollowup_Name
    fieldOf(indicators.fields, 'GtGainLookup').title = NO.ListFields_GainLookup_DisplayName
    fieldOf(indicators.fields, 'GtGainLookup_ID').title = NO.ListFields_GainLookup_ID_DisplayName
    const overview = site.nav.QuickLaunch[1]
    overview.title = NO.Navigation_BenefitsOverview_Title
    overview.children[1].title = NO.Navigation_BenefitsAnalysis_Title
    overview.children[3].title = NO.Navigation_BenefitsFollowup_Title
    overview.children[4].title = NO.Navigation_BenefitsOverview_Title
    return site
}

const SCENARIOS = [
    { name: 'site from 1.13.1', ...site113() },
    {
        // The texts and the menu of 1.0.0 to 1.11.1, where they differ from 1.13.1.
        name: 'site from 1.11.1 or older',
        ...made(site113, (site) => {
            const analysis = listAt(site, 'Lists/Gevinstanalyse og gevinstrealiseringsplan')
            const indicators = listAt(site, 'Lists/Mleindikatorer')
            for (const fields of [site.fields, analysis.fields]) {
                fieldOf(fields, 'GtGainsResponsible').description = 'Ansvarlig for realisering av gevinst'
                fieldOf(fields, 'GtGainsOwner').description = OWNER_HELP.replace('forlengede arm', '"forlengede arm"')
                fieldOf(fields, 'GtGainsTurnover').description = ' Hvordan skal gevinsten realiseres?'
            }
            for (const fields of [site.fields, indicators.fields]) fieldOf(fields, 'GtDesiredValue').description = 'Verdi når gevinsten er realisert'
            fieldOf(analysis.fields, 'GtChangeLookup').description = 'Foreslått endring fra endringsanalysen'
            analysis.views[1].title = 'Pr gevinsttype'
            fieldOf(indicators.fields, 'GtGainLookup_ID').title = 'Gevinst:ID'
            site.nav.QuickLaunch[1].title = 'Gevinstarbeid'
        })
    },
    { name: 'site from 1.12.0', ...made(site113, (site) => (listAt(site, 'Lists/Gevinstanalyse og gevinstrealiseringsplan').views[1].title = 'Gevinsttype')) },
    { name: 'site from 1.14.0 or later', ...siteNew() },
    {
        // Every text is one the organization wrote itself, in each of the places the step looks.
        name: 'own texts',
        ...made(site113, (site) => {
            const analysis = listAt(site, 'Lists/Gevinstanalyse og gevinstrealiseringsplan')
            for (const entry of [...site.fields, ...site.lists.flatMap((each) => each.fields)]) {
                if (/gevinst/i.test(entry.title)) entry.title = `${entry.title} (vår)`
                if (/gevinst/i.test(entry.description)) entry.description = `${entry.description} Se rutinen vår.`
            }
            for (const entry of [...site.types, ...site.lists.flatMap((each) => each.types)]) if (/gevinst/i.test(entry.name)) entry.name = `${entry.name} 2`
            for (const entry of site.lists) if (/gevinst/i.test(entry.title)) entry.title = `Våre ${entry.title.toLowerCase()}`
            analysis.views[1].title = 'Etter gevinsttype og år'
            const rename = (nodes) => nodes.forEach((entry) => ((entry.title = /gevinst/i.test(entry.title) ? `${entry.title} 2026` : entry.title), rename(entry.children)))
            rename(site.nav.QuickLaunch)
        })
    },
    {
        // A program: the template's link to the benefit page is titled «Gevinster», and so is a link of the program's own.
        name: 'program site',
        ...made(site113, (site) => {
            site.nav.QuickLaunch = [
                node('Underordnet innhold', '#', [node('Gevinster', '/sites/program/SitePages/ProgramGevinster.aspx'), node('Gevinster', '/sites/program/SitePages/EgneGevinster.aspx')]),
                node('Gevinster', 'https://contoso.sharepoint.com/sites/program/SitePages/OverordnetGevinster.aspx')
            ]
        })
    },
    {
        name: 'english site from 1.13.1',
        resources: EN,
        switch: true,
        fields: [
            field('GtGainsResponsible', 'Gains responsible', "Who is responsible for the project's gains?"),
            field('GtGainsOwner', 'Gains owner', OWNER_HELP_EN),
            field('GtGainsTurnover', 'Gain turnover', 'How will the gain be realized?'),
            field('GtGainsType', 'Type of gain', EN.SiteFields_GtGainsType_Description || ''),
            field('GtPrereqProfitAchievement', 'Prerequisites for Benefit Realization', 'What prerequisites must be in place for benefit realization?'),
            field('GtRealizationTime', 'Realization time', 'Expected time for realization of the benefit'),
            field('GtDesiredValue', 'Desired value', 'Indicate the value when the gain is considered realized')
        ],
        types: [type(BENEFIT_TYPE, 'Benefit'), type(FOLLOWUP_TYPE, 'Benefit Followup')],
        lists: [
            list('Lists/Benefits analysis and realization plan', 'Benefits analysis and realization plan', {
                fields: [field('Title', 'Benefit'), field('GtGainsResponsible', 'Gains responsible', "Who is responsible for the project's gains?"), field('GtChangeLookup', 'Change', 'What is the change that the benefit is related to?')],
                views: [view('v1', 'All items'), view('v2', 'By benefit type')],
                types: [type(`${BENEFIT_TYPE}00A1B2`, 'Benefit')]
            }),
            list('Lists/Benefits followup', 'Benefits follow-up', { types: [type(`${FOLLOWUP_TYPE}00C3D4`, 'Benefit Followup')] }),
            list('Lists/Measurement indicators', 'Measurement indicators', { fields: [field('GtGainLookup', 'Gain'), field('GtGainLookup_ID', 'Gain ID')] }),
            list('Lists/ProjectProperties', 'ProjectProperties', { fields: [field('GtGainsResponsible', 'Gains responsible', "Who is responsible for the project's gains?")] })
        ],
        nav: {
            QuickLaunch: [
                node('Benefits Overview', 'SitePages/BenefitOverview.aspx', [
                    node('Benefits Analysis and Realization Plan', 'Lists/Benefits analysis and realization plan/AllItems.aspx'),
                    node('Benefits Follow-up', 'Lists/Benefits followup/AllItems.aspx')
                ])
            ],
            TopNavigationBar: []
        }
    },
    { name: 'without the switch', ...site113(), switch: false },
    // SharePoint refuses one write, as for a sealed column: the rest is still done, and the site is reported as failed.
    { name: 'a field refuses', ...site113(), fail: { setField: ['GtGainsOwner'] } },
    // Throttling while one list's fields are read: the other lists and the menu are still done.
    { name: "a list's fields cannot be read", ...site113(), fail: { listFields: ['Lists/Mleindikatorer'] } },
    { name: 'the menu cannot be read', ...site113(), fail: { navigation: true } }
]

/**
 * Runs the step twice per scenario over the stand-ins, and writes the site as it ended and what
 * each run called and said, as JSON. A read hands out copies, as a cmdlet hands out objects of
 * its own. A menu item's new title reaches the site only with `Invoke-PnPQuery`, and its children
 * are there only after `Context.Load` and `Invoke-PnPQuery`: any other PnP cmdlet run in between
 * drops what waits, as PnP.PowerShell does when it swaps the connection's context. The state is
 * global: `$script:` in a stand-in called from the step would be the step's own scope.
 */
const RUNNER = String.raw`
param([string]$Step, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'

function Add-Call([string]$Call) { $global:Calls.Add($Call) }
function Clear-Pending { $global:PendingUpdates.Clear(); $global:PendingLoads.Clear() }
function Find-List($Identity) { $global:S.lists | Where-Object { $_.id -eq "$Identity" -or $_.url -eq "$Identity" -or $_.title -eq "$Identity" } | Select-Object -First 1 }
function Find-Types($List) { if ($List) { , @((Find-List $List).types) } else { , @($global:S.types) } }

function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object".Trim()) }
function Get-Resource {
    param($Name)
    $Value = $global:S.resources.$Name
    if ([string]::IsNullOrEmpty($Value)) { throw "The resources have no text named $Name" }
    $Value
}
function Get-PnPField {
    param($List, $Identity, $ErrorAction)
    Clear-Pending
    if ($List) {
        $Found = Find-List $List
        if ($global:S.fail.listFields -contains $Found.url) { throw 'The request was throttled' }
        $Fields = @($Found.fields)
    }
    else { $Fields = @($global:S.fields) }
    @($Fields | Where-Object { -not $Identity -or $_.name -eq $Identity } | ForEach-Object { [pscustomobject]@{ InternalName = $_.name; Title = $_.title; Description = $_.description } })
}
function Set-PnPField {
    param($List, $Identity, $Values, [switch]$UpdateExistingLists, $ErrorAction)
    Clear-Pending
    if ($UpdateExistingLists) { throw 'The step must not push a site column to the lists' }
    $Fields = if ($List) { @((Find-List $List).fields) } else { @($global:S.fields) }
    $Where = if ($List) { (Find-List $List).url } else { 'site' }
    if (-not $List -and $global:S.fail.setField -contains $Identity) { throw 'The column is sealed' }
    $Field = $Fields | Where-Object { $_.name -eq $Identity } | Select-Object -First 1
    foreach ($Key in $Values.Keys) {
        switch ($Key) {
            'Title' { $Field.title = $Values[$Key] }
            'Description' { $Field.description = $Values[$Key] }
            default { throw "The step set $Key on a field" }
        }
        Add-Call "Set-PnPField $Where $Identity $Key"
    }
}
function Get-PnPList {
    param($Identity, $ErrorAction)
    Clear-Pending
    $Found = Find-List $Identity
    if ($null -ne $Found) { [pscustomobject]@{ Id = $Found.id; Title = $Found.title } }
}
function Set-PnPList {
    param($Identity, $Title)
    Clear-Pending
    $Found = Find-List $Identity
    $Found.title = $Title
    Add-Call "Set-PnPList $($Found.url) Title"
}
function Get-PnPView {
    param($List)
    Clear-Pending
    @(@((Find-List $List).views) | ForEach-Object { [pscustomobject]@{ Id = $_.id; Title = $_.title } })
}
function Set-PnPView {
    param($List, $Identity, $Values)
    Clear-Pending
    $Found = Find-List $List
    $View = @($Found.views) | Where-Object { $_.id -eq "$Identity" } | Select-Object -First 1
    $View.title = $Values.Title
    Add-Call "Set-PnPView $($Found.url) $Identity"
}
function Get-PnPContentType {
    param($List, $Identity)
    Clear-Pending
    @((Find-Types $List) | ForEach-Object { [pscustomobject]@{ Id = [pscustomobject]@{ StringValue = $_.id }; Name = $_.name } })
}
function Set-PnPContentType {
    param($List, $Identity, $Name, [switch]$UpdateChildren)
    Clear-Pending
    if ($UpdateChildren) { throw 'The step must not push a content type to the lists' }
    $Type = (Find-Types $List) | Where-Object { $_.id -eq "$Identity" } | Select-Object -First 1
    if ($null -eq $Type) { throw "No content type $Identity" }
    $Type.name = $Name
    Add-Call "Set-PnPContentType $(if ($List) { (Find-List $List).url } else { 'site' }) $Identity"
}

function New-Node($Stored) {
    $Node = [pscustomobject]@{ Title = $Stored.title; Url = $Stored.url; Children = [System.Collections.ArrayList]::new(); Context = $global:Context; Stored = $Stored }
    $Node | Add-Member -MemberType ScriptMethod -Name Update -Value { $global:PendingUpdates.Add($this) }
    $global:LiveNodes.Add($Node)
    $Node
}
function Get-PnPNavigationNode {
    param($Location, $ErrorAction)
    Clear-Pending
    if ($global:S.fail.navigation) { throw 'The menu is locked' }
    @(@($global:S.nav.$Location) | Where-Object { $null -ne $_ } | ForEach-Object { New-Node $_ })
}
function Invoke-PnPQuery {
    foreach ($Node in @($global:PendingUpdates)) {
        $Node.Stored.title = $Node.Title
        Add-Call "Navigation node $($Node.Stored.url)"
    }
    foreach ($Collection in @($global:PendingLoads)) {
        $Owner = $global:LiveNodes | Where-Object { [object]::ReferenceEquals($_.Children, $Collection) } | Select-Object -First 1
        if ($null -ne $Owner -and $Collection.Count -eq 0) {
            foreach ($Child in @($Owner.Stored.children)) { if ($null -ne $Child) { [void]$Collection.Add((New-Node $Child)) } }
        }
    }
    $global:PendingUpdates.Clear()
    $global:PendingLoads.Clear()
}

function Invoke-Step {
    [switch]$GevinstTilNytte = [bool]$global:S.switch
    . $Step
}

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $Runs = foreach ($Round in 1, 2) {
        $global:Calls = [System.Collections.Generic.List[string]]::new()
        $global:Messages = [System.Collections.Generic.List[string]]::new()
        $global:PendingUpdates = [System.Collections.Generic.List[object]]::new()
        $global:PendingLoads = [System.Collections.Generic.List[object]]::new()
        $global:LiveNodes = [System.Collections.Generic.List[object]]::new()
        $global:Context = [pscustomobject]@{}
        $global:Context | Add-Member -MemberType ScriptMethod -Name Load -Value { param($Collection) $global:PendingLoads.Add($Collection) }
        $Failure = ''
        $Output = $null
        try { $Output = Invoke-Step } catch { $Failure = "$_" }
        [ordered]@{
            failure  = $Failure
            output   = @($Output | Where-Object { $null -ne $_ } | ForEach-Object { "$_" })
            calls    = @($global:Calls)
            messages = @($global:Messages)
            unsent   = $global:PendingUpdates.Count
        }
    }
    [ordered]@{
        name = $Scenario.name
        runs = @($Runs)
        site = [ordered]@{ fields = @($Scenario.fields); types = @($Scenario.types); lists = @($Scenario.lists); nav = $Scenario.nav }
    }
}
ConvertTo-Json -InputObject @($Results) -Depth 12 -Compress | Set-Content -Path $Result -Encoding utf8
`

/** Whether pwsh can be started here. */
function hasPwsh() {
    const probe = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.Major'], {
        encoding: 'utf8'
    })
    return !probe.error && probe.status === 0
}

const skip = hasPwsh() ? false : 'pwsh is not installed here: EnsureV6BenefitTerminology.ps1 is not run'

/** Every scenario's result, by name; empty where pwsh is missing. */
const results = skip ? new Map() : runScenarios()

/** Runs the scenarios in one pwsh process and reads what it wrote. A failed run fails every test. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-benefit-terminology-'))
    const files = { runner: path.join(dir, 'runner.ps1'), scenarios: path.join(dir, 'scenarios.json'), result: path.join(dir, 'result.json') }
    fs.writeFileSync(files.runner, RUNNER)
    fs.writeFileSync(files.scenarios, JSON.stringify(SCENARIOS))
    try {
        const run = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-File', files.runner, '-Step', STEP, '-Scenarios', files.scenarios, '-Result', files.result], {
            encoding: 'utf8'
        })
        if (run.status !== 0) {
            throw new Error(`pwsh exited ${run.status}: ${run.stderr || run.stdout}`)
        }
        return new Map(JSON.parse(fs.readFileSync(files.result, 'utf8')).map((result) => [result.name, result]))
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

const HEADER = 'Ensuring v6 benefit terminology (gevinst -> nytte) for fields, lists, content types and navigation'

/** A scenario's result. Neither run may write to the pipeline or leave a menu change unsent. */
function resultOf(name) {
    const result = results.get(name)
    assert.ok(result, `pwsh gave no result for "${name}"`)
    for (const run of result.runs) {
        assert.deepEqual(run.output, [], `the step wrote to the pipeline in "${name}"`)
        assert.equal(run.unsent, 0, `a menu change was never sent to SharePoint in "${name}"`)
    }
    return result
}

/** A scenario that must end without an error, and whose second run must find nothing left to do. */
function done(name) {
    const result = resultOf(name)
    assert.equal(result.runs[0].failure, '', `the step threw in "${name}"`)
    assert.deepEqual(result.runs[1], { failure: '', output: [], calls: [], messages: [HEADER], unsent: 0 }, `the second run in "${name}"`)
    return result
}

/** Every text a user reads on the site, with where it is: addresses and internal names are left out. */
function texts(site) {
    const found = []
    const ofFields = (fields, where) => fields.forEach((entry) => found.push([`${where} ${entry.name} title`, entry.title], [`${where} ${entry.name} help text`, entry.description]))
    ofFields(site.fields, 'site')
    site.types.forEach((entry) => found.push([`site type ${entry.id}`, entry.name]))
    for (const entry of site.lists) {
        found.push([`${entry.url} title`, entry.title])
        ofFields(entry.fields, entry.url)
        entry.views.forEach((each) => found.push([`${entry.url} view ${each.id}`, each.title]))
        entry.types.forEach((each) => found.push([`${entry.url} type`, each.name]))
    }
    const ofNodes = (nodes, level) => nodes.forEach((entry) => (found.push([`menu level ${level} ${entry.url}`, entry.title]), ofNodes(entry.children, level + 1)))
    ofNodes(site.nav.QuickLaunch, 1)
    ofNodes(site.nav.TopNavigationBar, 1)
    return found
}
const saying = (site, pattern) => texts(site).filter(([, text]) => pattern.test(text || ''))
const textsOf = (fields) => Object.fromEntries(fields.map((entry) => [entry.name, [entry.title, entry.description]]))
const titles = (nodes) => nodes.map((entry) => (entry.children.length ? [entry.title, titles(entry.children)] : entry.title))

/** Today's title and help text of a benefit column, from the resources. */
const today = (R, name, fallbackTitle) => [R[`SiteFields_${name}_DisplayName`] || fallbackTitle, R[`SiteFields_${name}_Description`]]

test('the step asks the resources only for texts both languages have', () => {
    assert.ok(KEYS.length >= 20, `the step names ${KEYS.length} resources`)
    for (const [language, texts] of [['no-NB', NO], ['en-US', EN]]) {
        for (const key of KEYS) assert.ok(texts[key], `${key} is missing or empty in Resources.${language}.resx`)
    }
})

test('the step calls no PnP cmdlet the bundled PnP.PowerShell lacks', () => {
    // Set-PnPNavigationNode, which no version of the module has had, left every menu untouched until 1.16.0.
    const bundle = path.join(ROOT, 'Install', 'PnP.PowerShell')
    const versions = fs.readdirSync(bundle).filter((entry) => fs.existsSync(path.join(bundle, entry, 'PnP.PowerShell.psd1')))
    assert.equal(versions.length, 1, `Install/PnP.PowerShell holds ${versions.length} versions`)
    const manifest = fs.readFileSync(path.join(bundle, versions[0], 'PnP.PowerShell.psd1'), 'utf8')
    const code = STEP_SOURCE.split('\n').filter((line) => !line.trim().startsWith('#')).join('\n').replace(/<#[\s\S]*?#>/g, '')
    const called = [...new Set([...code.matchAll(/\b[A-Z][a-z]+-PnP[A-Za-z]+\b/g)].map((match) => match[0]))]
    assert.ok(called.includes('Get-PnPNavigationNode') && called.includes('Invoke-PnPQuery'), called.join(', '))
    for (const cmdlet of called) assert.match(manifest, new RegExp(`['"]${cmdlet}['"]`), `${cmdlet} is not in PnP.PowerShell ${versions[0]}`)
})

test('a site from 1.13.1 gets every title, help text, view, content type and menu item of today', { skip }, () => {
    const { site, runs } = done('site from 1.13.1')
    assert.deepEqual(textsOf(site.fields), {
        GtGainsResponsible: today(NO, 'GtGainsResponsible'),
        GtGainsOwner: today(NO, 'GtGainsOwner'),
        GtGainsTurnover: today(NO, 'GtGainsTurnover'),
        // The help text of the type never named the old term, and is left as it is.
        GtGainsType: [NO.SiteFields_GtGainsType_DisplayName, 'Direkte (økonomiske - NOK), Indirekte (frigjort tid - årsverk), Kvalitative (f.eks. omdømme)'],
        GtPrereqProfitAchievement: today(NO, 'GtPrereqProfitAchievement'),
        GtRealizationTime: today(NO, 'GtRealizationTime', 'Realiseringstidspunkt'),
        GtDesiredValue: today(NO, 'GtDesiredValue', 'Ønsket verdi'),
        GtProjectPhase: ['Fase', '']
    })
    assert.deepEqual(site.types.map((entry) => entry.name), [NO.ContentTypes_Benefit_Name, NO.ContentTypes_BenefitFollowup_Name, 'Prosjektleveranse'])

    const [analysis, followup, indicators, properties] = site.lists
    assert.equal(analysis.title, NO.Lists_BenefitsAnalysis_Title)
    assert.deepEqual(textsOf(analysis.fields).Title, [NO.ListFields_Benefit_DisplayName, ''])
    assert.deepEqual(textsOf(analysis.fields).GtGainsOwner, today(NO, 'GtGainsOwner'))
    assert.deepEqual(textsOf(analysis.fields).GtChangeLookup, ['Endring', NO.ListFields_ChangeLookup_Description])
    assert.deepEqual(analysis.views.map((entry) => entry.title), ['Alle elementer', NO.View_ByBenefitType_DisplayName])
    assert.deepEqual(analysis.types.map((entry) => entry.name), [NO.ContentTypes_Benefit_Name])
    assert.equal(followup.title, NO.Lists_BenefitsFollowup_Title)
    assert.deepEqual(followup.types.map((entry) => entry.name), [NO.ContentTypes_BenefitFollowup_Name])
    // The lookups to the benefit are in the indicator list. Until 1.16.0 the step looked for them in the follow-up list.
    assert.equal(indicators.title, 'Måleindikatorer')
    assert.deepEqual(textsOf(indicators.fields), {
        Title: ['Tittel', ''],
        GtGainLookup: [NO.ListFields_GainLookup_DisplayName, ''],
        GtGainLookup_ID: [NO.ListFields_GainLookup_ID_DisplayName, ''],
        GtDesiredValue: today(NO, 'GtDesiredValue', 'Ønsket verdi')
    })
    assert.deepEqual(textsOf(properties.fields).GtGainsResponsible, today(NO, 'GtGainsResponsible'))

    // The analysis and follow-up items are on level 2, which Get-PnPNavigationNode does not return.
    assert.deepEqual(titles(site.nav.QuickLaunch), [
        'Hjem',
        [
            NO.Navigation_BenefitsOverview_Title,
            ['Endringsanalyse', NO.Navigation_BenefitsAnalysis_Title, 'Måleindikatorer', NO.Navigation_BenefitsFollowup_Title, NO.Navigation_BenefitsOverview_Title]
        ],
        'Gevinster (vår side)'
    ])
    // What still says «gevinst» is the organization's own menu item, and nothing else.
    assert.deepEqual(saying(site, /gevinst/i), [['menu level 1 SitePages/VareGevinster.aspx', 'Gevinster (vår side)']])

    assert.equal(runs[0].messages[0], HEADER)
    assert.deepEqual(runs[0].messages.filter((message) => !message.startsWith('[SUCCESS] ')), [HEADER])
    assert.ok(runs[0].messages.includes(`[SUCCESS] Field [GtGainsOwner]: [Gevinsteier] -> [${NO.SiteFields_GtGainsOwner_DisplayName}]`), runs[0].messages.join('\n'))
    assert.ok(runs[0].messages.includes('[SUCCESS] Field [GtGainsOwner]: help text updated'))
    assert.ok(runs[0].messages.includes(`[SUCCESS] List at [Lists/Gevinstanalyse og gevinstrealiseringsplan]: [Gevinstanalyse og gevinstrealiseringsplan] -> [${NO.Lists_BenefitsAnalysis_Title}]`))
    assert.ok(runs[0].messages.includes(`[SUCCESS] List field [GtGainLookup] at [Lists/Mleindikatorer]: [Gevinst] -> [${NO.ListFields_GainLookup_DisplayName}]`))
    assert.ok(runs[0].messages.includes(`[SUCCESS] View at [Lists/Gevinstanalyse og gevinstrealiseringsplan]: [Etter gevinsttype] -> [${NO.View_ByBenefitType_DisplayName}]`))
    assert.ok(runs[0].messages.includes(`[SUCCESS] Content type: [Gevinst] -> [${NO.ContentTypes_Benefit_Name}]`))
    assert.ok(runs[0].messages.includes(`[SUCCESS] Content type at [Lists/Gevinstoppflging]: [Gevinstoppfølging] -> [${NO.ContentTypes_BenefitFollowup_Name}]`))
    assert.equal(runs[0].messages.filter((message) => message.startsWith('[SUCCESS] Navigation node: ')).length, 4)
    // One line for each change made.
    assert.equal(runs[0].messages.length - 1, runs[0].calls.length)
})

test('a site from 1.11.1 or older gets the same, from the texts and the menu those versions gave', { skip }, () => {
    const { site } = done('site from 1.11.1 or older')
    const [analysis, , indicators] = site.lists
    for (const fields of [site.fields, analysis.fields]) {
        assert.deepEqual(textsOf(fields).GtGainsResponsible, today(NO, 'GtGainsResponsible'))
        assert.deepEqual(textsOf(fields).GtGainsOwner, today(NO, 'GtGainsOwner'))
        assert.deepEqual(textsOf(fields).GtGainsTurnover, today(NO, 'GtGainsTurnover'))
    }
    assert.deepEqual(textsOf(site.fields).GtDesiredValue, today(NO, 'GtDesiredValue', 'Ønsket verdi'))
    assert.deepEqual(textsOf(indicators.fields).GtDesiredValue, today(NO, 'GtDesiredValue', 'Ønsket verdi'))
    assert.equal(textsOf(indicators.fields).GtGainLookup_ID[0], NO.ListFields_GainLookup_ID_DisplayName)
    assert.deepEqual(analysis.views.map((entry) => entry.title), ['Alle elementer', NO.View_ByBenefitType_DisplayName])
    // The help text of the change lookup named no benefit before 1.2.7, and stays.
    assert.deepEqual(textsOf(analysis.fields).GtChangeLookup, ['Endring', 'Foreslått endring fra endringsanalysen'])
    // The parent item was «Gevinstarbeid» until 1.11.1; no resource has a title for it.
    assert.equal(site.nav.QuickLaunch[1].title, 'Nyttearbeid')
    assert.equal(site.nav.QuickLaunch[1].children[4].title, NO.Navigation_BenefitsOverview_Title)
    assert.deepEqual(saying(site, /gevinst/i), [['menu level 1 SitePages/VareGevinster.aspx', 'Gevinster (vår side)']])
})

test('the view 1.12.0 named «Gevinsttype» is renamed too', { skip }, () => {
    const { site } = done('site from 1.12.0')
    assert.deepEqual(site.lists[0].views.map((entry) => entry.title), ['Alle elementer', NO.View_ByBenefitType_DisplayName])
})

test('a site made with 1.14.0 or later is read and left as it is', { skip }, () => {
    const { site, runs } = done('site from 1.14.0 or later')
    assert.deepEqual(runs[0].calls, [])
    assert.deepEqual(runs[0].messages, [HEADER])
    assert.deepEqual(site, JSON.parse(JSON.stringify({ fields: siteNew().fields, types: siteNew().types, lists: siteNew().lists, nav: siteNew().nav })))
})

test("an organization's own titles, help texts, views, content types and menu items are left alone", { skip }, () => {
    const { site, runs } = done('own texts')
    const before = SCENARIOS.find((scenario) => scenario.name === 'own texts')
    assert.deepEqual(runs[0].calls, [])
    assert.deepEqual(site, JSON.parse(JSON.stringify({ fields: before.fields, types: before.types, lists: before.lists, nav: before.nav })))
})

test("a program's link to the benefit page is renamed, and its own link with the same title is not", { skip }, () => {
    const { site } = done('program site')
    assert.deepEqual(titles(site.nav.QuickLaunch), [['Underordnet innhold', [NO.ClientSidePages_ProgramBenefitOverview_Title, 'Gevinster']], NO.ClientSidePages_ProgramBenefitOverview_Title])
})

test('an English site gets the English texts that changed, and keeps those that did not', { skip }, () => {
    const { site, runs } = done('english site from 1.13.1')
    assert.deepEqual(textsOf(site.fields), {
        GtGainsResponsible: today(EN, 'GtGainsResponsible'),
        GtGainsOwner: today(EN, 'GtGainsOwner'),
        GtGainsTurnover: today(EN, 'GtGainsTurnover'),
        GtGainsType: [EN.SiteFields_GtGainsType_DisplayName, EN.SiteFields_GtGainsType_Description || ''],
        GtPrereqProfitAchievement: today(EN, 'GtPrereqProfitAchievement'),
        GtRealizationTime: ['Realization time', EN.SiteFields_GtRealizationTime_Description],
        GtDesiredValue: ['Desired value', EN.SiteFields_GtDesiredValue_Description]
    })
    const [analysis, followup, indicators, properties] = site.lists
    assert.equal(analysis.title, EN.Lists_BenefitsAnalysis_Title)
    assert.deepEqual(textsOf(analysis.fields).GtGainsResponsible, today(EN, 'GtGainsResponsible'))
    assert.equal(followup.title, EN.Lists_BenefitsFollowup_Title)
    assert.deepEqual(indicators.fields.map((entry) => entry.title), [EN.ListFields_GainLookup_DisplayName, EN.ListFields_GainLookup_ID_DisplayName])
    assert.deepEqual(textsOf(properties.fields).GtGainsResponsible, today(EN, 'GtGainsResponsible'))
    assert.deepEqual(titles(site.nav.QuickLaunch), [[EN.Navigation_BenefitsOverview_Title, [EN.Navigation_BenefitsAnalysis_Title, EN.Navigation_BenefitsFollowup_Title]]])
    assert.deepEqual(saying(site, /\bgains?\b/i), [])
    // The view, the content types and the overview's menu item have the same English names as before.
    for (const call of runs[0].calls) assert.doesNotMatch(call, /^Set-PnP(View|ContentType) /)
})

test('without -GevinstTilNytte the step reads and changes nothing', { skip }, () => {
    const { site, runs } = resultOf('without the switch')
    const before = site113()
    // Not a line in the log either: the installation has not chosen the new terminology.
    for (const run of runs) assert.deepEqual(run, { failure: '', output: [], calls: [], messages: [], unsent: 0 })
    assert.deepEqual(site, JSON.parse(JSON.stringify({ fields: before.fields, types: before.types, lists: before.lists, nav: before.nav })))
})

test('a change SharePoint refuses is a warning: the rest is done, and the step fails with the count', { skip }, () => {
    const { site, runs } = resultOf('a field refuses')
    const refused = '[WARNING] Failed to retitle field [GtGainsOwner]: The column is sealed'
    // The title and the help text are two writes, and both are refused.
    assert.deepEqual(runs[0].messages.filter((message) => message.startsWith('[WARNING] ')), [refused, refused])
    assert.equal(runs[0].failure, '2 rename(s) to the v6 benefit terminology failed')
    assert.deepEqual(textsOf(site.fields).GtGainsOwner, ['Gevinsteier', OWNER_HELP])
    assert.deepEqual(saying(site, /gevinst/i), [
        ['site GtGainsOwner title', 'Gevinsteier'],
        ['site GtGainsOwner help text', OWNER_HELP],
        ['menu level 1 SitePages/VareGevinster.aspx', 'Gevinster (vår side)']
    ])
    // The next run tries only what is left.
    assert.deepEqual(runs[1].calls, [])
    assert.deepEqual(runs[1].messages, [HEADER, refused, refused])
    assert.equal(runs[1].failure, '2 rename(s) to the v6 benefit terminology failed')
})

test("a list whose fields cannot be read is a warning, and the other lists and the menu are still done", { skip }, () => {
    const { site, runs } = resultOf("a list's fields cannot be read")
    assert.deepEqual(runs[0].messages.filter((message) => message.startsWith('[WARNING] ')), ['[WARNING] Failed to retitle the list at [Lists/Mleindikatorer]: The request was throttled'])
    assert.equal(runs[0].failure, '1 rename(s) to the v6 benefit terminology failed')
    assert.deepEqual(saying(site, /gevinst/i), [
        ['Lists/Mleindikatorer GtGainLookup title', 'Gevinst'],
        ['Lists/Mleindikatorer GtGainLookup_ID title', 'Gevinst-ID'],
        ['Lists/Mleindikatorer GtDesiredValue help text', 'Oppgi verdien når gevinsten anses som realisert'],
        ['menu level 1 SitePages/VareGevinster.aspx', 'Gevinster (vår side)']
    ])
})

test('a menu that cannot be read is a warning, and the fields and lists are still done', { skip }, () => {
    const { site, runs } = resultOf('the menu cannot be read')
    assert.deepEqual(runs[0].messages.filter((message) => message.startsWith('[WARNING] ')), ['[WARNING] Failed to retitle navigation nodes: The menu is locked'])
    assert.equal(runs[0].failure, '1 rename(s) to the v6 benefit terminology failed')
    // The menu is as it was, and it alone still says «gevinst».
    assert.deepEqual(titles(site.nav.QuickLaunch), titles(site113().nav.QuickLaunch))
    assert.deepEqual(saying(site, /gevinst/i).filter(([where]) => !where.startsWith('menu level ')), [])
})
