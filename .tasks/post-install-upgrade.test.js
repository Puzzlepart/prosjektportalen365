/**
 * Tests for the step of Install/Scripts/PostInstallUpgrade.ps1 that points the hub's menu item for
 * the benefit overview at the page it has had since 1.14.0: which menu items it changes, that it
 * leaves an organization's own alone, and that the change reaches SharePoint. PostInstallUpgrade.ps1
 * runs as it is loaded, so pwsh takes the function out of the script's syntax tree and runs it over
 * stand-ins for the PnP cmdlets, with the titles and page names of the release's resources. Run
 * with `npm run test:tasks`; skipped with a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const SCRIPT = path.join(__dirname, '..', 'Install', 'Scripts', 'PostInstallUpgrade.ps1')
const FUNCTION = 'Update-BenefitOverviewNavigationNode'
const KEYS = ['ClientSidePages_BenefitOverview_Title', 'ClientSidePages_BenefitOverview_PageName']

/** The two texts the step reads, from a language's resource file. */
function resources(language) {
    const resx = fs.readFileSync(path.join(__dirname, '..', 'Templates', 'Portfolio', `Resources.${language}.resx`), 'utf8')
    return Object.fromEntries(
        KEYS.map((key) => {
            const match = resx.match(new RegExp(`<data name="${key}"[^>]*>\\s*<value>([^<]*)</value>`))
            assert.ok(match, `${key} is not in Resources.${language}.resx`)
            return [key, match[1]]
        })
    )
}

const NO = resources('no-NB')
const EN = resources('en-US')
const [NEW_TITLE, NEW_PAGE] = KEYS.map((key) => NO[key])

const SITE = '/sites/pp'
const OVERVIEW = { title: 'Porteføljeoversikt', url: `${SITE}/SitePages/Portefoljeoversikt.aspx` }
const OLD = { title: 'Gevinstoversikt', url: `${SITE}/SitePages/Gevinstoversikt.aspx` }
const NEW = { title: NEW_TITLE, url: `${SITE}/SitePages/${NEW_PAGE}` }
const BOTH_PAGES = ['Home.aspx', 'Gevinstoversikt.aspx', NEW_PAGE]

const SCENARIOS = [
    // A hub from before 1.14.0 after its upgrade: the template added the new page, not the menu item.
    { name: 'upgraded hub', pages: BOTH_PAGES, nodes: [OVERVIEW, OLD] },
    { name: 'absolute address', pages: BOTH_PAGES, nodes: [{ ...OLD, url: `https://contoso.sharepoint.com${OLD.url}` }] },
    { name: 'the next upgrade', pages: BOTH_PAGES, nodes: [OVERVIEW, NEW] },
    { name: 'own title', pages: BOTH_PAGES, nodes: [{ title: 'Gevinster hos oss', url: OLD.url }] },
    { name: 'own address', pages: BOTH_PAGES, nodes: [{ title: OLD.title, url: `${SITE}/SitePages/EgenGevinstside.aspx` }] },
    // Upgraded with -SkipTemplate only: the template has not added the page.
    { name: 'new page missing', pages: ['Home.aspx', 'Gevinstoversikt.aspx'], nodes: [OLD] },
    { name: 'menu has the new page', pages: BOTH_PAGES, nodes: [OLD, NEW] },
    {
        name: 'english hub',
        resources: EN,
        pages: ['Home.aspx', EN.ClientSidePages_BenefitOverview_PageName],
        nodes: [{ title: EN.ClientSidePages_BenefitOverview_Title, url: `${SITE}/SitePages/${EN.ClientSidePages_BenefitOverview_PageName}` }]
    },
    { name: 'menu not read', pages: BOTH_PAGES, nodes: [OLD], navigationFails: true }
].map((scenario) => ({ resources: NO, ...scenario }))

/**
 * Finds the function in the script and runs it once per scenario. A menu item is as SharePoint has
 * it only after `Invoke-PnPQuery`: any other PnP cmdlet run while a change waits drops the change,
 * as PnP.PowerShell does when it swaps the connection's context. The state is global: `$script:`
 * in a stand-in called from the function would not be this script's scope.
 */
const RUNNER = String.raw`
param([string]$Script, [string]$Function, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'
$Ast = [System.Management.Automation.Language.Parser]::ParseFile($Script, [ref]$null, [ref]$null)
$Definitions = @($Ast.FindAll({ param($Node) $Node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $Node.Name -eq $Function }, $true))
if ($Definitions.Count -ne 1) { throw "PostInstallUpgrade.ps1 has $($Definitions.Count) functions named $Function, not one" }
. ([scriptblock]::Create($Definitions[0].Extent.Text))

# Where the script calls the function, and the conditions around each call.
$Calls = @($Ast.FindAll({ param($Node) $Node -is [System.Management.Automation.Language.CommandAst] -and $Node.GetCommandName() -eq $Function }, $true))
$Conditions = foreach ($Call in $Calls) {
    for ($Parent = $Call.Parent; $null -ne $Parent; $Parent = $Parent.Parent) {
        if ($Parent -is [System.Management.Automation.Language.IfStatementAst]) { $Parent.Clauses[0].Item1.Extent.Text }
    }
}

function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object") }
function Get-Resource { param($Name) $global:S.resources.$Name }
function Clear-Pending { $global:Pending = $null }
function Get-PnPFolder {
    param($Url, $Includes, $ErrorAction)
    Clear-Pending
    [pscustomobject]@{ Files = @($global:S.pages | ForEach-Object { [pscustomobject]@{ Name = $_ } }) }
}
function Get-PnPNavigationNode {
    param($Location, $ErrorAction)
    Clear-Pending
    if ($global:S.navigationFails) { throw 'The request was throttled' }
    $global:Asked.Add("$Location")
    $global:Nodes
}
function Invoke-PnPQuery {
    foreach ($Node in @($global:Pending)) {
        if ($null -ne $Node) { $global:Stored[$Node.Index] = [ordered]@{ title = $Node.Title; url = $Node.Url } }
    }
    $global:Pending = $null
}

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $global:Messages = [System.Collections.Generic.List[string]]::new()
    $global:Asked = [System.Collections.Generic.List[string]]::new()
    $global:Pending = $null
    $global:Stored = @($Scenario.nodes | ForEach-Object { [ordered]@{ title = $_.title; url = $_.url } })
    $Index = 0
    $global:Nodes = @($Scenario.nodes | ForEach-Object {
            $Node = [pscustomobject]@{ Index = $Index++; Title = $_.title; Url = $_.url }
            $Node | Add-Member -MemberType ScriptMethod -Name Update -Value { $global:Pending = $this } -PassThru
        })
    $Failure = ''
    try { $Output = & $Function } catch { $Failure = "$_" }
    [ordered]@{
        name     = $Scenario.name
        failure  = $Failure
        output   = @($Output | ForEach-Object { "$_" })
        asked    = @($global:Asked)
        stored   = @($global:Stored)
        pending  = $null -ne $global:Pending
        messages = @($global:Messages)
    }
}
ConvertTo-Json -InputObject ([ordered]@{ calls = $Calls.Count; conditions = @($Conditions); results = @($Results) }) -Depth 6 -Compress | Set-Content -Path $Result -Encoding utf8
`

/** Whether pwsh can be started here. */
function hasPwsh() {
    const probe = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.Major'], {
        encoding: 'utf8'
    })
    return !probe.error && probe.status === 0
}

const skip = hasPwsh() ? false : 'pwsh is not installed here: the step of PostInstallUpgrade.ps1 is not run'

/** What pwsh found and ran; empty where pwsh is missing. */
const outcome = skip ? { results: [] } : runScenarios()
const runs = new Map(outcome.results.map((result) => [result.name, result]))

/** Runs the scenarios in one pwsh process and reads what it wrote. A failed run fails every test. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-post-install-upgrade-'))
    const files = { runner: path.join(dir, 'runner.ps1'), scenarios: path.join(dir, 'scenarios.json'), result: path.join(dir, 'result.json') }
    fs.writeFileSync(files.runner, RUNNER)
    fs.writeFileSync(files.scenarios, JSON.stringify(SCENARIOS))
    try {
        const run = spawnSync(
            'pwsh',
            ['-NoProfile', '-NonInteractive', '-File', files.runner, '-Script', SCRIPT, '-Function', FUNCTION, '-Scenarios', files.scenarios, '-Result', files.result],
            { encoding: 'utf8' }
        )
        if (run.status !== 0) {
            throw new Error(`pwsh exited ${run.status}: ${run.stderr || run.stdout}`)
        }
        return JSON.parse(fs.readFileSync(files.result, 'utf8'))
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

/** One scenario's run, which must have ended without an error and with nothing left unsent. */
function runOf(name) {
    const run = runs.get(name)
    assert.ok(run, `pwsh gave no result for "${name}"`)
    assert.equal(run.failure, '', `the step threw in "${name}"`)
    assert.deepEqual(run.output, [], `the step wrote to the pipeline in "${name}"`)
    assert.equal(run.pending, false, `a change was never sent to SharePoint in "${name}"`)
    return run
}

/** The scenario's menu as it was given, for a run that must leave it alone. */
const untouched = (name) => SCENARIOS.find((scenario) => scenario.name === name).nodes

test('the benefit overview has another page and title today than before 1.14.0, in Norwegian', () => {
    assert.notEqual(NEW_PAGE, 'Gevinstoversikt.aspx')
    assert.notEqual(NEW_TITLE, OLD.title)
})

test('the step runs on every upgrade, whatever version the hub had', { skip }, () => {
    assert.equal(outcome.calls, 1)
    // A hub already on 1.14 or 1.15 has the old menu item too: no version test around the call.
    assert.deepEqual(outcome.conditions, [])
})

test("an upgraded hub's menu item gets today's title and points at today's page", { skip }, () => {
    const run = runOf('upgraded hub')
    assert.deepEqual(run.asked, ['TopNavigationBar'])
    assert.deepEqual(run.stored, [OVERVIEW, NEW])
    assert.deepEqual(run.messages, [`[SUCCESS] Menu item [${OLD.title}] is now [${NEW_TITLE}] and points at [${NEW_PAGE}]`])
})

test('the address keeps its form: only the page name changes', { skip }, () => {
    assert.deepEqual(runOf('absolute address').stored, [{ title: NEW_TITLE, url: `https://contoso.sharepoint.com${NEW.url}` }])
})

test('the next upgrade finds nothing to change and says nothing', { skip }, () => {
    const run = runOf('the next upgrade')
    assert.deepEqual(run.stored, [OVERVIEW, NEW])
    assert.deepEqual(run.messages, [])
})

test('a menu item the organization gave its own title or address is left alone', { skip }, () => {
    for (const name of ['own title', 'own address']) {
        const run = runOf(name)
        assert.deepEqual(run.stored, untouched(name))
        assert.deepEqual(run.messages, [])
    }
})

test('the menu item is left, with a warning, while the hub lacks the new page', { skip }, () => {
    const run = runOf('new page missing')
    assert.deepEqual(run.stored, [OLD])
    assert.equal(run.messages.length, 1)
    assert.match(run.messages[0], /^\[WARNING\] .*\[Gevinstoversikt\.aspx\].* is not on the hub/)
})

test('a menu that has an item for the new page keeps the old item too: no second link to one page', { skip }, () => {
    const run = runOf('menu has the new page')
    assert.deepEqual(run.stored, [OLD, NEW])
    assert.deepEqual(run.messages, [`[INFO] The menu has an item for [${NEW_PAGE}] already - the item [${OLD.title}] is left as it is`])
})

test('an English hub, which never had the old page, is left alone', { skip }, () => {
    const run = runOf('english hub')
    assert.deepEqual(run.stored, untouched('english hub'))
    assert.deepEqual(run.messages, [])
})

test('a menu that cannot be read is a warning, and the upgrade goes on', { skip }, () => {
    const run = runOf('menu not read')
    assert.deepEqual(run.stored, [OLD])
    assert.deepEqual(run.messages, [`[WARNING] Failed to point the menu item [${OLD.title}] at [${NEW_PAGE}]: The request was throttled`])
})
