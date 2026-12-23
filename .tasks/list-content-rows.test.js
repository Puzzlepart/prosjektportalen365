/**
 * Tests for the hub's list content rows through an upgrade from before 1.14.0 that is run more than
 * once: the installation log gets the new version only when an upgrade ends, so one that stopped
 * starts over. PreInstallUpgrade.ps1 renames the rows from before Prosjektveiviseren v6 to
 * «(tidligere)» once and leaves the v6 rows alone, and `Remove-DuplicateLegacyListContentRow` in
 * PostInstallUpgrade.ps1 removes the copies such a run left behind before 1.15.1. pwsh takes the
 * step and the function out of the scripts' syntax trees and runs them over one stand-in hub, with
 * the texts of the release's resources. Run with `npm run test:tasks`; skipped with a notice where
 * pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const PRE = path.join(ROOT, 'Install', 'Scripts', 'PreInstallUpgrade.ps1')
const POST = path.join(ROOT, 'Install', 'Scripts', 'PostInstallUpgrade.ps1')

/** Every text of a language's resource file. */
function resources(language) {
    const resx = fs.readFileSync(path.join(ROOT, 'Templates', 'Portfolio', `Resources.${language}.resx`), 'utf8')
    return Object.fromEntries([...resx.matchAll(/<data name="([^"]+)"[^>]*>\s*<value>([^<]*)<\/value>/g)].map((match) => [match[1], match[2]]))
}

const NO = resources('no-NB')
const EN = resources('en-US')

/** The rows the template adds when the list has none with their title (KeyColumn Title, Skip). */
const v6Rows = (texts) => [
    {
        title: texts.Lists_ListContent_PhaseCheckpoints_Title,
        source: texts.Lists_PhaseChecklistV6_Title,
        destination: texts.Lists_PhaseChecklist_Title,
        fields: 'GtSortOrder,Title,GtProjectPhase'
    },
    { title: texts.Lists_ListContent_PlannerTasks_Title, source: texts.Lists_PlannerTasksV6_Title, fields: '-', planner: texts.Lists_ListContent_PlannerTasks_DefaultPlan }
]

/** The rows as they are once renamed. */
const legacyRows = (texts) => {
    const [checkpoints, tasks] = v6Rows(texts)
    return [
        { ...checkpoints, title: texts.Lists_ListContent_PhaseCheckpointsLegacy_Title, source: texts.Lists_PhaseChecklistLegacy_Title },
        { ...tasks, title: texts.Lists_ListContent_PlannerTasksLegacy_Title, source: texts.Lists_PlannerTasksLegacy_Title }
    ]
}

/** A hub before 1.14.0: its two lists and rows had the titles the v6 ones have today. */
const oldHub = (texts) => ({
    resources: texts,
    lists: [
        { url: texts.Lists_PhaseChecklistLegacy_Url, title: texts.Lists_PhaseChecklistV6_Title },
        { url: texts.Lists_PlannerTasksLegacy_Url, title: texts.Lists_PlannerTasksV6_Title }
    ],
    rows: v6Rows(texts).map((row, index) => ({ id: index + 1, ...row })),
    templates: [{ title: 'Standardmal', uses: [2, 1] }, { title: 'Overordnet mal' }]
})

/** A hub upgraded twice with 1.14.0 or 1.15.0: rows 1 and 2, their copies, and the v6 rows. */
const [CHECKPOINTS, TASKS] = legacyRows(NO)
const doubled = (changes = {}) => ({
    ...oldHub(NO),
    rows: [
        { id: 1, ...CHECKPOINTS },
        { id: 2, ...TASKS },
        { id: 9, title: 'Tidslinje', source: 'Tidslinjeelementer', fields: 'Title' },
        { id: 10, ...CHECKPOINTS },
        { id: 11, ...TASKS },
        ...v6Rows(NO).map((row, index) => ({ id: 12 + index, ...row }))
    ],
    ...changes
})

/** `steps`: `before` is the step in PreInstallUpgrade.ps1, `template` the seed rows, `after` the function. */
const FULL = ['before', 'template', 'after']
const SCENARIOS = [
    { name: 'one upgrade', ...oldHub(NO), steps: FULL },
    { name: 'stopped after the template, run again', ...oldHub(NO), steps: ['before', 'template', ...FULL] },
    { name: 'stopped before the template, run again', ...oldHub(NO), steps: ['before', ...FULL] },
    { name: 'english hub, run again', ...oldHub(EN), steps: ['before', 'template', ...FULL] },
    { name: 'hub with copies', ...doubled(), steps: ['after'] },
    { name: 'hub with copies, the next upgrade', ...doubled(), steps: ['after', 'after'] },
    { name: 'two copies of each', ...doubled({ rows: [...doubled().rows, { id: 14, ...CHECKPOINTS }, { id: 15, ...TASKS }] }), steps: ['after'] },
    { name: 'rows in another order', ...doubled({ rows: [...doubled().rows].reverse() }), steps: ['after'] },
    { name: 'a template uses a copy', ...doubled({ templates: [{ title: 'Standardmal', uses: [2, 1] }, { title: 'Egen mal', uses: [10] }] }), steps: ['after'] },
    { name: 'a copy was changed', ...doubled({ rows: doubled().rows.map((row) => (row.id === 11 ? { ...row, planner: 'Vår plan' } : row)) }), steps: ['after'] },
    { name: 'templates not read', ...doubled(), steps: ['after'], failList: NO.Lists_TemplateOptions_Title },
    { name: 'rows not read', ...doubled(), steps: ['after'], failList: NO.Lists_ListContent_Title }
]

/**
 * One hub per scenario, kept in global variables: `$script:` in a stand-in called from the step's
 * code would not be this script's scope. An item answers `$Item["Field"]` and `$Item.Id`, as
 * SharePoint's do. The lists the step also looks at (the status sections and the columns) are not
 * on the hub, which the step takes as nothing to rename.
 */
const RUNNER = String.raw`
param([string]$Pre, [string]$Post, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'

function Get-Source([string]$Path, [scriptblock]$Where, [string]$What) {
    $Ast = [System.Management.Automation.Language.Parser]::ParseFile($Path, [ref]$null, [ref]$null)
    $Found = @($Ast.FindAll($Where, $true))
    if ($Found.Count -ne 1) { throw "$(Split-Path -Leaf $Path) has $($Found.Count) of $What, not one" }
    return $Found[0]
}
$Step = Get-Source $Pre {
    param($Node)
    $Node -is [System.Management.Automation.Language.IfStatementAst] -and $Node.Clauses[0].Item1.Extent.Text -like '-not $SkipTemplate.IsPresent -and*$V6SplitPending*'
} 'the v6 split'
$StepBlock = [scriptblock]::Create($Step.Extent.Text)
$FunctionName = 'Remove-DuplicateLegacyListContentRow'
$Definition = Get-Source $Post { param($Node) $Node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $Node.Name -eq $FunctionName } "the function $FunctionName"
. ([scriptblock]::Create($Definition.Extent.Text))

# Where the script calls the function, and the conditions around the call.
$Call = Get-Source $Post { param($Node) $Node -is [System.Management.Automation.Language.CommandAst] -and $Node.GetCommandName() -eq $FunctionName } "the call of $FunctionName"
$Conditions = for ($Parent = $Call.Parent; $null -ne $Parent; $Parent = $Parent.Parent) {
    if ($Parent -is [System.Management.Automation.Language.IfStatementAst]) { $Parent.Clauses[0].Item1.Extent.Text }
}

function Get-Text([string]$Name) { $global:S.resources.$Name }
function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object") }
function Get-Resource {
    param($Name)
    if ($null -eq (Get-Text $Name)) { throw "Resource '$Name' not found." }
    Get-Text $Name
}
function Get-PnPList {
    param($Identity, $Includes, $ErrorAction)
    if ($Identity -eq (Get-Text 'Lists_ListContent_Title')) { return [pscustomobject]@{ Id = $Identity; Title = $Identity } }
    $global:Lists | Where-Object { $_.Id -eq $Identity }
}
function Set-PnPList { param($Identity, $Title) ($global:Lists | Where-Object { $_.Id -eq $Identity }).Title = $Title }
function Get-PnPListItem {
    param($List, $ErrorAction)
    if ($global:S.failList -eq $List) { throw 'The request was throttled' }
    if ($List -eq (Get-Text 'Lists_ListContent_Title')) { return $global:Rows.ToArray() }
    if ($List -eq (Get-Text 'Lists_TemplateOptions_Title')) {
        return $global:S.templates | ForEach-Object {
            $Uses = if ($null -ne $_.uses) { @($_.uses | ForEach-Object { [pscustomobject]@{ LookupId = $_ } }) }
            @{ Title = $_.title; ListContentConfigLookup = $Uses }
        }
    }
}
function Set-PnPListItem {
    param($List, $Identity, $Values, $UpdateType)
    $Row = $global:Rows | Where-Object { $_.Id -eq $Identity }
    foreach ($Key in $Values.Keys) { $Row[$Key] = $Values[$Key] }
    $global:Changed.Add($Identity)
}
function Remove-PnPListItem {
    param($List, $Identity, [switch]$Recycle, [switch]$Force, $ErrorAction)
    if (-not $Recycle) { throw "Row $Identity would be deleted for good" }
    $global:Rows.RemoveAll([Predicate[object]] { param($Row) $Row.Id -eq $Identity }) | Out-Null
    $global:Recycled.Add($Identity)
}

function New-Row($Id, $Row) {
    @{ Id = $Id; Title = $Row.title; GtLccSourceList = $Row.source; GtLccDestinationList = $Row.destination; GtLccFields = $Row.fields; GtPlannerName = $Row.planner }
}
# As Install.ps1 has the variables when it loads the script: the log still has the old version.
function Invoke-Before {
    [version]$PreviousVersion = '1.12.1'
    [switch]$SkipTemplate = $false
    $V6SplitPending = $false
    . $StepBlock
}
function Invoke-Template {
    foreach ($Row in $global:V6Rows) {
        if (@($global:Rows | Where-Object { $_['Title'] -eq $Row.title }).Count -gt 0) { continue }
        $NextId = 1 + ($global:Rows | ForEach-Object { $_.Id } | Measure-Object -Maximum).Maximum
        $global:Rows.Add((New-Row $NextId $Row))
    }
}

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $global:V6Rows = $Scenario.v6Rows
    $global:Messages = [System.Collections.Generic.List[string]]::new()
    $global:Changed = [System.Collections.Generic.List[int]]::new()
    $global:Recycled = [System.Collections.Generic.List[int]]::new()
    $global:Lists = @($Scenario.lists | ForEach-Object { [pscustomobject]@{ Id = $_.url; Title = $_.title } })
    $global:Rows = [System.Collections.Generic.List[object]]::new()
    foreach ($Row in $Scenario.rows) { $global:Rows.Add((New-Row $Row.id $Row)) }
    $Failure = ''
    try {
        $Output = foreach ($Name in $Scenario.steps) {
            switch ($Name) { 'before' { Invoke-Before } 'template' { Invoke-Template } 'after' { & $FunctionName } }
        }
    }
    catch { $Failure = "$_" }
    [ordered]@{
        name     = $Scenario.name
        failure  = $Failure
        output   = @($Output | ForEach-Object { "$_" })
        rows     = @($global:Rows | Sort-Object { $_.Id } | ForEach-Object { [ordered]@{ id = $_.Id; title = $_['Title']; source = $_['GtLccSourceList'] } })
        lists    = @($global:Lists | ForEach-Object { $_.Title })
        changed  = @($global:Changed)
        recycled = @($global:Recycled)
        messages = @($global:Messages)
    }
}
ConvertTo-Json -InputObject ([ordered]@{ conditions = @($Conditions); results = @($Results) }) -Depth 6 -Compress | Set-Content -Path $Result -Encoding utf8
`

/** Whether pwsh can be started here. */
function hasPwsh() {
    const probe = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.Major'], { encoding: 'utf8' })
    return !probe.error && probe.status === 0
}

const skip = hasPwsh() ? false : 'pwsh is not installed here: the list content steps of the upgrade are not run'
const outcome = skip ? { results: [] } : runScenarios()
const runs = new Map(outcome.results.map((result) => [result.name, result]))

/** Runs the scenarios in one pwsh process and reads what it wrote. A failed run fails every test. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-list-content-rows-'))
    const [runner, scenarios, result] = ['runner.ps1', 'scenarios.json', 'result.json'].map((name) => path.join(dir, name))
    fs.writeFileSync(runner, RUNNER)
    fs.writeFileSync(scenarios, JSON.stringify(SCENARIOS.map((scenario) => ({ v6Rows: v6Rows(scenario.resources), ...scenario }))))
    try {
        const run = spawnSync(
            'pwsh',
            ['-NoProfile', '-NonInteractive', '-File', runner, '-Pre', PRE, '-Post', POST, '-Scenarios', scenarios, '-Result', result],
            { encoding: 'utf8' }
        )
        if (run.status !== 0) {
            throw new Error(`pwsh exited ${run.status}: ${run.stderr || run.stdout}`)
        }
        return JSON.parse(fs.readFileSync(result, 'utf8').replace(/^\uFEFF/, ''))
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

/** One scenario's run, which must have ended without an error and without output of its own. */
function runOf(name) {
    const run = runs.get(name)
    assert.ok(run, `pwsh gave no result for "${name}"`)
    assert.equal(run.failure, '', `the upgrade threw in "${name}"`)
    assert.deepEqual(run.output, [], `a step wrote to the pipeline in "${name}"`)
    return { ...run, ids: run.rows.map((row) => row.id), warnings: run.messages.filter((message) => message.startsWith('[WARNING]')) }
}

/** The four rows a hub from before 1.14.0 ends with: the old ones renamed in place, the v6 ones added. */
const upgraded = (texts) => [...legacyRows(texts), ...v6Rows(texts)].map(({ title, source }, index) => ({ id: index + 1, title, source }))

for (const [name, texts] of [
    ['one upgrade', NO],
    ['stopped after the template, run again', NO],
    ['stopped before the template, run again', NO],
    ['english hub, run again', EN]
]) {
    test(`${name}: the old rows are renamed once, and the v6 rows keep their titles`, { skip }, () => {
        const run = runOf(name)
        assert.deepEqual(run.rows, upgraded(texts))
        assert.deepEqual(run.lists, legacyRows(texts).map((row) => row.source))
        assert.deepEqual(run.changed, [1, 2])
        assert.deepEqual(run.recycled, [])
        assert.deepEqual(run.warnings, [])
    })
}

test('the copies are looked for on every upgrade, whatever version the hub had', { skip }, () => {
    // They came with 1.14.0 and 1.15.0: no version test around the call.
    assert.deepEqual(outcome.conditions, [])
})

test('a hub with copies keeps the rows its templates use, and the copies are recycled', { skip }, () => {
    const run = runOf('hub with copies')
    assert.deepEqual(run.recycled, [10, 11])
    assert.deepEqual(run.ids, [1, 2, 9, 12, 13])
    assert.deepEqual(run.warnings, [])
})

test('the next upgrade finds nothing more to remove', { skip }, () => {
    assert.deepEqual(runOf('hub with copies, the next upgrade').recycled, [10, 11])
})

test('every copy goes when there are several, and the oldest stays whatever order the rows come in', { skip }, () => {
    assert.deepEqual(runOf('two copies of each').ids, [1, 2, 9, 12, 13])
    assert.deepEqual(runOf('rows in another order').ids, [1, 2, 9, 12, 13])
})

test('a copy a project template uses is left, with a warning', { skip }, () => {
    const run = runOf('a template uses a copy')
    assert.deepEqual(run.recycled, [11])
    assert.equal(run.warnings.length, 1)
    assert.match(run.warnings[0], /Row 10 is left as it is: a project template uses it$/)
})

test('a copy that was changed is left, with a warning that names the field', { skip }, () => {
    const run = runOf('a copy was changed')
    assert.deepEqual(run.recycled, [10])
    assert.equal(run.warnings.length, 1)
    assert.match(run.warnings[0], /Row 11 is left as it is: it differs in GtPlannerName$/)
})

for (const name of ['templates not read', 'rows not read']) {
    test(`${name}: nothing is removed, and the upgrade goes on with a warning`, { skip }, () => {
        const run = runOf(name)
        assert.deepEqual(run.recycled, [])
        assert.equal(run.warnings.length, 1)
        assert.match(run.warnings[0], /The request was throttled$/)
    })
}
