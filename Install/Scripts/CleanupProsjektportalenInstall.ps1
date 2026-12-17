#Requires -Version 7.0
<#
.SYNOPSIS
Removes Prosjektportalen from the tenant

.DESCRIPTION
By default the script removes what Prosjektportalen installs in the tenant and keeps the hub and the project sites:
it removes the apps (and their installation on the hub), the site designs, the site scripts and the search
configuration, and gives the hub a new front page that lists the sites in the hub. The project sites are not
touched, and the term group is kept, so their managed metadata fields keep working.

With -FullRemoval the script also deletes the project sites and the hub, with their Microsoft 365 groups, and the
term group. That cannot be undone.

Both modes remove the apps, site designs and site scripts of every Prosjektportalen installation in the tenant,
in every channel and language.

.PARAMETER Url
URL of the Prosjektportalen hub

.PARAMETER FullRemoval
Also delete the project sites and the hub, with their Microsoft 365 groups, and the term group

.PARAMETER Force
Run without asking for confirmation

.PARAMETER PurgeDeletedSites
With -FullRemoval: also delete the deleted sites from the SharePoint recycle bin, so their URLs can be used again
at once

.PARAMETER PurgeTimeoutMinutes
How long -PurgeDeletedSites waits for SharePoint to delete the sites of the deleted Microsoft 365 groups

.PARAMETER ClientId
Client ID of the Entra Id application used for interactive logins. Defaults to the multi-tenant Prosjektportalen app

.EXAMPLE
.\CleanupProsjektportalenInstall.ps1 -Url https://contoso.sharepoint.com/sites/prosjektportalen

Removes Prosjektportalen and keeps the hub and the project sites.

.EXAMPLE
.\CleanupProsjektportalenInstall.ps1 -Url https://contoso.sharepoint.com/sites/prosjektportalen -FullRemoval -PurgeDeletedSites

Deletes everything, the project sites and the hub included, and empties the recycle bin of them.
#>
Param(
    [Parameter(Mandatory = $true, HelpMessage = "URL of the Prosjektportalen hub")]
    [string]$Url,
    [Parameter(Mandatory = $false, HelpMessage = "Also delete the project sites and the hub, with their Microsoft 365 groups, and the term group. Cannot be undone")]
    [switch]$FullRemoval,
    [Parameter(Mandatory = $false, HelpMessage = "Run without asking for confirmation")]
    [switch]$Force,
    [Parameter(Mandatory = $false, HelpMessage = "With -FullRemoval: also delete the deleted sites from the SharePoint recycle bin, so their URLs can be used again at once")]
    [switch]$PurgeDeletedSites,
    [Parameter(Mandatory = $false, HelpMessage = "How long -PurgeDeletedSites waits for SharePoint to delete the sites of the deleted Microsoft 365 groups")]
    [int]$PurgeTimeoutMinutes = 30,
    [Parameter(Mandatory = $false, HelpMessage = "Client ID of the Entra Id application used for interactive logins. Defaults to the multi-tenant Prosjektportalen app")]
    [string]$ClientId = "da6c31a6-b557-4ac3-9994-7315da06ea3a"
)

#region What Install.ps1 creates in the tenant
# Install.ps1 names the site design after the language (-Language) and adds " [<channel>]" for channels other than
# main. "Prosjektområde - test" is the test channel's design from before that. A design installed under another name
# (-SiteDesignName) is found through the hub, which has it as its default site design.
$SiteDesignTitlePattern = "^(Prosjektområde|Project Site)( \[[^\]]+\]| - test)?$"

# Install.ps1 titles a site script after its file in SiteScripts, without the number, and adds " - <channel>" for
# channels other than main. The site design is made of the first two. The others are from earlier versions (the
# content types, Upgrade extension, TemplateSelectorCommandSet and Footer until 1.14.0), and an installation upgraded
# since keeps them in the tenant outside any site design.
$SiteScriptTitles = @(
    "Regionale innstillinger"
    "Setup extension"
    "Upgrade extension"
    "TemplateSelectorCommandSet"
    "Footer"
    "HelpContentApplicationCustomizer"
    "IdeaProcessing"
    "IdeaProjectData"
    "IdeaRegistration"
    "Innholdstype - Endring"
    "Innholdstype - Gevinst"
    "Innholdstype - Gevinstoppfølging"
    "Innholdstype - Infoelement"
    "Innholdstype - Interessent"
    "Innholdstype - Kommunikasjonselement"
    "Innholdstype - Milepæl"
    "Innholdstype - Mulighet"
    "Innholdstype - Måleindikator"
    "Innholdstype - Prosjektdokument"
    "Innholdstype - Prosjekthendelse"
    "Innholdstype - Prosjektleveranse"
    "Innholdstype - Prosjektloggelement"
    "Innholdstype - Prosjektoppgave"
    "Innholdstype - Ressursallokering"
    "Innholdstype - Risiko"
    "Innholdstype - Sjekkpunkt"
    "Innholdstype - Usikkerhet"
)
$SiteScriptTitlePattern = "^($(($SiteScriptTitles | ForEach-Object { [regex]::Escape($_) }) -join '|'))( - \S+)?$"

# Microsoft Graph permissions the apps ask for (webApiPermissionRequests in each solution's package-solution.json)
$GraphPermissionScopes = @("Directory.Read.All", "Group.ReadWrite.All", "User.Read.All")

# The hub's new front page when the hub is kept, by the hub's language (English for any other than Norwegian)
$FrontPages = @{
    1044 = [pscustomobject]@{ Name = "Forside"; Title = "Forside" }
    1033 = [pscustomobject]@{ Name = "Frontpage"; Title = "Home" }
}
#endregion

<#
.SYNOPSIS
Normalize a title to composed characters (NFC)

.DESCRIPTION
A title written on macOS can hold "å" as "a" and a combining ring, which does not equal the "å" in this script.
#>
function ConvertTo-NormalizedTitle([string]$Title) {
    return "$Title".Normalize([Text.NormalizationForm]::FormC)
}

<#
.SYNOPSIS
Test if a site design is one Install.ps1 creates, in either language and for any channel
#>
function Test-ProsjektportalenSiteDesignTitle([string]$Title) {
    return (ConvertTo-NormalizedTitle $Title) -match $SiteDesignTitlePattern
}

<#
.SYNOPSIS
Test if a site script is one Install.ps1 creates or created in an earlier version, for any channel
#>
function Test-ProsjektportalenSiteScriptTitle([string]$Title) {
    return (ConvertTo-NormalizedTitle $Title) -match $SiteScriptTitlePattern
}

<#
.SYNOPSIS
Test if an app is one of the Prosjektportalen apps, in any channel
#>
function Test-ProsjektportalenApp([string]$Title) {
    return "$Title".Contains("Prosjektportalen 365")
}

<#
.SYNOPSIS
Delete a Microsoft 365 group, and then from the deleted groups

.DESCRIPTION
SharePoint deletes the group's site afterwards. Returns $true if the group was found and deleted.
#>
function Remove-Microsoft365GroupPermanently {
    Param(
        [Parameter(Mandatory = $true)]
        [guid]$GroupId,
        [Parameter(Mandatory = $true)]
        [string]$Title
    )
    $Group = Get-PnPMicrosoft365Group -Identity $GroupId -ErrorAction SilentlyContinue
    if ($null -eq $Group) {
        Write-Host "`t[WARNING] No Microsoft 365 group found for '$Title'. Its site is not deleted." -ForegroundColor Yellow
        return $false
    }
    $null = Remove-PnPMicrosoft365Group -Identity $GroupId
    # The group can take a moment to show up among the deleted groups.
    $Attempts = 3
    for ($Attempt = 1; $Attempt -le $Attempts; $Attempt++) {
        try {
            $null = Remove-PnPDeletedMicrosoft365Group -Identity $GroupId -ErrorAction Stop
            break
        }
        catch {
            if ($Attempt -lt $Attempts) {
                Start-Sleep -Seconds 10
            }
            else {
                Write-Host "`t[WARNING] The group of '$Title' was deleted, but not from the deleted groups, where it stays for 30 days: $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }
    }
    return $true
}

<#
.SYNOPSIS
Delete sites from the SharePoint recycle bin as they arrive there

.DESCRIPTION
SharePoint deletes the site of a deleted Microsoft 365 group some time after the group. Checks every 30 seconds until
every site is gone from the recycle bin or the time is up, and returns the URLs still not deleted.
#>
function Remove-DeletedSitesFromRecycleBin {
    Param(
        [Parameter(Mandatory = $true)]
        [string[]]$SiteUrls,
        [Parameter(Mandatory = $true)]
        [int]$TimeoutMinutes
    )
    $Remaining = [System.Collections.Generic.List[string]]::new($SiteUrls)
    $Deadline = (Get-Date).AddMinutes($TimeoutMinutes)
    while ($true) {
        foreach ($SiteUrl in @($Remaining)) {
            try {
                $DeletedSite = Get-PnPTenantDeletedSite -Identity $SiteUrl -ErrorAction Stop
            }
            catch {
                $DeletedSite = $null
            }
            if ($null -eq $DeletedSite) {
                continue
            }
            try {
                $null = Remove-PnPTenantDeletedSite -Identity $SiteUrl -Force -ErrorAction Stop
                Write-Host "`tDeleted $SiteUrl from the recycle bin"
                [void]$Remaining.Remove($SiteUrl)
            }
            catch {
                # Still being deleted: tried again on the next round.
            }
        }
        if ($Remaining.Count -eq 0 -or (Get-Date) -ge $Deadline) {
            break
        }
        Start-Sleep -Seconds 30
    }
    return $Remaining.ToArray()
}

<#
.SYNOPSIS
Give the hub a front page with the Sites web part, and make it the home page

.DESCRIPTION
Runs connected to the hub. The page is named after the hub's language. A page by that name that is already there,
from an earlier run, is kept as it is and made the home page.
#>
function Set-HubFrontPage {
    $Web = Get-PnPWeb -Includes Language
    $FrontPage = $FrontPages[[int]$Web.Language]
    if ($null -eq $FrontPage) {
        $FrontPage = $FrontPages[1033]
    }
    $PageUrl = "SitePages/$($FrontPage.Name).aspx"
    try {
        $ExistingPage = Get-PnPPage -Identity $FrontPage.Name -ErrorAction Stop
    }
    catch {
        $ExistingPage = $null
    }
    if ($null -eq $ExistingPage) {
        Write-Host "`tCreating the page $PageUrl with the Sites web part"
        $null = Add-PnPPage -Name $FrontPage.Name -LayoutType Article
        # The Sites web part as it is when added from the toolbox
        $null = Add-PnPPageWebPart -Page $FrontPage.Name -DefaultWebPartType Sites
        $null = Set-PnPPage -Identity $FrontPage.Name -Title $FrontPage.Title -Publish
    }
    else {
        Write-Host "`tThe page $PageUrl is already there, and is kept as it is"
    }
    Write-Host "`tMaking $PageUrl the home page of the hub"
    Set-PnPHomePage -RootFolderRelativeUrl $PageUrl
}

if ($PurgeDeletedSites.IsPresent -and -not $FullRemoval.IsPresent) {
    Write-Host "[ERROR] -PurgeDeletedSites only applies with -FullRemoval: without it no sites are deleted." -ForegroundColor Red
    exit 1
}

[System.Uri]$Uri = $Url.TrimEnd('/')
$AdminSiteUrl = (@($Uri.Scheme, "://", $Uri.Authority) -join "").Replace(".sharepoint.com", "-admin.sharepoint.com")

if ($FullRemoval.IsPresent) {
    Write-Host "This script will remove Prosjektportalen from the tenant, and DELETE the hub $Url and every project in it" -ForegroundColor Red
    Write-Host "The script will perform the following"
    Write-Host "`t- Delete every project and program site in the hub $Url, with their Microsoft 365 groups (Teams, Planner, mailbox and files)"
    Write-Host "`t- Delete the hub site $Url, with its Microsoft 365 group, its status reports and every portfolio list"
    Write-Host "`t- Delete the term group Prosjektportalen with every term set and term"
    if ($PurgeDeletedSites.IsPresent) {
        Write-Host "`t- Delete the deleted sites from the SharePoint recycle bin (waits up to $PurgeTimeoutMinutes minutes)"
    }
}
else {
    Write-Host "This script will remove Prosjektportalen from the tenant, and keep the hub $Url and the project sites"
    Write-Host "The script will perform the following"
    Write-Host "`t- Uninstall the Prosjektportalen apps from the hub $Url"
    Write-Host "`t- Give the hub $Url a new front page that lists the sites in the hub"
}
Write-Host "`t- Delete every Prosjektportalen app from the app catalog site"
Write-Host "`t- Delete every Prosjektportalen site design and site script: Norwegian and English, every channel, and those left by earlier versions"
Write-Host "`t- Delete the Prosjektportalen search configuration"
if (-not $FullRemoval.IsPresent) {
    Write-Host ""
    Write-Host "Kept: the hub and its content, the project sites with their content and Microsoft 365 groups, and the term group Prosjektportalen."
    Write-Host "Prosjektportalen web parts and extensions stop working on the hub and the project sites. Use -FullRemoval to delete the sites as well."
}
Write-Host ""
if ($FullRemoval.IsPresent) {
    Write-Host "##############################################################################################" -ForegroundColor Red
    Write-Host "WARNING: -FullRemoval cannot be undone. The project sites and the hub are deleted with all their" -ForegroundColor Red
    Write-Host "content, and their Microsoft 365 groups are deleted permanently and cannot be restored." -ForegroundColor Red
    Write-Host "##############################################################################################" -ForegroundColor Red
}
Write-Host "No Prosjektportalen installation in this tenant, in any channel, will work after this script has been run." -ForegroundColor Red
Write-Host ""

if (-not $Force.IsPresent) {
    if ($FullRemoval.IsPresent) {
        $Answer = Read-Host "To delete the hub and every project in it, type the hub URL ($($Uri.AbsoluteUri))"
        # Both without the last slash: the URL of a hub at the tenant's root ends in one, and no answer matched it.
        if ($Answer.Trim().TrimEnd('/') -ne $Uri.AbsoluteUri.TrimEnd('/')) {
            Write-Host "The URL does not match. Exiting script"
            exit
        }
    }
    else {
        $Answer = Read-Host "Are you sure you want to proceed? (y/n)"
        if ($Answer.ToLower() -ne "y") {
            Write-Host "Exiting script"
            exit
        }
    }
}

Write-Host "🧼 Starting cleanup process"

Connect-PnPOnline -Url $AdminSiteUrl -ClientId $ClientId

# Sites deleted by this run, which stay in the SharePoint recycle bin unless purged
$DeletedSiteUrls = [System.Collections.Generic.List[string]]::new()
$HubSiteDesignId = $null

Write-Host "🗃️ Retrieving the Project Portal hub..."
$ProjectsHub = Get-PnPTenantSite -Identity $Uri.AbsoluteUri -ErrorAction SilentlyContinue
$IsHub = $null -ne $ProjectsHub -and $ProjectsHub.IsHubSite -eq $true -and $ProjectsHub.HubSiteId -ne [guid]::Empty
if ($null -eq $ProjectsHub) {
    Write-Host "`t[WARNING] No site found at $($Uri.AbsoluteUri). Nothing is done on a hub or project site." -ForegroundColor Yellow
}
elseif (-not $IsHub) {
    Write-Host "`t[WARNING] $($ProjectsHub.Url) is not a hub site." -ForegroundColor Yellow
}

if ($IsHub) {
    # Read before the hub is changed: it is how a site design under another name is found.
    $HubSite = Get-PnPHubSite -Identity $ProjectsHub.Url -ErrorAction SilentlyContinue
    if ($null -ne $HubSite -and $HubSite.SiteDesignId -ne [guid]::Empty) {
        $HubSiteDesignId = $HubSite.SiteDesignId
    }
}

if ($FullRemoval.IsPresent) {
    if ($IsHub) {
        $ProjectsInHub = @(Get-PnPTenantSite -Template "GROUP#0" | Where-Object { $_.HubSiteId -eq $ProjectsHub.HubSiteId -and $_.Url -ne $ProjectsHub.Url })

        foreach ($Project in $ProjectsInHub) {
            if ($null -ne $Project.GroupId -and $Project.GroupId -ne [guid]::Empty) {
                Write-Host "`tDeleting M365 group associated with project '$($Project.Title)'"
                if (Remove-Microsoft365GroupPermanently -GroupId $Project.GroupId -Title $Project.Title) {
                    Write-Host "`tThe SharePoint site at $($Project.Url) will be automatically deleted within 60 minutes"
                    $DeletedSiteUrls.Add($Project.Url)
                }
            }
        }

        Write-Host "🌘 Unsubscribing hub site $($ProjectsHub.Url)"
        Unregister-PnPHubSite -Site $ProjectsHub.Url -ErrorAction SilentlyContinue
    }

    if ($null -ne $ProjectsHub) {
        if ($null -ne $ProjectsHub.GroupId -and $ProjectsHub.GroupId -ne [guid]::Empty) {
            Write-Host "🗑️ Deleting M365 group associated with '$($ProjectsHub.Title)'"
            if (Remove-Microsoft365GroupPermanently -GroupId $ProjectsHub.GroupId -Title $ProjectsHub.Title) {
                Write-Host "🗃️ The SharePoint site at $($ProjectsHub.Url) will be automatically deleted within 60 minutes"
                $DeletedSiteUrls.Add($ProjectsHub.Url)
            }
        }
        else {
            # A hub installed with -SkipSiteCreation on a site without a group has no group to take the site with it.
            Write-Host "🗑️ Deleting the site $($ProjectsHub.Url), which has no M365 group"
            Remove-PnPTenantSite -Url $ProjectsHub.Url -Force -SkipRecycleBin:$PurgeDeletedSites.IsPresent
            if (-not $PurgeDeletedSites.IsPresent) {
                $DeletedSiteUrls.Add($ProjectsHub.Url)
            }
        }
    }
}
elseif ($IsHub) {
    if ($null -ne $HubSiteDesignId) {
        # The design is deleted below, and a site that joins the hub should not look for it.
        Write-Host "🌘 Removing the default site design of the hub $($ProjectsHub.Url)"
        try {
            Set-PnPHubSite -Identity $ProjectsHub.Url -SiteDesignId ([guid]::Empty) -ErrorAction Stop
        }
        catch {
            Write-Host "`t[WARNING] Failed to remove the default site design of the hub: $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }

    Connect-PnPOnline -Url $ProjectsHub.Url -ClientId $ClientId

    Write-Host "📦 Uninstalling the Project portal apps from the hub $($ProjectsHub.Url)"
    Get-PnPApp -Scope Tenant | Where-Object { (Test-ProsjektportalenApp $_.Title) -and $null -ne $_.InstalledVersion } | ForEach-Object {
        Write-Host "`tUninstalling app $($_.Title)"
        Uninstall-PnPApp -Identity $_.Id -Scope Tenant
    }

    Write-Host "🏠 Giving the hub $($ProjectsHub.Url) a front page that lists the sites in the hub"
    try {
        Set-HubFrontPage
    }
    catch {
        Write-Host "`t[WARNING] Failed to give the hub a new front page: $($_.Exception.Message)" -ForegroundColor Yellow
    }

    Connect-PnPOnline -Url $AdminSiteUrl -ClientId $ClientId
}

Write-Host "📦 Retrieving all Project portal apps from the app catalog site"
Get-PnPApp -Scope Tenant | Where-Object { Test-ProsjektportalenApp $_.Title } | ForEach-Object {
    Write-Host "`tDeleting app $($_.Title)"
    Remove-PnPApp -Identity $_.Id -Scope Tenant
}

if ($FullRemoval.IsPresent) {
    Write-Host "🌲 Deleting all taxonomy terms and termsets under the Prosjektportalen-group"
    Remove-PnPTermGroup -Identity "Prosjektportalen" -Force -ErrorAction SilentlyContinue
}

Write-Host "📜 Retrieving all Prosjektportalen site designs and site scripts"
$SiteDesigns = @(Get-PnPSiteDesign | Where-Object { (Test-ProsjektportalenSiteDesignTitle $_.Title) -or ($null -ne $HubSiteDesignId -and $_.Id -eq $HubSiteDesignId) })

# The scripts of the designs, and by title those no design uses any more
$SiteScriptIdsInDesigns = @($SiteDesigns | ForEach-Object { Get-PnPSiteScript -SiteDesign $_ -ErrorAction SilentlyContinue } | ForEach-Object { "$($_.Id)" })
$SiteScripts = @(Get-PnPSiteScript | Where-Object { $SiteScriptIdsInDesigns -contains "$($_.Id)" -or (Test-ProsjektportalenSiteScriptTitle $_.Title) })

foreach ($SiteDesign in $SiteDesigns) {
    Write-Host "`tDeleting site design $($SiteDesign.Title)"
    Remove-PnPSiteDesign -Identity $SiteDesign.Id -Force
}

foreach ($SiteScript in $SiteScripts) {
    Write-Host "`tDeleting site script $($SiteScript.Title)"
    Remove-PnPSiteScript -Identity $SiteScript.Id -Force
}

Write-Host "🔎 Removing search configuration (unable to remove managed metadata mappings)"
$SearchConfigurationPath = Join-Path $PSScriptRoot "../SearchConfiguration.xml"
if (Test-Path $SearchConfigurationPath) {
    Remove-PnPSearchConfiguration -Path $SearchConfigurationPath -Scope Subscription
}
else {
    Write-Host "`t[WARNING] $SearchConfigurationPath not found. The search configuration is not removed." -ForegroundColor Yellow
}

# TODO: Consider removing managed props via
# Get-PnPSearchConfiguration -Scope Site -OutputFormat ManagedPropertyMappings

if ($DeletedSiteUrls.Count -gt 0) {
    $SitesInRecycleBin = $DeletedSiteUrls.ToArray()
    if ($PurgeDeletedSites.IsPresent) {
        Write-Host "♻️ Waiting up to $PurgeTimeoutMinutes minutes for SharePoint to delete $($SitesInRecycleBin.Count) site(s), to delete them from the recycle bin"
        $SitesInRecycleBin = @(Remove-DeletedSitesFromRecycleBin -SiteUrls $SitesInRecycleBin -TimeoutMinutes $PurgeTimeoutMinutes)
    }
    if ($SitesInRecycleBin.Count -gt 0) {
        Write-Host "[INFO] These sites stay in the SharePoint recycle bin for 93 days, and their URLs cannot be used again until they are gone from it." -ForegroundColor Yellow
        Write-Host "[INFO] Once SharePoint has deleted them (up to 60 minutes for a group's site), delete them from the recycle bin with:" -ForegroundColor Yellow
        $SitesInRecycleBin | ForEach-Object { Write-Host "`tRemove-PnPTenantDeletedSite -Identity $_ -Force" }
    }
}

if (-not $FullRemoval.IsPresent) {
    Write-Host "[INFO] The hub and the project sites are kept. Their pages show an error where a Prosjektportalen web part was, and their Prosjektportalen extensions no longer load."
}
Write-Host "[INFO] The Microsoft Graph permissions approved for the apps ($($GraphPermissionScopes -join ', ')) are kept, since other SharePoint Framework solutions in the tenant can use them."
Write-Host "[INFO] To remove them, see Get-PnPTenantServicePrincipalPermissionGrants and Revoke-PnPTenantServicePrincipalPermission."
Write-Host "🥳 Cleanup complete! Hope you're happy now." -ForegroundColor Green
