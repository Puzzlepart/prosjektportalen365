<#
.SYNOPSIS
Moves an idea process's ideas from Idéregistrering and Idébehandling to one idea list

.DESCRIPTION
From Prosjektportalen 1.16 each idea process keeps its ideas in one list, which the idea module
reads and writes. An upgraded hub keeps its ideas in the two old lists, without their list
commands, until an administrator runs this script.

The script moves one idea process. Each registration row becomes one row in the target list, with
its processing row's values on the same row; on a column both rows have, the processing row's
value wins when it is set. It keeps created, created by, modified and modified by, and copies every
column the target has with the same internal name, the customer's own included; it reports the
columns the target lacks before it copies anything. It deletes nothing: the old lists stay as an
archive. When every idea is moved, the process's row in Idékonfigurasjon names the target, and the
idea module shows the ideas.

A run that stops can be run again: an idea already moved is known by its created time, author and
title, and a row a run made but could not finish is finished from that run's log. Each run writes
a log of the old ids and the new.

Run it from the release package, first with -WhatIf. The wiki page Idemodulen tells how.

.PARAMETER Url
The hub's URL

.PARAMETER Process
The idea process to move, by its title in Idékonfigurasjon. Without it, the hub's only process
whose ideas are in two lists.

.PARAMETER TargetList
The list to move the ideas to, by its title. Without it, the list «Ideer» (Ideas), which the
upgrade made. A further process needs a list of its own, made by hand first.

.PARAMETER LogFolder
Where the log is written, and where an earlier run's log is read: the current folder by default

.PARAMETER ClientId
The Entra ID application the sign-in uses, as for Install.ps1

.PARAMETER WhatIf
Reads and tells what the move would do, and writes nothing to SharePoint

.EXAMPLE
.\Scripts\Move-IdeasToIdeaList.ps1 -Url https://contoso.sharepoint.com/sites/pp365 -WhatIf

.EXAMPLE
.\Scripts\Move-IdeasToIdeaList.ps1 -Url https://contoso.sharepoint.com/sites/pp365 -Process "Innovasjon" -TargetList "Innovasjonsideer"
#>
Param(
    [Parameter(Mandatory = $true, HelpMessage = "The hub's URL")]
    [string]$Url,
    [Parameter(Mandatory = $false, HelpMessage = "The idea process to move, by its title in Idékonfigurasjon")]
    [string]$Process,
    [Parameter(Mandatory = $false, HelpMessage = "The list to move the ideas to, by its title")]
    [string]$TargetList,
    [Parameter(Mandatory = $false, HelpMessage = "Where the log is written and earlier logs are read")]
    [string]$LogFolder = (Get-Location).Path,
    [Parameter(Mandatory = $false, HelpMessage = "The Entra ID application the sign-in uses")]
    [string]$ClientId = "da6c31a6-b557-4ac3-9994-7315da06ea3a",
    [Parameter(Mandatory = $false, HelpMessage = "Tell what the move would do, and write nothing")]
    [switch]$WhatIf
)

$ErrorActionPreference = "Stop"
. "$PSScriptRoot/SharedFunctions.ps1"
. "$PSScriptRoot/Resources.ps1"

# The content type «Idé», by its id, which a list's copy of it starts with.
$IdeaContentTypeId = "0x010051B3FDFBBF5B45AFA27CB969EF363140"

if ($null -eq (Get-Command Connect-PnPOnline -ErrorAction SilentlyContinue)) {
    if ($null -eq (LoadBundle -Version (Get-PnPVersion).ToString())) {
        Write-Host "[ERROR] PnP.PowerShell is not available. Run the script from the release package, where it is bundled, or install it:" -ForegroundColor Red
        Write-Host "        Install-Module -Name PnP.PowerShell -Scope CurrentUser -RequiredVersion $(Get-PnPVersion)" -ForegroundColor Red
        exit 1
    }
}

Write-Host "[INFO] Signing in to $Url"
Connect-SharePoint -Url $Url -ConnectionInfo ([PSCustomObject]@{ ClientId = $ClientId; CI = $false })

# The hub's language gives the lists' titles. In the repository the .resx files are in Templates.
$Web = Get-PnPWeb -Includes Language
$LanguageCode = if ($Web.Language -eq 1033) { "en-US" } else { "no-NB" }
$ResourceFolder = "$PSScriptRoot/.."
if (-not (Test-Path "$ResourceFolder/Resources.$LanguageCode.resx")) {
    $ResourceFolder = "$PSScriptRoot/../../Templates/Portfolio"
}
Initialize-Resources -LanguageCode $LanguageCode -Folder $ResourceFolder

$ConfigurationList = Get-Resource -Name "Lists_Idea_Configuration_Title"
$Rows = @(Get-PnPListItem -List $ConfigurationList -PageSize 500 | ForEach-Object { ConvertTo-IdeaProcessRow -Item $_ })
$Resolved = Resolve-IdeaMoveTarget -Rows $Rows -Process $Process -TargetList $TargetList -DefaultTargetList (Get-Resource -Name "Lists_Ideas_Title")
if ($Resolved.Status -eq "nothing") {
    Write-Host "[INFO] $($Resolved.Text)" -ForegroundColor Green
    exit 0
}
if ($Resolved.Status -eq "error") {
    Write-Host "[ERROR] $($Resolved.Text)" -ForegroundColor Red
    exit 1
}
$Pair = $Resolved.Pair
Write-Host "[INFO] $($Resolved.Text)"

<#
.SYNOPSIS
A list by its title, or nothing when the hub has none
#>
function Find-IdeaList([string]$Title) {
    try { return Get-PnPList -Identity $Title -ErrorAction Stop } catch { return $null }
}

$RegistrationList = Find-IdeaList $Pair.RegistrationList
$ProcessingList = Find-IdeaList $Pair.ProcessingList
$Target = Find-IdeaList $Resolved.TargetList
foreach ($Missing in @(@{ List = $RegistrationList; Title = $Pair.RegistrationList }, @{ List = $ProcessingList; Title = $Pair.ProcessingList })) {
    if ($null -eq $Missing.List) {
        Write-Host "[ERROR] The hub has no list '$($Missing.Title)', which Idékonfigurasjon names for '$($Pair.Title)'." -ForegroundColor Red
        exit 1
    }
}
if ($null -eq $Target) {
    Write-Host "[ERROR] The hub has no list '$($Resolved.TargetList)'. Make it first, as the wiki page tells: $IdeaModuleWikiUrl" -ForegroundColor Red
    exit 1
}
$TargetContentTypes = @(Get-PnPContentType -List $Target | Where-Object { "$($_.StringId)".ToUpper().StartsWith($IdeaContentTypeId.ToUpper()) })
if ($TargetContentTypes.Count -eq 0) {
    Write-Host "[ERROR] '$($Resolved.TargetList)' has no content type «Idé», which the idea module needs. Add it, as the wiki page tells: $IdeaModuleWikiUrl" -ForegroundColor Red
    exit 1
}

# The columns: those the move copies, and those with values that the target lacks.
$SourceFields = @(Get-PnPField -List $RegistrationList) + @(Get-PnPField -List $ProcessingList)
$Columns = Get-IdeaMoveColumns -SourceFields $SourceFields -TargetFields @(Get-PnPField -List $Target)
$RegistrationItems = @(Get-PnPListItem -List $RegistrationList -PageSize 500)
$ProcessingItems = @(Get-PnPListItem -List $ProcessingList -PageSize 500)
Write-Host "[INFO] '$($Pair.RegistrationList)' has $($RegistrationItems.Count) rows and '$($Pair.ProcessingList)' $($ProcessingItems.Count)."
foreach ($Name in $Columns.Missing) {
    $WithValue = @(@($RegistrationItems) + @($ProcessingItems) | Where-Object { Test-IdeaValueSet $_.FieldValues[$Name] }).Count
    if ($WithValue -gt 0) {
        Write-Host "[WARNING] '$($Resolved.TargetList)' has no column '$Name'. $WithValue rows have a value in it, which stays in the old lists." -ForegroundColor Yellow
    }
}

$Joined = Join-IdeaRows `
    -Registrations @($RegistrationItems | ForEach-Object { [PSCustomObject]@{ Id = $_.Id; Modified = $_["Modified"]; Item = $_ } }) `
    -Processings @($ProcessingItems | ForEach-Object {
        $Link = $_["GtRegistratedIdea"]
        [PSCustomObject]@{ Id = $_.Id; Modified = $_["Modified"]; LinkId = $(if ($null -ne $Link) { $Link.LookupId } else { $null }); Item = $_ }
    })

# What the target has already: an idea is moved when the target has a row with its key (D44).
$TargetIds = @{}
$MovedKeys = @{}
foreach ($Item in @(Get-PnPListItem -List $Target -PageSize 500 -Fields "Title", "Created", "Author")) {
    $TargetIds[[int]$Item.Id] = $true
    $MovedKeys[(Get-IdeaMoveKey -Title $Item["Title"] -Created $Item["Created"] -AuthorId (Get-IdeaPersonId $Item["Author"]))] = $Item.Id
}
$LogRows = @(Get-ChildItem -Path $LogFolder -Filter "Move-IdeasToIdeaList-*.csv" -ErrorAction SilentlyContinue | Sort-Object Name | ForEach-Object { Import-Csv -Path $_.FullName })
$Unfinished = Get-UnfinishedIdeaRows -LogRows $LogRows -HubUrl $Url -Process $Pair.Title

$Log = New-Object System.Collections.Generic.List[object]
$Stopped = $false
foreach ($Idea in $Joined.Ideas) {
    $Registration = $Idea.Registration
    $Processing = $Idea.Processing
    $RegistrationValues = if ($null -ne $Registration) { $Registration.Item.FieldValues } else { $null }
    $ProcessingValues = if ($null -ne $Processing) { $Processing.Item.FieldValues } else { $null }
    $Merged = Merge-IdeaValues -Registration $RegistrationValues -Processing $ProcessingValues -Columns $Columns.Copy
    $System = Get-IdeaMoveSystemValues -Registration $RegistrationValues -Processing $ProcessingValues
    $Title = "$($Merged["Title"])"
    $Entry = [ordered]@{
        HubUrl         = $Url
        Process        = $Pair.Title
        RegistrationId = $(if ($null -ne $Registration) { $Registration.Id } else { "" })
        ProcessingId   = $(if ($null -ne $Processing) { $Processing.Id } else { "" })
        TargetId       = ""
        Title          = $Title
        Status         = ""
        Message        = ""
    }
    $Log.Add($Entry)
    $Attached = @(@($RegistrationValues, $ProcessingValues) | Where-Object { $null -ne $_ -and $_["Attachments"] -eq $true }).Count
    if ($Attached -gt 0) {
        $Entry.Message = "Has attachments, which stay in the old list."
    }
    $Key = Get-IdeaMoveKey -Title $Title -Created $System.Created -AuthorId (Get-IdeaPersonId $System.Author)
    if ($MovedKeys.ContainsKey($Key)) {
        $Entry.TargetId = $MovedKeys[$Key]
        $Entry.Status = "AlreadyMoved"
        continue
    }
    $SourceKey = Get-IdeaSourceKey -RegistrationId $Entry.RegistrationId -ProcessingId $Entry.ProcessingId
    $TargetId = if ($Unfinished.ContainsKey($SourceKey) -and $TargetIds.ContainsKey($Unfinished[$SourceKey])) { $Unfinished[$SourceKey] } else { $null }
    $Finishes = $null -ne $TargetId
    if ($WhatIf) {
        $Entry.Status = if ($null -ne $TargetId) { "WouldFinish" } else { "WouldMove" }
        $Entry.TargetId = if ($null -ne $TargetId) { $TargetId } else { "" }
        continue
    }
    # SharePoint's own values, people and lookups as the objects it gave, are written back as they
    # are: Set-PnPListItem reads a person's id as a name to look up, and a person who has left could
    # not be found by name at all.
    $Values = [ordered]@{}
    foreach ($Name in $Merged.Keys) {
        $Values[$Name] = $Merged[$Name]
    }
    $Values["Created"] = $System.Created
    $Values["Author"] = $System.Author
    $Values["Modified"] = $System.Modified
    $Values["Editor"] = $System.Editor
    # The row is made with its title, then given its values, times and authors in one request: a
    # run that stops between the two logs the row, and the next run finishes it (D44).
    if ($null -eq $TargetId) {
        try {
            $TargetId = (Add-PnPListItem -List $Target -Values @{ Title = $Title }).Id
        }
        catch {
            $Entry.Status = "Failed"
            $Entry.Message = "Not moved: $($_.Exception.Message)"
            Write-Host "[WARNING] '$Title' was not moved: $($_.Exception.Message)" -ForegroundColor Yellow
            continue
        }
    }
    $Entry.TargetId = $TargetId
    try {
        $ListItem = Get-PnPListItem -List $Target -Id $TargetId
        foreach ($Name in $Values.Keys) {
            $ListItem[$Name] = $Values[$Name]
        }
        # Sets created, created by, modified and modified by too, without a new version.
        $ListItem.UpdateOverwriteVersion()
        Invoke-PnPQuery
        $Entry.Status = "Moved"
        if ($Finishes) {
            $Entry.Message = (@("Finished the row an earlier run made.", $Entry.Message) | Where-Object { $_ }) -join " "
        }
        Write-Host "[INFO] Moved '$Title' to row $TargetId$(if ($Finishes) { ', which an earlier run made' })"
    }
    catch {
        $Entry.Status = "Unfinished"
        $Entry.Message = "Row $TargetId was made, but has not got its values: run the script again to finish it. $($_.Exception.Message)"
        Write-Host "[ERROR] Row $TargetId in '$($Resolved.TargetList)' was made for '$Title', but has not got its values: $($_.Exception.Message)" -ForegroundColor Red
        $Stopped = $true
        break
    }
}
foreach ($Left in $Joined.LeftInArchive) {
    $Log.Add([ordered]@{
            HubUrl         = $Url
            Process        = $Pair.Title
            RegistrationId = ""
            ProcessingId   = $Left.Row.Id
            TargetId       = ""
            Title          = "$($Left.Row.Item["Title"])"
            Status         = "LeftInArchive"
            Message        = "Another processing row of the same idea, $($Left.KeptWith), is the newer and moved. This one stays in '$($Pair.ProcessingList)'."
        })
}

$Stamp = Get-Date -Format "yyyyMMdd-HHmmss-fff"
$SafeName = ($Pair.Title -replace '[^\p{L}\p{Nd}]+', '-').Trim('-')
$LogPath = Join-Path $LogFolder "Move-IdeasToIdeaList-$SafeName-$Stamp$(if ($WhatIf) { '-WhatIf' }).csv"
$Log | ForEach-Object { [PSCustomObject]$_ } | Export-Csv -Path $LogPath -NoTypeInformation -Encoding utf8BOM

$Counts = $Log | Group-Object { $_.Status } | ForEach-Object { "$($_.Name): $($_.Count)" }
Write-Host "[INFO] $($Counts -join ', ')"
Write-Host "[INFO] The log: $LogPath"
$Attachments = @($Log | Where-Object { "$($_.Message)" -like "Has attachments*" }).Count
if ($Attachments -gt 0) {
    Write-Host "[WARNING] $Attachments ideas have attachments, which stay in the old lists." -ForegroundColor Yellow
}
$Left = @($Log | Where-Object { $_.Status -eq "LeftInArchive" }).Count
if ($Left -gt 0) {
    Write-Host "[WARNING] $Left processing rows belong to an idea whose newer processing row moved. They stay in '$($Pair.ProcessingList)'; the log names them." -ForegroundColor Yellow
}
if ($WhatIf) {
    Write-Host "[INFO] -WhatIf: nothing was written. Run the script without -WhatIf to move the ideas." -ForegroundColor Green
    exit 0
}
$NotMoved = @($Log | Where-Object { $_.Status -eq "Failed" -or $_.Status -eq "Unfinished" }).Count
if ($Stopped -or $NotMoved -gt 0) {
    Write-Host "[ERROR] Not every idea is moved, so '$($Pair.Title)' still names its old lists. Run the script again: it goes on where it stopped." -ForegroundColor Red
    exit 1
}
Set-PnPListItem -List $ConfigurationList -Identity $Pair.Id -Values @{ GtIdeaRegistrationList = $Resolved.TargetList; GtIdeaProcessingList = $null } | Out-Null
Write-Host "[SUCCESS] The ideas of '$($Pair.Title)' are in '$($Resolved.TargetList)', and the idea module shows them. '$($Pair.RegistrationList)' and '$($Pair.ProcessingList)' stay as they were, as an archive." -ForegroundColor Green
