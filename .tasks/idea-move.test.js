/**
 * Tests for the rules of Install/Scripts/Move-IdeasToIdeaList.ps1 in SharedFunctions.ps1, which move
 * an idea process's ideas from Idéregistrering and Idébehandling to one list
 * (docs/plans/ideamodule-revamp.md, slice 10): which process moves and where to, the columns it
 * copies, how the old rows pair up, the values when both rows have one (D45), a person's id, what
 * makes a moved idea known on a second run, the rows an earlier run could not
 * finish (D44), the upgrade's warning while a process is not moved (D46), a value read from
 * SharePoint's field values, a generic Dictionary, as the first run on a hub found, and the old
 * flow's list commands the upgrade removes (D33, slice 15). The functions are
 * pure, so pwsh runs them over fixtures/idea-move.json without SharePoint. Run with
 * `npm run test:tasks`; skipped with a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const SHARED_FUNCTIONS = path.join(__dirname, '..', 'Install', 'Scripts', 'SharedFunctions.ps1')
const FIXTURE = path.join(__dirname, 'fixtures', 'idea-move.json')
const scenarios = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'))

/** Runs every scenario in one pwsh process, after dot-sourcing SharedFunctions.ps1, and writes JSON. */
const RUNNER = String.raw`
param([string]$SharedFunctions, [string]$Fixture)
$ErrorActionPreference = 'Stop'
. $SharedFunctions
$Scenarios = Get-Content -Raw -Encoding utf8 -Path $Fixture | ConvertFrom-Json

function ConvertTo-ProcessRows($Rows) {
    return , @(@($Rows) | Where-Object { $null -ne $_ } | ForEach-Object {
        [PSCustomObject]@{ Id = $_.id; Title = $_.title; RegistrationList = "$($_.registrationList)"; ProcessingList = "$($_.processingList)" }
    })
}

function Format-Date($Value) {
    if ($null -eq $Value) { return $null }
    return (ConvertTo-IdeaMoveDate $Value).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ')
}

$Resolve = foreach ($S in @($Scenarios.resolve)) {
    $R = Resolve-IdeaMoveTarget -Rows (ConvertTo-ProcessRows $S.rows) -Process "$($S.process)" -TargetList "$($S.targetList)" -DefaultTargetList 'Ideer'
    [ordered]@{ name = $S.name; status = $R.Status; pair = $(if ($R.Pair) { $R.Pair.Title } else { $null }); targetList = $R.TargetList; text = $R.Text }
}
$Columns = foreach ($S in @($Scenarios.columns)) {
    $C = Get-IdeaMoveColumns -SourceFields @($S.sourceFields) -TargetFields @($S.targetFields)
    [ordered]@{ name = $S.name; copy = @($C.Copy); missing = @($C.Missing) }
}
$Join = foreach ($S in @($Scenarios.join)) {
    $Registrations = @($S.registrations | ForEach-Object { [PSCustomObject]@{ Id = $_.id; Modified = $_.modified } })
    $Processings = @($S.processings | ForEach-Object { [PSCustomObject]@{ Id = $_.id; Modified = $_.modified; LinkId = $_.linkId } })
    $J = Join-IdeaRows -Registrations $Registrations -Processings $Processings
    $Ideas = @($J.Ideas | ForEach-Object { , @($(if ($_.Registration) { $_.Registration.Id } else { $null }), $(if ($_.Processing) { $_.Processing.Id } else { $null })) })
    $Left = @($J.LeftInArchive | ForEach-Object { , @($_.Row.Id, $_.KeptWith) })
    [ordered]@{ name = $S.name; ideas = $Ideas; left = $Left }
}
$Merge = foreach ($S in @($Scenarios.merge)) {
    $M = Merge-IdeaValues -Registration $S.registration -Processing $S.processing -Columns @($S.columns)
    $Out = [ordered]@{}
    foreach ($Key in $M.Keys) { $Out[$Key] = $M[$Key] }
    [ordered]@{ name = $S.name; merged = $Out }
}
$PersonId = foreach ($S in @($Scenarios.personId)) {
    [ordered]@{ name = $S.name; result = (Get-IdeaPersonId -Value $S.value) }
}
$System = foreach ($S in @($Scenarios.system)) {
    $V = Get-IdeaMoveSystemValues -Registration $S.registration -Processing $S.processing
    [ordered]@{ name = $S.name; created = (Format-Date $V.Created); author = (Get-IdeaPersonId $V.Author); modified = (Format-Date $V.Modified); editor = (Get-IdeaPersonId $V.Editor) }
}
$Key = foreach ($S in @($Scenarios.key)) {
    [ordered]@{ name = $S.name; result = (Get-IdeaMoveKey -Title $S.title -Created $S.created -AuthorId $S.authorId) }
}
$Unfinished = foreach ($S in @($Scenarios.unfinished)) {
    $U = Get-UnfinishedIdeaRows -LogRows @($S.logRows) -HubUrl 'https://contoso.sharepoint.com/sites/pp365' -Process 'Standard'
    $Out = [ordered]@{}
    foreach ($K in ($U.Keys | Sort-Object)) { $Out[$K] = $U[$K] }
    [ordered]@{ name = $S.name; result = $Out }
}
$Warning = foreach ($S in @($Scenarios.warning)) {
    $Lines = Format-UnmovedIdeaProcessWarning -Rows (ConvertTo-ProcessRows $S.rows) -Url 'https://contoso.sharepoint.com/sites/pp365'
    [ordered]@{ name = $S.name; lines = @($Lines) }
}
# SharePoint gives an item's values as a generic Dictionary, not a hashtable.
$FieldValue = foreach ($S in @($Scenarios.fieldValue)) {
    $Values = [System.Collections.Generic.Dictionary[string, object]]::new()
    foreach ($P in $S.values.PSObject.Properties) { $Values[$P.Name] = $P.Value }
    [ordered]@{ name = $S.name; result = (Get-IdeaFieldValue -Values $Values -Name $S.field) }
}
$ProcessRow = foreach ($S in @($Scenarios.processRow)) {
    $Item = @{}
    foreach ($P in $S.item.PSObject.Properties) { $Item[$P.Name] = $P.Value }
    $R = ConvertTo-IdeaProcessRow -Item $Item
    [ordered]@{ name = $S.name; result = [ordered]@{ id = $R.Id; title = $R.Title; registrationList = $R.RegistrationList; processingList = $R.ProcessingList } }
}
$CommandSets = foreach ($S in @($Scenarios.commandSets)) {
    $Actions = @($S.actions | ForEach-Object { [PSCustomObject]@{ Id = $_.id; Title = $_.title; Location = $_.location; ClientSideComponentId = $_.componentId } })
    $Picked = Select-IdeaCommandSetActions -Actions $Actions
    [ordered]@{ name = $S.name; titles = @($Picked | ForEach-Object { "$($_.Title)" }) }
}
[ordered]@{
    resolve    = @($Resolve)
    columns    = @($Columns)
    join       = @($Join)
    merge      = @($Merge)
    personId   = @($PersonId)
    system     = @($System)
    key        = @($Key)
    unfinished = @($Unfinished)
    warning    = @($Warning)
    fieldValue = @($FieldValue)
    processRow = @($ProcessRow)
    commandSets = @($CommandSets)
} | ConvertTo-Json -Depth 10 -Compress
`

/** Whether pwsh can be started here. */
function hasPwsh() {
    const probe = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.Major'], {
        encoding: 'utf8'
    })
    return !probe.error && probe.status === 0
}

const skip = hasPwsh() ? false : 'pwsh is not installed here: the idea move functions of SharedFunctions.ps1 are not run'

/** The results of every scenario, by group and name; empty where pwsh is missing. */
const results = skip ? {} : runScenarios()

/** Runs the scenarios in pwsh and reads what it wrote. A failed run fails every test in the file. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-idea-move-'))
    const runner = path.join(dir, 'runner.ps1')
    fs.writeFileSync(runner, RUNNER)
    try {
        const run = spawnSync(
            'pwsh',
            ['-NoProfile', '-NonInteractive', '-File', runner, '-SharedFunctions', SHARED_FUNCTIONS, '-Fixture', FIXTURE],
            { encoding: 'utf8' }
        )
        if (run.status !== 0) {
            throw new Error(`pwsh exited ${run.status}: ${run.stderr || run.stdout}`)
        }
        return JSON.parse(run.stdout)
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

/** One scenario's result, found by its name. */
function resultOf(group, name) {
    const result = (results[group] ?? []).find((entry) => entry.name === name)
    assert.ok(result, `pwsh gave no result for ${group} "${name}"`)
    return result
}

for (const scenario of scenarios.resolve) {
    test(`process and target: ${scenario.name}`, { skip }, () => {
        const { status, pair, targetList, text } = resultOf('resolve', scenario.name)
        assert.deepEqual({ status, pair, targetList }, scenario.expected)
        for (const expected of scenario.includes ?? []) {
            assert.ok(text.includes(expected), `the message lacks "${expected}": ${text}`)
        }
    })
}

for (const scenario of scenarios.columns) {
    test(`columns: ${scenario.name}`, { skip }, () => {
        const { copy, missing } = resultOf('columns', scenario.name)
        assert.deepEqual({ copy, missing }, scenario.expected)
    })
}

for (const scenario of scenarios.join) {
    test(`old rows: ${scenario.name}`, { skip }, () => {
        const { ideas, left } = resultOf('join', scenario.name)
        assert.deepEqual({ ideas, left }, scenario.expected)
    })
}

for (const scenario of scenarios.merge) {
    test(`values: ${scenario.name}`, { skip }, () => {
        assert.deepEqual(resultOf('merge', scenario.name).merged, scenario.expected)
    })
}

for (const scenario of scenarios.personId) {
    test(`a person's id: ${scenario.name}`, { skip }, () => {
        assert.deepEqual(resultOf('personId', scenario.name).result, scenario.expected)
    })
}

for (const scenario of scenarios.system) {
    test(`times and authors: ${scenario.name}`, { skip }, () => {
        const { created, author, modified, editor } = resultOf('system', scenario.name)
        assert.deepEqual({ created, author, modified, editor }, scenario.expected)
    })
}

for (const scenario of scenarios.key) {
    test(`a moved idea's key: ${scenario.name}`, { skip }, () => {
        assert.equal(resultOf('key', scenario.name).result, scenario.expected)
    })
}

for (const scenario of scenarios.unfinished) {
    test(`an earlier run's unfinished rows: ${scenario.name}`, { skip }, () => {
        assert.deepEqual(resultOf('unfinished', scenario.name).result, scenario.expected)
    })
}

for (const scenario of scenarios.warning) {
    test(`the upgrade's warning: ${scenario.name}`, { skip }, () => {
        const { lines } = resultOf('warning', scenario.name)
        const text = lines.join('\n')
        assert.equal(lines.length, scenario.lineCount, text)
        for (const expected of scenario.includes) {
            assert.ok(text.includes(expected), `the warning lacks "${expected}":\n${text}`)
        }
        for (const unexpected of scenario.excludes) {
            assert.ok(!text.includes(unexpected), `the warning has "${unexpected}":\n${text}`)
        }
    })
}

for (const scenario of scenarios.fieldValue) {
    test(`a field's value: ${scenario.name}`, { skip }, () => {
        assert.deepEqual(resultOf('fieldValue', scenario.name).result, scenario.expected)
    })
}

for (const scenario of scenarios.processRow) {
    test(`a process row: ${scenario.name}`, { skip }, () => {
        assert.deepEqual(resultOf('processRow', scenario.name).result, scenario.expected)
    })
}

for (const scenario of scenarios.commandSets) {
    test(`the old flow's list commands: ${scenario.name}`, { skip }, () => {
        assert.deepEqual(resultOf('commandSets', scenario.name).titles, scenario.expected)
    })
}
