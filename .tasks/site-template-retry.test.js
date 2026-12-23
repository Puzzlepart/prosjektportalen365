/**
 * Tests for `Invoke-SiteTemplateSafely` in Install/Scripts/SharedFunctions.ps1, which applies the
 * content template (Portfolio_content.<lng>.pnp) on an install and an upgrade: an error SharePoint
 * gives once is tried again, one that stays is re-thrown after the last attempt, and a missing term
 * is a warning at once. pwsh runs the function over stand-ins for `Invoke-PnPSiteTemplate` and
 * `Start-Sleep`. Run with `npm run test:tasks`; skipped with a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const SHARED_FUNCTIONS = path.join(__dirname, '..', 'Install', 'Scripts', 'SharedFunctions.ps1')

/** What SharePoint answered when an installation stopped on 2026-12-22, and what a missing term gives. */
const CONFLICT = 'Filen Malbibliotek/Styringsdokument_v6.0.docx er endret av i:0#.f|membership|admin@contoso den 22 Dec 2026 03:53:16 -0800.'
const MISSING_TERM = 'Object reference not set to an instance of an object on server. The object is associated with method GetTerm.'

/** `errors` holds what each attempt fails with, in order; an attempt after the last one succeeds. */
const SCENARIOS = [
    { name: 'no error', errors: [] },
    { name: 'one conflict', errors: [CONFLICT] },
    { name: 'two conflicts', errors: [CONFLICT, CONFLICT] },
    { name: 'a conflict every time', errors: [CONFLICT, CONFLICT, CONFLICT, CONFLICT] },
    { name: 'a missing term', errors: [MISSING_TERM] },
    { name: 'a conflict, then a missing term', errors: [CONFLICT, MISSING_TERM] },
    { name: 'one attempt only', errors: [CONFLICT], maxAttempts: 1 },
    { name: 'files only', errors: [CONFLICT], handlers: ['Files'] }
]

const RUNNER = String.raw`
param([string]$SharedFunctions, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'
. $SharedFunctions

function Write-Host { param($Object, $ForegroundColor, [switch]$NoNewline) $global:Messages.Add("$Object") }
function Start-Sleep { param($Seconds) $global:Pauses++ }
function Invoke-PnPSiteTemplate {
    param($Path, $Handlers, $ExcludeHandlers, $ErrorAction, $WarningAction)
    $global:Calls.Add("$Path|$($Handlers -join ',')|$ErrorAction")
    $Errors = @($global:S.errors)
    if ($global:Calls.Count -le $Errors.Count) { throw $Errors[$global:Calls.Count - 1] }
}

$Runs = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $global:Calls = [System.Collections.Generic.List[string]]::new()
    $global:Messages = [System.Collections.Generic.List[string]]::new()
    $global:Pauses = 0
    $Arguments = @{ TemplatePath = 'Templates/Portfolio_content.no-NB.pnp'; ActionDescription = 'Applying' }
    if ($Scenario.handlers) { $Arguments.Handlers = @($Scenario.handlers) }
    if ($Scenario.maxAttempts) { $Arguments.MaxAttempts = $Scenario.maxAttempts }
    $Returned = $null; $Thrown = $null
    try { $Returned = Invoke-SiteTemplateSafely @Arguments } catch { $Thrown = $_.Exception.Message }
    [ordered]@{
        name = $Scenario.name; returned = $Returned; thrown = $Thrown; pauses = $global:Pauses
        calls = @($global:Calls); messages = @($global:Messages)
    }
}
ConvertTo-Json -InputObject @($Runs) -Depth 5 | Set-Content -Path $Result -Encoding utf8
`

/** Whether PowerShell 7 can be started here. CI's runners have it; a developer's machine may not. */
function hasPwsh() {
    const probe = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.Major'], { encoding: 'utf8' })
    return !probe.error && probe.status === 0
}

const skip = hasPwsh() ? false : 'pwsh is not installed here: Invoke-SiteTemplateSafely is not run'
const results = skip ? [] : runScenarios()

/** Runs every scenario in one pwsh process. A failed run fails every test in the file. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-template-retry-'))
    const [runner, scenarios, result] = ['runner.ps1', 'scenarios.json', 'result.json'].map((name) => path.join(dir, name))
    fs.writeFileSync(runner, RUNNER)
    fs.writeFileSync(scenarios, JSON.stringify(SCENARIOS))
    try {
        const run = spawnSync(
            'pwsh',
            ['-NoProfile', '-NonInteractive', '-File', runner, '-SharedFunctions', SHARED_FUNCTIONS, '-Scenarios', scenarios, '-Result', result],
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

/** One scenario's run, with how many of its messages start as given. */
function runOf(name) {
    const run = results.find((entry) => entry.name === name)
    assert.ok(run, `pwsh gave no result for "${name}"`)
    const count = (start) => run.messages.filter((message) => message.trim().startsWith(start)).length
    return { ...run, warnings: count('[WARNING]'), errors: count('[ERROR]') }
}

test('a template that is applied at once is applied once, without a word', { skip }, () => {
    const run = runOf('no error')
    assert.deepEqual(
        { returned: run.returned, thrown: run.thrown, calls: run.calls.length, pauses: run.pauses, warnings: run.warnings, errors: run.errors },
        { returned: true, thrown: null, calls: 1, pauses: 0, warnings: 0, errors: 0 }
    )
})

for (const [name, conflicts] of [['one conflict', 1], ['two conflicts', 2]]) {
    test(`${name}: the template is applied again until it succeeds, with a warning each time`, { skip }, () => {
        const run = runOf(name)
        assert.deepEqual(
            { returned: run.returned, thrown: run.thrown, calls: run.calls.length, pauses: run.pauses, warnings: run.warnings, errors: run.errors },
            { returned: true, thrown: null, calls: conflicts + 1, pauses: conflicts, warnings: conflicts, errors: 0 }
        )
        assert.ok(run.messages.some((message) => message.includes(CONFLICT) && message.includes(`${3 - conflicts} attempt(s) remaining`)))
    })
}

test('a conflict that stays is re-thrown after the third attempt', { skip }, () => {
    const run = runOf('a conflict every time')
    assert.deepEqual(
        { returned: run.returned, thrown: run.thrown, calls: run.calls.length, pauses: run.pauses, warnings: run.warnings, errors: run.errors },
        { returned: null, thrown: CONFLICT, calls: 3, pauses: 2, warnings: 2, errors: 1 }
    )
})

test('a missing term is a warning at once: another attempt would not find it', { skip }, () => {
    const run = runOf('a missing term')
    assert.deepEqual(
        { returned: run.returned, thrown: run.thrown, calls: run.calls.length, pauses: run.pauses, warnings: run.warnings, errors: run.errors },
        { returned: false, thrown: null, calls: 1, pauses: 0, warnings: 1, errors: 0 }
    )
})

test('a missing term on a later attempt is a warning too', { skip }, () => {
    const run = runOf('a conflict, then a missing term')
    assert.deepEqual({ returned: run.returned, thrown: run.thrown, calls: run.calls.length }, { returned: false, thrown: null, calls: 2 })
})

test('the number of attempts can be set', { skip }, () => {
    const run = runOf('one attempt only')
    assert.deepEqual({ thrown: run.thrown, calls: run.calls.length, pauses: run.pauses }, { thrown: CONFLICT, calls: 1, pauses: 0 })
})

test('every attempt gets the same arguments, the Files handler of an upgrade included', { skip }, () => {
    const call = 'Templates/Portfolio_content.no-NB.pnp|Files|Stop'
    assert.deepEqual(runOf('files only').calls, [call, call])
})
