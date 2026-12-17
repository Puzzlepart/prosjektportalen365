# No version gate: the hub's installation log says what was installed, not whether this script ran
# on the sites. A hub that took 1.14.0 without it read as "previous version 1.14.0" on the next
# upgrade, and the step was skipped for good. The state of the list decides instead (below).

# Names in the installation's language: an English project site has the list "Stakeholders", so
# the Norwegian title made this step skip every English site.
$listName = Get-Resource -Name "Lists_Stakeholders_Title"
$newFieldId = "ba8e9bcd-d8af-41e2-a24c-d279e07f1b56"
$termGroupName = "Prosjektportalen"
# The term set has this one name in every language (Templates/Taxonomy/Taxonomy.xml).
$termSetName = "Interessentgrupper"
$termSetPath = "$termGroupName|$termSetName"
$contentTypeName = Get-Resource -Name "ContentTypes_Stakeholder_Name"
$oldFieldNames = @("GtStakeholderGroup", "GtBAStakeholderGroup")

$list = Find-SiteList -Identity $listName
if ($null -eq $list) {
    return
}

# A list is migrated when it has the field and no legacy Choice field is left visible: hiding them
# (4. below) is the last thing done. Running the rest again then would copy the old
# values, which are hidden and never deleted, back into items a user has emptied since. A list with
# the field and a legacy field still visible is half-way: a run that stopped after 1., or the field
# came with a new run of the setup wizard, which adds it and migrates nothing. That list is taken
# up from 2.; with the field alone as the test it would stay half-way for good.
$existingField = Get-PnPField -List $listName -Identity $newFieldId -ErrorAction SilentlyContinue
$visibleLegacyFields = @($oldFieldNames | Where-Object {
        $legacyField = Get-PnPField -List $listName -Identity $_ -ErrorAction SilentlyContinue
        $null -ne $legacyField -and -not $legacyField.Hidden
    })
if ($null -ne $existingField -and $visibleLegacyFields.Count -eq 0) {
    Write-Host "`t`tThe site already has the GtStakeholderGroups field" -ForegroundColor Green
    return
}

Write-Host "`t`tMigrating stakeholder group field on list '$listName'"

# 1. Add the new site column (taxonomy) and bind to the list/content type if missing.
if ($null -eq $existingField) {
    try {
        $siteField = Get-PnPField -Identity $newFieldId -ErrorAction SilentlyContinue
        if ($null -eq $siteField) {
            Write-Host "`t`t`tAdding site column GtStakeholderGroups (TermSet: $termSetPath)"
            Add-PnPTaxonomyField `
                -DisplayName (Get-Resource -Name "SiteFields_GtStakeholderGroups_DisplayName") `
                -InternalName "GtStakeholderGroups" `
                -Group (Get-Resource -Name "SiteFields_Project_Group") `
                -TermSetPath $termSetPath `
                -MultiValue `
                -Id $newFieldId | Out-Null
        }

        Write-Host "`t`t`tAdding GtStakeholderGroups to list '$listName'"
        Add-PnPField -List $listName -Field "GtStakeholderGroups" -ErrorAction Stop | Out-Null

        $contentType = Get-PnPContentType -List $listName -Identity $contentTypeName -ErrorAction SilentlyContinue
        if ($null -ne $contentType) {
            Add-PnPFieldToContentType -Field "GtStakeholderGroups" -ContentType $contentType.Name -ErrorAction Stop | Out-Null
        }
    }
    catch {
        Write-Host "`t`t[ERROR] Could not add GtStakeholderGroups field: $($_.Exception.Message)" -ForegroundColor Yellow
        throw
    }
}
else {
    Write-Host "`t`t`tThe list has GtStakeholderGroups, but a legacy field is still visible ($($visibleLegacyFields -join ', ')): completing the migration"
}

# 2. Migrate existing data from the old Choice fields to the new taxonomy field.
$failedItems = 0
$termCache = @{}
$hasOldField = @{}
foreach ($oldName in $oldFieldNames) {
    $hasOldField[$oldName] = $null -ne (Get-PnPField -List $listName -Identity $oldName -ErrorAction SilentlyContinue)
}

if ($hasOldField.Values -contains $true) {
    $items = Get-PnPListItem -List $listName -PageSize 500
    foreach ($item in $items) {
        try {
            $existingNew = $item["GtStakeholderGroups"]
            if ($null -ne $existingNew -and $existingNew.Count -gt 0) { continue }

            $labels = @()
            foreach ($oldName in $oldFieldNames) {
                if (-not $hasOldField[$oldName]) { continue }
                $val = $item[$oldName]
                if ([string]::IsNullOrWhiteSpace($val)) { continue }
                # Choice fields normally store a single string; be defensive about ';#' separators too.
                foreach ($part in ([string]$val).Split(@(";#", ";"), [StringSplitOptions]::RemoveEmptyEntries)) {
                    $clean = $part.Trim()
                    if (-not [string]::IsNullOrWhiteSpace($clean)) { $labels += $clean }
                }
            }
            $labels = $labels | Where-Object { $_ } | Select-Object -Unique
            if ($labels.Count -eq 0) { continue }

            $termIds = @()
            foreach ($label in $labels) {
                if (-not $termCache.ContainsKey($label)) {
                    $term = Get-PnPTerm -TermSet $termSetName -TermGroup $termGroupName -Identity $label -ErrorAction SilentlyContinue
                    if ($null -eq $term) {
                        Write-Host "`t`t`tCreating new term '$label' in $termSetPath"
                        $term = New-PnPTerm -TermSet $termSetName -TermGroup $termGroupName -Name $label -ErrorAction Stop
                    }
                    $termCache[$label] = $term.Id
                }
                $termIds += $termCache[$label].ToString()
            }

            Set-PnPListItem -List $listName -Identity $item.Id -Values @{ "GtStakeholderGroups" = [string[]]$termIds } -UpdateType SystemUpdate -ErrorAction Stop | Out-Null
        }
        catch {
            Write-Host "`t`t[WARN] Could not migrate item $($item.Id): $($_.Exception.Message)" -ForegroundColor Yellow
            $failedItems++
        }
    }
}
# An item that fails does not keep the others from being copied, but it fails the step, before the
# views are changed and the Choice fields hidden: hidden, the list would count as migrated, and the
# value that was not copied would be out of sight for good. The list is taken up again on the next run.
if ($failedItems -gt 0) {
    throw "$failedItems item(s) in '$listName' could not be migrated: the legacy fields are left visible"
}

# 3. Swap legacy fields for the new field in all list views referencing them. Before the hiding: a
# failure here leaves the Choice fields visible, so the next run takes the list up again.
try {
    $views = Get-PnPView -List $listName -ErrorAction Stop
    foreach ($view in $views) {
        $viewFields = @($view.ViewFields)
        if (-not ($viewFields | Where-Object { $oldFieldNames -contains $_ })) { continue }
        $newList = New-Object System.Collections.Generic.List[string]
        $alreadyHasNew = $viewFields -contains "GtStakeholderGroups"
        foreach ($vf in $viewFields) {
            if ($oldFieldNames -contains $vf) {
                if (-not $alreadyHasNew -and -not $newList.Contains("GtStakeholderGroups")) {
                    $newList.Add("GtStakeholderGroups")
                    $alreadyHasNew = $true
                }
                continue
            }
            $newList.Add($vf)
        }
        Set-PnPView -List $listName -Identity $view.Id -Fields $newList.ToArray() | Out-Null
        Write-Host "`t`t`tUpdated view '$($view.Title)' to use GtStakeholderGroups"
    }
}
catch {
    Write-Host "`t`t[WARN] Could not update list views: $($_.Exception.Message)" -ForegroundColor Yellow
    throw
}

# 4. Hide the legacy Choice fields on the list, without deleting data. A field SharePoint will not
# hide is a warning, not a failure: project sites from early 2022 have the Choice field with
# CanToggleHidden="FALSE" ("Kan ikke endre Hidden-attributtet for dette feltet" on three sites of the
# dev hub, 2026-12-15). The values are copied and the views changed by then, the field stays beside
# the new one, and as a failure it would fail every run for a thing no run can change. Such a list
# still counts as half-way (above), so each run goes through it again.
foreach ($oldName in $oldFieldNames) {
    $f = Get-PnPField -List $listName -Identity $oldName -ErrorAction SilentlyContinue
    if ($null -ne $f -and -not $f.Hidden) {
        try {
            Set-PnPField -List $listName -Identity $oldName -Values @{ Hidden = $true } | Out-Null
            Write-Host "`t`t`tHidden legacy field '$oldName'"
        }
        catch {
            Write-Host "`t`t[WARN] Could not hide field '$oldName': $($_.Exception.Message)" -ForegroundColor Yellow
        }
    }
}
