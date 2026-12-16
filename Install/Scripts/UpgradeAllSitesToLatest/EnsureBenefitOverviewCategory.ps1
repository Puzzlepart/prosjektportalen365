# Runs on every upgrade, with or without -GevinstTilNytte. The hub upgrade to 1.14 (PreInstallUpgrade.ps1)
# moves the default columns in the hub list 'Prosjektinnholdskolonner' from the category «Gevinstoversikt»
# to «Nytteoversikt». The aggregation web part on a project's benefit overview page got its category
# ('dataSourceCategory') when the project was set up, so on a site made before 1.14 it still asks for
# «Gevinstoversikt», finds no columns and shows the title column alone. Only a web part whose category
# is exactly the old default is changed; a category the organization wrote itself is left alone.
# The English category («Benefit Overview») never changed, so an English hub has nothing to do here.
$benefitCategoryOld = "Gevinstoversikt"
$benefitCategoryNew = Get-Resource -Name "Lists_DataSources_Category_BenefitOverview"
if ([string]::IsNullOrEmpty($benefitCategoryNew) -or $benefitCategoryNew -eq $benefitCategoryOld) {
  return
}

$benefitSitePages = Get-PnPList -Identity "SitePages" -ErrorAction SilentlyContinue
if ($null -eq $benefitSitePages) {
  return
}

# One query finds the pages that mention the old category, so a site with nothing to fix costs
# one request. The canvas is HTML encoded; the exact test is done on the web part's own properties.
$benefitPages = @(Get-PnPListItem -List $benefitSitePages -PageSize 500 -Fields "FileLeafRef", "CanvasContent1" | Where-Object {
    $canvas = [System.Net.WebUtility]::HtmlDecode([string]$_["CanvasContent1"])
    $canvas.Contains("dataSourceCategory") -and $canvas.Contains($benefitCategoryOld)
  })
if ($benefitPages.Count -eq 0) {
  return
}

$benefitCategoryPattern = '("dataSourceCategory"\s*:\s*)"' + [regex]::Escape($benefitCategoryOld) + '"'
$benefitCategoryJson = ConvertTo-Json -InputObject $benefitCategoryNew -Compress
$benefitCategoryFailures = 0
foreach ($benefitPage in $benefitPages) {
  $benefitPageName = $benefitPage["FileLeafRef"]
  try {
    $benefitChanged = $false
    $benefitComponents = @(Get-PnPPageComponent -Page $benefitPageName -ErrorAction Stop | Where-Object { $_.PropertiesJson -match $benefitCategoryPattern })
    foreach ($benefitComponent in $benefitComponents) {
      # Only the one value is rewritten: a round trip of the whole properties JSON through
      # ConvertFrom-Json/ConvertTo-Json could alter other values (dates, for one).
      $benefitUpdatedJson = [regex]::Replace($benefitComponent.PropertiesJson, $benefitCategoryPattern, { param($m) $m.Groups[1].Value + $benefitCategoryJson })
      Set-PnPPageWebPart -Page $benefitPageName -Identity $benefitComponent.InstanceId -PropertiesJson $benefitUpdatedJson -ErrorAction Stop
      $benefitChanged = $true
    }
    if ($benefitChanged) {
      Set-PnPPage -Identity $benefitPageName -Publish -ErrorAction Stop | Out-Null
      Write-Host "`t`t[SUCCESS] Web part category on [$benefitPageName]: [$benefitCategoryOld] -> [$benefitCategoryNew]" -ForegroundColor Green
    }
  }
  catch {
    $benefitCategoryFailures++
    Write-Host "`t`t[WARNING] Failed to update the web part category on [$benefitPageName]: $($_.Exception.Message)" -ForegroundColor Yellow
  }
}

if ($benefitCategoryFailures -gt 0) {
  throw "$benefitCategoryFailures page(s) still have the web part category [$benefitCategoryOld]"
}
