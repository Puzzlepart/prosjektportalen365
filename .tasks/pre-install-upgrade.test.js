/**
 * Tests for the step of Install/Scripts/PreInstallUpgrade.ps1 that applies upgrade template 1.8.1 to
 * a hub last installed before 1.8.2: the template holds one term set, the term store is the
 * tenant's, and the step skips the template when the term set is there already. PreInstallUpgrade.ps1
 * runs as it is loaded, so pwsh takes the step and the two functions it uses out of the script's
 * syntax tree and runs those, over stand-ins for `Get-PnPTermSet` and `Invoke-PnPSiteTemplate`. Run
 * with `npm run test:tasks`; skipped with a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const SCRIPT = path.join(__dirname, '..', 'Install', 'Scripts', 'PreInstallUpgrade.ps1')
const TEMPLATE = path.join(__dirname, '..', 'Templates', 'Upgrade', '1.8.1', '1.8.1.xml')

/** What `Get-PnPTermSet` answers: the term set, nothing, another term set, or an error. */
const SCENARIOS = [
    { name: 'term set in the term store', previousVersion: '1.8.1', termSet: 'found' },
    { name: 'term set missing', previousVersion: '1.8.1', termSet: 'missing' },
    { name: 'another term set', previousVersion: '1.8.1', termSet: 'other' },
    { name: 'term store not read', previousVersion: '1.8.1', termSet: 'error' },
    { name: 'with -SkipTemplate', previousVersion: '1.8.1', termSet: 'found', skipTemplate: true },
    { name: 'from 1.8.2', previousVersion: '1.8.2', termSet: 'found' }
]

/**
 * Finds the two functions and the step in the script, defines the functions, and runs the step once
 * per scenario with the variables Install.ps1 has set when it loads the script. The state is
 * global: `$script:` in a stand-in called from the step's code would not be this script's scope.
 */
const RUNNER = String.raw`
param([string]$Script, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'
$Ast = [System.Management.Automation.Language.Parser]::ParseFile($Script, [ref]$null, [ref]$null)

function Get-Source([scriptblock]$Where, [string]$What) {
    $Found = @($Ast.FindAll($Where, $true))
    if ($Found.Count -ne 1) { throw "PreInstallUpgrade.ps1 has $($Found.Count) of $What, not one" }
    return $Found[0].Extent.Text
}
$Functions = foreach ($Name in 'ApplyUpgradeTemplate', 'Test-TermSetInTermStore') {
    Get-Source { param($Node) $Node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $Node.Name -eq $Name } "the function $Name"
}
$Step = Get-Source {
    param($Node)
    $Node -is [System.Management.Automation.Language.IfStatementAst] -and $Node.Clauses[0].Item1.Extent.Text -eq '$PreviousVersion -lt [version]"1.8.2"'
} 'the step for hubs from before 1.8.2'

function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object") }
function Get-PnPTermSet {
    param($Identity, $TermGroup, $ErrorAction)
    $global:Calls.Add("Get-PnPTermSet $Identity in $TermGroup")
    switch ($global:S.termSet) {
        'found' { return [pscustomobject]@{ Id = [guid]"$Identity" } }
        'other' { return [pscustomobject]@{ Id = [guid]'00000000-0000-0000-0000-00000000abcd' } }
        'error' { throw 'Access denied' }
    }
}
function Invoke-PnPSiteTemplate { param($Path, $ErrorAction) $global:Calls.Add("Invoke-PnPSiteTemplate $Path") }

. ([scriptblock]::Create($Functions -join [Environment]::NewLine))
$StepBlock = [scriptblock]::Create($Step)

# The variables the step and its functions read, as Install.ps1 has them when it loads the script.
function Invoke-Step($Scenario) {
    [version]$PreviousVersion = $Scenario.previousVersion
    [switch]$SkipTemplate = [bool]$Scenario.skipTemplate
    $TemplatesBasePath = 'Templates'
    $Url = 'https://contoso.sharepoint.com/sites/pp'
    . $StepBlock
}

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $global:Calls = [System.Collections.Generic.List[string]]::new()
    $global:Messages = [System.Collections.Generic.List[string]]::new()
    $Failure = ''
    try { $Output = Invoke-Step $Scenario } catch { $Failure = "$_" }
    [ordered]@{
        name     = $Scenario.name
        failure  = $Failure
        output   = @($Output | ForEach-Object { "$_" })
        calls    = @($global:Calls)
        messages = @($global:Messages)
    }
}
ConvertTo-Json -InputObject @($Results) -Depth 5 -Compress | Set-Content -Path $Result -Encoding utf8
`

/** Whether pwsh can be started here. */
function hasPwsh() {
    const probe = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.Major'], {
        encoding: 'utf8'
    })
    return !probe.error && probe.status === 0
}

const skip = hasPwsh() ? false : 'pwsh is not installed here: the step of PreInstallUpgrade.ps1 is not run'

/** Every scenario's run, by name; empty where pwsh is missing. */
const runs = skip ? new Map() : runScenarios()

/** Runs the scenarios in one pwsh process and reads what it wrote. A failed run fails every test. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-pre-install-upgrade-'))
    const files = { runner: path.join(dir, 'runner.ps1'), scenarios: path.join(dir, 'scenarios.json'), result: path.join(dir, 'result.json') }
    fs.writeFileSync(files.runner, RUNNER)
    fs.writeFileSync(files.scenarios, JSON.stringify(SCENARIOS))
    try {
        const run = spawnSync(
            'pwsh',
            ['-NoProfile', '-NonInteractive', '-File', files.runner, '-Script', SCRIPT, '-Scenarios', files.scenarios, '-Result', files.result],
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

/** One scenario's run, which must have ended without an error of its own. */
function runOf(name) {
    const run = runs.get(name)
    assert.ok(run, `pwsh gave no result for "${name}"`)
    assert.equal(run.failure, '', `the step threw in "${name}"`)
    assert.deepEqual(run.output, [], `the step wrote to the pipeline in "${name}"`)
    return run
}

/** The term set and the term group the step asks the term store for. */
const TERM_SET_ID = 'abdc8d0f-cf79-4d49-82e2-d94d9122ad65'
const TERM_GROUP_ID = 'c56bb677-f782-4cf6-a6d6-17685ee9f19d'
const ASKED = `Get-PnPTermSet ${TERM_SET_ID} in ${TERM_GROUP_ID}`
const APPLIED = 'Invoke-PnPSiteTemplate Templates/1.8.1.pnp'

test('the step asks for the one term set of upgrade template 1.8.1, in its term group', () => {
    const template = fs.readFileSync(TEMPLATE, 'utf8')
    assert.deepEqual([...template.matchAll(/<pnp:TermGroup [^>]*\bID="([^"]+)"/g)].map((match) => match[1]), [TERM_GROUP_ID])
    assert.deepEqual([...template.matchAll(/<pnp:TermSet [^>]*\bID="([^"]+)"/g)].map((match) => match[1]), [TERM_SET_ID])
})

test('the template is skipped when its term set is in the term store, as after the upgrade of another hub', { skip }, () => {
    const run = runOf('term set in the term store')
    assert.deepEqual(run.calls, [ASKED])
    assert.deepEqual(run.messages, ['[INFO] Skipping PnP upgrade template [1.8.1]: its term set is already in the term store'])
})

test('the template is applied when the term set is missing', { skip }, () => {
    assert.deepEqual(runOf('term set missing').calls, [ASKED, APPLIED])
    assert.deepEqual(runOf('another term set').calls, [ASKED, APPLIED])
})

test('the template is applied when the term store cannot be read: a failed check skips nothing', { skip }, () => {
    assert.deepEqual(runOf('term store not read').calls, [ASKED, APPLIED])
})

test('with -SkipTemplate the term store is not asked, and the template is skipped as before', { skip }, () => {
    const run = runOf('with -SkipTemplate')
    assert.deepEqual(run.calls, [])
    assert.deepEqual(run.messages, ['[INFO] Skipping PnP upgrade template [1.8.1] (-SkipTemplate)'])
})

test('a hub on 1.8.2 or later is not asked about the template at all', { skip }, () => {
    const run = runOf('from 1.8.2')
    assert.deepEqual(run.calls, [])
    assert.deepEqual(run.messages, [])
})
