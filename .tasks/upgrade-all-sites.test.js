/**
 * Tests for Install/Scripts/UpgradeAllSitesToLatest.ps1, which runs every step in
 * `UpgradeAllSitesToLatest/` on each project site of a hub: which sites it leaves alone (locked, no
 * Prosjektportalen site, another hub), that a site or a step that fails does not stop the others,
 * what its summary and its exit code say afterwards, and whom it gives owner access. pwsh runs a
 * copy of the script in a folder of its own, with the real `SharedFunctions.ps1` under stand-ins for
 * the PnP cmdlets and for the sign-in, and with the steps each test gives it; a stand-in that would
 * reach or change a site writes its call down. Run with `npm run test:tasks`; skipped with a notice
 * where pwsh is missing.
 */
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { spawnSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const scripts = path.join(root, 'Install', 'Scripts')
const hasPwsh = spawnSync('pwsh', ['-NoProfile', '-Command', 'exit 0']).status === 0
const skip = hasPwsh ? false : 'pwsh is not installed'

const TENANT = 'https://tenant.sharepoint.com/sites'
const UNAUTHORIZED = 'Attempted to perform an unauthorized operation.'

function runPowerShell(command, env = {}) {
    return spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', command], {
        encoding: 'utf8',
        env: { ...process.env, ...env }
    })
}

/**
 * The real SharedFunctions.ps1 under stand-ins. A site is one of `$env:SITES`, by the name its URL
 * ends with; what it is asked to do wrong is a property of it. The state is global, as a stand-in
 * called from the script runs in the script's scope.
 */
const SHARED = String.raw`
. $env:REAL_SHARED
$global:Sites = @(Get-Content -Raw -Path $env:SITES | ConvertFrom-Json)
function Get-Site { $global:Sites | Where-Object { "$env:TENANT/$($_.name)" -eq $global:site } | Select-Object -First 1 }
function Add-Call([string]$Call) { Add-Content -Path $env:CALLS -Value $Call }

function Connect-SharePoint { param($Url, $ConnectionInfo) $global:site = $Url; Add-Call "Connect $Url" }
function Disconnect-PnPOnline {}
function Get-PPInstallationInfo { @{ Latest = [version]'1.16.0'; Previous = [version]'1.15.0'; Channel = 'test' } }
function Get-PnPWeb { @{ Language = 1044 } }
function Get-PnPContext { @{ Web = @{} } }
function Get-PnPProperty { @{ LoginName = 'admin@tenant' } }
function Read-Host { param($Prompt) Add-Call "Read-Host $Prompt"; 'y' }
function Get-PnPTenantSite {
    param($Identity, $Template)
    if ($Identity) { return [pscustomobject]@{ Url = $Identity; HubSiteId = 'hub' } }
    foreach ($Site in $global:Sites) {
        [pscustomobject]@{
            Url       = "$env:TENANT/$($Site.name)"
            HubSiteId = $(if ($Site.hub) { $Site.hub } else { 'hub' })
            LockState = $(if ($Site.lock) { $Site.lock } else { 'Unlock' })
        }
    }
}
function Set-PnPTenantSite {
    param($Url, $Owners, $ErrorAction)
    Add-Call "Set-PnPTenantSite $Url"
    if (($global:Sites | Where-Object { "$env:TENANT/$($_.name)" -eq $Url }).grantFails) { throw '${UNAUTHORIZED}' }
}
function Remove-PnPSiteCollectionAdmin {
    param($Owners, $ErrorAction)
    Add-Call "Remove-PnPSiteCollectionAdmin $global:site"
    if ((Get-Site).removeFails) { throw 'cleanup failed' }
}
function Get-PnPList {
    param($Identity, $ErrorAction)
    # By identity: the hub's installation log, after the run. Without: a site's lists, for Find-SiteList.
    if ($Identity) { return @{ Id = 1 } }
    $Site = Get-Site
    if ($Site.listsFail) { throw 'list query failed' }
    if (-not $Site.noList) { [pscustomobject]@{ Title = 'Prosjektegenskaper'; RootFolder = [pscustomobject]@{ ServerRelativeUrl = '/Lists/Properties' } } }
}
function Add-PnPListItem { Add-Call 'Add-PnPListItem installation log'; @{ Id = 1 } }
function Add-PnPListItemAttachment {}
`.replace('${UNAUTHORIZED}', UNAUTHORIZED)

const RESOURCES = String.raw`
function Initialize-Resources { param($LanguageCode) }
function Get-Resource { param($Name) if ($Name -eq 'Lists_ProjectProperties_Title') { 'Prosjektegenskaper' } else { 'Installasjonslogg' } }
`

/** A step that writes down the site it ran on, and throws on a site with `stepFails`. */
const STEP = String.raw`
if ((Get-Site).stepFails) { throw 'step failed' }
Add-Call "EnsureStep $global:site"
`

/**
 * Runs the script on a hub with these sites and steps.
 *
 * @param sites The group sites of the tenant, each `{ name }` with what it does wrong
 * @param options `args` for the script (`-CI` by default) and the `steps` by file name
 * @returns The exit code, what the script wrote and the calls the stand-ins wrote down
 */
function upgrade(sites, { args = '-CI', steps = { 'EnsureStep.ps1': STEP } } = {}) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-upgrade-sites-'))
    try {
        fs.copyFileSync(path.join(scripts, 'UpgradeAllSitesToLatest.ps1'), path.join(dir, 'UpgradeAllSitesToLatest.ps1'))
        fs.mkdirSync(path.join(dir, 'UpgradeAllSitesToLatest'))
        for (const [name, content] of Object.entries(steps)) {
            fs.writeFileSync(path.join(dir, 'UpgradeAllSitesToLatest', name), content)
        }
        fs.writeFileSync(path.join(dir, 'SharedFunctions.ps1'), SHARED)
        fs.writeFileSync(path.join(dir, 'Resources.ps1'), RESOURCES)
        fs.writeFileSync(path.join(dir, 'sites.json'), JSON.stringify(sites))
        fs.writeFileSync(path.join(dir, 'calls.txt'), '')
        // Get-Module answers that PnP.PowerShell is loaded, so the script installs nothing.
        const command = `
function Get-Module { param($Name) 'stand-in' }
& $env:RUNNER -Url '${TENANT}/hub' ${args}
`
        const run = runPowerShell(command, {
            REAL_SHARED: path.join(scripts, 'SharedFunctions.ps1'),
            RUNNER: path.join(dir, 'UpgradeAllSitesToLatest.ps1'),
            SITES: path.join(dir, 'sites.json'),
            CALLS: path.join(dir, 'calls.txt'),
            TENANT
        })
        const calls = fs.readFileSync(path.join(dir, 'calls.txt'), 'utf8').split(/\r?\n/).filter(Boolean)
        return { status: run.status, out: run.stdout, all: run.stderr + run.stdout, calls }
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
}

/** The calls that reached or changed this site. */
function callsOn(run, name) {
    return run.calls.filter((call) => call.endsWith(`/${name}`))
}

/** The lines of one list of the summary, by its heading. */
function listed(run, heading) {
    const lines = run.out.split(/\r?\n/)
    const start = lines.indexOf(heading)
    if (start === -1) return []
    const rest = lines.slice(start + 1)
    const end = rest.findIndex((line) => !line.startsWith('\t'))
    return rest.slice(0, end === -1 ? rest.length : end).map((line) => line.trim())
}

test('a run goes on past the sites that fail, and tells failed sites from skipped ones and from cleanup warnings', { skip }, () => {
    const run = upgrade([
        { name: 'good', removeFails: true },
        { name: 'missing', noList: true },
        { name: 'lookup-failure', listsFail: true },
        { name: 'step-failure', stepFails: true, removeFails: true },
        { name: 'later' },
        { name: 'locked', lock: 'NoAccess' }
    ])
    assert.equal(run.status, 1, run.all)
    assert.match(run.out, /Summary: 2 site\(s\) upgraded, 2 skipped, 2 failed\./)
    assert.deepEqual(listed(run, 'Skipped sites:'), [
        `${TENANT}/locked: LockState NoAccess`,
        `${TENANT}/missing: No Prosjektegenskaper list - not a Prosjektportalen site`
    ])
    // A list query that fails is a failure, not a site without the list.
    assert.deepEqual(listed(run, 'Failed sites:'), [
        `${TENANT}/lookup-failure: Upgrade failed: list query failed`,
        `${TENANT}/step-failure: Upgrade failed: 1 step(s) failed (EnsureStep: step failed)`
    ])
    assert.match(run.out, /Done processing https:\/\/tenant\.sharepoint\.com\/sites\/later/)
    assert.deepEqual(callsOn(run, 'later').slice(0, 3), [
        `Set-PnPTenantSite ${TENANT}/later`,
        `Connect ${TENANT}/later`,
        `EnsureStep ${TENANT}/later`
    ])
    // Owner access that could not be removed is a warning of its own, on upgraded and failed sites alike.
    assert.deepEqual(listed(run, 'Access cleanup warnings:'), [
        `${TENANT}/good: Failed to remove access: cleanup failed`,
        `${TENANT}/step-failure: Failed to remove access: cleanup failed`
    ])
    assert.match(run.out, /Upgrade of project sites is complete, but 2 site\(s\) failed/)
})

test('owner access that cannot be removed does not make an upgraded site a skipped or failed one', { skip }, () => {
    const run = upgrade([{ name: 'good', removeFails: true }])
    assert.equal(run.status, 0, run.all)
    assert.match(run.out, /Summary: 1 site\(s\) upgraded, 0 skipped, 0 failed\./)
    assert.deepEqual(listed(run, 'Access cleanup warnings:'), [`${TENANT}/good: Failed to remove access: cleanup failed`])
    assert.match(run.out, /Upgrade of all project sites is complete/)
})

test('locked sites are named once by lock state, left untouched, and do not fail the run', { skip }, () => {
    const run = upgrade([
        { name: 'archived', lock: 'ReadOnly' },
        { name: 'open' },
        { name: 'closed', lock: 'NoAccess' },
        { name: 'archived-too', lock: 'ReadOnly' },
        { name: 'frozen', lock: 'NoAdditions' },
        { name: 'elsewhere', hub: 'another hub' }
    ])
    assert.equal(run.status, 0, run.all)
    assert.match(
        run.out,
        /\[WARNING\] Skipping 1 site\(s\) due to LockState NoAccess, 1 site\(s\) due to LockState NoAdditions, 2 site\(s\) due to LockState ReadOnly\. These sites are left as they are/
    )
    assert.match(run.out, /Summary: 1 site\(s\) upgraded, 4 skipped, 0 failed\./)
    assert.deepEqual(listed(run, 'Skipped sites:'), [
        `${TENANT}/archived: LockState ReadOnly`,
        `${TENANT}/closed: LockState NoAccess`,
        `${TENANT}/archived-too: LockState ReadOnly`,
        `${TENANT}/frozen: LockState NoAdditions`
    ])
    // Not given an owner, not signed in to, no step run, nothing removed: the same for a site of another hub.
    for (const name of ['archived', 'closed', 'archived-too', 'frozen', 'elsewhere']) {
        assert.deepEqual(callsOn(run, name), [], name)
    }
    assert.deepEqual(callsOn(run, 'open'), [
        `Set-PnPTenantSite ${TENANT}/open`,
        `Connect ${TENANT}/open`,
        `EnsureStep ${TENANT}/open`,
        `Connect ${TENANT}/open`,
        `Remove-PnPSiteCollectionAdmin ${TENANT}/open`
    ])
    assert.match(run.out, /Upgrade of all project sites is complete/)
})

test('a site the owner access cannot be given to is not upgraded, has no access removed, and fails the run in CI', { skip }, () => {
    const run = upgrade([{ name: 'first' }, { name: 'denied', grantFails: true }, { name: 'last' }])
    assert.equal(run.status, 1, run.all)
    assert.match(run.out, new RegExp(`\\[WARNING\\] Failed to grant access to ${TENANT}/denied, leaving the site: ${UNAUTHORIZED}`))
    assert.deepEqual(callsOn(run, 'denied'), [`Set-PnPTenantSite ${TENANT}/denied`])
    assert.match(run.out, /Summary: 2 site\(s\) upgraded, 0 skipped, 1 failed\./)
    assert.deepEqual(listed(run, 'Failed sites:'), [`${TENANT}/denied: Failed to grant access: ${UNAUTHORIZED}`])
    assert.ok(run.calls.includes(`EnsureStep ${TENANT}/last`), run.calls.join('\n'))
})

test('a step that fails does not keep the other steps from the site', { skip }, () => {
    const run = upgrade([{ name: 'step-failure', stepFails: true }, { name: 'good' }], {
        steps: {
            // A step that has nothing to do returns, as most do on most sites: only that step ends.
            'EnsureFirst.ps1': String.raw`Add-Call "EnsureFirst $global:site"; return; Add-Call "after the return $global:site"`,
            'EnsureSecond.ps1': STEP,
            'EnsureThird.ps1': String.raw`Add-Call "EnsureThird $global:site"`,
            'EnsureZLast.ps1': String.raw`if ((Get-Site).stepFails) { throw 'the last step failed too' }`
        }
    })
    assert.equal(run.status, 1, run.all)
    assert.deepEqual(callsOn(run, 'step-failure').slice(1, 4), [
        `Connect ${TENANT}/step-failure`,
        `EnsureFirst ${TENANT}/step-failure`,
        `EnsureThird ${TENANT}/step-failure`
    ])
    assert.match(run.out, /\[ERROR\] EnsureSecond failed: step failed/)
    assert.deepEqual(listed(run, 'Failed sites:'), [
        `${TENANT}/step-failure: Upgrade failed: 2 step(s) failed (EnsureSecond: step failed; EnsureZLast: the last step failed too)`
    ])
    assert.doesNotMatch(run.out, /Done processing https:\/\/tenant\.sharepoint\.com\/sites\/step-failure/)
    assert.match(run.out, /Summary: 1 site\(s\) upgraded, 0 skipped, 1 failed\./)
})

test('signed in as an app with a certificate, no owner access is given or removed', { skip }, () => {
    const run = upgrade([{ name: 'good' }, { name: 'archived', lock: 'ReadOnly' }], {
        args: "-CI -Tenant 'tenant' -CertificateBase64Encoded 'certificate'"
    })
    assert.equal(run.status, 0, run.all)
    assert.deepEqual(callsOn(run, 'good'), [`Connect ${TENANT}/good`, `EnsureStep ${TENANT}/good`])
    assert.deepEqual(callsOn(run, 'archived'), [])
    assert.match(run.out, /Summary: 1 site\(s\) upgraded, 1 skipped, 0 failed\./)
})

test('run by a person, a failed site is listed but does not fail the script, and the run is written to the installation log', { skip }, () => {
    // Both questions (give and remove owner access) are answered y.
    const run = upgrade([{ name: 'good' }, { name: 'step-failure', stepFails: true }], { args: '' })
    assert.equal(run.status, 0, run.all)
    assert.equal(run.calls.filter((call) => call.startsWith('Read-Host ')).length, 2, run.calls.join('\n'))
    assert.match(run.out, /Summary: 1 site\(s\) upgraded, 0 skipped, 1 failed\./)
    assert.match(run.out, /Upgrade of project sites is complete, but 1 site\(s\) failed/)
    assert.ok(run.calls.includes('Add-PnPListItem installation log'), run.calls.join('\n'))
})

test('the steps throw when they could not do their work, so the site is reported as failed', { skip }, () => {
    const command = `
$ErrorActionPreference = 'Stop'
function Get-Resource { param($Name) $Name }
function Find-SiteList { @{ Title = 'stakeholders' } }
function Get-PnPField { $null }
function Get-PnPList { $null }
function Get-PnPContentType { $null }
function Add-PnPTaxonomyField { throw 'field creation failed' }
function Get-PnPListItem { throw 'properties read failed' }
function Get-PnPNavigationNode { throw 'navigation read failed' }
$global:__PreviousVersion = [version]'1.0'
$GevinstTilNytte = [switch]$true
foreach ($file in @('EnsureStakeholderGroupsTaxField.ps1', 'EnsureProgramProjectLogProductLookup.ps1', 'EnsureV6BenefitTerminology.ps1')) {
    try { . (Join-Path $env:STEPS $file); throw "Expected $file to fail" }
    catch {
        if ($_.Exception.Message -like 'Expected *') { throw }
        Write-Host "CAUGHT $file $($_.Exception.Message)"
    }
}
`
    const result = runPowerShell(command, { STEPS: path.join(scripts, 'UpgradeAllSitesToLatest') })
    assert.equal(result.status, 0, result.stderr + result.stdout)
    assert.match(result.stdout, /CAUGHT EnsureStakeholderGroupsTaxField\.ps1 field creation failed/)
    assert.match(result.stdout, /CAUGHT EnsureProgramProjectLogProductLookup\.ps1 properties read failed/)
    // The terminology step tries every rename before it fails, and says how many it could not make.
    assert.match(result.stdout, /Failed to retitle navigation nodes: navigation read failed/)
    assert.match(result.stdout, /CAUGHT EnsureV6BenefitTerminology\.ps1 1 rename\(s\) to the v6 benefit terminology failed/)
})
