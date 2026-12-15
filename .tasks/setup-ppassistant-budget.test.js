/**
 * Tests for the budget alert of Install/Scripts/Setup-PPAssistant.ps1 (-ProvisionFoundry): what the
 * preflight check finds and says, and what is then written to Azure Cost Management, above all that
 * a budget that is there keeps what the customer has set. The script runs as it is loaded, so pwsh
 * takes the budget functions, `Add-PPCheck` and the settings they read out of the script's syntax
 * tree, and runs the check and the write over stand-ins for `Invoke-PPArm` (the ARM calls) and
 * `Get-AzResourceGroup`. Nothing here signs in anywhere. Run with `npm run test:tasks`; skipped with
 * a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const SCRIPT = path.join(__dirname, '..', 'Install', 'Scripts', 'Setup-PPAssistant.ps1')
const SUBSCRIPTION = '00000000-0000-0000-0000-00000000aaaa'
const SCOPE = `/subscriptions/${SUBSCRIPTION}/resourceGroups/rg-pp365`
const BUDGET = `${SCOPE}/providers/Microsoft.Consumption/budgets/pp365-assistent?api-version=2023-05-01`

/** The id of a Foundry resource, as ARM gives it. */
function accountId(name, resourceGroup = 'rg-pp365') {
    return `/subscriptions/${SUBSCRIPTION}/resourceGroups/${resourceGroup}/providers/Microsoft.CognitiveServices/accounts/${name}`
}

const CHAT = { role: 'Chat', name: 'pp365-kontoso-ai', rg: 'rg-pp365' }
const IMAGES = { role: 'Images', name: 'pp365-kontoso-ai-img', rg: 'rg-pp365' }
const IMAGES_ELSEWHERE = { role: 'Images', name: 'bilder-fra-for', rg: 'rg-annet' }

/**
 * A budget the customer has changed in the portal since the script made it: another amount, a
 * threshold of their own with a role as well as an address, and one of the script's taken away.
 */
const EXISTING = {
    eTag: '"1d9a"',
    properties: {
        category: 'Cost',
        amount: 2500,
        timeGrain: 'Monthly',
        timePeriod: { startDate: '2026-10-01T00:00:00Z', endDate: '2036-09-01T00:00:00Z' },
        filter: { dimensions: { name: 'ResourceId', operator: 'In', values: [accountId(CHAT.name).toLowerCase()] } },
        currentSpend: { amount: 412.5, unit: 'NOK' },
        notifications: {
            Faktisk_80: { enabled: true, operator: 'GreaterThanOrEqualTo', threshold: 80, thresholdType: 'Actual', contactEmails: ['it-drift@kontoso.no'] },
            Egen_150: { enabled: true, operator: 'GreaterThan', threshold: 150, thresholdType: 'Actual', contactEmails: ['it-drift@kontoso.no'], contactRoles: ['Owner'] }
        }
    }
}
const WITHOUT_NOTIFICATIONS = { ...EXISTING, properties: { ...EXISTING.properties, notifications: undefined } }

/**
 * `budget` is what the lookup answers: nothing (no budget), a budget, or 'error'. `amount` and
 * `email` are -FoundryBudget and -FoundryBudgetEmail when given; `account` is who is signed in.
 */
const SCENARIOS = [
    { name: 'no budget' },
    { name: 'no budget, amount and recipients given', amount: 3000, email: ['it-drift@kontoso.no', 'okonomi@kontoso.no'] },
    { name: 'no budget, -WhatIf', whatIf: true },
    { name: 'no budget, currency not read', currency: null },
    { name: 'no budget, new resource group', rgMissing: true, currency: null },
    { name: 'no budget, signed in without an address', account: '5f0c1a2b-0000-4000-8000-000000000001' },
    { name: 'no budget, the write fails', putFails: true },
    { name: 'no budget, images in the same group', accounts: [CHAT, IMAGES] },
    { name: 'no budget, images in another group', accounts: [CHAT, IMAGES_ELSEWHERE] },
    { name: 'lookup fails', budget: 'error' },
    { name: 'lookup fails, amount given', budget: 'error', amount: 3000 },
    { name: 'budget there', budget: EXISTING },
    { name: 'budget there, signed in without an address', budget: EXISTING, account: '5f0c1a2b-0000-4000-8000-000000000001' },
    { name: 'budget there, amount given', budget: EXISTING, amount: 3000 },
    { name: 'budget there, the same amount given', budget: EXISTING, amount: 2500 },
    { name: 'budget there, recipients given', budget: EXISTING, email: ['okonomi@kontoso.no'] },
    { name: 'budget there, the same recipients given', budget: EXISTING, email: [' IT-Drift@Kontoso.no '] },
    { name: 'budget there without alerts, recipients given', budget: WITHOUT_NOTIFICATIONS, email: ['okonomi@kontoso.no'] },
    { name: 'budget there, a resource outside its filter', budget: EXISTING, accounts: [CHAT, IMAGES], amount: 3000 }
].map((scenario) => ({ accounts: [CHAT], account: 'kari@kontoso.no', currency: 'NOK', ...scenario }))

/**
 * Takes the functions and settings out of the script, and runs the check and then the write once
 * per scenario, with the script's variables set as its own parameter handling sets them. The
 * stand-ins keep their state in `$global:`; the script's own `$script:` variables are this file's,
 * since its functions are called from here.
 */
const RUNNER = String.raw`
param([string]$Script, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'
$Ast = [System.Management.Automation.Language.Parser]::ParseFile($Script, [ref]$null, [ref]$null)

function Get-Source([scriptblock]$Where, [string]$What) {
    $Found = @($Ast.FindAll($Where, $true))
    if ($Found.Count -ne 1) { throw "Setup-PPAssistant.ps1 has $($Found.Count) of $What, not one" }
    return $Found[0].Extent.Text
}
$Functions = foreach ($Name in 'Add-PPCheck', 'Get-PPBillingCurrency', 'Test-PPFoundryBudget', 'Get-PPEmailKey', 'Get-PPBudgetChangeText', 'Set-PPFoundryBudget') {
    Get-Source { param($Node) $Node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $Node.Name -eq $Name } "the function $Name"
}
$Settings = foreach ($Name in '$BudgetApiVersion', '$CostApiVersion', '$BudgetName') {
    Get-Source { param($Node) $Node -is [System.Management.Automation.Language.AssignmentStatementAst] -and $Node.Left.Extent.Text -eq $Name } "the assignment of $Name"
}
$NewBudget = Get-Source { param($Node) $Node -is [System.Management.Automation.Language.AssignmentStatementAst] -and $Node.Left.Extent.Text -eq '$script:Budsjett' } 'the assignment of $script:Budsjett'

function Invoke-PPArm([string] $Method, [string] $Path, $Body, [switch] $AllowNotFound) {
    $global:Requests.Add("$Method $Path")
    if ($Path -match '/providers/Microsoft\.Consumption/budgets/') {
        if ($Method -eq 'GET') {
            if ($global:S.budget -eq 'error') { throw 'ARM GET budgets -> 500 InternalServerError: try again later' }
            return $global:S.budget
        }
        if ($global:S.putFails) { throw 'ARM PUT budgets -> 400 BadRequest: budgets are not supported for this offer' }
        $global:Written = $Body | ConvertTo-Json -Depth 8 | ConvertFrom-Json
        return
    }
    if ($Path -match '/providers/Microsoft\.CostManagement/query') {
        if (-not $global:S.currency) { throw 'ARM POST query -> 404 no cost data' }
        return [pscustomobject]@{ properties = [pscustomobject]@{
                columns = @([pscustomobject]@{ name = 'Cost' }, [pscustomobject]@{ name = 'Currency' })
                rows    = @(, @(12.5, $global:S.currency))
            }
        }
    }
    throw "The stand-in for ARM has no answer to $Method $Path"
}
function Get-AzResourceGroup { param($Name, $ErrorAction) if (-not $global:S.rgMissing) { [pscustomobject]@{ ResourceGroupName = $Name } } }
function Write-Step([string] $Text) { $global:Messages.Add($Text) }
function Write-Ok([string] $Text) { $global:Messages.Add($Text) }
function Write-Info([string] $Text) { $global:Messages.Add($Text) }
function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object") }
function Write-Warning { param($Message) $global:Warnings.Add("$Message") }

. ([scriptblock]::Create($Functions -join [Environment]::NewLine))

# An advanced function, as the script is: the budget functions ask its $PSCmdlet before they write,
# and -WhatIf on it makes that answer no.
function Invoke-Scenario {
    [CmdletBinding(SupportsShouldProcess)]
    param($Scenario)
    . ([scriptblock]::Create($Settings -join [Environment]::NewLine))
    $script:SubId = '${SUBSCRIPTION}'
    $script:Sjekker = @()
    $script:FoundryKontoer = @{}
    foreach ($Account in @($Scenario.accounts)) {
        $script:FoundryKontoer[$Account.name] = [pscustomobject]@{
            Navn = $Account.name
            Id   = "/subscriptions/$($script:SubId)/resourceGroups/$($Account.rg)/providers/Microsoft.CognitiveServices/accounts/$($Account.name)"
        }
    }
    $script:FoundryPlan = @($Scenario.accounts | ForEach-Object { [pscustomobject]@{ Rolle = $_.role; Konto = $_.name } })
    # The parameters, and what the script notes of them: an amount or recipients that were given
    # are a wish to change a budget that is there.
    $FoundryBudget = if ($null -ne $Scenario.amount) { [int]$Scenario.amount } else { 1000 }
    $FoundryBudgetEmail = if ($null -ne $Scenario.email) { [string[]]@($Scenario.email) }
    $script:BudsjettEksplisitt = $null -ne $Scenario.amount
    $script:BudsjettEpostEksplisitt = $null -ne $Scenario.email
    $NoFoundryBudget = $false
    $azContext = [pscustomobject]@{ Account = [pscustomobject]@{ Id = $Scenario.account } }
    . ([scriptblock]::Create($NewBudget))

    Test-PPFoundryBudget
    Set-PPFoundryBudget
}

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $global:Requests = [System.Collections.Generic.List[string]]::new()
    $global:Messages = [System.Collections.Generic.List[string]]::new()
    $global:Warnings = [System.Collections.Generic.List[string]]::new()
    $global:Written = $null
    $Failure = ''
    try { $Output = Invoke-Scenario $Scenario -WhatIf:([bool]$Scenario.whatIf) } catch { $Failure = "$_ ($($_.ScriptStackTrace -split [Environment]::NewLine | Select-Object -First 1))" }
    [ordered]@{
        name     = $Scenario.name
        failure  = $Failure
        output   = @($Output | ForEach-Object { "$_" })
        checks   = @($script:Sjekker | ForEach-Object { [ordered]@{ status = $_.Status; detail = $_.Detalj; fix = $_.Fiks } })
        requests = @($global:Requests)
        written  = $global:Written
        messages = @($global:Messages)
        warnings = @($global:Warnings)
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

const skip = hasPwsh() ? false : 'pwsh is not installed here: the budget alert of Setup-PPAssistant.ps1 is not run'

/** Every scenario's run, by name; empty where pwsh is missing. */
const runs = skip ? new Map() : runScenarios()

/** Runs the scenarios in one pwsh process and reads what it wrote. A failed run fails every test. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-assistant-budget-'))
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
    assert.equal(run.failure, '', `the script threw in "${name}"`)
    assert.deepEqual(run.output, [], `the script wrote to the pipeline in "${name}"`)
    return run
}

/** The statuses of the preflight checks, in the order they were added. */
function statuses(run) {
    return run.checks.map((check) => check.status)
}

/** Asserts that nothing was written to Azure. */
function assertNotWritten(run) {
    assert.equal(run.written, null)
    assert.deepEqual(run.requests.filter((request) => request.startsWith('PUT ')), [])
}

/** The four alerts of a new budget, all to the same addresses. */
function standardAlerts(emails) {
    const alert = (threshold, thresholdType) => ({ enabled: true, operator: 'GreaterThanOrEqualTo', threshold, thresholdType, contactEmails: emails })
    return { Faktisk_50: alert(50, 'Actual'), Faktisk_80: alert(80, 'Actual'), Faktisk_100: alert(100, 'Actual'), Prognose_100: alert(100, 'Forecasted') }
}

/** A date as the instant it is, whatever the precision it was written with. */
function instant(value) {
    return new Date(value).toISOString()
}

test('no budget: one is made on the resource group, for the Foundry resource alone, with four alerts to the one signed in', { skip }, () => {
    const run = runOf('no budget')
    assert.deepEqual(run.checks, [{ status: 'OK', detail: 'opprettes: 1000 NOK/mnd på rg-pp365, varsel til kari@kontoso.no', fix: '' }])
    assert.deepEqual(run.requests.filter((request) => request.startsWith('PUT ')), [`PUT ${BUDGET}`])
    const { properties, eTag } = run.written
    assert.equal(eTag, undefined)
    assert.deepEqual(
        { category: properties.category, amount: properties.amount, timeGrain: properties.timeGrain },
        { category: 'Cost', amount: 1000, timeGrain: 'Monthly' }
    )
    // Cost data has the ids in lower case, and a filter in another case matches nothing.
    assert.deepEqual(properties.filter, { dimensions: { name: 'ResourceId', operator: 'In', values: [accountId(CHAT.name).toLowerCase()] } })
    assert.deepEqual(properties.notifications, standardAlerts(['kari@kontoso.no']))
    // Azure takes a start on the first of a month only, and at most five alerts.
    const start = new Date(properties.timePeriod.startDate)
    const now = new Date()
    assert.equal(start.toISOString(), new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString())
    assert.ok(new Date(properties.timePeriod.endDate) > start)
    assert.ok(Object.keys(properties.notifications).length <= 5)
})

test('no budget: the amount and the recipients given are the ones written', { skip }, () => {
    const run = runOf('no budget, amount and recipients given')
    assert.equal(run.written.properties.amount, 3000)
    assert.deepEqual(run.written.properties.notifications, standardAlerts(['it-drift@kontoso.no', 'okonomi@kontoso.no']))
})

test('no budget: -WhatIf checks what would be made, and writes nothing', { skip }, () => {
    const run = runOf('no budget, -WhatIf')
    assert.deepEqual(run.checks, [{ status: 'OK', detail: 'opprettes: 1000 NOK/mnd på rg-pp365, varsel til kari@kontoso.no', fix: '' }])
    assertNotWritten(run)
    assert.deepEqual(run.warnings, [])
})

test('no budget: a currency that cannot be read is said to be unknown, and the budget is still made', { skip }, () => {
    const run = runOf('no budget, currency not read')
    assert.deepEqual(statuses(run), ['OK'])
    assert.match(run.checks[0].detail, /^opprettes: 1000 \(faktureringsvaluta - kunne ikke leses\)\/mnd/)
    assert.equal(run.written.properties.amount, 1000)
    // A resource group that is not made yet is asked for neither a budget nor its costs.
    const newGroup = runOf('no budget, new resource group')
    assert.deepEqual(statuses(newGroup), ['OK'])
    assert.deepEqual(newGroup.requests.filter((request) => !request.startsWith('PUT ')).map((request) => request.split('?')[0]), [
        `POST /subscriptions/${SUBSCRIPTION}/providers/Microsoft.CostManagement/query`,
        `POST /subscriptions/${SUBSCRIPTION}/providers/Microsoft.CostManagement/query`
    ])
})

test('no budget: an account that is no address has nobody to alert, which the check says, and nothing is written', { skip }, () => {
    const run = runOf('no budget, signed in without an address')
    assert.deepEqual(statuses(run), ['MANGLER'])
    assert.match(run.checks[0].fix, /-FoundryBudgetEmail <adresse>.*-NoFoundryBudget/)
    assertNotWritten(run)
    assert.deepEqual(run.messages, [])
})

test('no budget: a write that fails is a warning with the way through the portal, not a stop', { skip }, () => {
    const run = runOf('no budget, the write fails')
    assert.equal(run.warnings.length, 1)
    assert.match(run.warnings[0], /^Kunne ikke opprette budsjettvarselet .*Assistenten virker uten.*Cost Management -> Budgets/)
})

test('no budget: every Foundry resource in the group is in the filter, and one in another group is warned of', { skip }, () => {
    const sameGroup = runOf('no budget, images in the same group')
    assert.deepEqual(statuses(sameGroup), ['OK'])
    assert.deepEqual(sameGroup.written.properties.filter.dimensions.values.sort(), [accountId(CHAT.name), accountId(IMAGES.name)].map((id) => id.toLowerCase()).sort())
    const otherGroup = runOf('no budget, images in another group')
    assert.deepEqual(statuses(otherGroup), ['OK', 'ADVARSEL'])
    assert.match(otherGroup.checks[1].detail, /^bilder-fra-for ligger i en annen ressursgruppe/)
    assert.deepEqual(otherGroup.written.properties.filter.dimensions.values, [accountId(CHAT.name).toLowerCase()])
})

for (const name of ['lookup fails', 'lookup fails, amount given']) {
    test(`${name}: a budget that could not be read is not touched, since a write would replace what the customer has set`, { skip }, () => {
        const run = runOf(name)
        assert.deepEqual(statuses(run), ['UKJENT'])
        assert.match(run.checks[0].detail, /det røres ikke i denne kjøringen$/)
        assertNotWritten(run)
        assert.equal(run.warnings.length, 1)
        assert.match(run.warnings[0], /kunne ikke leses i forhåndssjekken .* så det er ikke rørt/)
    })
}

test('budget there: it is kept as it is, whoever runs the script', { skip }, () => {
    const run = runOf('budget there')
    assert.deepEqual(run.checks, [{ status: 'OK', detail: 'pp365-assistent finnes (2500 NOK/mnd), beholdes. Oppgi -FoundryBudget for å endre beløpet.', fix: '' }])
    assertNotWritten(run)
    // Its currency is read from the budget itself: no cost query is sent.
    assert.deepEqual(run.requests, [`GET ${BUDGET}`])
    const noAddress = runOf('budget there, signed in without an address')
    assert.deepEqual(statuses(noAddress), ['OK'])
    assertNotWritten(noAddress)
})

test('budget there, -FoundryBudget: the amount alone changes; period, filter, alerts and recipients stay', { skip }, () => {
    const run = runOf('budget there, amount given')
    assert.deepEqual(run.checks, [{ status: 'OK', detail: 'pp365-assistent finnes (2500 NOK/mnd), nytt beløp 3000 NOK/mnd', fix: '' }])
    const { properties, eTag } = run.written
    assert.equal(eTag, EXISTING.eTag)
    assert.equal(properties.amount, 3000)
    assert.equal(properties.timeGrain, 'Monthly')
    assert.equal(instant(properties.timePeriod.startDate), instant(EXISTING.properties.timePeriod.startDate))
    assert.equal(instant(properties.timePeriod.endDate), instant(EXISTING.properties.timePeriod.endDate))
    assert.deepEqual(properties.filter, EXISTING.properties.filter)
    assert.deepEqual(properties.notifications, EXISTING.properties.notifications)
    // What Azure calculates is not sent back to it.
    assert.equal(properties.currentSpend, undefined)
    assertNotWritten(runOf('budget there, the same amount given'))
})

test("budget there, -FoundryBudgetEmail: the recipients alone change, on the customer's own alerts", { skip }, () => {
    const run = runOf('budget there, recipients given')
    assert.deepEqual(run.checks, [{ status: 'OK', detail: 'pp365-assistent finnes (2500 NOK/mnd), varsel til okonomi@kontoso.no', fix: '' }])
    const { properties, eTag } = run.written
    assert.equal(eTag, EXISTING.eTag)
    assert.equal(properties.amount, 2500)
    assert.deepEqual(properties.filter, EXISTING.properties.filter)
    const { Faktisk_80: actual, Egen_150: own } = EXISTING.properties.notifications
    assert.deepEqual(properties.notifications, {
        Faktisk_80: { ...actual, contactEmails: ['okonomi@kontoso.no'] },
        Egen_150: { ...own, contactEmails: ['okonomi@kontoso.no'] }
    })
    // The same addresses in another case and with spaces are no change.
    assertNotWritten(runOf('budget there, the same recipients given'))
})

test('budget there without alerts, -FoundryBudgetEmail: it gets the four alerts, and keeps its amount', { skip }, () => {
    const run = runOf('budget there without alerts, recipients given')
    assert.equal(run.written.properties.amount, 2500)
    assert.deepEqual(run.written.properties.notifications, standardAlerts(['okonomi@kontoso.no']))
})

test('budget there: a Foundry resource outside its filter is warned of, and the filter is left as the customer set it', { skip }, () => {
    const run = runOf('budget there, a resource outside its filter')
    assert.deepEqual(statuses(run), ['OK', 'ADVARSEL'])
    assert.match(run.checks[1].detail, /^filteret på pp365-assistent dekker ikke pp365-kontoso-ai-img/)
    assert.equal(run.written.properties.amount, 3000)
    assert.deepEqual(run.written.properties.filter, EXISTING.properties.filter)
})
