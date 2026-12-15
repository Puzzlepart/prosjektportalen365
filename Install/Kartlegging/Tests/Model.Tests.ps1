# Phase 2: the model. A template folder with xi:include and tokens, a JSON project template, a
# tenant export and a customer repo, each normalised to the same model.

. (Join-Path $PSScriptRoot 'TestHarness.ps1')
. (Join-Path $PSScriptRoot 'MockPnP.ps1')
Import-Module (Join-Path $PSScriptRoot '../Kartlegging.psd1') -Force

function Invoke-InModule {
    param([scriptblock]$Body, [object[]]$Arguments = @())
    & (Get-Module Kartlegging) $Body @Arguments
}

# A small template folder in the shape of Templates/Portfolio: includes relative to the folder,
# {resource:} tokens, a list with data rows and a lookup by row ID.
function New-TemplateFolder {
    param([string]$Folder, [string]$Behavior = 'Skip')
    New-Item -ItemType Directory -Path (Join-Path $Folder 'Objects/Lists') -Force | Out-Null
    Set-Content -LiteralPath (Join-Path $Folder 'Portfolio.xml') -Encoding utf8NoBOM -Value @'
<?xml version="1.0"?>
<pnp:Provisioning xmlns:pnp="http://schemas.dev.office.com/PnP/2022/09/ProvisioningSchema">
  <pnp:Templates ID="C"><pnp:ProvisioningTemplate ID="T" Version="1">
    <pnp:SiteFields>
      <Field Type="Text" Name="GtContosoField" ID="{11111111-2222-3333-4444-555555555555}" DisplayName="{resource:SiteFields_GtGainsResponsible_DisplayName}" Group="Contoso" />
      <Field Type="Lookup" Name="GtPortfolioColumn" ID="{6aefa59f-4300-4c22-94af-d77d05d792f6}" DisplayName="Kolonne" List="{resource:Lists_ProjectColumns_Url}" ShowField="Title" />
    </pnp:SiteFields>
    <pnp:ContentTypes>
      <pnp:ContentType ID="0x0100abcdef" Name="Contoso type" Group="Contoso">
        <pnp:FieldRefs><pnp:FieldRef ID="11111111-2222-3333-4444-555555555555" Name="GtContosoField" Hidden="true" /></pnp:FieldRefs>
      </pnp:ContentType>
    </pnp:ContentTypes>
    <xi:include xmlns:xi="http://www.w3.org/2001/XInclude" href="Objects/Lists/@.xml" />
    <pnp:Navigation><pnp:CurrentNavigation NavigationType="StructuralLocal"><pnp:StructuralNavigation>
      <pnp:NavigationNode Title="Forside" Url="{site}/SitePages/Home.aspx"><pnp:NavigationNode Title="Under" Url="Lists/Egen" /></pnp:NavigationNode>
    </pnp:StructuralNavigation></pnp:CurrentNavigation></pnp:Navigation>
    <pnp:WebSettings WelcomePage="SitePages/Home.aspx" />
    <pnp:ClientSidePages>
      <pnp:ClientSidePage PageName="{resource:ClientSidePages_BenefitOverview_PageName}" Title="Side">
        <pnp:Sections><pnp:Section><pnp:Controls>
          <pnp:CanvasControl WebPartType="Custom" ControlId="ABC" JsonControlData="{&quot;properties&quot;:{&quot;dataSource&quot;:&quot;Alle&quot;}}" />
        </pnp:Controls></pnp:Section></pnp:Sections>
      </pnp:ClientSidePage>
    </pnp:ClientSidePages>
  </pnp:ProvisioningTemplate></pnp:Templates>
</pnp:Provisioning>
'@
    # The nested include is relative to the template folder, as in PP365.
    Set-Content -LiteralPath (Join-Path $Folder 'Objects/Lists/@.xml') -Encoding utf8NoBOM -Value @'
<pnp:Lists xmlns:pnp="http://schemas.dev.office.com/PnP/2022/09/ProvisioningSchema">
  <xi:include xmlns:xi="http://www.w3.org/2001/XInclude" href="Objects/Lists/Kolonnekonfig.xml" />
</pnp:Lists>
'@
    Set-Content -LiteralPath (Join-Path $Folder 'Objects/Lists/Kolonnekonfig.xml') -Encoding utf8NoBOM -Value @"
<pnp:ListInstance xmlns:pnp="http://schemas.dev.office.com/PnP/2022/09/ProvisioningSchema" Title="{resource:Lists_ProjectColumnConfiguration_Title}" Url="{resource:Lists_ProjectColumnConfiguration_Url}" TemplateType="100" Hidden="true">
  <pnp:ContentTypeBindings><pnp:ContentTypeBinding ContentTypeID="0x0100abcdef" /></pnp:ContentTypeBindings>
  <pnp:Views><View DisplayName="Alle" DefaultView="TRUE"><ViewFields><FieldRef Name="Title" /><FieldRef Name="GtPortfolioColumn" /></ViewFields></View></pnp:Views>
  <pnp:DataRows KeyColumn="Title" UpdateBehavior="$Behavior">
    <pnp:DataRow><pnp:DataValue FieldName="Title">Status omfang (Lav)</pnp:DataValue><pnp:DataValue FieldName="GtPortfolioColumn">43</pnp:DataValue></pnp:DataRow>
    <pnp:DataRow><pnp:DataValue FieldName="Title">{resource:Lists_ProjectColumns_Title}</pnp:DataValue></pnp:DataRow>
  </pnp:DataRows>
</pnp:ListInstance>
"@
    $Folder
}

Test-Case 'En malmappe med xi:include og tokens blir modellen' {
    $folder = New-TemplateFolder (New-TestFolder)
    $model = ConvertTo-PP365Model -TemplatePath $folder -Language 'nb-NO'
    Assert-Equal 'pp365-kartlegging/model@1' $model.schema 'Skjemaet'
    Assert-Equal 'Nytteeier' $model.siteFields.GtContosoField.displayName 'Tokenet er løst opp'
    Assert-Equal 'SiteFields_GtGainsResponsible_DisplayName' $model.siteFields.GtContosoField.displayNameResource 'Ressursnøkkelen følger verdien'
    Assert-Equal 'ProjectColumns' $model.siteFields.GtPortfolioColumn.lookupStem 'Oppslaget peker på listens nøkkel'
    Assert-True $model.contentTypes.Contains('0x0100ABCDEF') 'Innholdstype-ID med store bokstaver'
    Assert-Equal $true $model.contentTypes['0x0100ABCDEF'].fieldLinks[0].hidden 'Skjult kolonne i innholdstypen'
    Assert-True $model.lists.Contains('ProjectColumnConfiguration') 'Listen fra den nøstede xi:include finnes på ressursnøkkelen'
    $rows = $model.rows.ProjectColumnConfiguration
    Assert-Equal 'Title' $rows.keyColumn 'Nøkkelkolonnen'
    Assert-Equal 'Skip' $rows.updateBehavior 'UpdateBehavior'
    Assert-Equal @([ordered]@{ list = 'ProjectColumns'; id = 43 }) $rows.items[0].values.GtPortfolioColumn 'Oppslag på rad-ID'
    Assert-Equal 'Prosjektkolonner' $rows.items[1].key 'Tokenet i en datarad er løst opp, og raden har nøkkelen'
    Assert-Equal 2 $rows.items[1].position 'Plassen i malen'
    Assert-Equal @('Title', 'GtPortfolioColumn') $model.lists.ProjectColumnConfiguration.views['Alle'].fields 'Visningen'
    Assert-True $model.pages.Contains('Nytteoversikt.aspx') 'Sidenavnet er løst opp'
    Assert-Equal 'Alle' $model.pages['Nytteoversikt.aspx'].webParts[0].properties.dataSource 'Webdelens egenskaper'
    Assert-Equal 'Under' $model.navigation.quickLaunch[0].children[0].title 'Menyen med undermenyer'
    Assert-Equal 'SitePages/Home.aspx' $model.webSettings.WelcomePage 'Velkomstsiden'
}

Test-Case 'En xi:include til en fil som mangler, stopper med stien' {
    $folder = New-TestFolder
    Set-Content -LiteralPath (Join-Path $folder 'Portfolio.xml') -Value '<pnp:Provisioning xmlns:pnp="x"><xi:include xmlns:xi="http://www.w3.org/2001/XInclude" href="Objects/Mangler.xml" /></pnp:Provisioning>'
    Assert-Throws { ConvertTo-PP365Model -TemplatePath $folder } 'Objects/Mangler.xml' 'Manglende fil'
}

Test-Case 'En JSON-prosjektmal gir sidene, listene og lenkene' {
    $text = '{ "ClientSidePages": [{ "Name": "{{ClientSidePages_BenefitOverview_PageName}}" }], "Lists": [{ "Title": "{{Lists_BenefitsFollowup_Title}}" }, { "Title": "Egen", "Url": "Lists/EgenListe" }], "Navigation": { "QuickLaunch": [{ "Title": "Hjem", "Url": "{site}/SitePages/ProjectHome.aspx", "Children": [{ "Title": "Gevinster", "Url": "SitePages/Gevinstoversikt.aspx?x=1" }] }, { "Title": "Ekstern", "Url": "https://example.com/x" }, { "Title": "E-post", "Url": "mailto:x@contoso.no" }] } }'
    $info = Invoke-InModule { param($t) Read-PP365JsonTemplateInfo -Text $t -Resx (Read-PP365Resx -Language 'nb-NO') } @($text)
    Assert-Equal @('sitepages/nytteoversikt.aspx') $info.pages 'Siden'
    Assert-Equal @('lists/nytteoppflging', 'lists/egenliste') $info.lists 'Listene, med adressen SharePoint lager av tittelen'
    Assert-Equal @('sitepages/projecthome.aspx', 'sitepages/gevinstoversikt.aspx') $info.links 'Lenkene i menyen, også undermenyer, uten eksterne'
    Assert-True ($info.hash -like 'sha256:*') 'Hash av innholdet'
}

Test-Case 'En eksport blir modellen, også to eksporter fra samme hub' {
    Reset-MockTenant
    [void](New-MockHub -Language 'nb-NO' -Url 'https://contoso.sharepoint.com/sites/pp')
    $folder = New-TestFolder
    $manifest = Join-Path $folder 'm.json'
    '{"manifestVersion":1,"customer":"contoso","tenant":"contoso.sharepoint.com","exportFolder":"Eksport","hubs":[{"id":"prod","url":"https://contoso.sharepoint.com/sites/pp","role":"production","channel":"main","language":"nb-NO"}]}' | Set-Content -LiteralPath $manifest
    $rows = Export-PP365Tenant -Manifest $manifest -Part Rows 6>$null
    $structure = Export-PP365Tenant -Manifest $manifest -Part Structure 6>$null
    $model = ConvertTo-PP365Model -ExportFolder $rows.Folder, $structure.Folder
    Assert-Equal 'tenant' $model.source.kind 'Typen'
    Assert-Equal '1.13.1' $model.source.version 'Versjonen fra installasjonsloggen'
    Assert-Equal 'nb-NO' $model.source.language 'Språket'
    Assert-True $model.rows.Contains('PortfolioViews') 'Radene'
    Assert-Equal 'Text' $model.rows.PortfolioViews.columns.Title 'Kolonnene som ble lest'
    Assert-Equal 2 $model.listInventory.TemplateOptions.itemCount 'Antall elementer i listene'
    Assert-True $model.files.Contains('ProjectExtensions/Navigasjon.txt') 'Filene'
    Assert-Equal @('sitepages/gevinstoversikt.aspx') $model.files['ProjectExtensions/Navigasjon.txt'].links 'Lenkene i et tillegg (mailto er ikke med)'
    Assert-True $model.lists.Contains('TemplateOptions') 'Strukturen fra hub.xml'
    Assert-Equal 2 @($model.installLog).Count 'Installasjonsloggen'
    Assert-Equal 2 @($model.source.folders).Count 'Begge mappene'
}

Test-Case 'Kundens repo blir modellen, med radene fra malene og tilleggene' {
    $folder = New-TestFolder
    [void](New-TemplateFolder (Join-Path $folder 'Maler/Portfolio') -Behavior 'Overwrite')
    New-Item -ItemType Directory -Path (Join-Path $folder 'Maler/Tillegg') -Force | Out-Null
    '{ "Navigation": { "QuickLaunch": [{ "Title": "Gevinster", "Url": "SitePages/Gevinstoversikt.aspx" }] } }' | Set-Content -LiteralPath (Join-Path $folder 'Maler/Tillegg/Meny.txt')
    $manifest = Join-Path $folder 'm.json'
    '{"manifestVersion":1,"customer":"contoso","tenant":"contoso.sharepoint.com","exportFolder":"Eksport","hubs":[{"id":"prod","url":"https://contoso.sharepoint.com/sites/pp","role":"production","channel":"main","language":"nb-NO"}],"sources":{"hubTemplates":[{"path":"Maler/Portfolio"}],"extensions":["Maler/Tillegg/*.txt"]},"ownedRows":[{"list":"TemplateOptions","keys":["Contoso*"]}]}' | Set-Content -LiteralPath $manifest
    $model = ConvertTo-PP365Model -Manifest $manifest -Hub 'prod' -WarningAction SilentlyContinue
    Assert-Equal 'repo' $model.source.kind 'Typen'
    Assert-Equal 'Overwrite' $model.rows.ProjectColumnConfiguration.updateBehavior 'Kundens UpdateBehavior'
    Assert-Equal ([System.IO.Path]::Combine('Maler', 'Portfolio', 'Portfolio.xml')) $model.rows.ProjectColumnConfiguration.source 'Malen radene kommer fra'
    Assert-Equal @('sitepages/gevinstoversikt.aspx') $model.files['ProjectExtensions/Meny.txt'].links 'Tillegget'
    Assert-Equal 'TemplateOptions' $model.ownedRows[0].list 'ownedRows'
}

Complete-Tests
