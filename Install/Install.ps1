[Diagnostics.CodeAnalysis.SuppressMessageAttribute("PSAvoidUsingPlainTextForPassword", "")]
Param(
    [Parameter(Mandatory = $true, HelpMessage = "N/A")]
    [string]$Url,
    [Parameter(Mandatory = $false, HelpMessage = "N/A")]
    [string]$Title = "Prosjektportalen",
    [Parameter(Mandatory = $false, HelpMessage = "Client ID of the Entra Id application used for interactive logins. Defaults to the multi-tenant Prosjektportalen app. In case of certificate-based authentication, this should be the Application ID of the Azure AD app.")]
    [string]$ClientId = "da6c31a6-b557-4ac3-9994-7315da06ea3a",
    [Parameter(Mandatory = $false, HelpMessage = "Skip PnP template")]
    [switch]$SkipTemplate,
    [Parameter(Mandatory = $false, HelpMessage = "Do you want to skip deployment of taxonomy?")]
    [switch]$SkipTaxonomy,
    [Parameter(Mandatory = $false, HelpMessage = "Skip Site Design")]
    [switch]$SkipSiteDesign,
    [Parameter(Mandatory = $false, HelpMessage = "Skip default Site Design association")]
    [switch]$SkipDefaultSiteDesignAssociation,
    [Parameter(Mandatory = $false, HelpMessage = "Skip app packages")]
    [switch]$SkipAppPackages,
    [Parameter(Mandatory = $false, HelpMessage = "Skip site creation")]
    [switch]$SkipSiteCreation,
    [Parameter(Mandatory = $false, HelpMessage = "Skip search configuration")]
    [switch]$SkipSearchConfiguration,
    [Parameter(Mandatory = $false, HelpMessage = "Do you want to handle PnP libraries and PnP PowerShell without using bundled files?")]
    [switch]$SkipLoadingBundle,
    [Parameter(Mandatory = $false, HelpMessage = "Do you want to perform an upgrade?")]
    [switch]$Upgrade,
    [Parameter(Mandatory = $false, HelpMessage = "Site design name")]
    [string]$SiteDesignName = "Prosjektomr%C3%A5de",
    [Parameter(Mandatory = $false, HelpMessage = "Site design description")]
    [string]$SiteDesignDescription = "Samarbeid i et prosjektomr%C3%A5de fra Prosjektportalen",
    [Parameter(Mandatory = $false, HelpMessage = "Site design description for channel installations")]
    [string]$SiteDesignDescriptionChannel = "Denne malen brukes n%C3%A5r det opprettes prosjekter under en {0}-kanal installasjon av Prosjektportalen",
    [Parameter(Mandatory = $false, HelpMessage = "Security group to give View access to site design")]
    [string]$SiteDesignSecurityGroupId,
    [Parameter(Mandatory = $false, HelpMessage = "Tenant App Catalog Url")]
    [string]$TenantAppCatalogUrl,
    [Parameter(Mandatory = $false, HelpMessage = "Language")]
    [ValidateSet('Norwegian', 'English')]
    [string]$Language = "Norwegian",
    [Parameter(Mandatory = $false, HelpMessage = "Used by Continuous Integration")]
    [switch]$CI,
    [Parameter(Mandatory = $false, HelpMessage = "Tenant in case of certificate based authentication")]
    [string]$Tenant,
    [Parameter(Mandatory = $false, HelpMessage = "Base64 encoded certificate")]
    [string]$CertificateBase64Encoded,
    [Parameter(Mandatory = $false, HelpMessage = "Which handlers to exclude when performing an upgrade")]
    [string[]]$UpgradeExcludeHandlers = @("Navigation", "SupportedUILanguages", "Files"),
    [Parameter(Mandatory = $false, HelpMessage = "Do not send the installation pingback (URL, version, channel, time and parameter names) to the Prosjektportalen team. Usage statistics have their own switch, -UsageStatisticsLevel")]
    [switch]$SkipPingback,
    [Parameter(Mandatory = $false, HelpMessage = "Usage statistics sent to the Prosjektportalen team: Off, Basic, Standard or Extended. Writes UsageStatisticsLevel in Globale innstillinger. Without it, a new installation gets Extended and an upgrade keeps the hub's level")]
    [ValidateSet('Off', 'Basic', 'Standard', 'Extended')]
    [string]$UsageStatisticsLevel
)

# Before any dot-sourcing: the scripts read it to tell an explicit level from none.
$UsageStatisticsLevelGiven = $PSBoundParameters.ContainsKey('UsageStatisticsLevel')

. "$PSScriptRoot/Scripts/SharedFunctions.ps1"

$ConnectionInfo = [PSCustomObject]@{
    ClientId                 = $ClientId
    CI                       = $CI.IsPresent
    Tenant                   = $Tenant
    CertificateBase64Encoded = $CertificateBase64Encoded
}
$RequiredPnPVersion = Get-PnPVersion

#region Handling installation language and culture
$LanguageIds = @{
    "Norwegian" = 1044;
    "English"   = 1033;
}

$LanguageCodes = @{
    "Norwegian" = 'no-NB';
    "English"   = 'en-US';
}

$SiteDesignNames = @{
    "Norwegian" = "Prosjektomr%C3%A5de";
    "English"   = "Project%20Site";
}

$SiteTitleDefaults = @{
    "Norwegian" = "Prosjektportalen";
    "English"   = "Project Portal";
}

$LanguageId = $LanguageIds[$Language]
$LanguageCode = $LanguageCodes[$Language]

if ($SiteDesignName -eq "Prosjektomr%C3%A5de") {
    $SiteDesignName = $SiteDesignNames[$Language]
}

if ($Title -eq "Prosjektportalen") {
    $Title = $SiteTitleDefaults[$Language]
}

$Channel = "{CHANNEL_PLACEHOLDER}"
. "$PSScriptRoot/Scripts/Resources.ps1"
Initialize-Resources -LanguageCode $LanguageCode
#endregion

$ErrorActionPreference = "Stop"
$sw = [Diagnostics.Stopwatch]::StartNew()
$global:sw_action = $null
$InstallStartTime = (Get-Date -Format o)

Write-Host "########################################################" -ForegroundColor Cyan
Write-Host "### $($Upgrade.IsPresent ? "Upgrading" : "Installing") Prosjektportalen 365 v{VERSION_PLACEHOLDER} ####" -ForegroundColor Cyan
if ($Channel -ne "main") {
    Write-Host "### Channel: $Channel ####" -ForegroundColor Cyan
}
if ($Language -ne "Norwegian") {
    Write-Host "### Language: $Language ####" -ForegroundColor Cyan
}
if ($CI.IsPresent) {
    Write-Host "### Running in Continuous Integration mode ####" -ForegroundColor Cyan
}
$UsageStatisticsBanner = if ($UsageStatisticsLevelGiven) {
    "$UsageStatisticsLevel ($(Convert-UsageStatisticsLevel -Level $UsageStatisticsLevel)) (from -UsageStatisticsLevel)"
}
elseif ($Upgrade.IsPresent) {
    "kept as set on the hub"
}
else {
    "Extended (3)"
}
Write-Host "### Usage statistics: $UsageStatisticsBanner ####" -ForegroundColor Cyan
Write-Host "########################################################" -ForegroundColor Cyan
Write-Host "[INFO] What is sent, and how to turn it off: https://github.com/Puzzlepart/prosjektportalen365/wiki/Bruksstatistikk"


if ($CI.IsPresent -and $null -eq (Get-Module -Name PnP.PowerShell)) {
    Write-Host "[Running in CI mode. Installing module PnP.PowerShell.]" -ForegroundColor Yellow
    Install-ModuleWithRetry -Name PnP.PowerShell -RequiredVersion $RequiredPnPVersion
    $PnPVersion = (Get-Command Connect-PnPOnline -ErrorAction SilentlyContinue).Version
    Write-Host "[INFO] Installed module PnP.PowerShell v$($PnPVersion) from PowerShell Gallery"
}
else {
    if (-not $SkipLoadingBundle.IsPresent) {
        $PnPVersion = LoadBundle -Version $RequiredPnPVersion
        if ($null -eq $PnPVersion) {
            Write-Host "[ERROR] Failed to load bundled PnP.PowerShell v$RequiredPnPVersion from '$PSScriptRoot/PnP.PowerShell/$RequiredPnPVersion'." -ForegroundColor Red
            Write-Host "[ERROR] Make sure the release archive was extracted with the PnP.PowerShell folder intact, or install PnP.PowerShell manually and rerun with -SkipLoadingBundle:" -ForegroundColor Red
            Write-Host "        Install-Module -Name PnP.PowerShell -Scope CurrentUser -RequiredVersion $RequiredPnPVersion" -ForegroundColor Red
            exit 1
        }
        Write-Host "[INFO] Loaded module PnP.PowerShell v$($PnPVersion) from bundle"
    }
    else {
        $PnPVersion = (Get-Command Connect-PnPOnline -ErrorAction SilentlyContinue).Version
        if ($null -eq $PnPVersion) {
            Write-Host "[ERROR] -SkipLoadingBundle was specified but PnP.PowerShell is not available in this session. Install it with:" -ForegroundColor Red
            Write-Host "        Install-Module -Name PnP.PowerShell -Scope CurrentUser -RequiredVersion $RequiredPnPVersion" -ForegroundColor Red
            exit 1
        }
        Write-Host "[INFO] Loaded PnP.PowerShell v$($PnPVersion) from your environment"
    }
    if ($PnPVersion -lt $RequiredPnPVersion) {
        Write-Host "[ERROR] PnP.PowerShell v$PnPVersion is too old. v$RequiredPnPVersion or newer is required." -ForegroundColor Red
        exit 1
    }
    Write-Host "[INFO] As part of the authentication process with Microsoft 365, this script will open a browser window to authenticate."
    Write-Host "[INFO] Make sure you use the correct browser profile. You can copy the authentication URL and open it in the correct browser."
    Show-Countdown -Seconds 10
}
#region Setting variables based on input from user
[System.Uri]$Uri = $Url.TrimEnd('/')
if ($Uri.Segments.Count -lt 3) {
    Write-Host "[ERROR] Invalid -Url '$Url'. Expected format: https://tenant.sharepoint.com/sites/<alias>" -ForegroundColor Red
    exit 1
}
$ManagedPath = $Uri.Segments[1]
$Alias = $Uri.Segments[2]
$AdminSiteUrl = (@($Uri.Scheme, "://", $Uri.Authority) -join "").Replace(".sharepoint.com", "-admin.sharepoint.com")
$TemplatesBasePath = "$PSScriptRoot/Templates"
#endregion

#region Print installation user
Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
$CurrentUser = Get-PnPProperty -Property CurrentUser -ClientObject (Get-PnPContext).Web -ErrorAction SilentlyContinue
if ($null -ne $CurrentUser -and $CurrentUser.LoginName) {
    Write-Host "[INFO] Installing with user [$($CurrentUser.LoginName)]"
}
else {
    Write-Host "[WARNING] Failed to get current user. Assuming installation is done with an app or service principal without e-mail." -ForegroundColor Yellow
}
#endregion


#region Check if URL specified is root site or admin site or invalid managed path
if ($Alias.Length -lt 2 -or (@("sites/", "teams/") -notcontains $ManagedPath) -or $Uri.Authority.Contains("-admin")) {
    Write-Host "[ERROR] It looks like you're trying to install to a root site or an invalid site. This is not supported." -ForegroundColor Red
    exit 1
}
#endregion

#region Ensure site collection admin access before upgrade checks
if ($Upgrade.IsPresent -and $null -ne $CurrentUser -and $CurrentUser.LoginName) {
    try {
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
        Set-PnPTenantSite -Url $Url -Owners $CurrentUser.LoginName -ErrorAction SilentlyContinue
    }
    catch {
        Write-Host "[WARNING] Failed to ensure site collection administrator access before upgrade checks: $($_.Exception.Message)" -ForegroundColor Yellow
        Write-ErrorDetails $_
    }
}
#endregion

#region Check if installing to another installation channel when upgrading
Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo
$ExistingSite = Get-PnPSite -ErrorAction SilentlyContinue
if ($Upgrade.IsPresent -and $null -eq $ExistingSite) {
    Write-Host "[ERROR] You specified -Upgrade, but no existing site was found at $($Uri.AbsoluteUri). Cannot upgrade a site that does not exist." -ForegroundColor Red
    exit 1
}
if ($Upgrade.IsPresent -and $null -ne $ExistingSite) {
    $InstallInfo = Get-PPInstallationInfo
    if ($InstallInfo.LanguageId -ne $LanguageId) {
        Write-Host "[ERROR] The site you're trying to install to is already installed using language '$($InstallInfo.LanguageId)'. You are now trying to install using language '$LanguageId'. This is not supported." -ForegroundColor Red
        exit 1
    }
    if ($null -eq $InstallInfo -or $null -eq $InstallInfo.Latest) {
        Write-Host "[ERROR] Could not determine existing installation version. This is a critical error. Exiting script." -ForegroundColor Red
        exit 1
    }
    if ($null -ne $InstallInfo.Channel -and "" -ne $InstallInfo.Channel -and $InstallInfo.Channel -ne $Channel) {
        Write-Host "[ERROR] The site you're trying to install to is already installed using channel '$($InstallInfo.Channel)'. You are now trying to install using channel '$Channel'. This is not supported." -ForegroundColor Red
        exit 1
    }
}
else {
    if ($null -ne $ExistingSite) {
        Write-Host "[WARNING] The site you're trying to install to already exists. If you want to upgrade the site, use the -Upgrade switch. If you know what you're doing you can allow the script to continue" -ForegroundColor Yellow
        if (-not $CI.IsPresent) {
            Show-Countdown -Seconds 10
        }
    }
}
#endregion

$LogFilePath = "$PSScriptRoot/Install_Log_$([datetime]::Now.ToString("yy-MM-ddThh-mm-ss")).txt"
Start-PnPTraceLog -Path $LogFilePath -Level Debug

#region Create site
if (-not $SkipSiteCreation.IsPresent -and -not $Upgrade.IsPresent) {
    Try {
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
        $PortfolioSite = Get-PnPTenantSite -Url $Uri.AbsoluteUri -ErrorAction SilentlyContinue
        if ($null -eq $PortfolioSite) {
            StartAction("Creating portfolio site at $($Uri.AbsoluteUri)")
            Try {
                $PortfolioSite = New-PnPSite -Type TeamSite -Title $Title -Alias $Alias -IsPublic:$true -ErrorAction Stop -Lcid $LanguageId -Wait -HideGroupInOutlook -WelcomeEmailDisabled
            }
            Catch {
                Write-Host "[WARNING] Failed to create site: $($_.Exception.Message)" -ForegroundColor Yellow
                Write-Host "[INFO] Reconnecting with a fresh session and retrying. This can happen when app permissions were recently granted on a new tenant." -ForegroundColor Yellow
                Disconnect-PnPOnline -ErrorAction SilentlyContinue
                Start-Sleep -Seconds 10
                Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
                $PortfolioSite = New-PnPSite -Type TeamSite -Title $Title -Alias $Alias -IsPublic:$true -ErrorAction Stop -Lcid $LanguageId -Wait -HideGroupInOutlook -WelcomeEmailDisabled
            }
            EndAction
        }
    }
    Catch {
        Write-Host "[ERROR] Failed to create site: $($_.Exception.Message)" -ForegroundColor Red
        Write-ErrorDetails $_
        exit 1
    }
}
#endregion

#region Promote site to hub site
if (-not $Upgrade.IsPresent) {
    Try {
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
        StartAction("Promoting $($Uri.AbsoluteUri) to hubsite")
        $HubSiteOutput = Register-PnPHubSite -Site $Uri.AbsoluteUri -ErrorAction SilentlyContinue
        EndAction
    }
    Catch {
        Write-Host "[ERROR] Failed to promote site to hub site: $($_.Exception.Message)" -ForegroundColor Red
        Write-ErrorDetails $_
        exit 1
    }
}
#endregion

#region Setting permissions
if (-not $Upgrade.IsPresent) {
    Try {
        StartAction("Setting permissions for associated member group")
        Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo
        # Must use english names to avoid errors, even on non 1033 sites
        # Where-Object doesn't work directly on Get-PnPRoleDefinition, so need to clone it first (https://github.com/Puzzlepart/prosjektportalen365/issues/35)
        $RoleDefinitions = @()
        Get-PnPRoleDefinition -ErrorAction SilentlyContinue | ForEach-Object { $RoleDefinitions += $_ }
        Set-PnPGroupPermissions -Identity (Get-PnPGroup -AssociatedMemberGroup) -RemoveRole ($RoleDefinitions | Where-Object { $_.RoleTypeKind -eq "Editor" }) -ErrorAction SilentlyContinue
        Set-PnPGroupPermissions -Identity (Get-PnPGroup -AssociatedMemberGroup) -AddRole ($RoleDefinitions | Where-Object { $_.RoleTypeKind -eq "Reader" }) -ErrorAction SilentlyContinue    
        EndAction
    }
    Catch {
        Write-Host "[ERROR] Failed to set permissions for associated member group: $($_.Exception.Message)" -ForegroundColor Red
        Write-ErrorDetails $_
    }
}
#endregion


#region Creating/updating site design
$SiteDesignName = [Uri]::UnescapeDataString($SiteDesignName)
$SiteDesignDescription = [Uri]::UnescapeDataString($SiteDesignDescription)
$SiteDesignThumbnail = "https://publiccdn.sharepointonline.com/prosjektportalen.sharepoint.com/sites/ppassets/Thumbnails/prosjektomrade.png"

# Add channel to name for the site design if channel is specified and not main
if ($Channel -ne "main") {
    $SiteDesignName = $SiteDesignName + " [$Channel]"
    $SiteDesignDescription = [string]::Format($SiteDesignDescriptionChannel, $Channel)
    $SiteDesignDescription = [Uri]::UnescapeDataString($SiteDesignDescription)
    $SiteDesignThumbnail = "https://publiccdn.sharepointonline.com/prosjektportalen.sharepoint.com/sites/ppassets/Thumbnails/prosjektomrade-test.png"
}

if (-not $SkipSiteDesign.IsPresent) {
    $SiteScriptIds = @()

    Try {
        StartAction("Creating/updating site scripts")  
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
        $SiteScripts = Get-PnPSiteScript
        $SiteScriptSrc = Get-ChildItem "$PSScriptRoot/SiteScripts/*.txt"
        foreach ($s in $SiteScriptSrc) {
            $Title = $s.BaseName.Substring(9)
            # Add channel to name for the site script if channel is specified and not main
            if ($Channel -ne "main") {
                $Title += " - $Channel"
            }
            $Content = (Get-Content -Path $s.FullName -Raw | Out-String)
            $SiteScript = $SiteScripts | Where-Object { $_.Title -eq $Title }
            if ($null -ne $SiteScript) {
                $SiteScriptOutput = Set-PnPSiteScript -Identity $SiteScript -Content $Content -ErrorAction SilentlyContinue
            }
            else {
                $SiteScript = Add-PnPSiteScript -Title $Title -Content $Content
            }
            $SiteScriptIds += $SiteScript.Id.Guid
        }
        EndAction
    }
    Catch {
        Write-Host "[ERROR] Failed to create/update site scripts: $($_.Exception.Message)" -ForegroundColor Red
        Write-ErrorDetails $_
        exit 1
    }

    Try {
        StartAction("Creating/updating site design $SiteDesignName")
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
    
        Get-PnPSiteDesign | Where-Object { $_.Title.Contains("Prosjektområde - test") } | Remove-PnPSiteDesign -Force -ErrorAction SilentlyContinue >$null 2>&1

        $SiteDesign = Get-PnPSiteDesign -Identity $SiteDesignName


        if ($null -ne $SiteDesign) {
            $SiteDesign = Set-PnPSiteDesign -Identity $SiteDesign -SiteScriptIds $SiteScriptIds -Description $SiteDesignDescription -Version "1" -ThumbnailUrl $SiteDesignThumbnail
        }
        else {
            $SiteDesign = Add-PnPSiteDesign -Title $SiteDesignName -SiteScriptIds $SiteScriptIds -Description $SiteDesignDescription -WebTemplate TeamSite -ThumbnailUrl $SiteDesignThumbnail
        }
        if (-not [string]::IsNullOrEmpty($SiteDesignSecurityGroupId)) {         
            Grant-PnPSiteDesignRights -Identity $SiteDesign.Id.Guid -Principals @("c:0t.c|tenant|$SiteDesignSecurityGroupId")
        }
        EndAction
    }
    Catch {
        Write-Host "[ERROR] Failed to create/update site design: $($_.Exception.Message)" -ForegroundColor Red
        Write-ErrorDetails $_
        exit 1
    }
}
if (-not $SkipDefaultSiteDesignAssociation.IsPresent) {
    StartAction("Setting default site design for hub $($Uri.AbsoluteUri) to $SiteDesignName")
    try {
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
        $SiteDesign = Get-PnPSiteDesign -Identity $SiteDesignName 
        Set-PnPHubSite -Identity $Uri.AbsoluteUri -SiteDesignId $SiteDesign.Id.Guid
    }
    catch {
        Write-Host ""
        Write-Host "[WARNING] Failed to set default site design: $($_.Exception.Message)" -ForegroundColor Yellow
        Write-ErrorDetails $_
    }
    EndAction
}

try {
    StartAction("Ensuring site collection administrator access to $Url")
    if ($null -ne $CurrentUser -and $CurrentUser.LoginName) {
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
        Set-PnPTenantSite -Url $Url -Owners $CurrentUser.LoginName -ErrorAction SilentlyContinue
    }
    else {
        Write-Host "[WARNING] Current user not available. Skipping owner assignment." -ForegroundColor Yellow
    }
}
catch {
    Write-Host "[WARNING] Failed to ensure site collection administrator access: $($_.Exception.Message)" -ForegroundColor Yellow
    Write-ErrorDetails $_
}
finally {
    EndAction
}

#endregion

#region Running pre-install upgrade steps
if ($Upgrade.IsPresent) {
    Write-Host "[INFO] Running pre-install upgrade steps"
    try {
        Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo
        ."$PSScriptRoot/Scripts/PreInstallUpgrade.ps1"
    }
    catch {
        Write-Host "[ERROR] Failed to run pre-install upgrade steps: $($_.Exception.Message)" -ForegroundColor Red
        Write-ErrorDetails $_
        exit 1
    }
}
#endregion

#region Install app packages
if (-not $SkipAppPackages.IsPresent) {
    Try {
        if (-not $TenantAppCatalogUrl) {
            Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
            $TenantAppCatalogUrl = Get-PnPTenantAppCatalogUrl -ErrorAction SilentlyContinue
            if ($null -ne $CurrentUser -and $CurrentUser.LoginName) {
                Set-PnPTenantSite -Url $TenantAppCatalogUrl -Owners $CurrentUser.LoginName -ErrorAction SilentlyContinue
            }
        }
        Connect-SharePoint -Url $TenantAppCatalogUrl -ConnectionInfo $ConnectionInfo
    }
    Catch {
        Write-Host "[ERROR] Failed to connect to Tenant App Catalog. Do you have a Tenant App Catalog in your tenant?" -ForegroundColor Red
        Write-ErrorDetails $_
        exit 1 
    }
    Try {
        StartAction("Installing SharePoint Framework app packages to $TenantAppCatalogUrl")
        $AppPackages = @(Get-ChildItem "$PSScriptRoot/Apps/*.sppkg" -ErrorAction SilentlyContinue)
        $TotalApps = $AppPackages.Count
        $CurrentApp = 0
        
        foreach ($AppPkg in $AppPackages) {
            $CurrentApp++
            $PercentComplete = [int](($CurrentApp / $TotalApps) * 100)
            Write-Progress -Activity "Installing SharePoint Framework app packages" -Status "Installing $($AppPkg.Name) ($CurrentApp of $TotalApps)" -PercentComplete $PercentComplete
            $AppOutput = Add-PnPApp -Path $AppPkg.FullName -Scope Tenant -Publish -Overwrite -SkipFeatureDeployment -Force -ErrorAction Stop
        }
        Write-Progress -Activity "Installing SharePoint Framework app packages" -Completed
        EndAction
    }
    Catch {
        Write-Host "[ERROR] Failed to install app packages to $($TenantAppCatalogUrl): $($_.Exception.Message)" -ForegroundColor Red
        Write-ErrorDetails $_
        exit 1
    }
}
#endregion

#region Remove existing Home.aspx
if (-not $Upgrade.IsPresent) {
    Try {
        Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo
        Remove-PnPClientSidePage -Identity Home.aspx -Force
    }
    Catch {
        Write-Host "[WARNING] Failed to delete page Home.aspx. Please delete it manually." -ForegroundColor Yellow
        Write-ErrorDetails $_
    }
}
#endregion

#region Applying PnP templates 
if (-not $SkipTemplate.IsPresent) {
    Try {
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
        $NoScriptOutput = Set-PnPTenantSite -NoScriptSite:$false -Url $Uri.AbsoluteUri -ErrorAction SilentlyContinue

        Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo

        # Applying additional check that we're connected to the correct site before applying templates
        $CurrentContext = Get-PnPContext
        $CurrentUrl = $CurrentContext.Url.TrimEnd('/')
        $TargetUrl = $Uri.AbsoluteUri.TrimEnd('/')
        if ($CurrentUrl -ne $TargetUrl) {
            Write-Host "[ERROR] Attempted to install to $TargetUrl but connection was active against $CurrentUrl"
            throw "Wrong connection identified - you are not connected to the correct site"
        }
        if (-not $SkipTaxonomy.IsPresent -and -not $Upgrade.IsPresent) {
            StartAction("Applying PnP template Taxonomy to $($Uri.AbsoluteUri)")
            Invoke-PnPSiteTemplate "$TemplatesBasePath/Taxonomy.pnp" -ErrorAction Stop -WarningAction SilentlyContinue
            EndAction
        }

        # Shared retry configuration
        $MaxRetries = 3

        Write-Host "[INFO] The next step applies the PnP site template. This takes several minutes..." -ForegroundColor Yellow
        if ($Upgrade.IsPresent) {
            StartAction -Action "Applying PnP template Portfolio to $($Uri.AbsoluteUri)"
            $Retry = 0
            while ($Retry -lt $MaxRetries) {
                try {
                    Invoke-PnPSiteTemplate "$TemplatesBasePath/Portfolio.pnp" -ExcludeHandlers $UpgradeExcludeHandlers -ErrorAction Stop -WarningAction SilentlyContinue
                    break
                }
                catch {
                    $Retry++
                    $RemainingAttempts = $MaxRetries - $Retry
                    if ($Retry -eq $MaxRetries) {
                        Write-Host "[ERROR] Failed to apply PnP Portfolio template after $MaxRetries attempts" -ForegroundColor Red
                        Write-ErrorDetails $_
                        throw
                    }
                    Write-Host "`t[WARNING] Failed to apply PnP Portfolio template. $RemainingAttempts attempt(s) remaining..." -ForegroundColor Yellow
                    Write-ErrorDetails $_
                }
            }
            EndAction

            # An explicit level is written once the template has run, and nothing else writes it.
            if ($UsageStatisticsLevelGiven) {
                Write-ExplicitUsageStatisticsLevel -Level $UsageStatisticsLevel
            }

            # Ved oppgradering kjøres innholdsmalen kun med Files-handleren, slik at
            # virksomhetens listedata ikke røres. DataRows i innholdsmalen provisjoneres
            # dermed IKKE her — nye lister som skal fylles ved oppgradering (f.eks. v6-hub-
            # listene i 1.14.0) håndteres tilstandsstyrt i Scripts/PostInstallUpgrade.ps1.
            if (Test-Path "$TemplatesBasePath/Portfolio_content.$LanguageCode.pnp") {
                $null = Invoke-SiteTemplateSafely `
                    -TemplatePath "$TemplatesBasePath/Portfolio_content.$LanguageCode.pnp" `
                    -ActionDescription "Applying PnP content template to $($Uri.AbsoluteUri)" `
                    -Handlers Files
            }
            else {
                Write-Host "[WARNING] No content template found for language $LanguageCode. Skipping content template." -ForegroundColor Yellow
            }
        }
        else {
            # Usage statistics: on an existing hub, a missing UsageStatisticsLevel row is added before
            # the template's Skip re-adds a deleted CatalogTelemetryEnabled row as 1 and seeds the
            # level row as 3, so an earlier opt-out is carried over (P7). A new hub has no list yet,
            # and the template creates it with the row at 3.
            $UsageStatisticsSetting = Initialize-UsageStatisticsSetting `
                -ExplicitLevel $(if ($UsageStatisticsLevelGiven) { $UsageStatisticsLevel } else { '' }) `
                -PreviousVersion (Get-LastInstalledVersion)
            if ($UsageStatisticsSetting.Outcome -eq 'Added') {
                Write-Host "[INFO] Usage statistics: added UsageStatisticsLevel = $($UsageStatisticsSetting.Value) ($($UsageStatisticsSetting.Text))"
            }

            StartAction -Action "Applying PnP template Portfolio to $($Uri.AbsoluteUri)"
            $Instance = Read-PnPSiteTemplate "$TemplatesBasePath/Portfolio.pnp"
            if ($null -ne $Instance.SupportedUILanguages -and $Instance.SupportedUILanguages.Count -gt 0) {
                $Instance.SupportedUILanguages[0].LCID = $LanguageId
                Invoke-PnPSiteTemplate -InputInstance $Instance -Handlers SupportedUILanguages
            }
            else {
                Write-Host "[WARNING] Template has no SupportedUILanguages entries; skipping LCID override." -ForegroundColor Yellow
            }
            $Retry = 0
            while ($Retry -lt $MaxRetries) {
                try {                
                    Invoke-PnPSiteTemplate "$TemplatesBasePath/Portfolio.pnp" -ExcludeHandlers SupportedUILanguages -ErrorAction Stop -WarningAction SilentlyContinue
                    break
                }
                catch {
                    $Retry++
                    $RemainingAttempts = $MaxRetries - $Retry
                    if ($Retry -eq $MaxRetries) {
                        Write-Host "[ERROR] Failed to apply PnP Portfolio template after $MaxRetries attempts" -ForegroundColor Red
                        Write-ErrorDetails $_
                        throw
                    }
                    Write-Host "`t[WARNING] Failed to apply PnP Portfolio template. $RemainingAttempts attempt(s) remaining..." -ForegroundColor Yellow
                    Write-ErrorDetails $_
                }
            }
            EndAction

            # An explicit level is written once the template has run, and nothing else writes it.
            if ($UsageStatisticsLevelGiven) {
                Write-ExplicitUsageStatisticsLevel -Level $UsageStatisticsLevel
            }

            if (Test-Path "$TemplatesBasePath/Portfolio_content.$LanguageCode.pnp") {
                $null = Invoke-SiteTemplateSafely `
                    -TemplatePath "$TemplatesBasePath/Portfolio_content.$LanguageCode.pnp" `
                    -ActionDescription "Applying PnP content template to $($Uri.AbsoluteUri)"
            }
        }
    }
    Catch {
        Write-Host "[ERROR] Failed to apply PnP templates to $($Uri.AbsoluteUri): $($_.Exception.Message)" -ForegroundColor Red
        Write-ErrorDetails $_
        exit 1
    }
    Finally {
        # Ensure NoScriptSite is re-enabled even if errors occur
        Try {
            Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
            $NoScriptOutput = Set-PnPTenantSite -NoScriptSite:$true -Url $Uri.AbsoluteUri -ErrorAction SilentlyContinue
        }
        Catch {
            Write-Host "[WARNING] Failed to re-enable NoScriptSite protection: $($_.Exception.Message)" -ForegroundColor Yellow
            Write-ErrorDetails $_
        }
    }
}
elseif ($UsageStatisticsLevelGiven) {
    # Without the template an explicit level is written all the same, in the template step's place.
    Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo
    Write-ExplicitUsageStatisticsLevel -Level $UsageStatisticsLevel
}
#endregion

#region QuickLaunch 
Try {
    Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo
    StartAction("Clearing QuickLaunch")
    Get-PnPNavigationNode -Location QuickLaunch | Remove-PnPNavigationNode -Force
    EndAction
}
Catch {
    Write-Host "[WARNING] Failed to clear QuickLaunch: $($_.Exception.Message)" -ForegroundColor Yellow
    Write-ErrorDetails $_
}
#endregion

#region Search Configuration 
if (-not $SkipSearchConfiguration.IsPresent) {
    Try {
        Connect-SharePoint -Url $AdminSiteUrl -ConnectionInfo $ConnectionInfo
        StartAction("Importing Search Configuration")
        Set-PnPSearchConfiguration -Scope Subscription -Path "$PSScriptRoot/SearchConfiguration.xml" -ErrorAction SilentlyContinue
        EndAction
    }
    Catch {
        Write-Host "[WARNING] Failed to import Search Configuration: $($_.Exception.Message)" -ForegroundColor Yellow
        Write-ErrorDetails $_
    }
}
#endregion

#region Post install - running post-install scripts and applying PnP templates
Write-Host "[INFO] Running post-install steps" 
Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo
try {
    ."$PSScriptRoot/Scripts/PostInstall.ps1"
}
catch {
    Write-Host "[WARNING] Failed to run post-install steps: $($_.Exception.Message)" -ForegroundColor Yellow
    Write-ErrorDetails $_
}

if ($Upgrade.IsPresent) {
    Write-Host "[INFO] Running post-install upgrade steps" 
    try {
        ."$PSScriptRoot/Scripts/PostInstallUpgrade.ps1"
    }
    catch {
        Write-Host "[WARNING] Failed to run post-install upgrade steps: $($_.Exception.Message)" -ForegroundColor Yellow
        Write-ErrorDetails $_
    }
}
#endregion

#region Usage statistics summary
# Writes nothing: it reads the hub's rows and tells the level they give, never one it has not read.
try {
    Connect-SharePoint -Url $Uri.AbsoluteUri -ConnectionInfo $ConnectionInfo
    Write-UsageStatisticsSummary -PingbackSent (-not $SkipPingback.IsPresent)
}
catch {
    Write-Host "[WARNING] Failed to write the usage statistics summary: $($_.Exception.Message)" -ForegroundColor Yellow
    Write-ErrorDetails $_
}
#endregion

#region Completion
$sw.Stop()
Stop-PnPTraceLog -StopFileLogging

if ($Upgrade.IsPresent) {
    Write-Host "[SUCCESS] Upgrade completed in $($sw.Elapsed.ToString('hh\:mm\:ss'))" -ForegroundColor Green
}
else {
    if (-not $CI.IsPresent) {
        Write-Host "[REQUIRED ACTION] Go to $($AdminSiteUrl)/_layouts/15/online/AdminHome.aspx#/webApiPermissionManagement and approve the pending requests" -ForegroundColor Yellow
        Write-Host "[RECOMMENDED ACTION] Go to https://github.com/Puzzlepart/prosjektportalen365/wiki/Installasjon#steg-4-manuelle-steg-etter-installasjonen and verify post-install steps" -ForegroundColor Yellow
    }
    Write-Host "[SUCCESS] Installation completed in $($sw.Elapsed.ToString('hh\:mm\:ss'))" -ForegroundColor Green
}
Write-Host "[INFO] Consider running .\Install\Scripts\UpgradeAllSitesToLatest.ps1 to upgrade all sites to the latest version of Prosjektportalen 365."
Write-Host "[INFO] This is required if upgrading from a version earlier than 1.10.0."
#endregion

#region Log installation and send pingback to Azure Function
Write-Host "[INFO] Logging installation entry" 
$InstallEndTime = (Get-Date -Format o)

$InstallCommand = if ($CI.IsPresent) {
    "GitHub CI"
}
elseif ($null -ne $MyInvocation.Line -and $MyInvocation.Line.Length -gt 2) {
    $MyInvocation.Line.Substring(2)
}
else {
    $MyInvocation.Line
}
# Everyone who reads the hub reads the installation log: the certificate is a secret, so its value
# is not logged, however the parameter is written (in full, a shorter prefix, with a colon).
if ($InstallCommand) {
    $InstallCommand = $InstallCommand -replace '(?i)((?:^|\s)-Ce\w*(?::|\s+))("[^"]*"|''[^'']*''|\S+)', '$1***'
}

$InstallEntry = @{
    Title            = "PP365 {VERSION_PLACEHOLDER}"
    InstallStartTime = $InstallStartTime; 
    InstallEndTime   = $InstallEndTime; 
    InstallVersion   = "{VERSION_PLACEHOLDER}";
    InstallCommand   = $InstallCommand;
    InstallChannel   = $Channel;
}

if ($null -ne $CurrentUser -and $CurrentUser.LoginName) {
    $InstallEntry.InstallUser = $CurrentUser.LoginName
}

$InstallationEntriesList = $null
try {
    $InstallationEntriesList = Get-PnPList -Identity (Get-Resource -Name "Lists_InstallationLog_Title") -ErrorAction Stop
}
catch {
    Write-Host "[WARNING] Installation log list not found. Skipping logging installation entry." -ForegroundColor Yellow
    Write-ErrorDetails $_
}

if ($null -ne $InstallationEntriesList) {
    $InstallationEntry = $null
    try {
        ## Logging installation to SharePoint list
        $InstallationEntry = Add-PnPListItem -List $InstallationEntriesList.Id -Values $InstallEntry -ErrorAction Stop
    }
    catch {
        Write-Host "[WARNING] Failed to log the installation entry." -ForegroundColor Yellow
        Write-ErrorDetails $_
    }

    ## Attempting to attach the log file to installation entry
    if ($null -ne $InstallationEntry) {
        try {
            $File = Get-Item -Path $LogFilePath -ErrorAction Stop
            if ($null -ne $File -and $File.Length -gt 0) {
                Write-Host "[INFO] Attaching installation log file to installation entry"
                # The list goes by title: PnP.PowerShell 3.5.0 throws a NullReferenceException in
                # this cmdlet when -List is an id or a list object (ListPipeBind escapes a name it
                # does not have). The title works there and in the bundled 3.2.0.
                $AttachmentOutput = Add-PnPListItemAttachment -List $InstallationEntriesList.Title -Identity $InstallationEntry.Id -Path $LogFilePath -ErrorAction Stop
            }
        }
        catch {
            Write-Host "[WARNING] The installation entry was logged, but the log file could not be attached to it. The log file is at $LogFilePath." -ForegroundColor Yellow
            Write-ErrorDetails $_
        }
    }
}

Disconnect-PnPOnline

if (-not $SkipPingback.IsPresent) {
    # The pingback leaves the customer's tenant, so it carries only what the team needs to see
    # which versions are installed: no user name and no parameter values. The invocation line
    # can hold values such as -CertificateBase64Encoded, so only the parameter names are sent.
    $PingbackCommand = if ($CI.IsPresent) {
        "GitHub CI"
    }
    else {
        (@("Install.ps1") + @($PSBoundParameters.Keys | Sort-Object | ForEach-Object { "-$_" })) -join " "
    }
    $PingbackEntry = @{
        Title            = $InstallEntry.Title
        InstallStartTime = $InstallStartTime
        InstallEndTime   = $InstallEndTime
        InstallVersion   = $InstallEntry.InstallVersion
        InstallCommand   = $PingbackCommand
        InstallChannel   = $Channel
        InstallUrl       = $Uri.AbsoluteUri
    }
    try {
        Invoke-WebRequest "https://pp365-install-pingback.azurewebsites.net/api/AddEntry" -Body ($PingbackEntry | ConvertTo-Json) -Method 'POST' -ErrorAction SilentlyContinue >$null 2>&1
    }
    catch {}
}
#endregion
