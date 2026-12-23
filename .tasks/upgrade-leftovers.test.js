/**
 * Tests for two steps of Install/Scripts/PostInstallUpgrade.ps1 that clear up what earlier upgrades
 * left behind: `Remove-PortfolioInsightsPage`, which removes the page and the menu item that went out
 * in 1.13.0, and `Update-BenefitContentColumnTitle`, which gives five project content columns the
 * benefit terms of 1.14.0. PostInstallUpgrade.ps1 runs as it is loaded, so pwsh takes the functions
 * out of the script's syntax tree and runs them over stand-ins for the PnP cmdlets, with the texts of
 * the release's resources. Run with `npm run test:tasks`; skipped with a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const ROOT = path.join(__dirname, '..')
const SCRIPT = path.join(ROOT, 'Install', 'Scripts', 'PostInstallUpgrade.ps1')
const PAGE_STEP = 'Remove-PortfolioInsightsPage'
const TITLE_STEP = 'Update-BenefitContentColumnTitle'

/** Every text of a language's resource file. */
function resources(language) {
    const resx = fs.readFileSync(path.join(ROOT, 'Templates', 'Portfolio', `Resources.${language}.resx`), 'utf8')
    return Object.fromEntries([...resx.matchAll(/<data name="([^"]+)"[^>]*>\s*<value>([^<]*)<\/value>/g)].map((match) => [match[1], match[2]]))
}

const NO = resources('no-NB')
const EN = resources('en-US')

const SITE = '/sites/pp'
/** The web part's id in the main and the test channel, and another web part of today's. */
const INSIGHTS = '875ca87a-e331-4ffb-bc69-0272fdf80e41'
const INSIGHTS_TEST = 'fb8e6170-c2bf-4026-9953-dc1b72701946'
const PROJECT_LIST = '54fbeb7d-e463-4dcc-8873-50a3ab2f0f68'

const PAGE = 'Porteføljeinnsikt.aspx'
const PAGE_EN = 'PortfolioInsights.aspx'
const OVERVIEW = { id: 1, title: 'Porteføljeoversikt', url: `${SITE}/SitePages/Porteføljeoversikt.aspx` }
const item = (page, changes = {}) => ({ id: 2, title: 'Porteføljeinnsikt', url: `${SITE}/SitePages/${page}`, ...changes })

/** A hub with the pages given and today's overview: `pages` maps a page to its web parts' ids. */
const hub = (pages, nodes, changes = {}) => ({ step: PAGE_STEP, pages: { 'Home.aspx': [PROJECT_LIST], ...pages }, nodes: [OVERVIEW, ...nodes], ...changes })

/** The five columns as a Norwegian hub from before 1.14.0 has them. */
const OLD_COLUMNS = [
    { id: 28, name: 'GtPrereqProfitAchievement', title: 'Forutsetninger for gevinstoppnåelse' },
    { id: 70, name: 'GtIdeaPossibleGains', title: 'Mulige gevinster' },
    { id: 79, name: 'GtIdeaExpectedGain', title: 'Forventede gevinster' },
    { id: 89, name: 'GtIdeaEconomicNumber', title: 'Økonomisk gevinst (tall)' },
    { id: 92, name: 'GtIdeaQualityNumber', title: 'Kvalitativ gevinst (tall)' }
]
const columns = (rows, changes = {}) => ({ step: TITLE_STEP, columns: rows, ...changes })

const SCENARIOS = [
    { name: 'norwegian hub', ...hub({ [PAGE]: [INSIGHTS] }, [item(PAGE)]) },
    { name: 'encoded address', ...hub({ [PAGE]: [INSIGHTS] }, [item(PAGE, { url: `https://contoso.sharepoint.com${SITE}/SitePages/${encodeURIComponent(PAGE)}` })]) },
    { name: 'english hub', ...hub({ [PAGE_EN]: [INSIGHTS] }, [item(PAGE_EN, { title: 'Portfolio Insights' })], { resources: EN }) },
    { name: 'test channel', ...hub({ [PAGE]: [INSIGHTS_TEST] }, [item(PAGE)]) },
    { name: 'page with other content', ...hub({ [PAGE]: [INSIGHTS, PROJECT_LIST] }, [item(PAGE)]) },
    { name: 'page with a text', ...hub({ [PAGE]: [INSIGHTS, null] }, [item(PAGE)]) },
    { name: 'empty page', ...hub({ [PAGE]: [] }, [item(PAGE)]) },
    { name: 'page gone, menu item left', ...hub({}, [item(PAGE)]) },
    { name: 'nothing left', ...hub({}, []) },
    { name: 'own page with a like name', ...hub({ 'Min Porteføljeinnsikt.aspx': [INSIGHTS] }, [item('Min Porteføljeinnsikt.aspx')]) },
    { name: 'page not removed', ...hub({ [PAGE]: [INSIGHTS] }, [item(PAGE)], { fails: 'Remove-PnPPage' }) },
    { name: 'old titles', ...columns(OLD_COLUMNS) },
    { name: 'old english titles', ...columns([{ id: 70, name: 'GtIdeaPossibleGains', title: 'Possible gains' }, { id: 79, name: 'GtIdeaExpectedGain', title: 'Expected gains' }], { resources: EN }) },
    { name: 'own titles', ...columns([{ ...OLD_COLUMNS[0], title: 'Forutsetninger for gevinst hos oss' }, { ...OLD_COLUMNS[1], title: 'mulige gevinster' }]) },
    { name: 'own column with an old title', ...columns([{ id: 101, name: 'GtOwnColumn', title: 'Mulige gevinster' }, { id: 102, title: 'Forventede gevinster' }]) },
    { name: 'columns not read', ...columns(OLD_COLUMNS, { fails: 'Get-PnPListItem' }) }
].map((scenario) => ({ resources: NO, pages: {}, nodes: [], columns: [], ...scenario }))

/** One hub per scenario in global variables, and each step run twice, as two upgrades would. */
const RUNNER = String.raw`
param([string]$Script, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'
$Ast = [System.Management.Automation.Language.Parser]::ParseFile($Script, [ref]$null, [ref]$null)
$Conditions = [ordered]@{}
foreach ($Name in '${PAGE_STEP}', '${TITLE_STEP}') {
    $Found = @($Ast.FindAll({ param($Node) $Node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $Node.Name -eq $Name }, $true))
    if ($Found.Count -ne 1) { throw "PostInstallUpgrade.ps1 has $($Found.Count) functions named $Name, not one" }
    . ([scriptblock]::Create($Found[0].Extent.Text))
    # Where the script calls the function, and the conditions around the call.
    $Calls = @($Ast.FindAll({ param($Node) $Node -is [System.Management.Automation.Language.CommandAst] -and $Node.GetCommandName() -eq $Name }, $true))
    if ($Calls.Count -ne 1) { throw "PostInstallUpgrade.ps1 calls $Name $($Calls.Count) times, not once" }
    $Conditions[$Name] = @(for ($Parent = $Calls[0].Parent; $null -ne $Parent; $Parent = $Parent.Parent) {
            if ($Parent -is [System.Management.Automation.Language.IfStatementAst]) { $Parent.Clauses[0].Item1.Extent.Text }
        })
}

function Assert-Works([string]$Cmdlet) { if ($global:S.fails -eq $Cmdlet) { throw 'The request was throttled' } }
function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object") }
function Get-Resource {
    param($Name)
    if ($null -eq $global:S.resources.$Name) { throw "Resource '$Name' not found." }
    $global:S.resources.$Name
}
function Get-PnPFolder {
    param($Url, $Includes, $ErrorAction)
    [pscustomobject]@{ Files = @($global:Pages.Keys | ForEach-Object { [pscustomobject]@{ Name = $_ } }) }
}
function Get-PnPPageComponent {
    param($Page, $ErrorAction)
    # A text on the page has no web part id
    foreach ($Id in $global:Pages[$Page]) { [pscustomobject]@{ WebPartId = $Id } }
}
function Remove-PnPPage {
    param($Identity, [switch]$Recycle, [switch]$Force, $ErrorAction)
    Assert-Works 'Remove-PnPPage'
    if (-not $Recycle) { throw "The page $Identity would be deleted for good" }
    $global:Pages.Remove($Identity)
}
function Get-PnPNavigationNode { param($Location, $ErrorAction) $global:Nodes.ToArray() }
function Remove-PnPNavigationNode {
    param($Identity, [switch]$Force, $ErrorAction)
    $global:Nodes.RemoveAll([Predicate[object]] { param($Node) $Node.Id -eq $Identity }) | Out-Null
}
function Get-PnPListItem {
    param($List, $ErrorAction)
    Assert-Works 'Get-PnPListItem'
    if ($List -ne $global:S.resources.Lists_ProjectContentColumns_Title) { throw "The step reads the list $List" }
    $global:Rows
}
function Set-PnPListItem {
    param($List, $Identity, $Values, $UpdateType, $ErrorAction)
    if ($UpdateType -ne 'SystemUpdate') { throw 'The row would get a new version' }
    ($global:Rows | Where-Object { $_.Id -eq $Identity })['Title'] = $Values['Title']
    $global:Changes++
}

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $global:Changes = 0
    $global:Pages = [ordered]@{}
    foreach ($Page in $Scenario.pages.PSObject.Properties) { $global:Pages[$Page.Name] = @($Page.Value) }
    $global:Nodes = [System.Collections.Generic.List[object]]::new()
    foreach ($Node in $Scenario.nodes) { $global:Nodes.Add([pscustomobject]@{ Id = $Node.id; Title = $Node.title; Url = $Node.url }) }
    $global:Rows = @($Scenario.columns | ForEach-Object { @{ Id = $_.id; Title = $_.title; GtInternalName = $_.name } })
    $Failure = ''
    $Upgrades = foreach ($Upgrade in 1, 2) {
        $global:Messages = [System.Collections.Generic.List[string]]::new()
        $Output = @()
        try { $Output = @(& $Scenario.step) } catch { $Failure = "$_" }
        [ordered]@{
            output   = @($Output | ForEach-Object { "$_" })
            messages = @($global:Messages)
            pages    = @($global:Pages.Keys)
            nodes    = @($global:Nodes | ForEach-Object { $_.Title })
            titles   = @($global:Rows | ForEach-Object { $_['Title'] })
            changes  = $global:Changes
        }
    }
    [ordered]@{ name = $Scenario.name; failure = $Failure; upgrades = @($Upgrades) }
}
ConvertTo-Json -InputObject ([ordered]@{ conditions = $Conditions; results = @($Results) }) -Depth 6 -Compress | Set-Content -Path $Result -Encoding utf8
`

/** Whether pwsh can be started here. */
function hasPwsh() {
    const probe = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', '$PSVersionTable.PSVersion.Major'], { encoding: 'utf8' })
    return !probe.error && probe.status === 0
}

const skip = hasPwsh() ? false : 'pwsh is not installed here: the steps of PostInstallUpgrade.ps1 are not run'
const outcome = skip ? { results: [] } : runScenarios()
const runs = new Map(outcome.results.map((result) => [result.name, result]))

/** Runs the scenarios in one pwsh process and reads what it wrote. A failed run fails every test. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-upgrade-leftovers-'))
    const [runner, scenarios, result] = ['runner.ps1', 'scenarios.json', 'result.json'].map((name) => path.join(dir, name))
    fs.writeFileSync(runner, RUNNER)
    fs.writeFileSync(scenarios, JSON.stringify(SCENARIOS))
    try {
        const run = spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-File', runner, '-Script', SCRIPT, '-Scenarios', scenarios, '-Result', result], {
            encoding: 'utf8'
        })
        if (run.status !== 0) {
            throw new Error(`pwsh exited ${run.status}: ${run.stderr || run.stdout}`)
        }
        return JSON.parse(fs.readFileSync(result, 'utf8').replace(/^\uFEFF/, ''))
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

/** What a scenario's first upgrade left; the second must leave the same and change nothing more. */
function runOf(name) {
    const run = runs.get(name)
    assert.ok(run, `pwsh gave no result for "${name}"`)
    assert.equal(run.failure, '', `the step threw in "${name}"`)
    const [first, second] = run.upgrades
    assert.deepEqual([first.output, second.output], [[], []], `the step wrote to the pipeline in "${name}"`)
    for (const key of ['pages', 'nodes', 'titles', 'changes']) {
        assert.deepEqual(second[key], first[key], `the next upgrade changed the ${key} in "${name}"`)
    }
    return { ...first, warnings: first.messages.filter((message) => message.startsWith('[WARNING]')), next: second.messages }
}

test('both steps run on every upgrade, whatever version the hub had', { skip }, () => {
    // Hubs on 1.13, 1.14 and 1.15 have the leftovers too: no version test around the calls.
    assert.deepEqual(outcome.conditions, { [PAGE_STEP]: [], [TITLE_STEP]: [] })
})

for (const name of ['norwegian hub', 'encoded address', 'english hub', 'test channel']) {
    test(`${name}: the portfolio insights page is recycled and its menu item removed`, { skip }, () => {
        const run = runOf(name)
        assert.deepEqual(run.pages, ['Home.aspx'])
        assert.deepEqual(run.nodes, [OVERVIEW.title])
        assert.deepEqual(run.warnings, [])
        assert.deepEqual(run.next, [])
    })
}

for (const name of ['page with other content', 'page with a text', 'empty page']) {
    test(`${name}: the page and its menu item are left, with a warning`, { skip }, () => {
        const run = runOf(name)
        assert.deepEqual(run.pages, ['Home.aspx', PAGE])
        assert.deepEqual(run.nodes, [OVERVIEW.title, 'Porteføljeinnsikt'])
        assert.equal(run.warnings.length, 1)
    })
}

test('a menu item to a page that is gone already is removed', { skip }, () => {
    assert.deepEqual(runOf('page gone, menu item left').nodes, [OVERVIEW.title])
})

test('a hub without the page is not touched, and nothing is said', { skip }, () => {
    const run = runOf('nothing left')
    assert.deepEqual(run.nodes, [OVERVIEW.title])
    assert.deepEqual(run.messages, [])
})

test("an organization's own page with a like name is not touched", { skip }, () => {
    const run = runOf('own page with a like name')
    assert.deepEqual(run.pages, ['Home.aspx', 'Min Porteføljeinnsikt.aspx'])
    assert.equal(run.nodes.length, 2)
})

test('a page that cannot be removed keeps its menu item, and the upgrade goes on with a warning', { skip }, () => {
    const run = runOf('page not removed')
    assert.equal(run.nodes.length, 2)
    assert.match(run.warnings[0], /The request was throttled$/)
})

test("the five columns get today's titles, in Norwegian and English", { skip }, () => {
    const run = runOf('old titles')
    assert.deepEqual(run.titles, OLD_COLUMNS.map(({ name }) => NO[`SiteFields_${name}_DisplayName`]))
    assert.ok(run.titles.every((title) => !/gevinst/i.test(title)))
    assert.equal(run.changes, 5)
    assert.deepEqual(runOf('old english titles').titles, [EN.SiteFields_GtIdeaPossibleGains_DisplayName, EN.SiteFields_GtIdeaExpectedGain_DisplayName])
})

test("an organization's own title or column is not touched", { skip }, () => {
    assert.equal(runOf('own titles').changes, 0)
    assert.equal(runOf('own column with an old title').changes, 0)
})

test('columns that cannot be read stop nothing, with a warning', { skip }, () => {
    const run = runOf('columns not read')
    assert.equal(run.changes, 0)
    assert.match(run.warnings[0], /The request was throttled$/)
})

test('no project content column of the release has a title with the old benefit term', () => {
    const rows = fs.readFileSync(path.join(ROOT, 'Templates', 'Portfolio', 'Objects', 'Lists', 'Prosjektinnholdskolonner.xml'), 'utf8')
    const keys = [...rows.matchAll(/FieldName="Title">\{resource:([^}]+)\}/g)].map((match) => match[1])
    assert.ok(keys.length > 50)
    assert.deepEqual(keys.filter((key) => /gevinst/i.test(NO[key])), [])
})
