#Requires -Version 7.4
<#
.SYNOPSIS
Copies a shielded project's status reports, their files and its archive log from the hub to the
project site, and can then move what the hub has of the project to its recycle bin.

.DESCRIPTION
A project shielded after it was set up (with an extension that shields project data, such as
"Skjerming") keeps what it had on the hub: the setup moves nothing. The project site gets lists of
its own for status reports, their files and the archive log, and the project's pages read only
those. This script copies what the hub has for the project into them, so the project's history
shows on the project site:

  - Status reports in Prosjektstatus whose GtSiteId is the project's site ID, the report series
    ({siteId}-<series>) included. They are copied oldest first, so the status page keeps their
    order: it shows the report with the highest ID first, and a copy gets a new ID.
  - Each report's files in Prosjektstatusvedlegg (Snapshot.png, PersistedSectionDataJson.json and
    any other), in a folder named by the copy's ID, as the project's status page looks for them.
  - Archive log entries in Arkiveringslogg whose GtLogWebUrl is the project's address.

Created, Modified, Author and Editor are kept, on the reports, the files and the entries. A person
the project site cannot find any more is left out, and named.

With -RemoveFromHub the script then moves the hub's reports, their folders of files, the archive log
entries and the project's entry in Prosjekter to the hub's recycle bin, so only those who can read
the project site see them. It does so only when every report, file and entry is on the project
site, and with -Confirm it asks first. Timeline items (Tidslinjeinnhold) stay on the hub, since a
shielded project cannot have them: they are counted, and lose their link to the project when its
entry in Prosjekter goes.

Run it right after the project is shielded, before anyone makes a status report on it: it stops if
the project's list has reports that are not copies from the hub, as copies made after them would
show as the newest. A value in a column the project's list does not have stops it too, before
anything is copied: run the setup wizard on the project again, which adds the hub list's columns,
or run with -IgnoreMissingColumns to leave those values out. A second run copies only what is
missing: a report or an entry is known by its Created time and its title, a file by its name in
the folder of its report's copy. A copy that fails halfway goes to the project's recycle bin, and
the script stops and says why.

The script is in the Scripts folder of the release package, beside the scripts it uses. Run it with
-WhatIf first.

.PARAMETER HubUrl
The hub's URL.

.PARAMETER ProjectUrl
The shielded project's URL.

.PARAMETER ClientId
The Entra app to sign in with, as for Install.ps1.

.PARAMETER SkipLoadingBundle
Use the PnP.PowerShell already loaded in the session instead of the package's, as for Install.ps1.

.PARAMETER IgnoreMissingColumns
Copy without the values of columns the project's list does not have.

.PARAMETER RemoveFromHub
After the copy, move what the hub has of the project to the hub's recycle bin.

.EXAMPLE
./Scripts/MoveShieldedProjectData.ps1 -HubUrl https://contoso.sharepoint.com/sites/pp -ProjectUrl https://contoso.sharepoint.com/sites/project1 -WhatIf

.EXAMPLE
./Scripts/MoveShieldedProjectData.ps1 -HubUrl https://contoso.sharepoint.com/sites/pp -ProjectUrl https://contoso.sharepoint.com/sites/project1 -RemoveFromHub
#>
[CmdletBinding(SupportsShouldProcess = $true)]
param(
    [Parameter(Mandatory = $true, HelpMessage = "The hub's URL")]
    [string]$HubUrl,
    [Parameter(Mandatory = $true, HelpMessage = "The shielded project's URL")]
    [string]$ProjectUrl,
    [Parameter(Mandatory = $false, HelpMessage = "The Entra app to sign in with, as for Install.ps1")]
    [string]$ClientId = "da6c31a6-b557-4ac3-9994-7315da06ea3a",
    [Parameter(Mandatory = $false, HelpMessage = "Use the PnP.PowerShell already loaded in the session")]
    [switch]$SkipLoadingBundle,
    [Parameter(Mandatory = $false, HelpMessage = "Copy without the values of columns the project's list does not have")]
    [switch]$IgnoreMissingColumns,
    [Parameter(Mandatory = $false, HelpMessage = "After the copy, move what the hub has of the project to its recycle bin")]
    [switch]$RemoveFromHub
)

$ErrorActionPreference = "Stop"

# Columns never copied as values: the content type is chosen when the copy is made, attachments on
# the item are not copied (the project's list takes none), and Created, Modified, Author and Editor
# are written after the item is made, with -UpdateType UpdateOverwriteVersion.
$SystemColumns = @("ContentType", "Attachments", "Created", "Modified", "Author", "Editor")

#region Helpers
function Get-ItemValue {
    # A column's value, or $null when the item has no such column.
    param($Item, [string]$Name)
    if ($null -ne $Item -and $Item.FieldValues.ContainsKey($Name)) { return $Item.FieldValues[$Name] }
    return $null
}

function ConvertTo-UtcDate {
    # Get-PnPListItem gives SharePoint's times in UTC; one with no kind is taken as UTC, not as this
    # machine's. Get-PnPFile -AsListItem gives them in the site's time zone with no kind, so it is
    # never used for times.
    param($Value)
    if ($null -eq $Value) { return $null }
    $Date = [datetime]$Value
    if ($Date.Kind -eq [System.DateTimeKind]::Unspecified) { return [datetime]::SpecifyKind($Date, [System.DateTimeKind]::Utc) }
    return $Date.ToUniversalTime()
}

function Get-CopyKey {
    # What a copy shares with its original: Created to the second, and the title.
    param($Item)
    $Created = ConvertTo-UtcDate (Get-ItemValue $Item "Created")
    $Stamp = if ($null -ne $Created) { $Created.ToString("yyyy-MM-ddTHH:mm:ss") } else { "" }
    return "$Stamp|$(Get-ItemValue $Item 'Title')"
}

function Get-ContentTypeIdText {
    # A content type ID as text, from a content type's Id or an item's ContentTypeId.
    param($Value)
    if ($null -eq $Value) { return "" }
    if ($Value.PSObject.Properties["StringValue"]) { return "$($Value.StringValue)" }
    return "$Value"
}

function Test-SameUrl {
    # Whether two URLs are the same but for a slash at the end.
    param([string]$A, [string]$B)
    return "$A".TrimEnd('/') -eq "$B".TrimEnd('/')
}

function Get-SiteRelativeUrl {
    # A list's folder relative to its site, as Add-PnPFile and Remove-PnPFolder take it.
    param($List, $Web)
    return $List.RootFolder.ServerRelativeUrl.Substring($Web.ServerRelativeUrl.TrimEnd('/').Length).TrimStart('/')
}

function Get-CopyColumns {
    # A list's columns a value is copied to or from: its own and Title, none read only. A managed
    # metadata column's hidden note and TaxCatchAll follow from the column itself.
    param($Fields)
    return @($Fields | Where-Object {
            -not $_.ReadOnlyField -and
            ((-not $_.FromBaseType) -or $_.InternalName -eq "Title") -and
            $_.InternalName -notin $SystemColumns -and
            $_.TypeAsString -notin @("Computed", "Calculated") -and
            $_.InternalName -notlike "TaxCatchAll*" -and
            -not ($_.Hidden -and $_.TypeAsString -eq "Note")
        })
}

function Stop-OrWarn {
    # Stops the script, or under -WhatIf tells that a real run stops here and goes on.
    param([string[]]$Lines)
    if ($WhatIfPreference) {
        Write-Host "[WARNING] A real run stops here:" -ForegroundColor Yellow
        $Lines | ForEach-Object { Write-Host "         $_" -ForegroundColor Yellow }
        return
    }
    Write-Host "[ERROR] $($Lines[0])" -ForegroundColor Red
    $Lines | Select-Object -Skip 1 | ForEach-Object { Write-Host "         $_" -ForegroundColor Red }
    exit 1
}

$script:UserCache = @{}
$script:UsersNotFound = [System.Collections.Generic.HashSet[string]]::new()
function Resolve-ProjectUser {
    # The person's login on the project site, or $null when the site cannot find them.
    param($UserValue)
    if ($null -eq $UserValue) { return $null }
    $Name = if ($UserValue.Email) { $UserValue.Email } else { $UserValue.LookupValue }
    if ([string]::IsNullOrEmpty($Name)) { return $null }
    if ($script:UserCache.ContainsKey($Name)) { return $script:UserCache[$Name] }
    $Login = $null
    if ($WhatIfPreference) {
        # Ensuring a person adds them to the site's user list: under -WhatIf the name stands in.
        $Login = $Name
    }
    else {
        try { $Login = (New-PnPUser -LoginName $Name -Connection $ProjectConnection).LoginName }
        catch { [void]$script:UsersNotFound.Add($Name) }
    }
    $script:UserCache[$Name] = $Login
    return $Login
}

function Get-CopyValues {
    # The item's values for the project's list, by column type. Lookups point into the hub's lists
    # and are left out; so are people the project site cannot find.
    param($Item, $Columns)
    $Values = @{}
    $LeftOut = [System.Collections.Generic.List[string]]::new()
    foreach ($Column in $Columns) {
        $Value = Get-ItemValue $Item $Column.InternalName
        if ($null -eq $Value -or ($Value -is [string] -and $Value -eq "")) { continue }
        switch ($Column.TypeAsString) {
            "User" {
                $Login = Resolve-ProjectUser $Value
                if ($Login) { $Values[$Column.InternalName] = $Login } else { $LeftOut.Add($Column.InternalName) }
            }
            "UserMulti" {
                # Typed: PnP reads each person of the array as a string, and a person from a pipeline is
                # a PSObject, which it reads as no one ("Cannot find the specified user .").
                $Logins = [string[]]@(@($Value) | ForEach-Object { Resolve-ProjectUser $_ } | Where-Object { $_ })
                if ($Logins.Count -gt 0) { $Values[$Column.InternalName] = $Logins }
                if ($Logins.Count -lt @($Value).Count) { $LeftOut.Add($Column.InternalName) }
            }
            { $_ -in @("Lookup", "LookupMulti") } { $LeftOut.Add($Column.InternalName) }
            "TaxonomyFieldType" { $Values[$Column.InternalName] = "$($Value.TermGuid)" }
            "TaxonomyFieldTypeMulti" { $Values[$Column.InternalName] = @(@($Value) | ForEach-Object { "$($_.TermGuid)" }) }
            "URL" { $Values[$Column.InternalName] = "$($Value.Url), $($Value.Description)" }
            "MultiChoice" { $Values[$Column.InternalName] = @($Value) }
            "DateTime" { $Values[$Column.InternalName] = ConvertTo-UtcDate $Value }
            default { $Values[$Column.InternalName] = $Value }
        }
    }
    return [PSCustomObject]@{ Values = $Values; LeftOut = $LeftOut }
}

function Set-SystemValues {
    # Created, Modified, Author and Editor as on the original, without a new version.
    param([string]$ListTitle, [int]$Id, $Source)
    $Values = @{
        "Created"  = ConvertTo-UtcDate (Get-ItemValue $Source "Created")
        "Modified" = ConvertTo-UtcDate (Get-ItemValue $Source "Modified")
    }
    foreach ($Name in "Author", "Editor") {
        $Login = Resolve-ProjectUser (Get-ItemValue $Source $Name)
        if ($Login) { $Values[$Name] = $Login }
    }
    Set-PnPListItem -List $ListTitle -Identity $Id -Values $Values -UpdateType UpdateOverwriteVersion -Connection $ProjectConnection | Out-Null
}

function Stop-HalfCopy {
    # A copy that failed half made goes to the project's recycle bin, so the next run copies the
    # original again instead of stopping at a report it takes as made on the project.
    param([string]$ListTitle, [int]$Id, [string]$Label, $ErrorRecord)
    Remove-PnPListItem -List $ListTitle -Identity $Id -Recycle -Force -Connection $ProjectConnection | Out-Null
    Write-Host "[ERROR] $Label could not be copied: $($ErrorRecord.Exception.Message)" -ForegroundColor Red
    Write-Host "         The half-made copy (ID $Id) went to the project's recycle bin. Correct the cause and run the script again." -ForegroundColor Red
    exit 1
}

function Stop-HalfFile {
    # A file copied without its times and people goes to the project's recycle bin, so the next run
    # copies it again instead of taking it for done.
    param([string]$ServerRelativeUrl, [string]$Label, $ErrorRecord)
    Remove-PnPFile -ServerRelativeUrl $ServerRelativeUrl -Recycle -Force -Connection $ProjectConnection | Out-Null
    Write-Host "[ERROR] $Label could not be copied: $($ErrorRecord.Exception.Message)" -ForegroundColor Red
    Write-Host "         The half-made copy went to the project's recycle bin. Correct the cause and run the script again." -ForegroundColor Red
    exit 1
}

function Get-LibraryFiles {
    # The files of a status files library, by the folder they lie in (a report's ID), read from the
    # library's own items. A folder that is not there has no entry. A read that fails stops the
    # script: a library that could not be read must never pass as one without files, least of all
    # before the hub's copies are removed.
    param([string]$ListTitle, $List, $Connection)
    $Root = $List.RootFolder.ServerRelativeUrl.TrimEnd('/')
    $Files = @{}
    foreach ($Item in @(Get-PnPListItem -List $ListTitle -PageSize 500 -Connection $Connection)) {
        if ("$(Get-ItemValue $Item 'FSObjType')" -ne "0") { continue }
        $Folder = "$(Get-ItemValue $Item 'FileDirRef')"
        if (-not $Folder.StartsWith("$Root/", [System.StringComparison]::OrdinalIgnoreCase)) { continue }
        $Name = $Folder.Substring($Root.Length + 1)
        if ($Name.Contains('/')) { continue }
        if (-not $Files.ContainsKey($Name)) { $Files[$Name] = [System.Collections.Generic.List[object]]::new() }
        $Files[$Name].Add($Item)
    }
    return $Files
}

function Get-FilesIn {
    # A folder's files, from Get-LibraryFiles, or none.
    param($LibraryFiles, $FolderName)
    if ($LibraryFiles.ContainsKey("$FolderName")) { return @($LibraryFiles["$FolderName"]) }
    return @()
}
#endregion

#region The package, PnP.PowerShell and the sign-in
. $PSScriptRoot/SharedFunctions.ps1
. $PSScriptRoot/Resources.ps1

Write-Host "########################################################" -ForegroundColor Cyan
Write-Host "### A shielded project's data from the hub to its site ####" -ForegroundColor Cyan
if ($WhatIfPreference) {
    Write-Host "### -WhatIf: nothing is changed ####" -ForegroundColor Cyan
}
Write-Host "########################################################" -ForegroundColor Cyan

$RequiredPnPVersion = Get-PnPVersion
$PnPVersion = if ($SkipLoadingBundle.IsPresent) {
    (Get-Command Connect-PnPOnline -ErrorAction SilentlyContinue).Version
}
else {
    LoadBundle -Version $RequiredPnPVersion
}
if ($null -eq $PnPVersion -or $PnPVersion -lt $RequiredPnPVersion) {
    Write-Host "[ERROR] PnP.PowerShell v$RequiredPnPVersion or newer is needed. Extract the whole release archive, or install the module and run with -SkipLoadingBundle:" -ForegroundColor Red
    Write-Host "        Install-Module -Name PnP.PowerShell -Scope CurrentUser -RequiredVersion $RequiredPnPVersion" -ForegroundColor Red
    exit 1
}
Write-Host "[INFO] Loaded PnP.PowerShell v$PnPVersion"

$HubUrl = $HubUrl.TrimEnd('/')
$ProjectUrl = $ProjectUrl.TrimEnd('/')
Write-Host "[INFO] Signing in to [$HubUrl] and [$ProjectUrl]. A browser window may open for the sign-in: use the right browser profile."
$HubConnection = Connect-PnPOnline -Url $HubUrl -ClientId $ClientId -ReturnConnection -ErrorAction Stop -WarningAction Ignore
$ProjectConnection = Connect-PnPOnline -Url $ProjectUrl -ClientId $ClientId -ReturnConnection -ErrorAction Stop -WarningAction Ignore
#endregion

#region The hub and the project
$HubWeb = Get-PnPWeb -Includes Language, ServerRelativeUrl -Connection $HubConnection
$LanguageCode = @{ 1044 = "no-NB"; 1033 = "en-US" }[[int]$HubWeb.Language]
if ($null -eq $LanguageCode) {
    Write-Host "[ERROR] The hub's language ($($HubWeb.Language)) is neither Norwegian (1044) nor English (1033)" -ForegroundColor Red
    exit 1
}
Initialize-Resources -LanguageCode $LanguageCode
$StatusTitle = Get-Resource -Name "Lists_ProjectStatus_Title"
$FilesTitle = Get-Resource -Name "Lists_ProjectStatusAttachments_Title"
$ArchiveTitle = Get-Resource -Name "Lists_ArchiveLog_Title"
$ProjectsTitle = Get-Resource -Name "Lists_Projects_Title"
$TimelineTitle = Get-Resource -Name "Lists_TimelineContent_Title"

$HubSite = Get-PnPSite -Includes Id -Connection $HubConnection
$ProjectSite = Get-PnPSite -Includes Id, HubSiteId -Connection $ProjectConnection
$ProjectWeb = Get-PnPWeb -Includes ServerRelativeUrl, Url -Connection $ProjectConnection
$SiteId = $ProjectSite.Id.ToString().ToLowerInvariant()
if ($ProjectSite.HubSiteId -ne $HubSite.Id) {
    Write-Host "[ERROR] [$ProjectUrl] is not joined to the hub [$HubUrl]" -ForegroundColor Red
    exit 1
}

$HubLists = @{}
foreach ($Title in $StatusTitle, $FilesTitle, $ArchiveTitle, $ProjectsTitle) {
    $HubLists[$Title] = Get-PnPList -Identity $Title -Includes RootFolder -Connection $HubConnection
}
$ProjectLists = @{}
foreach ($Title in $StatusTitle, $FilesTitle, $ArchiveTitle) {
    $ProjectLists[$Title] = Get-PnPList -Identity $Title -Includes RootFolder -Connection $ProjectConnection
}
if ($null -eq $ProjectLists[$StatusTitle]) {
    Write-Host "[ERROR] [$ProjectUrl] is not shielded: it has no list [$StatusTitle]. Run the setup wizard with the extension that shields project data first." -ForegroundColor Red
    exit 1
}
if ($null -eq $ProjectLists[$FilesTitle] -or $null -eq $ProjectLists[$ArchiveTitle]) {
    Write-Host "[ERROR] The shielding of [$ProjectUrl] is not complete: [$FilesTitle] or [$ArchiveTitle] is missing. Run the setup wizard on the project again." -ForegroundColor Red
    exit 1
}
Write-Host "[INFO] The project's site ID is $SiteId"
#endregion

#region What the hub has of the project, and what the project has
# The whole lists are read page by page: GtSiteId need not be indexed, and a filter on a column
# that is not indexed fails on a list over 5000 items.
$HubReports = @(Get-PnPListItem -List $StatusTitle -PageSize 500 -Connection $HubConnection | Where-Object {
        $Value = "$(Get-ItemValue $_ 'GtSiteId')"
        $Value -eq $SiteId -or $Value -like "$SiteId-*"
    } | Sort-Object { $_.Id })
$HubEntries = @(Get-PnPListItem -List $ArchiveTitle -PageSize 500 -Connection $HubConnection | Where-Object {
        Test-SameUrl (Get-ItemValue $_ "GtLogWebUrl") $ProjectWeb.Url
    } | Sort-Object { $_.Id })
$HubProjectEntry = @(Get-PnPListItem -List $ProjectsTitle -PageSize 500 -Connection $HubConnection | Where-Object {
        "$(Get-ItemValue $_ 'GtSiteId')" -eq $SiteId
    }) | Select-Object -First 1
$TimelineItems = @()
if ($null -ne $HubProjectEntry) {
    $TimelineList = Get-PnPList -Identity $TimelineTitle -Connection $HubConnection
    if ($null -ne $TimelineList) {
        $TimelineItems = @(Get-PnPListItem -List $TimelineTitle -PageSize 500 -Connection $HubConnection | Where-Object {
                (Get-ItemValue $_ "GtSiteIdLookup").LookupId -eq $HubProjectEntry.Id
            })
    }
}
$ProjectReports = @(Get-PnPListItem -List $StatusTitle -PageSize 500 -Connection $ProjectConnection)
$ProjectEntries = @(Get-PnPListItem -List $ArchiveTitle -PageSize 500 -Connection $ProjectConnection)

$HubReportKeys = [System.Collections.Generic.HashSet[string]]::new([string[]]@($HubReports | ForEach-Object { Get-CopyKey $_ }))
$CopiedReports = @{}
foreach ($Report in $ProjectReports) { $CopiedReports[(Get-CopyKey $Report)] = $Report }
$CopiedEntries = @{}
foreach ($Entry in $ProjectEntries) { $CopiedEntries[(Get-CopyKey $Entry)] = $Entry }
$ReportsToCopy = @($HubReports | Where-Object { -not $CopiedReports.ContainsKey((Get-CopyKey $_)) })
$EntriesToCopy = @($HubEntries | Where-Object { -not $CopiedEntries.ContainsKey((Get-CopyKey $_)) })
$NewProjectReports = @($ProjectReports | Where-Object { -not $HubReportKeys.Contains((Get-CopyKey $_)) })

Write-Host "[INFO] The hub has $($HubReports.Count) status report(s) of the project in [$StatusTitle], $($ReportsToCopy.Count) not on the project yet"
Write-Host "[INFO] The hub has $($HubEntries.Count) archive log entry(ies) of the project in [$ArchiveTitle], $($EntriesToCopy.Count) not on the project yet"
if ($null -ne $HubProjectEntry) {
    Write-Host "[INFO] The project has an entry in the hub's [$ProjectsTitle] (ID $($HubProjectEntry.Id)), and $($TimelineItems.Count) timeline item(s) in [$TimelineTitle]"
}
if ($ReportsToCopy.Count -gt 0 -and $NewProjectReports.Count -gt 0) {
    Stop-OrWarn @(
        "The project's [$StatusTitle] has $($NewProjectReports.Count) report(s) made on the project ($(($NewProjectReports | ForEach-Object { $_.Id }) -join ', ')).",
        "The status page shows the report with the highest ID first, so copies made now would show as newer than them.",
        "Copy before anyone makes a report on a shielded project.",
        "If a listed report is a half-made copy from a run that was interrupted, delete it and run again."
    )
}
$WithItemAttachments = @($ReportsToCopy | Where-Object { (Get-ItemValue $_ "Attachments") -eq $true })
if ($WithItemAttachments.Count -gt 0) {
    Write-Host "[WARNING] $($WithItemAttachments.Count) report(s) have attachments on the item itself ($(($WithItemAttachments | ForEach-Object { $_.Id }) -join ', ')). The project's list takes none, and the status page shows none: they are not copied, and stay on the hub until the report is removed." -ForegroundColor Yellow
}
#endregion

#region The columns
$StatusColumns = Get-CopyColumns (Get-PnPField -List $StatusTitle -Connection $ProjectConnection)
$ArchiveColumns = Get-CopyColumns (Get-PnPField -List $ArchiveTitle -Connection $ProjectConnection)
$HubStatusColumns = Get-CopyColumns (Get-PnPField -List $StatusTitle -Connection $HubConnection)
$HubArchiveColumns = Get-CopyColumns (Get-PnPField -List $ArchiveTitle -Connection $HubConnection)
$Missing = [System.Collections.Generic.List[string]]::new()
foreach ($Pair in @(
        @{ Items = $ReportsToCopy; HubColumns = $HubStatusColumns; Columns = $StatusColumns; List = $StatusTitle },
        @{ Items = $EntriesToCopy; HubColumns = $HubArchiveColumns; Columns = $ArchiveColumns; List = $ArchiveTitle })) {
    $Names = @($Pair.Columns | ForEach-Object { $_.InternalName })
    foreach ($Column in $Pair.HubColumns | Where-Object { $_.InternalName -notin $Names }) {
        $InUse = @($Pair.Items | Where-Object {
                $Value = Get-ItemValue $_ $Column.InternalName
                $null -ne $Value -and -not ($Value -is [string] -and $Value -eq "")
            }).Count
        if ($InUse -gt 0) { $Missing.Add("[$($Pair.List)] $($Column.InternalName) ($($Column.Title), $InUse item(s))") }
    }
}
if ($Missing.Count -gt 0) {
    if ($IgnoreMissingColumns.IsPresent) {
        Write-Host "[WARNING] The project's lists lack columns that have values on the hub, and these values are left out (-IgnoreMissingColumns):" -ForegroundColor Yellow
        $Missing | ForEach-Object { Write-Host "         $_" -ForegroundColor Yellow }
    }
    else {
        Stop-OrWarn (@("The project's lists lack columns that have values on the hub:") + @($Missing) + @(
                "Run the setup wizard on the project again, which adds the hub list's columns, and then this script.",
                "Or run with -IgnoreMissingColumns to leave these values out."))
    }
}

# A report gets the content type it has on the hub when the project's list has one of that name.
$HubContentTypes = @{}
Get-PnPContentType -List $StatusTitle -Connection $HubConnection | ForEach-Object { $HubContentTypes[(Get-ContentTypeIdText $_.Id)] = $_.Name }
$ProjectContentTypes = @(Get-PnPContentType -List $StatusTitle -Connection $ProjectConnection | ForEach-Object { $_.Name })
#endregion

#region Copy the status reports
$HubFilesFolder = Get-SiteRelativeUrl $HubLists[$FilesTitle] $HubWeb
$ProjectFilesFolder = Get-SiteRelativeUrl $ProjectLists[$FilesTitle] $ProjectWeb
$HubFiles = Get-LibraryFiles $FilesTitle $HubLists[$FilesTitle] $HubConnection
$LeftOutColumns = [System.Collections.Generic.HashSet[string]]::new()
# The ID of each hub report's copy, by the report's ID: the copies the project had, and those made now.
$CopyIds = @{}
foreach ($Report in $HubReports) {
    $Copy = $CopiedReports[(Get-CopyKey $Report)]
    if ($null -ne $Copy) { $CopyIds["$($Report.Id)"] = $Copy.Id }
}
foreach ($Report in $ReportsToCopy) {
    $Files = @(Get-FilesIn $HubFiles $Report.Id)
    $Label = "[$(Get-ItemValue $Report 'Title')] (hub ID $($Report.Id), $(Get-ItemValue $Report 'GtSiteId'), $($Files.Count) file(s))"
    if (-not $PSCmdlet.ShouldProcess("[$StatusTitle] on the project", "Copy the report $Label")) { continue }
    $Copy = Get-CopyValues $Report $StatusColumns
    $Copy.LeftOut | ForEach-Object { [void]$LeftOutColumns.Add("[$StatusTitle] $_") }
    $ContentTypeName = $HubContentTypes[(Get-ContentTypeIdText (Get-ItemValue $Report 'ContentTypeId'))]
    # The values go on in a step of their own: with a content type, Add-PnPListItem makes the item
    # before it sets them, and a copy that failed there would show as the project's newest report.
    $NewItem = if ($ContentTypeName -and $ContentTypeName -in $ProjectContentTypes) {
        Add-PnPListItem -List $StatusTitle -ContentType $ContentTypeName -Connection $ProjectConnection
    }
    else {
        Add-PnPListItem -List $StatusTitle -Connection $ProjectConnection
    }
    try {
        Set-PnPListItem -List $StatusTitle -Identity $NewItem.Id -Values $Copy.Values -UpdateType UpdateOverwriteVersion -Connection $ProjectConnection | Out-Null
        Set-SystemValues -ListTitle $StatusTitle -Id $NewItem.Id -Source $Report
    }
    catch { Stop-HalfCopy $StatusTitle $NewItem.Id "The report $Label" $_ }
    $CopyIds["$($Report.Id)"] = $NewItem.Id
    Write-Host "[SUCCESS] Copied the report $Label as ID $($NewItem.Id)" -ForegroundColor Green
}
#endregion

#region Copy the reports' files
# In a pass of its own over every report that has a copy, also the copies of an earlier run: a run
# that stopped at a file is completed by the next. A file is known by its name in the copy's folder.
$ProjectFiles = Get-LibraryFiles $FilesTitle $ProjectLists[$FilesTitle] $ProjectConnection
foreach ($Report in $HubReports) {
    if (-not $CopyIds.ContainsKey("$($Report.Id)")) { continue }
    $CopyId = $CopyIds["$($Report.Id)"]
    $Have = @(Get-FilesIn $ProjectFiles $CopyId | ForEach-Object { Get-ItemValue $_ "FileLeafRef" })
    $Copied = 0
    foreach ($File in @(Get-FilesIn $HubFiles $Report.Id)) {
        $Name = Get-ItemValue $File "FileLeafRef"
        if ($Name -in $Have) { continue }
        $Label = "[$Name] of the report [$(Get-ItemValue $Report 'Title')] (hub ID $($Report.Id))"
        if (-not $PSCmdlet.ShouldProcess("[$FilesTitle] on the project", "Copy the file $Label")) { continue }
        $Stream = Get-PnPFile -Url (Get-ItemValue $File "FileRef") -AsMemoryStream -Connection $HubConnection
        $Stream.Position = 0
        $Added = Add-PnPFile -Folder "$ProjectFilesFolder/$CopyId" -FileName $Name -Stream $Stream -Connection $ProjectConnection
        try {
            # The original's times are those of its item as the library's list gives it: read through
            # the file, they are in the site's time zone (see ConvertTo-UtcDate).
            $AddedItem = Get-PnPFile -Url $Added.ServerRelativeUrl -AsListItem -Connection $ProjectConnection
            Set-SystemValues -ListTitle $FilesTitle -Id $AddedItem.Id -Source $File
        }
        catch { Stop-HalfFile $Added.ServerRelativeUrl "The file $Label" $_ }
        $Copied++
    }
    if ($Copied -gt 0) {
        Write-Host "[SUCCESS] Copied $Copied file(s) of the report [$(Get-ItemValue $Report 'Title')] (hub ID $($Report.Id)) to the folder of its copy (ID $CopyId)" -ForegroundColor Green
    }
}
#endregion

#region Copy the archive log
foreach ($Entry in $EntriesToCopy) {
    $Label = "[$(Get-ItemValue $Entry 'Title')] (hub ID $($Entry.Id))"
    if (-not $PSCmdlet.ShouldProcess("[$ArchiveTitle] on the project", "Copy the entry $Label")) { continue }
    $Copy = Get-CopyValues $Entry $ArchiveColumns
    $Copy.LeftOut | ForEach-Object { [void]$LeftOutColumns.Add("[$ArchiveTitle] $_") }
    $NewItem = Add-PnPListItem -List $ArchiveTitle -Values $Copy.Values -Connection $ProjectConnection
    try { Set-SystemValues -ListTitle $ArchiveTitle -Id $NewItem.Id -Source $Entry }
    catch { Stop-HalfCopy $ArchiveTitle $NewItem.Id "The archive log entry $Label" $_ }
    Write-Host "[SUCCESS] Copied the archive log entry $Label as ID $($NewItem.Id)" -ForegroundColor Green
}
if ($LeftOutColumns.Count -gt 0) {
    Write-Host "[WARNING] Left out of some copies: lookups into the hub's lists, and people the project site could not find:" -ForegroundColor Yellow
    $LeftOutColumns | ForEach-Object { Write-Host "         $_" -ForegroundColor Yellow }
}
if ($script:UsersNotFound.Count -gt 0) {
    Write-Host "[WARNING] People the project site could not find, left out (the copy has the account running the script as its author instead): $(($script:UsersNotFound | Sort-Object) -join ', ')" -ForegroundColor Yellow
}
#endregion

#region Check the copies, and move the hub's copies to its recycle bin
$HubCopies = "$($HubReports.Count) report(s) with their files, $($HubEntries.Count) archive log entry(ies)$(if ($null -ne $HubProjectEntry) { " and the project's entry in [$ProjectsTitle]" })"
if ($WhatIfPreference) {
    if ($RemoveFromHub.IsPresent) {
        Write-Host "[INFO] -RemoveFromHub: once every report, file and entry is on the project, the hub's $HubCopies go to the hub's recycle bin"
    }
    Write-Host "[INFO] Nothing was changed (-WhatIf)"
    exit 0
}

$ProjectReports = @(Get-PnPListItem -List $StatusTitle -PageSize 500 -Connection $ProjectConnection)
$ProjectEntries = @(Get-PnPListItem -List $ArchiveTitle -PageSize 500 -Connection $ProjectConnection)
$CopiedReports = @{}
foreach ($Report in $ProjectReports) { $CopiedReports[(Get-CopyKey $Report)] = $Report }
$CopiedEntries = @{}
foreach ($Entry in $ProjectEntries) { $CopiedEntries[(Get-CopyKey $Entry)] = $Entry }
# Both libraries are read again: what is removed below is what the hub has now.
$HubFiles = Get-LibraryFiles $FilesTitle $HubLists[$FilesTitle] $HubConnection
$ProjectFiles = Get-LibraryFiles $FilesTitle $ProjectLists[$FilesTitle] $ProjectConnection
$Problems = [System.Collections.Generic.List[string]]::new()
foreach ($Report in $HubReports) {
    $Copy = $CopiedReports[(Get-CopyKey $Report)]
    if ($null -eq $Copy) { $Problems.Add("the report [$(Get-ItemValue $Report 'Title')] (hub ID $($Report.Id)) is not on the project"); continue }
    $Have = @(Get-FilesIn $ProjectFiles $Copy.Id | ForEach-Object { Get-ItemValue $_ "FileLeafRef" })
    foreach ($File in @(Get-FilesIn $HubFiles $Report.Id) | Where-Object { (Get-ItemValue $_ "FileLeafRef") -notin $Have }) {
        $Problems.Add("the file [$(Get-ItemValue $File 'FileLeafRef')] of the report [$(Get-ItemValue $Report 'Title')] (hub ID $($Report.Id)) is not on the project")
    }
}
foreach ($Entry in $HubEntries | Where-Object { -not $CopiedEntries.ContainsKey((Get-CopyKey $_)) }) {
    $Problems.Add("the archive log entry [$(Get-ItemValue $Entry 'Title')] (hub ID $($Entry.Id)) is not on the project")
}
if ($Problems.Count -gt 0) {
    Write-Host "[ERROR] Not everything is on the project, so nothing is removed from the hub:" -ForegroundColor Red
    $Problems | ForEach-Object { Write-Host "         $_" -ForegroundColor Red }
    exit 1
}
Write-Host "[SUCCESS] Every report, file and archive log entry the hub has of the project is on the project" -ForegroundColor Green

if (-not $RemoveFromHub.IsPresent) {
    Write-Host "[INFO] The hub keeps its copies, readable by everyone who reads the hub. Run again with -RemoveFromHub to move them to the hub's recycle bin."
    exit 0
}
if (-not $PSCmdlet.ShouldProcess("[$HubUrl]", "Move what the hub has of the project to its recycle bin: $HubCopies")) {
    Write-Host "[INFO] Nothing was removed from the hub"
    exit 0
}
foreach ($Report in $HubReports) {
    # The files go first, then their folder, then the report: a run that stops keeps the report, so
    # the next run finds it. A site under a retention policy will not delete a folder with files
    # in it ("You must delete all the items in this folder before you can delete the folder").
    $Files = @(Get-FilesIn $HubFiles $Report.Id)
    foreach ($File in $Files) {
        Remove-PnPFile -ServerRelativeUrl (Get-ItemValue $File "FileRef") -Recycle -Force -Connection $HubConnection | Out-Null
    }
    if ($Files.Count -gt 0) {
        try {
            Remove-PnPFolder -Name "$($Report.Id)" -Folder $HubFilesFolder -Recycle -Force -Connection $HubConnection | Out-Null
        }
        catch {
            Write-Host "[WARNING] The empty folder [$HubFilesFolder/$($Report.Id)] stays on the hub: $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }
    Remove-PnPListItem -List $StatusTitle -Identity $Report.Id -Recycle -Force -Connection $HubConnection | Out-Null
}
foreach ($Entry in $HubEntries) {
    Remove-PnPListItem -List $ArchiveTitle -Identity $Entry.Id -Recycle -Force -Connection $HubConnection | Out-Null
}
if ($null -ne $HubProjectEntry) {
    Remove-PnPListItem -List $ProjectsTitle -Identity $HubProjectEntry.Id -Recycle -Force -Connection $HubConnection | Out-Null
}
Write-Host "[SUCCESS] Moved $HubCopies to the hub's recycle bin" -ForegroundColor Green
if ($TimelineItems.Count -gt 0) {
    Write-Host "[WARNING] $($TimelineItems.Count) timeline item(s) of the project stay in the hub's [$TimelineTitle], without their link to the project" -ForegroundColor Yellow
}
#endregion
