/**
 * Tests for Install/Scripts/CleanupProsjektportalenInstall.ps1, which deletes from a tenant: what
 * each mode deletes and, above all, what it leaves alone. pwsh runs the script itself over stand-ins
 * for the PnP cmdlets, `Read-Host` and `Start-Sleep`, against one made-up tenant, and each stand-in
 * that would change the tenant writes its call down. Nothing here signs in anywhere. Run with
 * `npm run test:tasks`; skipped with a notice where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('child_process')
const fs = require('fs')
const os = require('os')
const path = require('path')

const SCRIPT = path.join(__dirname, '..', 'Install', 'Scripts', 'CleanupProsjektportalenInstall.ps1')
const HUB = 'https://contoso.sharepoint.com/sites/pp'
const ADMIN = 'https://contoso-admin.sharepoint.com'
const NO_GUID = '00000000-0000-0000-0000-000000000000'

/**
 * The tenant every scenario starts from: the hub with two sites and a design of the customer's own
 * as its default, a site of another hub, and site designs, site scripts and apps that are
 * Prosjektportalen's beside some that only look like it.
 */
const TENANT = {
    language: 1044,
    hubSiteDesignId: '0000000d-0000-0000-0000-000000000004',
    pages: [],
    sites: [
        { url: HUB, title: 'Prosjektportalen', groupId: '00000001-0000-0000-0000-000000000000', hubSiteId: '000000aa-0000-0000-0000-000000000000', isHubSite: true },
        { url: 'https://contoso.sharepoint.com/sites/prosjekt-a', title: 'Prosjekt A', groupId: '00000002-0000-0000-0000-000000000000', hubSiteId: '000000aa-0000-0000-0000-000000000000' },
        { url: 'https://contoso.sharepoint.com/sites/program-b', title: 'Program B', groupId: '00000003-0000-0000-0000-000000000000', hubSiteId: '000000aa-0000-0000-0000-000000000000' },
        { url: 'https://contoso.sharepoint.com/sites/annen-hub', title: 'Område i en annen hub', groupId: '00000004-0000-0000-0000-000000000000', hubSiteId: '000000bb-0000-0000-0000-000000000000' }
    ],
    apps: [
        { title: 'Prosjektportalen 365 - Porteføljewebdeler', installed: true },
        { title: 'Prosjektportalen 365 - Prosjektwebdeler [test]' },
        { title: 'Kundens egen app', installed: true }
    ],
    siteDesigns: [
        { id: '0000000d-0000-0000-0000-000000000001', title: 'Prosjektområde', scripts: ['00000005-0000-0000-0000-000000000001', '00000005-0000-0000-0000-000000000002'] },
        { id: '0000000d-0000-0000-0000-000000000002', title: 'Project Site [test]', scripts: ['00000005-0000-0000-0000-000000000003'] },
        { id: '0000000d-0000-0000-0000-000000000003', title: 'Prosjektområde - test', scripts: [] },
        { id: '0000000d-0000-0000-0000-000000000004', title: 'Kundens prosjektdesign', scripts: ['00000005-0000-0000-0000-000000000004'] },
        { id: '0000000d-0000-0000-0000-000000000005', title: 'Prosjektområde HR', scripts: ['00000005-0000-0000-0000-000000000005'] }
    ],
    siteScripts: [
        { id: '00000005-0000-0000-0000-000000000001', title: 'Regionale innstillinger' },
        { id: '00000005-0000-0000-0000-000000000002', title: 'Setup extension' },
        { id: '00000005-0000-0000-0000-000000000003', title: 'Setup extension - test' },
        { id: '00000005-0000-0000-0000-000000000004', title: 'Kundens oppsett' },
        { id: '00000005-0000-0000-0000-000000000005', title: 'HR-oppsett' },
        { id: '00000005-0000-0000-0000-000000000006', title: 'Footer' },
        // «å» as «a» and a combining ring, as a title written on macOS can have it
        { id: '00000005-0000-0000-0000-000000000007', title: 'Innholdstype - Måleindikator' },
        { id: '00000005-0000-0000-0000-000000000008', title: 'Innholdstype - Risiko - test' },
        { id: '00000005-0000-0000-0000-000000000009', title: 'Footer for intranettet' }
    ]
}

/** The tenant with some of its values replaced. */
function tenant(changes = {}) {
    return { ...TENANT, ...changes }
}

/** The hub as a site at the tenant's root, where `Uri.AbsoluteUri` ends in a slash. */
const ROOT_HUB = 'https://contoso.sharepoint.com'
const ROOT_TENANT = tenant({ sites: [{ ...TENANT.sites[0], url: ROOT_HUB }, ...TENANT.sites.slice(1)] })

/** A hub installed with -SkipSiteCreation on a site that has no Microsoft 365 group. */
const GROUPLESS_TENANT = tenant({
    sites: [{ ...TENANT.sites[0], groupId: NO_GUID, template: 'SITEPAGEPUBLISHING#0' }, ...TENANT.sites.slice(1)]
})

const SCENARIOS = [
    { name: 'default', url: HUB, switches: ['Force'], tenant: TENANT },
    { name: 'default, English hub', url: HUB, switches: ['Force'], tenant: tenant({ language: 1033 }) },
    { name: 'default, another language', url: HUB, switches: ['Force'], tenant: tenant({ language: 1053 }) },
    { name: 'default, second run', url: HUB, switches: ['Force'], tenant: tenant({ pages: ['Forside'] }) },
    { name: 'default, answer n', url: HUB, switches: [], answer: 'n', tenant: TENANT },
    { name: 'default, answer y', url: `${HUB}/`, switches: [], answer: 'Y', tenant: TENANT },
    { name: 'default, no site at the URL', url: 'https://contoso.sharepoint.com/sites/finnes-ikke', switches: ['Force'], tenant: TENANT },
    { name: 'purge without full removal', url: HUB, switches: ['Force', 'PurgeDeletedSites'], tenant: TENANT },
    { name: 'full removal', url: HUB, switches: ['FullRemoval', 'Force'], tenant: TENANT },
    { name: 'full removal, answer y', url: HUB, switches: ['FullRemoval'], answer: 'y', tenant: TENANT },
    { name: 'full removal, answer the URL', url: HUB, switches: ['FullRemoval'], answer: ` ${HUB}/ `, tenant: TENANT },
    { name: 'full removal, root site, answer the URL', url: ROOT_HUB, switches: ['FullRemoval'], answer: `${ROOT_HUB}/`, tenant: ROOT_TENANT },
    { name: 'full removal, root site, answer another URL', url: ROOT_HUB, switches: ['FullRemoval'], answer: HUB, tenant: ROOT_TENANT },
    { name: 'full removal with purge', url: HUB, switches: ['FullRemoval', 'Force', 'PurgeDeletedSites'], tenant: tenant({ pollsBeforeSitesArrive: 3 }) },
    { name: 'full removal with purge, time out', url: HUB, switches: ['FullRemoval', 'Force', 'PurgeDeletedSites'], purgeTimeoutMinutes: 0, tenant: tenant({ pollsBeforeSitesArrive: 1000 }) },
    { name: 'full removal, hub without a group', url: HUB, switches: ['FullRemoval', 'Force'], tenant: GROUPLESS_TENANT },
    { name: 'full removal with purge, hub without a group', url: HUB, switches: ['FullRemoval', 'Force', 'PurgeDeletedSites'], tenant: GROUPLESS_TENANT }
]

/**
 * Runs the cleanup script once per scenario over the stand-ins, and writes what each run called,
 * said and exited with as JSON. A stand-in takes -ErrorAction as a parameter of its own, as a
 * function that is no cmdlet has no common parameters.
 */
const RUNNER = String.raw`
param([string]$Script, [string]$Scenarios, [string]$Result)
$ErrorActionPreference = 'Stop'

function Add-Call([string]$Call) { $global:Calls.Add($Call) }
function Get-Guid($Value) { if ($Value) { [guid]"$Value" } else { [guid]::Empty } }
function Get-TitleOf($Items, $Id) { ($Items | Where-Object { $_.id -eq "$Id" }).title }
function Get-SiteOfGroup($GroupId) { ($global:S.tenant.sites | Where-Object { $_.groupId -eq "$GroupId" }).url }
function ConvertTo-Site($Site) {
    [pscustomobject]@{
        Url = $Site.url; Title = $Site.title; IsHubSite = [bool]$Site.isHubSite
        GroupId = (Get-Guid $Site.groupId); HubSiteId = (Get-Guid $Site.hubSiteId)
    }
}

function Write-Host { param($Object, $ForegroundColor) $global:Messages.Add("$Object") }
function Read-Host { param($Prompt) $global:Messages.Add("? $Prompt"); return "$($global:S.answer)" }
function Start-Sleep { param($Seconds) }
function Connect-PnPOnline { param($Url, $ClientId) $global:Site = $Url; Add-Call "Connect-PnPOnline $Url" }

function Get-PnPTenantSite {
    param($Identity, $Template, $ErrorAction)
    if ($Identity) {
        return $global:S.tenant.sites | Where-Object { $_.url.TrimEnd('/') -eq "$Identity".TrimEnd('/') } | ForEach-Object { ConvertTo-Site $_ }
    }
    return @($global:S.tenant.sites | Where-Object { ($_.template ?? 'GROUP#0') -eq $Template } | ForEach-Object { ConvertTo-Site $_ })
}
function Get-PnPHubSite { param($Identity, $ErrorAction) [pscustomobject]@{ SiteDesignId = (Get-Guid $global:S.tenant.hubSiteDesignId) } }
function Set-PnPHubSite { param($Identity, $SiteDesignId, $ErrorAction) Add-Call "Set-PnPHubSite $Identity -SiteDesignId $SiteDesignId" }
function Unregister-PnPHubSite { param($Site, $ErrorAction) Add-Call "Unregister-PnPHubSite $Site" }
function Remove-PnPTenantSite { param($Url, [switch]$Force, [switch]$SkipRecycleBin) Add-Call "Remove-PnPTenantSite $Url$(if ($SkipRecycleBin) { ' -SkipRecycleBin' })" }
function Get-PnPTenantDeletedSite {
    param($Identity, $ErrorAction)
    $global:Polls++
    if ($global:Polls -le [int]$global:S.tenant.pollsBeforeSitesArrive) { throw "$Identity is not in the recycle bin" }
    [pscustomobject]@{ Url = $Identity }
}
function Remove-PnPTenantDeletedSite { param($Identity, [switch]$Force, $ErrorAction) Add-Call "Remove-PnPTenantDeletedSite $Identity" }

function Get-PnPMicrosoft365Group { param($Identity, $ErrorAction) if (Get-SiteOfGroup $Identity) { [pscustomobject]@{ Id = $Identity } } }
function Remove-PnPMicrosoft365Group { param($Identity) Add-Call "Remove-PnPMicrosoft365Group $(Get-SiteOfGroup $Identity)" }
function Remove-PnPDeletedMicrosoft365Group { param($Identity, $ErrorAction) Add-Call "Remove-PnPDeletedMicrosoft365Group $(Get-SiteOfGroup $Identity)" }

function Get-PnPApp {
    param($Scope)
    @($global:S.tenant.apps | ForEach-Object { [pscustomobject]@{ Id = $_.title; Title = $_.title; InstalledVersion = $(if ($_.installed) { '1.16.0.0' }) } })
}
function Uninstall-PnPApp { param($Identity, $Scope) Add-Call "Uninstall-PnPApp $Identity @ $global:Site" }
function Remove-PnPApp { param($Identity, $Scope) Add-Call "Remove-PnPApp $Identity" }

function Get-PnPWeb { param($Includes) [pscustomobject]@{ Language = [uint32]$global:S.tenant.language } }
function Get-PnPPage {
    param($Identity, $ErrorAction)
    if (@($global:S.tenant.pages) -notcontains $Identity) { throw "The page $Identity does not exist" }
    [pscustomobject]@{ Name = $Identity }
}
function Add-PnPPage { param($Name, $LayoutType) Add-Call "Add-PnPPage $Name @ $global:Site" }
function Add-PnPPageWebPart { param($Page, $DefaultWebPartType) Add-Call "Add-PnPPageWebPart $Page $DefaultWebPartType" }
function Set-PnPPage { param($Identity, $Title, [switch]$Publish) Add-Call "Set-PnPPage $Identity -Title $Title$(if ($Publish) { ' -Publish' })" }
function Set-PnPHomePage { param($RootFolderRelativeUrl) Add-Call "Set-PnPHomePage $RootFolderRelativeUrl @ $global:Site" }

function Remove-PnPTermGroup { param($Identity, [switch]$Force, $ErrorAction) Add-Call "Remove-PnPTermGroup $Identity" }
function Get-PnPSiteDesign { @($global:S.tenant.siteDesigns | ForEach-Object { [pscustomobject]@{ Id = [guid]$_.id; Title = $_.title } }) }
function Get-PnPSiteScript {
    param($SiteDesign, $ErrorAction)
    $Scripts = @($global:S.tenant.siteScripts)
    if ($SiteDesign) {
        $InDesign = @(($global:S.tenant.siteDesigns | Where-Object { $_.id -eq "$($SiteDesign.Id)" }).scripts)
        $Scripts = @($Scripts | Where-Object { $InDesign -contains $_.id })
    }
    @($Scripts | ForEach-Object { [pscustomobject]@{ Id = [guid]$_.id; Title = $_.title } })
}
function Remove-PnPSiteDesign { param($Identity, [switch]$Force) Add-Call "Remove-PnPSiteDesign $(Get-TitleOf $global:S.tenant.siteDesigns $Identity)" }
function Remove-PnPSiteScript { param($Identity, [switch]$Force) Add-Call "Remove-PnPSiteScript $(Get-TitleOf $global:S.tenant.siteScripts $Identity)" }
function Remove-PnPSearchConfiguration { param($Path, $Scope) Add-Call "Remove-PnPSearchConfiguration $Scope" }

$Results = foreach ($Scenario in @(Get-Content -Raw -Path $Scenarios | ConvertFrom-Json)) {
    $global:S = $Scenario
    $global:Calls = [System.Collections.Generic.List[string]]::new()
    $global:Messages = [System.Collections.Generic.List[string]]::new()
    $global:Site = ''
    $global:Polls = 0
    $Parameters = @{ Url = $Scenario.url }
    foreach ($Switch in @($Scenario.switches)) { $Parameters[$Switch] = $true }
    if ($null -ne $Scenario.purgeTimeoutMinutes) { $Parameters.PurgeTimeoutMinutes = [int]$Scenario.purgeTimeoutMinutes }
    $global:LASTEXITCODE = 0
    $Failure = ''
    try { $Output = & $Script @Parameters } catch { $Failure = "$_" }
    [ordered]@{
        name     = $Scenario.name
        exitCode = $global:LASTEXITCODE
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

const skip = hasPwsh() ? false : 'pwsh is not installed here: CleanupProsjektportalenInstall.ps1 is not run'

/** Every scenario's run, by name; empty where pwsh is missing. */
const runs = skip ? new Map() : runScenarios()

/** Runs the scenarios in one pwsh process and reads what it wrote. A failed run fails every test. */
function runScenarios() {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-cleanup-'))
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

/** The arguments of every call to one stand-in, in the order they were made. */
function callsTo(run, command) {
    return run.calls.filter((call) => call.startsWith(`${command} `)).map((call) => call.slice(command.length + 1))
}

/** The calls that delete or change a site, a group, the hub or the term store. */
const SITE_CHANGES = [
    'Remove-PnPMicrosoft365Group',
    'Remove-PnPDeletedMicrosoft365Group',
    'Remove-PnPTenantSite',
    'Remove-PnPTenantDeletedSite',
    'Unregister-PnPHubSite',
    'Remove-PnPTermGroup'
]

/** Asserts that a run did nothing at all: it never signed in. */
function assertNothingDone(run) {
    assert.deepEqual(run.calls, [])
}

const PROSJEKTPORTALEN_APPS = ['Prosjektportalen 365 - Porteføljewebdeler', 'Prosjektportalen 365 - Prosjektwebdeler [test]']
const PROSJEKTPORTALEN_DESIGNS = ['Prosjektområde', 'Project Site [test]', 'Prosjektområde - test', 'Kundens prosjektdesign']
const PROSJEKTPORTALEN_SCRIPTS = [
    'Regionale innstillinger',
    'Setup extension',
    'Setup extension - test',
    'Kundens oppsett',
    'Footer',
    'Innholdstype - Måleindikator',
    'Innholdstype - Risiko - test'
]

for (const name of ['default', 'full removal']) {
    test(`${name}: deletes Prosjektportalen's apps, site designs and site scripts, and no others`, { skip }, () => {
        const run = runOf(name)
        assert.deepEqual(callsTo(run, 'Remove-PnPApp'), PROSJEKTPORTALEN_APPS)
        // «Prosjektområde HR» only starts like a design of ours; the hub's default design is one.
        assert.deepEqual(callsTo(run, 'Remove-PnPSiteDesign'), PROSJEKTPORTALEN_DESIGNS)
        // «HR-oppsett» is in no design of ours, and «Footer for intranettet» only starts like a title.
        assert.deepEqual(callsTo(run, 'Remove-PnPSiteScript'), PROSJEKTPORTALEN_SCRIPTS)
        assert.deepEqual(callsTo(run, 'Remove-PnPSearchConfiguration'), ['Subscription'])
        const lastDesign = run.calls.findLastIndex((call) => call.startsWith('Remove-PnPSiteDesign'))
        const firstScript = run.calls.findIndex((call) => call.startsWith('Remove-PnPSiteScript'))
        assert.ok(lastDesign < firstScript, 'a site script was deleted while a site design could still use it')
    })
}

test('default: deletes no site, no group and no term group, and the hub stays a hub', { skip }, () => {
    const run = runOf('default')
    for (const command of SITE_CHANGES) {
        assert.deepEqual(callsTo(run, command), [], command)
    }
    assert.equal(run.exitCode, 0)
})

test('default: takes the default site design off the hub and uninstalls the apps there', { skip }, () => {
    const run = runOf('default')
    assert.deepEqual(callsTo(run, 'Set-PnPHubSite'), [`${HUB} -SiteDesignId ${NO_GUID}`])
    assert.deepEqual(callsTo(run, 'Uninstall-PnPApp'), [`Prosjektportalen 365 - Porteføljewebdeler @ ${HUB}`])
    const uninstalled = run.calls.findIndex((call) => call.startsWith('Uninstall-PnPApp'))
    const removed = run.calls.findIndex((call) => call.startsWith('Remove-PnPApp'))
    assert.ok(uninstalled < removed, 'the packages were deleted before the app was uninstalled from the hub')
})

test('default: gives the hub a front page with the Sites web part, as its home page', { skip }, () => {
    const run = runOf('default')
    assert.deepEqual(callsTo(run, 'Add-PnPPage'), [`Forside @ ${HUB}`])
    assert.deepEqual(callsTo(run, 'Add-PnPPageWebPart'), ['Forside Sites'])
    assert.deepEqual(callsTo(run, 'Set-PnPPage'), ['Forside -Title Forside -Publish'])
    assert.deepEqual(callsTo(run, 'Set-PnPHomePage'), [`SitePages/Forside.aspx @ ${HUB}`])
    // The tenant's apps, site designs and site scripts are deleted from the admin site again.
    assert.equal(run.calls.findLast((call) => call.startsWith('Connect-PnPOnline')), `Connect-PnPOnline ${ADMIN}`)
})

for (const name of ['default, English hub', 'default, another language']) {
    test(`${name}: the front page is «Frontpage», titled «Home»`, { skip }, () => {
        const run = runOf(name)
        assert.deepEqual(callsTo(run, 'Add-PnPPage'), [`Frontpage @ ${HUB}`])
        assert.deepEqual(callsTo(run, 'Set-PnPPage'), ['Frontpage -Title Home -Publish'])
        assert.deepEqual(callsTo(run, 'Set-PnPHomePage'), [`SitePages/Frontpage.aspx @ ${HUB}`])
    })
}

test('default, second run: keeps the front page of the first run as it is', { skip }, () => {
    const run = runOf('default, second run')
    assert.deepEqual(callsTo(run, 'Add-PnPPage'), [])
    assert.deepEqual(callsTo(run, 'Add-PnPPageWebPart'), [])
    assert.deepEqual(callsTo(run, 'Set-PnPPage'), [])
    assert.deepEqual(callsTo(run, 'Set-PnPHomePage'), [`SitePages/Forside.aspx @ ${HUB}`])
})

test('default: asks before it does anything, and does nothing on any answer but y', { skip }, () => {
    assertNothingDone(runOf('default, answer n'))
    const run = runOf('default, answer y')
    assert.deepEqual(callsTo(run, 'Remove-PnPApp'), PROSJEKTPORTALEN_APPS)
})

test('default: with no site at the URL it touches no site, and still cleans the tenant', { skip }, () => {
    const run = runOf('default, no site at the URL')
    for (const command of [...SITE_CHANGES, 'Set-PnPHubSite', 'Uninstall-PnPApp', 'Add-PnPPage', 'Set-PnPHomePage']) {
        assert.deepEqual(callsTo(run, command), [], command)
    }
    assert.deepEqual(callsTo(run, 'Remove-PnPApp'), PROSJEKTPORTALEN_APPS)
    // The hub's own default design is not known without the hub.
    assert.deepEqual(callsTo(run, 'Remove-PnPSiteDesign'), PROSJEKTPORTALEN_DESIGNS.slice(0, 3))
})

test('-PurgeDeletedSites without -FullRemoval is refused before anything is done', { skip }, () => {
    const run = runOf('purge without full removal')
    assertNothingDone(run)
    assert.equal(run.exitCode, 1)
    assert.ok(run.messages.some((message) => message.includes('-PurgeDeletedSites only applies with -FullRemoval')))
})

test("-FullRemoval: deletes the hub and the hub's sites with their groups, and the term group", { skip }, () => {
    const run = runOf('full removal')
    const deleted = ['https://contoso.sharepoint.com/sites/prosjekt-a', 'https://contoso.sharepoint.com/sites/program-b', HUB]
    // The site of another hub keeps its group.
    assert.deepEqual(callsTo(run, 'Remove-PnPMicrosoft365Group'), deleted)
    assert.deepEqual(callsTo(run, 'Remove-PnPDeletedMicrosoft365Group'), deleted)
    assert.deepEqual(callsTo(run, 'Unregister-PnPHubSite'), [HUB])
    assert.deepEqual(callsTo(run, 'Remove-PnPTermGroup'), ['Prosjektportalen'])
    // The hub is going: it gets no front page, and its design is deleted with the others.
    for (const command of ['Set-PnPHubSite', 'Uninstall-PnPApp', 'Add-PnPPage', 'Set-PnPHomePage', 'Remove-PnPTenantSite']) {
        assert.deepEqual(callsTo(run, command), [], command)
    }
    // Without -PurgeDeletedSites nothing is deleted from the recycle bin: the commands are shown.
    assert.deepEqual(callsTo(run, 'Remove-PnPTenantDeletedSite'), [])
    for (const url of deleted) {
        assert.ok(run.messages.some((message) => message.includes(`Remove-PnPTenantDeletedSite -Identity ${url} -Force`)), url)
    }
})

test('-FullRemoval: y is no answer; only the URL of the hub is', { skip }, () => {
    assertNothingDone(runOf('full removal, answer y'))
    const run = runOf('full removal, answer the URL')
    assert.deepEqual(callsTo(run, 'Unregister-PnPHubSite'), [HUB])
    assert.deepEqual(callsTo(run, 'Remove-PnPTermGroup'), ['Prosjektportalen'])
})

test("-FullRemoval: a hub at the tenant's root can be confirmed too, by its own URL only", { skip }, () => {
    const run = runOf('full removal, root site, answer the URL')
    assert.deepEqual(callsTo(run, 'Unregister-PnPHubSite'), [ROOT_HUB])
    assertNothingDone(runOf('full removal, root site, answer another URL'))
})

test('-PurgeDeletedSites: deletes the sites from the recycle bin once they are there', { skip }, () => {
    const run = runOf('full removal with purge')
    assert.deepEqual(callsTo(run, 'Remove-PnPTenantDeletedSite').sort(), [
        HUB,
        'https://contoso.sharepoint.com/sites/program-b',
        'https://contoso.sharepoint.com/sites/prosjekt-a'
    ])
    assert.ok(!run.messages.some((message) => message.includes('Remove-PnPTenantDeletedSite -Identity')))
})

test('-PurgeDeletedSites: shows the commands for the sites that had not arrived when the time was up', { skip }, () => {
    const run = runOf('full removal with purge, time out')
    assert.deepEqual(callsTo(run, 'Remove-PnPTenantDeletedSite'), [])
    assert.ok(run.messages.some((message) => message.includes(`Remove-PnPTenantDeletedSite -Identity ${HUB} -Force`)))
})

test('-FullRemoval: a hub without a Microsoft 365 group is deleted as a site', { skip }, () => {
    const run = runOf('full removal, hub without a group')
    assert.deepEqual(callsTo(run, 'Remove-PnPTenantSite'), [HUB])
    assert.deepEqual(callsTo(run, 'Remove-PnPMicrosoft365Group'), [
        'https://contoso.sharepoint.com/sites/prosjekt-a',
        'https://contoso.sharepoint.com/sites/program-b'
    ])
    assert.deepEqual(callsTo(runOf('full removal with purge, hub without a group'), 'Remove-PnPTenantSite'), [`${HUB} -SkipRecycleBin`])
})
