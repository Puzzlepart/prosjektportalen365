# Fake PnP cmdlets and a tenant in memory. The cmdlets are global functions, which PowerShell
# finds before a module's cmdlets. Every call is logged in $global:MockPnP.Calls, and the cmdlets
# that change something throw, so a test can prove the tool only reads.
#
# The tests say nothing about how PnP.PowerShell and SharePoint really answer: Safety.Tests.ps1
# checks the parameters against the bundled module, and each phase is tried on the test hub.

function global:Reset-MockTenant {
    $global:MockPnP = @{
        Sites          = @{}
        TermGroups     = [System.Collections.Generic.List[object]]::new()
        Current        = $null
        Calls          = [System.Collections.Generic.List[object]]::new()
        FailTermStore  = $false
        # A template call with every handler fails as a whole, and one handler fails on its own.
        FailWholeTemplate = $false
        FailHandler    = $null
        FailListUrl    = $null
    }
}

function global:Add-MockCall {
    param([string]$Name, [hashtable]$Arguments = @{})
    $site = if ($global:MockPnP.Current) { $global:MockPnP.Current.Url } else { $null }
    $global:MockPnP.Calls.Add([pscustomobject]@{ Name = $Name; Site = $site; Arguments = $Arguments })
}

function global:Get-MockCalls {
    param([string]$Name)
    @($global:MockPnP.Calls | Where-Object { $_.Name -eq $Name })
}

#region Builders
function New-MockSite {
    param(
        [Parameter(Mandatory)][string]$Url,
        [int]$Language = 1044,
        [string]$Id = ([guid]::NewGuid().ToString()),
        [bool]$IsHubSite = $false
    )
    $site = [pscustomobject]@{
        Url               = $Url.TrimEnd('/')
        ServerRelativeUrl = ([System.Uri]$Url).AbsolutePath.TrimEnd('/')
        Title             = ($Url.TrimEnd('/') -split '/')[-1]
        Language          = $Language
        Id                = $Id
        IsHubSite         = $IsHubSite
        Lists             = [System.Collections.Generic.List[object]]::new()
        WebFields         = [System.Collections.Generic.List[object]]::new()
        Files             = @{}
    }
    $global:MockPnP.Sites[$site.Url.ToLowerInvariant()] = $site
    $site
}

function New-MockField {
    param(
        [Parameter(Mandatory)][string]$Name,
        [Parameter(Mandatory)][string]$Type,
        [switch]$ReadOnly,
        [string]$LookupList,
        [string]$Id = ([guid]::NewGuid().ToString()),
        [string]$TextField
    )
    $schema = "<Field Type=`"$Type`" Name=`"$Name`" ID=`"{$Id}`""
    if ($LookupList) { $schema += " List=`"$LookupList`" ShowField=`"Title`"" }
    $schema += '>'
    if ($TextField) { $schema += "<Customization><ArrayOfProperty><Property><Name>TextField</Name><Value xmlns:q6=`"http://www.w3.org/2001/XMLSchema`" p4:type=`"q6:string`" xmlns:p4=`"http://www.w3.org/2001/XMLSchema-instance`">$TextField</Value></Property></ArrayOfProperty></Customization>" }
    $schema += '</Field>'
    [pscustomobject]@{ InternalName = $Name; TypeAsString = $Type; Id = [guid]$Id; ReadOnlyField = [bool]$ReadOnly; SchemaXml = $schema }
}

# The columns every list has, which the tool must leave out or handle itself.
function Get-MockSystemFields {
    @(
        New-MockField 'ID' 'Counter' -ReadOnly
        New-MockField 'ContentTypeId' 'ContentTypeId' -ReadOnly
        New-MockField 'Author' 'User' -ReadOnly
        New-MockField 'Editor' 'User' -ReadOnly
        New-MockField 'Created' 'DateTime' -ReadOnly
        New-MockField 'Modified' 'DateTime' -ReadOnly
        New-MockField '_UIVersionString' 'Text' -ReadOnly
    )
}

function New-MockList {
    param(
        [Parameter(Mandatory)]$Site,
        [Parameter(Mandatory)][string]$Title,
        [Parameter(Mandatory)][string]$Url,
        [object[]]$Fields = @(),
        [int]$BaseTemplate = 100,
        [bool]$Hidden = $true,
        [bool]$IsSystemList = $false,
        [string]$ContentTypeId = '0x0100D7B74DE815F946D3B0F99D19F9B36B6800',
        [string]$ContentTypeName = 'Element'
    )
    $listId = [guid]::NewGuid().ToString()
    # A list content type is the site content type with 00 and a GUID added.
    $listContentType = "$($ContentTypeId)00$([guid]::NewGuid().ToString('N').ToUpperInvariant())"
    $list = [pscustomobject]@{
        Id                   = $listId
        Title                = $Title
        Url                  = $Url
        BaseTemplate         = $BaseTemplate
        Hidden               = $Hidden
        IsSystemList         = $IsSystemList
        Fields               = @(Get-MockSystemFields) + @($Fields)
        ContentTypes         = @([pscustomobject]@{ Id = [pscustomobject]@{ StringValue = $listContentType }; Name = $ContentTypeName })
        DefaultContentTypeId = $listContentType
        Items                = [System.Collections.Generic.List[object]]::new()
        FailItems            = $false
    }
    $Site.Lists.Add($list)
    $list
}

function Add-MockItem {
    param([Parameter(Mandatory)]$List, [Parameter(Mandatory)][int]$Id, [hashtable]$Values = @{})
    # The real FieldValues is a Dictionary, whose indexer throws on a missing key.
    $fieldValues = [System.Collections.Generic.Dictionary[string, object]]::new()
    $fieldValues['ID'] = $Id
    $fieldValues['ContentTypeId'] = [pscustomobject]@{ StringValue = $List.DefaultContentTypeId }
    $fieldValues['Author'] = New-MockUser 'Kari Nordmann' 'kari.nordmann@contoso.no'
    $fieldValues['Editor'] = New-MockUser 'Kari Nordmann' 'kari.nordmann@contoso.no'
    $fieldValues['Created'] = [datetime]'2024-01-15T08:00:00Z'
    foreach ($key in $Values.Keys) { $fieldValues[$key] = $Values[$key] }
    $List.Items.Add([pscustomobject]@{ Id = $Id; FieldValues = $fieldValues })
}

function New-MockLookup { param([int]$Id, [string]$Value = "Verdi $Id") [pscustomobject]@{ LookupId = $Id; LookupValue = $Value } }
function New-MockUser { param([string]$Name, [string]$Email) [pscustomobject]@{ LookupId = 9; LookupValue = $Name; Email = $Email } }
function New-MockTerm { param([string]$Label, [string]$TermGuid) [pscustomobject]@{ Label = $Label; TermGuid = $TermGuid; WssId = 1 } }

function Add-MockTermGroup {
    param([string]$Name, [string[]]$TermSets)
    $group = [pscustomobject]@{
        Id       = [guid]::NewGuid()
        Name     = $Name
        TermSets = @($TermSets | ForEach-Object { [pscustomobject]@{ Id = [guid]::NewGuid(); Name = $_ } })
    }
    $global:MockPnP.TermGroups.Add($group)
}
#endregion

#region The contoso test hub
$global:MockListUrls = @{
    'nb-NO' = @{
        InstallationLog            = 'Lists/Installasjonslogg'
        ProjectColumns             = 'Lists/Prosjektkolonner'
        PortfolioViews             = 'Lists/Porteføljevisninger'
        ProjectColumnConfiguration = 'Lists/Prosjektkolonnekonfigurasjon'
        DataSources                = 'Lists/Datakilder'
        TemplateOptions            = 'Lists/Maloppsett'
        ListContent                = 'Lists/Listeinnhold'
        ProjectTemplates           = 'Prosjektmaler'
        ProjectExtensions          = 'Prosjekttillegg'
        Projects                   = 'Lists/Prosjekter'
    }
    'en-US' = @{
        InstallationLog            = 'Lists/InstallationLog'
        ProjectColumns             = 'Lists/ProjectColumns'
        PortfolioViews             = 'Lists/PortfolioViews'
        ProjectColumnConfiguration = 'Lists/ProjectColumnConfiguration'
        DataSources                = 'Lists/DataSources'
        TemplateOptions            = 'Lists/TemplateOptions'
        ListContent                = 'Lists/ListContent'
        ProjectTemplates           = 'ProjectTemplates'
        ProjectExtensions          = 'ProjectExtensions'
        Projects                   = 'Lists/Projects'
    }
}

$global:MockHubSiteId = 'aaaaaaaa-1111-4222-8333-444444444444'
$global:MockSecret = 'HEMMELIGSERTIFIKAT'

<#
    A hub with the configuration lists the tests need, in nb-NO or en-US. The values are the same
    in both languages; only the list addresses and titles differ, as on real hubs.
#>
function New-MockHub {
    param(
        [ValidateSet('nb-NO', 'en-US')][string]$Language = 'nb-NO',
        [string]$Url = 'https://contoso.sharepoint.com/sites/pp'
    )
    $urls = $global:MockListUrls[$Language]
    $site = New-MockSite -Url $Url -Language $(if ($Language -eq 'nb-NO') { 1044 } else { 1033 }) -Id $global:MockHubSiteId -IsHubSite $true
    $sru = $site.ServerRelativeUrl

    $log = New-MockList -Site $site -Title 'Installasjonslogg' -Url $urls.InstallationLog -Fields @(
        New-MockField 'Title' 'Text'
        New-MockField 'InstallVersion' 'Text'
        New-MockField 'InstallChannel' 'Text'
        New-MockField 'InstallStartTime' 'DateTime'
        New-MockField 'InstallEndTime' 'DateTime'
        New-MockField 'InstallCommand' 'Note'
        New-MockField 'InstallUser' 'User'
    )
    Add-MockItem $log 1 @{ Title = 'Installasjon 1.11.0'; InstallVersion = '1.11.0'; InstallChannel = 'main'; Created = [datetime]'2025-03-01T10:00:00Z'; InstallCommand = 'Install.ps1 -Upgrade'; InstallUser = (New-MockUser 'Ola Nordmann' 'ola.nordmann@contoso.no') }
    Add-MockItem $log 2 @{ Title = 'Installasjon 1.13.1'; InstallVersion = '1.13.1'; InstallChannel = 'main'; Created = [datetime]'2026-05-11T09:00:00Z'; InstallStartTime = [datetime]'2026-05-11T08:30:00Z'; InstallCommand = "Install.ps1 -Upgrade -CertificateBase64Encoded $($global:MockSecret)"; InstallUser = (New-MockUser 'Ola Nordmann' 'ola.nordmann@contoso.no') }

    $columns = New-MockList -Site $site -Title 'Prosjektkolonner' -Url $urls.ProjectColumns -ContentTypeId '0x0100BAC2EA2B4C9E4C3EBF38E9A4CE5FEBE5' -ContentTypeName 'Prosjektkolonne' -Fields @(
        New-MockField 'Title' 'Text'
        New-MockField 'GtInternalName' 'Text'
    )
    Add-MockItem $columns 1 @{ Title = 'Prosjektnavn'; GtInternalName = 'Title' }
    Add-MockItem $columns 3 @{ Title = 'Fase'; GtInternalName = 'GtProjectPhase' }
    Add-MockItem $columns 43 @{ Title = 'Status muligheter'; GtInternalName = 'GtStatusOpportunities' }
    Add-MockItem $columns 50 @{ Title = 'Program (Contoso)'; GtInternalName = 'GtContosoProgram' }

    # One lookup to the columns by address, as the hub template writes it, and one by list ID.
    $views = New-MockList -Site $site -Title 'Porteføljevisninger' -Url $urls.PortfolioViews -Fields @(
        New-MockField 'Title' 'Text'
        New-MockField 'GtPortfolioColumns' 'LookupMulti' -LookupList $urls.ProjectColumns
        New-MockField 'GtPortfolioRefiners' 'LookupMulti' -LookupList "{$($columns.Id)}"
        New-MockField 'GtPortfolioColumnOrder' 'Note'
        New-MockField 'GtPortfolioSearchQuery' 'Note'
        New-MockField 'GtPortfolioIsDefaultView' 'Boolean'
        New-MockField 'GtViewOwner' 'User'
    )
    Add-MockItem $views 1 @{
        Title                    = 'Alle prosjekter'
        GtPortfolioColumns       = @((New-MockLookup 1 'Prosjektnavn'), (New-MockLookup 3 'Fase'))
        GtPortfolioRefiners      = @((New-MockLookup 3 'Fase'))
        GtPortfolioColumnOrder   = '[3,1,99]'
        GtPortfolioSearchQuery   = "DepartmentId:{$($global:MockHubSiteId)} Path:$Url/Lists"
        GtPortfolioIsDefaultView = $true
        GtViewOwner              = (New-MockUser 'Ola Nordmann' 'ola.nordmann@contoso.no')
    }
    Add-MockItem $views 2 @{ Title = 'Mine prosjekter'; GtPortfolioColumnOrder = 'ikke json'; GtPortfolioIsDefaultView = $false; GtPortfolioSearchQuery = 'GtProjectManagerOWSUSER:ola.nordmann@contoso.no' }

    $colors = New-MockList -Site $site -Title 'Prosjektkolonnekonfigurasjon' -Url $urls.ProjectColumnConfiguration -Fields @(
        New-MockField 'Title' 'Text'
        New-MockField 'GtPortfolioColumn' 'Lookup' -LookupList "{$($columns.Id)}"
        New-MockField 'GtColor' 'Text'
    )
    Add-MockItem $colors 1 @{ Title = 'Status omfang (Lav)'; GtPortfolioColumn = (New-MockLookup 43 'Status muligheter'); GtColor = '#ea5c73' }
    Add-MockItem $colors 2 @{ Title = 'Status gammel'; GtPortfolioColumn = (New-MockLookup 77 'Slettet kolonne') }

    $sources = New-MockList -Site $site -Title 'Datakilder' -Url $urls.DataSources -Fields @(
        New-MockField 'Title' 'Text'
        New-MockField 'GtDataSourceCategory' 'Choice'
        New-MockField 'GtDataSourceId' 'Text'
        New-MockField 'GtDataSourceLevel' 'MultiChoice'
    )
    Add-MockItem $sources 1 @{ Title = 'Alle risikoelementer'; GtDataSourceCategory = 'Risikooversikt'; GtDataSourceLevel = [string[]]@('Portefølje') }
    Add-MockItem $sources 2 @{ Title = 'Alle prosjektleveranser'; GtDataSourceCategory = 'Leveranseoversikt'; GtDataSourceId = 'd0b101ad-aed6-4ff0-85d1-689f9ded14a9'; GtDataSourceLevel = [string[]]@('Portefølje', 'Prosjekt') }

    $templates = New-MockList -Site $site -Title 'Prosjektmaler' -Url $urls.ProjectTemplates -BaseTemplate 101 -Fields @(
        New-MockField 'Title' 'Text'
        New-MockField 'FileLeafRef' 'File'
        New-MockField 'FileRef' 'Lookup' -ReadOnly
    )
    Add-MockItem $templates 1 @{ Title = 'Standardmal'; FileLeafRef = 'Standardmal.txt'; FileRef = "$sru/$($urls.ProjectTemplates)/Standardmal.txt" }
    $site.Files["$sru/$($urls.ProjectTemplates)/Standardmal.txt"] = '{ "Parameters": { "ProvisionSiteFields": "Prosjektegenskaper" } }'

    $extensions = New-MockList -Site $site -Title 'Prosjekttillegg' -Url $urls.ProjectExtensions -BaseTemplate 101 -Fields @(
        New-MockField 'Title' 'Text'
        New-MockField 'FileLeafRef' 'File'
        New-MockField 'FileRef' 'Lookup' -ReadOnly
    )
    Add-MockItem $extensions 1 @{ Title = 'Navigasjon'; FileLeafRef = 'Navigasjon.txt'; FileRef = "$sru/$($urls.ProjectExtensions)/Navigasjon.txt" }
    Add-MockItem $extensions 2 @{ Title = 'Logo'; FileLeafRef = 'Logo.png'; FileRef = "$sru/$($urls.ProjectExtensions)/Logo.png" }
    $site.Files["$sru/$($urls.ProjectExtensions)/Navigasjon.txt"] = '{ "Navigation": { "QuickLaunch": [{ "Title": "Gevinster", "Url": "SitePages/Gevinstoversikt.aspx" }, { "Title": "Spør Kari", "Url": "mailto:kari.nordmann@contoso.no" }] } }'

    $content = New-MockList -Site $site -Title 'Listeinnhold' -Url $urls.ListContent -Fields @(New-MockField 'Title' 'Text')
    Add-MockItem $content 1 @{ Title = 'Fasesjekkliste' }

    $projects = New-MockList -Site $site -Title 'Prosjekter' -Url $urls.Projects -Hidden $false -Fields @(New-MockField 'Title' 'Text')
    Add-MockItem $projects 7 @{ Title = 'Hemmelig prosjekt' }

    $noteId = [guid]::NewGuid().ToString()
    $options = New-MockList -Site $site -Title 'Maloppsett' -Url $urls.TemplateOptions -ContentTypeId '0x0100B8B4EE61A547B247B49CFC21B67D5B7D' -ContentTypeName 'Maloppsett' -Fields @(
        New-MockField 'Title' 'Text'
        New-MockField 'GtProjectTemplate' 'Lookup' -LookupList "{$($templates.Id)}"
        New-MockField 'GtProjectExtensions' 'LookupMulti' -LookupList "{$($extensions.Id)}"
        New-MockField 'ListContentConfigLookup' 'LookupMulti' -LookupList "{$($content.Id)}"
        New-MockField 'IsDefaultTemplate' 'Boolean'
        New-MockField 'GtTemplateCategory' 'TaxonomyFieldType' -TextField "{$noteId}"
        New-MockField 'GtTemplateCategory_0' 'Note' -Id $noteId
        New-MockField 'GtSiteIdLookup' 'Lookup' -LookupList "{$($projects.Id)}"
    )
    Add-MockItem $options 1 @{
        Title                   = 'Standardmal'
        GtProjectTemplate       = (New-MockLookup 1 'Standardmal')
        GtProjectExtensions     = @((New-MockLookup 1 'Navigasjon'), (New-MockLookup 2 'Logo'))
        ListContentConfigLookup = @((New-MockLookup 1 'Fasesjekkliste'))
        IsDefaultTemplate       = $true
        GtTemplateCategory      = (New-MockTerm 'Standard' '5C2A5B1E-0D3F-4E36-9E0A-6F3B9C1D2E4F')
        GtTemplateCategory_0    = 'Standard|5c2a5b1e-0d3f-4e36-9e0a-6f3b9c1d2e4f'
        GtSiteIdLookup          = (New-MockLookup 7 'Prosjekt A')
    }
    Add-MockItem $options 2 @{ Title = 'Contoso mal'; GtProjectTemplate = (New-MockLookup 1 'Standardmal'); GtProjectExtensions = @((New-MockLookup 3 'Slettet tillegg')); IsDefaultTemplate = $false }

    [void](New-MockList -Site $site -Title 'Contoso egen liste' -Url 'Lists/ContosoEgen' -Hidden $false)
    [void](New-MockList -Site $site -Title 'Oppbevaringsbibliotek' -Url 'PreservationHoldLibrary' -BaseTemplate 101)
    [void](New-MockList -Site $site -Title 'Master Page Gallery' -Url '_catalogs/masterpage' -BaseTemplate 116 -IsSystemList $true)

    $site.WebFields.Add((New-MockField 'GtProjectPhase' 'TaxonomyFieldType'))
    $site.WebFields.Add([pscustomobject]@{ InternalName = 'Title'; TypeAsString = 'Text'; Title = 'Tittel'; SchemaXml = '<Field ID="{fa564e0f-0c70-4ab9-b863-0177e6ddd247}" Type="Text" Name="Title" DisplayName="Tittel" SourceID="http://schemas.microsoft.com/sharepoint/v3" />' })
    $broken = New-MockField 'GtBrokenLookup' 'Lookup' -LookupList '{00000000-0000-0000-0000-000000000000}'
    $broken | Add-Member -NotePropertyName Title -NotePropertyValue 'Ødelagt oppslag'
    $site.WebFields.Add($broken)
    Add-MockTermGroup -Name 'Prosjektportalen' -TermSets @('Fase', 'Interessentgrupper')
    $site
}
#endregion

#region Reading cmdlets
function global:Get-MockCurrentSite {
    if (-not $global:MockPnP.Current) { throw 'There is currently no connection yet. Use Connect-PnPOnline to connect.' }
    $global:MockPnP.Current
}

function global:Get-MockList {
    param($Identity)
    $site = Get-MockCurrentSite
    $key = "$Identity"
    $list = $site.Lists | Where-Object { $_.Id -eq $key.Trim('{', '}').ToLowerInvariant() -or $_.Title -eq $key -or $_.Url -eq $key } | Select-Object -First 1
    if (-not $list) { throw "List '$key' does not exist at site with URL '$($site.Url)'." }
    $list
}

function global:Connect-PnPOnline {
    param([string]$Url, [switch]$Interactive, [string]$ClientId, [switch]$DeviceLogin, [switch]$ReturnConnection)
    $site = $global:MockPnP.Sites[$Url.TrimEnd('/').ToLowerInvariant()]
    if (-not $site) { throw "The remote name could not be resolved: $Url" }
    $global:MockPnP.Current = $site
    Add-MockCall 'Connect-PnPOnline' @{ Url = $Url; Interactive = [bool]$Interactive; ClientId = $ClientId; DeviceLogin = [bool]$DeviceLogin }
}

function global:Get-PnPWeb {
    param([string[]]$Includes)
    $site = Get-MockCurrentSite
    Add-MockCall 'Get-PnPWeb' @{ Includes = $Includes }
    [pscustomobject]@{ Url = $site.Url; ServerRelativeUrl = $site.ServerRelativeUrl; Title = $site.Title; Language = $site.Language }
}

function global:Get-PnPSite {
    param([string[]]$Includes)
    $site = Get-MockCurrentSite
    Add-MockCall 'Get-PnPSite' @{ Includes = $Includes }
    [pscustomobject]@{ Id = [guid]$site.Id; Url = $site.Url; IsHubSite = $site.IsHubSite }
}

function global:Get-PnPList {
    param($Identity, [string[]]$Includes)
    $site = Get-MockCurrentSite
    Add-MockCall 'Get-PnPList' @{ Identity = $Identity; Includes = $Includes }
    $lists = if ($Identity) { @(Get-MockList $Identity) } else { @($site.Lists) }
    foreach ($list in $lists) {
        [pscustomobject]@{
            Id           = [guid]$list.Id
            Title        = $list.Title
            Hidden       = $list.Hidden
            BaseTemplate = $list.BaseTemplate
            IsSystemList = $list.IsSystemList
            ItemCount    = $list.Items.Count
            RootFolder   = [pscustomobject]@{ ServerRelativeUrl = "$($site.ServerRelativeUrl)/$($list.Url)" }
        }
    }
}

function global:Get-PnPField {
    param($List, $Identity, [string[]]$Includes)
    Add-MockCall 'Get-PnPField' @{ List = $List }
    if (-not $List) { return @((Get-MockCurrentSite).WebFields) }
    @((Get-MockList $List).Fields)
}

function global:Get-PnPContentType {
    param($List, $Identity)
    Add-MockCall 'Get-PnPContentType' @{ List = $List }
    @((Get-MockList $List).ContentTypes)
}

function global:Get-PnPListItem {
    param($List, [int]$PageSize, [string[]]$Fields, $Id)
    $target = Get-MockList $List
    Add-MockCall 'Get-PnPListItem' @{ List = $List; ListUrl = $target.Url; Fields = $Fields; PageSize = $PageSize }
    if ($target.FailItems) { throw 'The operation has timed out.' }
    foreach ($item in $target.Items) {
        # As with -Fields on the real cmdlet: only the columns asked for, and the ID.
        $values = [System.Collections.Generic.Dictionary[string, object]]::new()
        foreach ($pair in $item.FieldValues.GetEnumerator()) {
            if (-not $Fields -or $Fields -contains $pair.Key -or $pair.Key -eq 'ID') { $values[$pair.Key] = $pair.Value }
        }
        [pscustomobject]@{ Id = $item.Id; FieldValues = $values }
    }
}

function global:Get-PnPFile {
    param([string]$Url, [switch]$AsString, [string]$Path, [string]$Filename, [switch]$AsFile)
    $site = Get-MockCurrentSite
    Add-MockCall 'Get-PnPFile' @{ Url = $Url; AsString = [bool]$AsString }
    if (-not $site.Files.ContainsKey($Url)) { throw "File Not Found: $Url" }
    $site.Files[$Url]
}

function global:Get-PnPTermGroup {
    param($Identity)
    Add-MockCall 'Get-PnPTermGroup'
    if ($global:MockPnP.FailTermStore) { throw 'Access denied. You do not have permission to perform this action or access this resource.' }
    @($global:MockPnP.TermGroups)
}

function global:Get-PnPTermSet {
    param($TermGroup, $Identity)
    Add-MockCall 'Get-PnPTermSet' @{ TermGroup = $TermGroup }
    @(($global:MockPnP.TermGroups | Where-Object { $_.Id -eq $TermGroup }).TermSets)
}

function global:Get-PnPSiteTemplate {
    param([string]$Out, [string[]]$Handlers, [switch]$IncludeHiddenLists, [switch]$IncludeAllPages, [string[]]$ListsToExtract, [switch]$Force)
    $site = Get-MockCurrentSite
    Add-MockCall 'Get-PnPSiteTemplate' @{ Out = $Out; Handlers = $Handlers; IncludeHiddenLists = [bool]$IncludeHiddenLists; IncludeAllPages = [bool]$IncludeAllPages; ListsToExtract = $ListsToExtract; Force = [bool]$Force }
    if ($global:MockPnP.FailWholeTemplate -and @($Handlers).Count -gt 1) { throw 'Sequence contains no matching element' }
    if ($global:MockPnP.FailHandler -and @($Handlers) -contains $global:MockPnP.FailHandler) { throw "The $($global:MockPnP.FailHandler) handler failed." }
    if ($global:MockPnP.FailListUrl -and @($Handlers) -contains 'Lists') {
        $failing = ($site.Lists | Where-Object Url -eq $global:MockPnP.FailListUrl).Id
        if (@($ListsToExtract) -contains $failing) { throw "Ugyldig feltnavn. {00000000-0000-0000-0000-000000000000} $($site.ServerRelativeUrl)/$($global:MockPnP.FailListUrl)" }
    }
    # As the real export: a list with unique permissions names groups and users, and page text can
    # have an address. A file name with @ is not an address.
    Set-Content -LiteralPath $Out -Encoding utf8NoBOM -Value @"
<?xml version="1.0"?>
<pnp:Provisioning xmlns:pnp="http://schemas.dev.office.com/PnP/2022/09/ProvisioningSchema">
  <!-- $($site.Url) -->
  <pnp:ListInstance Title="Maloppsett" Url="Lists/Maloppsett">
    <pnp:Security>
      <pnp:BreakRoleInheritance CopyRoleAssignments="false" ClearSubscopes="false">
        <pnp:RoleAssignment Principal="{associatedownergroupid}" RoleDefinition="Full kontroll" />
        <pnp:RoleAssignment Principal="Porteføljeadministratorer" RoleDefinition="Full kontroll" />
        <pnp:RoleAssignment Principal="i:0#.f|membership|kari.nordmann@contoso.no" RoleDefinition="Full kontroll" />
      </pnp:BreakRoleInheritance>
    </pnp:Security>
  </pnp:ListInstance>
  <pnp:ClientSidePage PageName="Home.aspx">
    <pnp:CanvasControl WebPartType="PageTitle" JsonControlData="{&quot;properties&quot;:{&quot;title&quot;:&quot;Hjem&quot;,&quot;authors&quot;:[{&quot;id&quot;:&quot;i:0#.f|membership|kari.nordmann@contoso.no&quot;,&quot;email&quot;:&quot;kari.nordmann@contoso.no&quot;,&quot;name&quot;:&quot;Kari Nordmann&quot;}],&quot;authorByline&quot;:[&quot;kari.nordmann@contoso.no&quot;],&quot;showPublishDate&quot;:false}}" />
    <pnp:CanvasControl JsonControlData="{&quot;text&quot;:&quot;Spørsmål? Skriv til ola.nordmann@contoso.no&quot;,&quot;image&quot;:&quot;logo@2x.png&quot;,&quot;persons&quot;:[]}" />
  </pnp:ClientSidePage>
</pnp:Provisioning>
"@
}
#endregion

#region Cmdlets that change something
$global:MockMutatingCmdlets = @(
    'Set-PnPListItem', 'Add-PnPListItem', 'Remove-PnPListItem', 'Set-PnPList', 'Add-PnPList', 'Remove-PnPList',
    'Set-PnPField', 'Add-PnPField', 'Remove-PnPField', 'Set-PnPView', 'Add-PnPView', 'Remove-PnPView',
    'Set-PnPWeb', 'Set-PnPSite', 'Set-PnPTenantSite', 'Add-PnPSiteCollectionAdmin', 'Remove-PnPSiteCollectionAdmin',
    'Add-PnPNavigationNode', 'Remove-PnPNavigationNode', 'Invoke-PnPQuery', 'Invoke-PnPSiteTemplate',
    'Add-PnPFile', 'Remove-PnPFile', 'Set-PnPPropertyBagValue', 'New-PnPTerm', 'New-PnPTermSet', 'New-PnPTermGroup',
    'Add-PnPContentType', 'Set-PnPContentType', 'Remove-PnPContentType', 'Add-PnPContentTypeToList', 'Set-PnPPage', 'Remove-PnPPage'
)
foreach ($name in $global:MockMutatingCmdlets) {
    Set-Item -Path "function:global:$name" -Value ([scriptblock]::Create("Add-MockCall '$name'; throw 'Mock: $name endrer tenanten og skal aldri kalles av kartleggingen.'"))
}
#endregion

Reset-MockTenant
