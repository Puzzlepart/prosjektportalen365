Param(
    [Parameter(Mandatory = $true)]
    [string]$Url,
    [Parameter(Mandatory = $false, HelpMessage = "Used by Continuous Integration")]
    [switch]$CI,
    [Parameter(Mandatory = $false, HelpMessage = "Client ID of the Entra Id application used for interactive logins. Defaults to the multi-tenant Prosjektportalen app")]
    [string]$ClientId = "da6c31a6-b557-4ac3-9994-7315da06ea3a",
    [Parameter(Mandatory = $false, HelpMessage = "Tenant in case of certificate based authentication")]
    [string]$Tenant,
    [Parameter(Mandatory = $false, HelpMessage = "Base64 encoded certificate")]
    [string]$CertificateBase64Encoded,
    [Parameter(Mandatory = $false, HelpMessage = "Do you want to handle PnP libraries and PnP PowerShell without using bundled files?")]
    [switch]$SkipLoadingBundle,
    [Parameter(Mandatory = $false, HelpMessage = "Language")]
    [ValidateSet('Norwegian', 'English')]
    [string]$Language = "Norwegian",
    [Parameter(Mandatory = $false, HelpMessage = "Oppdater visningsnavn fra gevinst- til nytteterminologi (Prosjektveiviseren v6) på prosjektområdene. Kun visningsnavn og navigasjonstitler endres — interne feltnavn, URL-er og listedata røres aldri. Uten denne bryteren beholder prosjektområdene dagens terminologi.")]
    [switch]$GevinstTilNytte
)

$ErrorActionPreference = "Stop"

. $PSScriptRoot\SharedFunctions.ps1
. $PSScriptRoot\Resources.ps1


if ($CI.IsPresent -and $null -eq (Get-Module -Name PnP.PowerShell)) {
    Write-Host "[Running in CI mode. Installing module PnP.PowerShell.]" -ForegroundColor Yellow
    Install-ModuleWithRetry -Name PnP.PowerShell
}
else {
    if (-not $SkipLoadingBundle.IsPresent) {
        $PnPVersion = LoadBundle
        Write-Host "Loaded module PnP.PowerShell v$($PnPVersion) from bundle"
    }
    else {
        if ($null -eq (Get-Command Connect-PnPOnline -ErrorAction SilentlyContinue)) {
            Write-Host "[ERROR] PnP.PowerShell is not loaded. Please install the module or use the bundled version." -ForegroundColor Red
            exit 0
        }
        else {
            Write-Host "Loaded module PnP.PowerShell v$((Get-Command Connect-PnPOnline).Version) from your environment"
        }     
    }
}

$ConnectionInfo = [PSCustomObject]@{
    ClientId                 = $ClientId
    CI                       = $CI.IsPresent
    Tenant                   = $Tenant
    CertificateBase64Encoded = $CertificateBase64Encoded
}

$CI_MODE = $CI.IsPresent

[version]$global:__InstalledVersion = $null
[version]$global:__PreviousVersion = $null
$global:__UpgradeFailed = $false
$global:__PnPConnection = $null
$global:__CurrentChannelConfig = $null
$InstallStartTime = (Get-Date -Format o)

$ScriptDir = (Split-Path -Path $MyInvocation.MyCommand.Definition -Parent)

## Checks if file .current-channel-config.json exists and loads it if it does
if (Test-Path -Path "$ScriptDir/../.current-channel-config.json") {
    $global:__CurrentChannelConfig = Get-Content -Path "$ScriptDir/../.current-channel-config.json" -Raw -ErrorAction SilentlyContinue | ConvertFrom-Json
    Write-Host "Loaded channel config from file .current-channel-config.json, will use channel $($global:__CurrentChannelConfig.name) when upgrading all sites to latest" -ForegroundColor Yellow
}
else {
    Write-Host "No .current-channel-config.json in the package: upgrading all sites with the main channel's ids" -ForegroundColor Yellow
}

# Nettsteder som hoppes over, med URL og årsak. IsError skiller en feil (tilgang eller
# oppgradering feilet) fra et bevisst hopp (låst nettsted, ikke et Prosjektportalen-område):
# bare feil skal gi feilet kjøring i CI.
$global:__SkippedSites = [System.Collections.Generic.List[object]]::new()
$CleanupWarnings = [System.Collections.Generic.List[object]]::new()

function SkipSite($Url, $Reason, [bool]$IsError = $false) {
    $global:__SkippedSites.Add([PSCustomObject]@{ Url = $Url; Reason = $Reason; IsError = $IsError })
}

function UpgradeSite($Url) {
    Connect-SharePoint -Url $Url -ConnectionInfo $ConnectionInfo
    # The setup wizard creates the list with the localized title (Prosjektegenskaper, en-US ProjectProperties), and its URL follows that title, so neither is the same in both languages
    $ProjectPropertiesListTitle = Get-Resource -Name "Lists_ProjectProperties_Title"
    $ProjectPropertiesList = Find-SiteList -Identity $ProjectPropertiesListTitle
    if ($null -eq $ProjectPropertiesList) {
        Write-Host "`t`tNo $ProjectPropertiesListTitle list found - this site is not a qualified Prosjektportalen site. Skipping upgrade of site $Url" -ForegroundColor Yellow
        SkipSite -Url $Url -Reason "No $ProjectPropertiesListTitle list - not a Prosjektportalen site"
        return
    }
    Get-ChildItem $ScriptDir/UpgradeAllSitesToLatest -Filter *.ps1 | ForEach-Object {
        . $_.FullName
    }
}

Write-Host "This script will update all existing sites belonging to the PP installation $Url."
Write-Host "This requires you to have the SharePoint administrator role"

# Set-PnPTraceLog -Off
$LogFilePath = "$PSScriptRoot/UpgradeSites_Log-$((Get-Date).ToString('yyyy-MM-dd-HH-mm')).txt"
Start-Transcript -Path $LogFilePath

try {
    Connect-SharePoint -Url $Url -ConnectionInfo $ConnectionInfo
    
    $Web = Get-PnPWeb -Includes Language
    $SiteLCID = $Web.Language

    $LanguageCode = switch ($SiteLCID) {
        1044 { 'no-NB' }  # Norwegian (Bokmål)
        1033 { 'en-US' }  # English (US)
        default { 
            Write-Host "[WARNING] Unsupported site language LCID: $SiteLCID. Defaulting to Norwegian." -ForegroundColor Yellow
            'no-NB' 
        }
    }

    Write-Host "Detected site language: $LanguageCode (LCID: $SiteLCID)"
    Initialize-Resources -LanguageCode $LanguageCode

    $VersionInfo = Get-PPInstallationInfo
    $global:__InstalledVersion = $VersionInfo.Latest
    $global:__PreviousVersion = $VersionInfo.Previous
    $global:__InstalledChannel = $VersionInfo.Channel

    # With one installation in the log, Get-PPInstallationInfo gives 0.0.0 as the previous version,
    # which is lower than every step's target, so every step ran, the old ones with their Norwegian
    # list and page names on English installations too. One installation means the sites were
    # created by the version installed, so there is nothing to catch up on.
    $UnknownPrevious = $null -eq $global:__PreviousVersion -or $global:__PreviousVersion -eq [version]"0.0.0"
    if ($UnknownPrevious -and $null -ne $global:__InstalledVersion) {
        Write-Host "Only one installation in the log: the sites were created by version $global:__InstalledVersion, so no upgrade step runs." -ForegroundColor Yellow
        $global:__PreviousVersion = $global:__InstalledVersion
    }

    Write-Host "Getting ready to upgrade feature discrepancy between version $global:__PreviousVersion and $global:__InstalledVersion"

    if ($global:__InstalledVersion -eq $global:__PreviousVersion) {
        Write-Host "The newest installed version is the same as the previous. The script might have some issues upgrading projects." -ForegroundColor Yellow
    }

    [System.Uri]$Uri = $Url
    $AdminSiteUrl = (@($Uri.Scheme, "://", $Uri.Authority) -join "").Replace(".sharepoint.com", "-admin.sharepoint.com")

    Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
    $UserName = ""
    $CurrentUser = Get-PnPProperty -Property CurrentUser -ClientObject (Get-PnPContext).Web -ErrorAction SilentlyContinue
    if ($null -ne $CurrentUser -and $CurrentUser.LoginName) {
        Write-Host "Installing with user [$($CurrentUser.LoginName)]"
        $UserName = $CurrentUser.LoginName
    }
    else {
        Write-Host "Failed to get current user. Assuming installation is done with an app or a service principal without e-mail." -ForegroundColor Yellow
    }

    Write-Host "Retrieving all sites of the Project Portal hub..."
    $ProjectsHub = Get-PnPTenantSite -Identity $Url
    $SitesInHub = @(Get-PnPTenantSite -Template "GROUP#0" | Where-Object { $_.HubSiteId -eq $ProjectsHub.HubSiteId -and $_.Url -ne $ProjectsHub.Url })

    # Et låst nettsted (ReadOnly, NoAccess eller NoAdditions, typisk arkiverte prosjekter) kan ikke
    # endres: Set-PnPTenantSite -Owners svarer «Attempted to perform an unauthorized operation», og
    # oppgraderingsstegene ville feilet på samme måte. Slike nettsteder hoppes over og ligger som de
    # er; de låses ikke opp og kobles ikke fra huben.
    $LockedSites = @($SitesInHub | Where-Object { -not [string]::IsNullOrEmpty($_.LockState) -and $_.LockState -ne "Unlock" })
    $ProjectsInHub = @($SitesInHub | Where-Object { [string]::IsNullOrEmpty($_.LockState) -or $_.LockState -eq "Unlock" } | ForEach-Object { $_.Url })

    Write-Host "The following sites were found to be part of the Project Portal hub:"
    $ProjectsInHub | ForEach-Object { Write-Host "`t$_" }
    if ($LockedSites.Count -gt 0) {
        # Én linje per låsetilstand her; hvert område står med URL i oppsummeringen til slutt
        $LockedSummary = ($LockedSites | Group-Object -Property LockState | ForEach-Object { "$($_.Count) site(s) due to LockState $($_.Name)" }) -join ", "
        Write-Host "[WARNING] Skipping $LockedSummary. These sites are left as they are and are listed in the summary at the end." -ForegroundColor Yellow
        $LockedSites | ForEach-Object { SkipSite -Url $_.Url -Reason "LockState $($_.LockState)" }
    }

    # Signed in as an app with a certificate (as CI is), the app reaches every site through its
    # application permissions, and SharePoint refuses to make it a site owner ("Kan ikke fullføre
    # handlingen"), which stopped the run at the first site. Only a signed-in user is given, and
    # afterwards relieved of, owner access.
    $AppOnly = -not [string]::IsNullOrEmpty($CertificateBase64Encoded)
    if ($AppOnly) {
        Write-Host "Signed in as an app with a certificate: it reaches every site already, so no owner access is granted or removed."
    }

    if (-not $CI_MODE -and -not $AppOnly) {
        Write-Host "We can grant $UserName admin access to existing projects. This will ensure that all project will be upgraded. If you select no, the script will only upgrade the sites you are already an owner of."
        do {
            $GrantAccessConfirm = Read-Host "Do you want to grant $UserName access to all sites in the hub (listed above)? (y/n)"
        } 
        while ("y", "n" -notcontains $GrantAccessConfirm)
    }

    # Hvert nettsted behandles for seg: feiler ett, logges det og hoppes over, og kjøringen går
    # videre til neste. Før stoppet hele kjøringen ved første feil, med de øvrige nettstedene uoppgradert.
    if (-not $AppOnly -and ($GrantAccessConfirm -eq "y" -or $CI_MODE)) {
        $ProgressCount = 0
        foreach ($SiteUrl in $ProjectsInHub) {
            [Int16]$PercentComplete = (++$ProgressCount) * 100 / $ProjectsInHub.Count
            Write-Progress -Activity "Granting access to all sites in the hub" -Status "$PercentComplete% Complete" -PercentComplete $PercentComplete -CurrentOperation "Processing site $SiteUrl"

            try {
                Write-Host "`tGranting access to $SiteUrl"
                Set-PnPTenantSite -Url $SiteUrl -Owners $UserName -ErrorAction Stop
            }
            catch {
                Write-Host "[WARNING] Failed to grant access to $SiteUrl, skipping the site: $($_.Exception.Message)" -ForegroundColor Yellow
                SkipSite -Url $SiteUrl -Reason "Failed to grant access: $($_.Exception.Message)" -IsError $true
            }
        }
    }

    # Nettsteder som allerede er hoppet over (låst, eller tilgang feilet) forsøkes ikke oppgradert.
    $SitesToUpgrade = @($ProjectsInHub | Where-Object { $global:__SkippedSites.Url -notcontains $_ })
    $UpgradedCount = 0

    Write-Host "Upgrading existing sites from version $global:__PreviousVersion to $global:__InstalledVersion..."
    $ProgressCount = 0
    foreach ($SiteUrl in $SitesToUpgrade) {
        [Int16]$PercentComplete = (++$ProgressCount) * 100 / $SitesToUpgrade.Count
        Write-Progress -Activity "Upgrading all sites in hub" -Status "$PercentComplete% Complete" -PercentComplete $PercentComplete -CurrentOperation "Processing site $SiteUrl"

        Write-Host "`tProcessing site $SiteUrl"
        try {
            UpgradeSite -Url $SiteUrl
            # UpgradeSite fører selv opp et område uten Prosjektegenskaper-liste som hoppet over
            if ($global:__SkippedSites.Url -notcontains $SiteUrl) {
                $UpgradedCount++
                Write-Host "`t`tDone processing $SiteUrl" -ForegroundColor Green
            }
        }
        catch {
            Write-Host "[ERROR] Failed to upgrade $SiteUrl, skipping the site and continuing with the next: $($_.Exception.Message)" -ForegroundColor Red
            SkipSite -Url $SiteUrl -Reason "Upgrade failed: $($_.Exception.Message)" -IsError $true
        }
    }

    if (-not $CI_MODE -and -not $AppOnly) {
        Write-Host "We can remove $UserName's admin access from existing projects."
        do {
            $RemoveAccessConfirm = Read-Host "Do you want to remove $UserName's admin access from all sites in the hub? (y/n)"
        } 
        while ("y", "n" -notcontains $RemoveAccessConfirm)
    }

    if (-not $AppOnly -and ($RemoveAccessConfirm -eq "y" -or $CI_MODE)) {
        # Et nettsted der tilgangen ikke kunne gis, har ingen tilgang å fjerne
        $GrantFailedUrls = @($global:__SkippedSites | Where-Object { $_.Reason -like "Failed to grant access*" } | ForEach-Object { $_.Url })
        $SitesToRemoveAccessFrom = @($ProjectsInHub | Where-Object { $GrantFailedUrls -notcontains $_ })
        $ProgressCount = 0
        foreach ($SiteUrl in $SitesToRemoveAccessFrom) {
            [Int16]$PercentComplete = (++$ProgressCount) * 100 / $SitesToRemoveAccessFrom.Count
            Write-Progress -Activity "Removing admin access" -Status "$PercentComplete% Complete" -PercentComplete $PercentComplete -CurrentOperation "Processing site $SiteUrl"

            try {
                Write-Host "`tRemoving access to $SiteUrl"
                Connect-SharePoint -Url $SiteUrl -ConnectionInfo $ConnectionInfo
                Remove-PnPSiteCollectionAdmin -Owners $UserName -ErrorAction Stop
            }
            catch {
                Write-Host "[WARNING] Failed to remove access to $($SiteUrl): $($_.Exception.Message)" -ForegroundColor Yellow
                $CleanupWarnings.Add([PSCustomObject]@{ Url = $SiteUrl; Reason = $_.Exception.Message })
            }
        }
    }

    Write-Progress -Activity "Upgrading all sites in hub" -Status "Completed" -PercentComplete 100 -Completed

    # Oppsummering: hva som ble oppgradert, og hva som ble hoppet over og hvorfor
    $SkippedCount = @($global:__SkippedSites | Select-Object -ExpandProperty Url -Unique).Count
    $FailedCount = @($global:__SkippedSites | Where-Object { $_.IsError }).Count
    Write-Host ""
    Write-Host "Summary: $UpgradedCount site(s) upgraded, $SkippedCount site(s) skipped ($FailedCount because of errors)."
    if ($SkippedCount -gt 0) {
        Write-Host "Skipped sites:" -ForegroundColor Yellow
        $global:__SkippedSites | ForEach-Object {
            $Color = if ($_.IsError) { "Red" } else { "Yellow" }
            Write-Host "`t$($_.Url): $($_.Reason)" -ForegroundColor $Color
        }
    }
    if ($CleanupWarnings.Count -gt 0) {
        Write-Host "Access cleanup warnings:" -ForegroundColor Yellow
        $CleanupWarnings | ForEach-Object {
            Write-Host "`t$($_.Url): Failed to remove access: $($_.Reason)" -ForegroundColor Yellow
        }
    }

    if ($FailedCount -gt 0) {
        Write-Host "Upgrade of project sites is complete, but $FailedCount site(s) could not be upgraded. See the list above and the log file." -ForegroundColor Red
        # A failed upgrade must fail the CI job; it ended green before. A locked site is skipped on purpose and does not.
        if ($CI_MODE) { $global:__UpgradeFailed = $true }
    }
    else {
        Write-Host "Upgrade of all project sites is complete" -ForegroundColor Green
    }
}
catch {
    Write-Host "[ERROR] An error occurred during the upgrade process. Check the log file for more information." -ForegroundColor Red
    Write-Host $_.Exception.Message -ForegroundColor Red
    Write-Host $_.Exception.StackTrace -ForegroundColor Red
    # A failed upgrade must fail the CI job; it ended green before.
    if ($CI_MODE) { $global:__UpgradeFailed = $true }
}
finally {
    Stop-Transcript
}

if ($global:__UpgradeFailed) {
    exit 1
}

Connect-SharePoint -Url $Url -ConnectionInfo $ConnectionInfo

$InstallEntry = @{
    Title            = "PP365 UpgradeAllSitesToLatest $global:__InstalledVersion";
    InstallStartTime = $InstallStartTime; 
    InstallEndTime   = (Get-Date -Format o); 
    InstallVersion   = $global:__InstalledVersion;
    InstallCommand   = $MyInvocation.Line.Substring(2);
    InstallChannel   = $global:__InstalledChannel
}

if ($null -ne $UserName) {
    $InstallEntry.InstallUser = $UserName
}
if ($CI.IsPresent) {
    $InstallEntry.InstallCommand = "GitHub CI";
}

$InstallationEntriesList = Get-PnPList -Identity (Get-Resource -Name "Lists_InstallationLog_Title") -ErrorAction Stop
$InstallationEntry = Add-PnPListItem -List $InstallationEntriesList.Id -Values $InstallEntry -ErrorAction SilentlyContinue

if ($null -ne $InstallationEntry) {
    $AttachmentOutput = Add-PnPListItemAttachment -List $InstallationEntriesList.Id -Identity $InstallationEntry.Id -Path $LogFilePath -ErrorAction SilentlyContinue
}

    
$global:__PnPConnection = $null
Disconnect-PnPOnline