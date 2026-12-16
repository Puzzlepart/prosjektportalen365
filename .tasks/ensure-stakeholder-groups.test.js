/**
 * Tests for Install/Scripts/UpgradeAllSitesToLatest/EnsureStakeholderGroupsTaxField.ps1, the step
 * that gives a project site's stakeholder list the term field `GtStakeholderGroups` and copies the
 * values of the two Choice fields it replaces: which sites it runs on, whatever version the hub
 * has, that it copies each value once, and what it does when SharePoint refuses a part of it. pwsh
 * dot-sources the step inside a function, as `UpgradeAllSitesToLatest.ps1` does for each site, over
 * stand-ins for the PnP cmdlets and `Get-Resource`, with `Find-SiteList` as `SharedFunctions.ps1`
 * has it; each stand-in that would change the site writes its call down. Run with
 * `npm run test:tasks`; skipped with a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const SCRIPTS = path.join(__dirname, '..', 'Install', 'Scripts')
const STEP = path.join(SCRIPTS, 'UpgradeAllSitesToLatest', 'EnsureStakeholderGroupsTaxField.ps1')
const SHARED = path.join(SCRIPTS, 'SharedFunctions.ps1')

/** The terms of «Interessentgrupper» in the term store: «Referansegruppe» is not among them. */
const TERMS = {
    Styringsgruppe: '00000007-0000-0000-0000-000000000001',
    Prosjektgruppe: '00000007-0000-0000-0000-000000000002'
}

/** The stakeholders of a site from before 1.14.0, by what each tells about the copying. */
const ITEMS = [
    { id: 1, old: 'Styringsgruppe' },
    { id: 2, old: 'Prosjektgruppe', oldBA: 'Referansegruppe' },
    { id: 3, old: 'Styringsgruppe', new: ['Prosjektgruppe'] },
    { id: 4 },
    { id: 5, oldBA: 'Referansegruppe' }
]

const VIEWS = [
    { title: 'Alle elementer', fields: ['Title', 'GtStakeholderGroup', 'GtStakeholderContext'] },
    { title: 'Uten gruppe', fields: ['Title', 'GtStakeholderContext'] }
]

const VISIBLE = { GtStakeholderGroup: { hidden: false }, GtBAStakeholderGroup: { hidden: false } }
const HIDDEN = { GtStakeholderGroup: { hidden: true }, GtBAStakeholderGroup: { hidden: true } }

const SCENARIOS = [
    { name: 'no stakeholder list', previousVersion: '1.13.0', list: false },
    // The site was made with 1.14.0 or later: the field came with the template, the Choice fields never did.
    { name: 'new site', previousVersion: '1.13.0', list: true, listFields: { GtStakeholderGroups: {} }, items: [{ id: 1, new: ['Styringsgruppe'] }] },
    // The step has run. Item 1 has been emptied by a user since; its old value is still in the hidden field.
    { name: 'migrated site', previousVersion: '1.13.0', list: true, listFields: { GtStakeholderGroups: {}, ...HIDDEN }, items: ITEMS, views: VIEWS },
    // The hub took 1.14.0 without the script: on the next upgrade its previous version is 1.14.0 or later.
    { name: 'site never upgraded, hub on 1.15.0', previousVersion: '1.15.0', list: true, listFields: VISIBLE, items: ITEMS, views: VIEWS },
    { name: 'site never upgraded, hub from 1.13.0', previousVersion: '1.13.0', siteField: true, list: true, listFields: VISIBLE, items: ITEMS, views: VIEWS },
    // A run that stopped after the field was added, or a new run of the setup wizard on an old site.
    { name: 'half-way', previousVersion: '1.15.0', siteField: true, list: true, listFields: { GtStakeholderGroups: {}, ...VISIBLE }, items: ITEMS, views: VIEWS },
    { name: 'half-way, one field hidden', previousVersion: '1.15.0', siteField: true, list: true, listFields: { GtStakeholderGroups: {}, GtStakeholderGroup: { hidden: true }, GtBAStakeholderGroup: { hidden: false } }, items: ITEMS, views: VIEWS },
    // SharePoint refuses the write of item 2, as for an item that fails the list's validation.
    { name: 'an item fails', previousVersion: '1.15.0', list: true, listFields: VISIBLE, items: ITEMS, views: VIEWS, failItems: [2] },
    { name: 'the views cannot be read', previousVersion: '1.15.0', list: true, listFields: VISIBLE, items: ITEMS, views: VIEWS, viewsFail: true },
    // A site from early 2022: the list's Choice field has CanToggleHidden="FALSE".
    { name: 'a field cannot be hidden', previousVersion: '1.15.0', list: true, listFields: VISIBLE, items: ITEMS, views: VIEWS, cannotHide: ['GtStakeholderGroup'] },
    {
        name: 'a field cannot be hidden, the next run',
        previousVersion: '1.15.0',
        siteField: true,
        list: true,
        listFields: { GtStakeholderGroups: {}, GtStakeholderGroup: { hidden: false }, GtBAStakeholderGroup: { hidden: true } },
        items: [{ id: 1, old: 'Styringsgruppe', new: ['Styringsgruppe'] }, { id: 4 }],
        views: [{ title: 'Alle elementer', fields: ['Title', 'GtStakeholderGroups', 'GtStakeholderContext'] }],
        cannotHide: ['GtStakeholderGroup']
    },
    // Throttling or no access: the lists cannot be read, which is not the same as a site without the list.
    { name: 'the lists cannot be read', previousVersion: '1.15.0', list: true, listFields: VISIBLE, items: ITEMS, views: VIEWS, listsFail: true }
].map((scenario) => ({ terms: TERMS, ...scenario }))

/**
 * Runs the step once per scenario over the stand-ins, and writes what each run called and said as
 * JSON. The state is global: `$script:` in a stand-in called from the step would be the step's own
 * scope. A stand-in takes -ErrorAction as a parameter of its own, as a function that is no cmdlet
 * has no common parameters.
 */
const RUNNER = String.raw`
param([string]$Step, [string]$Shared, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'

# Find-SiteList as the scripts have it, without the rest of SharedFunctions.ps1.
$SharedAst = [System.Management.Automation.Language.Parser]::ParseFile($Shared, [ref]$null, [ref]$null)
$FindSiteList = $SharedAst.Find({ param($Node) $Node -is [System.Management.Automation.Language.FunctionDefinitionAst] -and $Node.Name -eq 'Find-SiteList' }, $true)
if ($null -eq $FindSiteList) { throw "Find-SiteList is not in $Shared" }
. ([scriptblock]::Create($FindSiteList.Extent.Text))

$FieldId = 'ba8e9bcd-d8af-41e2-a24c-d279e07f1b56'
$Resources = @{
    Lists_Stakeholders_Title                   = 'Interessentregister'
    ContentTypes_Stakeholder_Name              = 'Interessent'
    SiteFields_GtStakeholderGroups_DisplayName = 'Interessentgrupper'
    SiteFields_Project_Group                   = 'Kolonner for Prosjektportalen (Prosjekt)'
}

function Add-Call([string]$Call) { $global:Calls.Add($Call) }
function Get-FieldName($Identity) { if ("$Identity" -eq $FieldId) { 'GtStakeholderGroups' } else { "$Identity" } }

function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object".Trim()) }
function Get-Resource { param($Name) $Resources[$Name] }
function Get-PnPList {
    param($ErrorAction)
    if ($global:S.listsFail) { throw 'The request was throttled' }
    [pscustomobject]@{ Title = 'Prosjektegenskaper'; RootFolder = [pscustomobject]@{ ServerRelativeUrl = '/sites/prosjekt/Lists/Properties' } }
    if ($global:S.list) {
        [pscustomobject]@{ Title = 'Interessentregister'; RootFolder = [pscustomobject]@{ ServerRelativeUrl = '/sites/prosjekt/Lists/Interessentregister' } }
    }
}
function Get-PnPField {
    param($List, $Identity, $ErrorAction)
    if (-not $List) {
        if ($global:S.siteField) { return [pscustomobject]@{ InternalName = 'GtStakeholderGroups' } }
        return
    }
    $Name = Get-FieldName $Identity
    if ($global:ListFields.ContainsKey($Name)) { [pscustomobject]@{ InternalName = $Name; Hidden = [bool]$global:ListFields[$Name] } }
}
function Add-PnPTaxonomyField { param($DisplayName, $InternalName, $Group, $TermSetPath, [switch]$MultiValue, $Id) Add-Call "Add-PnPTaxonomyField $InternalName ($DisplayName) $TermSetPath" }
function Add-PnPField { param($List, $Field, $ErrorAction) $global:ListFields[$Field] = $false; Add-Call "Add-PnPField $List $Field" }
function Get-PnPContentType { param($List, $Identity, $ErrorAction) [pscustomobject]@{ Name = $Identity } }
function Add-PnPFieldToContentType { param($Field, $ContentType, $ErrorAction) Add-Call "Add-PnPFieldToContentType $ContentType $Field" }
function Get-PnPListItem {
    param($List, $PageSize)
    @($global:S.items | ForEach-Object {
            @{ Id = $_.id; GtStakeholderGroup = $_.old; GtBAStakeholderGroup = $_.oldBA; GtStakeholderGroups = @($_.new | Where-Object { $_ }) }
        })
}
function Get-PnPTerm {
    param($TermSet, $TermGroup, $Identity, $ErrorAction)
    $Term = $global:S.terms.PSObject.Properties[$Identity]
    if ($null -ne $Term) { [pscustomobject]@{ Id = [guid]$Term.Value } }
}
function New-PnPTerm {
    param($TermSet, $TermGroup, $Name, $ErrorAction)
    Add-Call "New-PnPTerm $TermGroup|$TermSet $Name"
    $Id = [guid]::NewGuid()
    $global:NewTerms["$Id"] = $Name
    [pscustomobject]@{ Id = $Id }
}
function Set-PnPListItem {
    param($List, $Identity, $Values, $UpdateType, $ErrorAction)
    if ($global:S.failItems -contains $Identity) { throw 'The item could not be saved' }
    $Labels = @($Values['GtStakeholderGroups'] | ForEach-Object {
            $TermId = $_
            $Known = $global:S.terms.PSObject.Properties | Where-Object { $_.Value -eq $TermId }
            if ($Known) { $Known.Name } else { $global:NewTerms[$TermId] }
        })
    Add-Call "Set-PnPListItem $Identity = $($Labels -join ', ') ($UpdateType)"
}
function Set-PnPField {
    param($List, $Identity, $Values)
    if ($global:S.cannotHide -contains "$Identity") { throw 'Kan ikke endre Hidden-attributtet for dette feltet' }
    $global:ListFields["$Identity"] = [bool]$Values.Hidden
    Add-Call "Set-PnPField $Identity Hidden=$($Values.Hidden)"
}
function Get-PnPView {
    param($List, $ErrorAction)
    if ($global:S.viewsFail) { throw 'The views could not be read' }
    @($global:S.views | ForEach-Object { [pscustomobject]@{ Id = $_.title; Title = $_.title; ViewFields = @($_.fields) } })
}
function Set-PnPView { param($List, $Identity, $Fields) Add-Call "Set-PnPView $Identity = $($Fields -join ', ')" }

# As UpgradeSite in UpgradeAllSitesToLatest.ps1 runs a step: dot-sourced, in a function's scope.
function Invoke-Step { . $Step }

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $global:Calls = [System.Collections.Generic.List[string]]::new()
    $global:Messages = [System.Collections.Generic.List[string]]::new()
    $global:NewTerms = @{}
    $global:ListFields = @{}
    if ($Scenario.listFields) {
        foreach ($Field in $Scenario.listFields.PSObject.Properties) { $global:ListFields[$Field.Name] = [bool]$Field.Value.hidden }
    }
    [version]$global:__PreviousVersion = $Scenario.previousVersion
    $Failure = ''
    try { $Output = Invoke-Step } catch { $Failure = "$_" }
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

const skip = hasPwsh() ? false : 'pwsh is not installed here: EnsureStakeholderGroupsTaxField.ps1 is not run'

/** Every scenario's run, by name; empty where pwsh is missing. */
const runs = skip ? new Map() : runScenarios()

/** Runs the scenarios in one pwsh process and reads what it wrote. A failed run fails every test. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-stakeholder-groups-'))
    const files = { runner: path.join(dir, 'runner.ps1'), scenarios: path.join(dir, 'scenarios.json'), result: path.join(dir, 'result.json') }
    fs.writeFileSync(files.runner, RUNNER)
    fs.writeFileSync(files.scenarios, JSON.stringify(SCENARIOS))
    try {
        const run = spawnSync(
            'pwsh',
            ['-NoProfile', '-NonInteractive', '-File', files.runner, '-Step', STEP, '-Shared', SHARED, '-Scenarios', files.scenarios, '-Result', files.result],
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
    return failedRunOf(name, '')
}

/** One scenario's run, which must have ended with this error ('' for none). */
function failedRunOf(name, failure) {
    const run = runs.get(name)
    assert.ok(run, `pwsh gave no result for "${name}"`)
    assert.equal(run.failure, failure, `how the step ended in "${name}"`)
    assert.deepEqual(run.output, [], `the step wrote to the pipeline in "${name}"`)
    return run
}

/** The field added to the site, to the list and to its content type. */
const FIELD_ADDED = [
    'Add-PnPTaxonomyField GtStakeholderGroups (Interessentgrupper) Prosjektportalen|Interessentgrupper',
    'Add-PnPField Interessentregister GtStakeholderGroups',
    'Add-PnPFieldToContentType Interessent GtStakeholderGroups'
]

/**
 * The values copied. Item 3 has a value in the new field and keeps it, item 4 has none to copy,
 * and «Referansegruppe» is made as a term once, for items 2 and 5.
 */
const ITEMS_COPIED = [
    'Set-PnPListItem 1 = Styringsgruppe (SystemUpdate)',
    'New-PnPTerm Prosjektportalen|Interessentgrupper Referansegruppe',
    'Set-PnPListItem 2 = Prosjektgruppe, Referansegruppe (SystemUpdate)',
    'Set-PnPListItem 5 = Referansegruppe (SystemUpdate)'
]

const VIEW_CHANGED = 'Set-PnPView Alle elementer = Title, GtStakeholderGroups, GtStakeholderContext'

/**
 * The whole migration: the values copied, the view that showed a Choice field changed, and the
 * Choice fields hidden last, as the hiding is what marks the list as migrated.
 */
const VALUES_COPIED = [...ITEMS_COPIED, VIEW_CHANGED, 'Set-PnPField GtStakeholderGroup Hidden=True', 'Set-PnPField GtBAStakeholderGroup Hidden=True']

test('a site without the stakeholder list is left alone', { skip }, () => {
    const run = runOf('no stakeholder list')
    assert.deepEqual(run.calls, [])
    assert.deepEqual(run.messages, [])
})

test('a site made with the field is left alone', { skip }, () => {
    const run = runOf('new site')
    assert.deepEqual(run.calls, [])
    assert.deepEqual(run.messages, ['The site already has the GtStakeholderGroups field'])
})

test('a migrated site is left alone: no old value is copied back into an item emptied since', { skip }, () => {
    const run = runOf('migrated site')
    assert.deepEqual(run.calls, [])
    assert.deepEqual(run.messages, ['The site already has the GtStakeholderGroups field'])
})

test("a site that lacks the field gets it when the hub's previous version is 1.14.0 or later", { skip }, () => {
    // The step was skipped for good here until 1.16.0: the version said the hub had 1.14.0, not that
    // the sites had been upgraded.
    assert.deepEqual(runOf('site never upgraded, hub on 1.15.0').calls, [...FIELD_ADDED, ...VALUES_COPIED])
})

test('a site that lacks the field gets it on the upgrade from before 1.14.0, as before', { skip }, () => {
    // The site column is there already: it is added to the list only.
    assert.deepEqual(runOf('site never upgraded, hub from 1.13.0').calls, [...FIELD_ADDED.slice(1), ...VALUES_COPIED])
})

test('a list with the field and a Choice field still visible is half-way, and is completed', { skip }, () => {
    const run = runOf('half-way')
    assert.deepEqual(run.calls, VALUES_COPIED)
    assert.ok(
        run.messages.some((message) => message.includes('a legacy field is still visible (GtStakeholderGroup, GtBAStakeholderGroup)')),
        run.messages.join('\n')
    )
    // One visible Choice field is enough, and a hidden one is not hidden again.
    assert.deepEqual(
        runOf('half-way, one field hidden').calls,
        VALUES_COPIED.filter((call) => call !== 'Set-PnPField GtStakeholderGroup Hidden=True')
    )
})

test('an item that cannot be saved fails the step, after the other items are copied and before anything is hidden', { skip }, () => {
    // Hidden, the list would count as migrated, and the value not copied would be out of sight for good.
    const run = failedRunOf('an item fails', "1 item(s) in 'Interessentregister' could not be migrated: the legacy fields are left visible")
    assert.deepEqual(run.calls, [...FIELD_ADDED, ...ITEMS_COPIED.filter((call) => !call.startsWith('Set-PnPListItem 2 '))])
    assert.ok(run.messages.includes('[WARN] Could not migrate item 2: The item could not be saved'), run.messages.join('\n'))
})

test('views that cannot be read fail the step before anything is hidden, so the next run takes the list up again', { skip }, () => {
    const run = failedRunOf('the views cannot be read', 'The views could not be read')
    assert.deepEqual(run.calls, [...FIELD_ADDED, ...ITEMS_COPIED])
})

test('a field SharePoint will not hide is a warning: the values are copied, the view changed and the other field hidden', { skip }, () => {
    const warning = "[WARN] Could not hide field 'GtStakeholderGroup': Kan ikke endre Hidden-attributtet for dette feltet"
    const run = runOf('a field cannot be hidden')
    assert.deepEqual(run.calls, [...FIELD_ADDED, ...ITEMS_COPIED, VIEW_CHANGED, 'Set-PnPField GtBAStakeholderGroup Hidden=True'])
    assert.ok(run.messages.includes(warning), run.messages.join('\n'))
    // The field is still visible, so the list counts as half-way on every later run: it is gone
    // through again, finds nothing to copy or change, and warns again.
    const next = runOf('a field cannot be hidden, the next run')
    assert.deepEqual(next.calls, [])
    assert.ok(next.messages.includes(warning), next.messages.join('\n'))
})

test('lists that cannot be read fail the step, where a site without the list is left alone', { skip }, () => {
    const run = failedRunOf('the lists cannot be read', 'The request was throttled')
    assert.deepEqual(run.calls, [])
})
