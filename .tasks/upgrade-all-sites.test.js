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

function runPowerShell(command, env = {}) {
    return spawnSync('pwsh', ['-NoProfile', '-NonInteractive', '-Command', command], {
        encoding: 'utf8',
        env: { ...process.env, ...env }
    })
}

test('site outcomes distinguish lookup and step failures from skips and cleanup warnings', { skip }, () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pp365-upgrade-sites-'))
    try {
        fs.copyFileSync(path.join(scripts, 'UpgradeAllSitesToLatest.ps1'), path.join(dir, 'UpgradeAllSitesToLatest.ps1'))
        fs.mkdirSync(path.join(dir, 'UpgradeAllSitesToLatest'))
        fs.writeFileSync(path.join(dir, 'UpgradeAllSitesToLatest', 'step.ps1'), `
if ($global:site -like '*/step-failure') { throw 'step failed' }
`)
        fs.writeFileSync(path.join(dir, 'SharedFunctions.ps1'), `
. $env:REAL_SHARED
function Connect-SharePoint { param($Url, $ConnectionInfo) $global:site = $Url }
function Get-PPInstallationInfo { @{ Latest = [version]'1.15'; Previous = [version]'1.14'; Channel = 'test' } }
function Get-PnPWeb { @{ Language = 1044 } }
function Get-PnPContext { @{ Web = @{} } }
function Get-PnPProperty { @{ LoginName = 'user' } }
function Set-PnPTenantSite { param($Url, $Owners) }
function Remove-PnPSiteCollectionAdmin { param($Owners) if ($global:site -match '/(good|step-failure)$') { throw 'cleanup failed' } }
function Disconnect-PnPOnline {}
function Get-PnPTenantSite {
    param($Identity, $Template)
    if ($Identity) { return @{ Url = $Identity; HubSiteId = 'hub' } }
    $names = if ($env:CASE -eq 'cleanup') { @('good') } else { @('good', 'missing', 'lookup-failure', 'step-failure', 'later', 'locked') }
    foreach ($name in $names) {
        @{ Url = "https://tenant.sharepoint.com/sites/$name"; HubSiteId = 'hub'; LockState = $(if ($name -eq 'locked') { 'NoAccess' } else { 'Unlock' }) }
    }
}
function Get-PnPList {
    param($Identity)
    if ($Identity) { return @{ Id = 1 } }
    if ($global:site -like '*/lookup-failure') { throw 'list query failed' }
    if ($global:site -notlike '*/missing') { return @{ Title = 'Properties'; RootFolder = @{ ServerRelativeUrl = '/Lists/Properties' } } }
}
function Add-PnPListItem { @{ Id = 1 } }
function Add-PnPListItemAttachment {}
`)
        fs.writeFileSync(path.join(dir, 'Resources.ps1'), `
function Initialize-Resources { param($LanguageCode) }
function Get-Resource { param($Name) if ($Name -eq 'Lists_ProjectProperties_Title') { 'Properties' } else { 'Log' } }
`)
        const command = `
function Get-Module { param($Name) return 'mock' }
& $env:RUNNER -Url 'https://tenant.sharepoint.com/sites/hub' -CI
`
        const env = {
            REAL_SHARED: path.join(scripts, 'SharedFunctions.ps1'),
            RUNNER: path.join(dir, 'UpgradeAllSitesToLatest.ps1')
        }
        const failed = runPowerShell(command, { ...env, CASE: 'failures' })
        assert.equal(failed.status, 1, failed.stderr + failed.stdout)
        assert.match(failed.stdout, /Summary: 2 site\(s\) upgraded, 4 site\(s\) skipped \(2 because of errors\)/)
        assert.match(failed.stdout, /lookup-failure: Upgrade failed: list query failed/)
        assert.match(failed.stdout, /step-failure: Upgrade failed: step failed/)
        assert.match(failed.stdout, /Done processing https:\/\/tenant\.sharepoint\.com\/sites\/later/)
        assert.match(failed.stdout, /Access cleanup warnings:[\s\S]*good: Failed to remove access: cleanup failed[\s\S]*step-failure: Failed to remove access: cleanup failed/)
        const cleanup = runPowerShell(command, { ...env, CASE: 'cleanup' })
        assert.equal(cleanup.status, 0, cleanup.stderr + cleanup.stdout)
        assert.match(cleanup.stdout, /Summary: 1 site\(s\) upgraded, 0 site\(s\) skipped \(0 because of errors\)/)
        assert.match(cleanup.stdout, /Access cleanup warnings:[\s\S]*good: Failed to remove access/)
    } finally {
        fs.rmSync(dir, { recursive: true, force: true })
    }
})

test('upgrade steps propagate caught errors', { skip }, () => {
    const command = `
$ErrorActionPreference = 'Stop'
function Get-Resource { param($Name) $Name }
function Find-SiteList { @{ Title = 'stakeholders' } }
function Get-PnPField { $null }
function Get-PnPList { $null }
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
    assert.match(result.stdout, /CAUGHT EnsureV6BenefitTerminology\.ps1 navigation read failed/)
})

test('a failed stakeholder migration stops before hiding legacy fields', { skip }, () => {
    const command = `
$ErrorActionPreference = 'Stop'
$global:__PreviousVersion = [version]'1.0'
function Get-Resource { param($Name) $Name }
function Find-SiteList { @{ Title = 'stakeholders' } }
function Get-PnPField {
    param($List, $Identity)
    if ($Identity -in @('ba8e9bcd-d8af-41e2-a24c-d279e07f1b56', 'GtStakeholderGroup')) { @{ Hidden = $false } }
}
function Get-PnPListItem { @{ Id = 1; GtStakeholderGroup = 'group' } }
function Get-PnPTerm { @{ Id = [guid]'00000000-0000-0000-0000-000000000001' } }
function Set-PnPListItem { throw 'item write failed' }
function Set-PnPField { Write-Host 'HIDDEN' }
try { . $env:STEP; throw 'Expected migration to fail' }
catch { Write-Host "CAUGHT $($_.Exception.Message)" }
`
    const result = runPowerShell(command, { STEP: path.join(scripts, 'UpgradeAllSitesToLatest', 'EnsureStakeholderGroupsTaxField.ps1') })
    assert.equal(result.status, 0, result.stderr + result.stdout)
    assert.match(result.stdout, /CAUGHT item write failed/)
    assert.doesNotMatch(result.stdout, /HIDDEN/)
})
