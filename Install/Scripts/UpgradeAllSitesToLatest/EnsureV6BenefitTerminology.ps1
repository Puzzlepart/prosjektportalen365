<#
Prosjektveiviseren v6 (område C/K): oppdaterer visningsnavn fra gevinst- til
nytteterminologi på prosjektområdet.

Kjører KUN når UpgradeAllSitesToLatest.ps1 kalles med -GevinstTilNytte — uten bryteren
beholder prosjektområdene dagens terminologi (opt-in per installasjon).

Endrer bare visning: felt-DisplayName, listetitler og navigasjonstitler. Interne
feltnavn (StaticName/Name), liste-URL-er og listedata røres aldri. Hver omdøping er
vaktet på kjente standardtitler fra tidligere versjoner — har virksomheten selv
omdøpt et felt eller en liste, hoppes den over. Vakten gjelder PER NIVÅ: nettsteds-
felt oppdateres uten -UpdateExistingLists, og hvert listefelt omdøpes separat kun
når listefeltets egen tittel er en kjent standardtittel.
#>

if (-not $GevinstTilNytte.IsPresent) {
    return
}

Write-Host "`t`tEnsuring v6 benefit terminology (gevinst -> nytte) for site fields, lists and navigation"

# A rename that fails does not keep the others from being tried: each is counted, and the step
# fails at the end, so the site is reported as failed with every rename it could take done.
$retitleFailures = 0

# --- Feltvisningsnavn (web-nivå) -------------------------------------------------
$FieldRetitleMap = @(
    @{ InternalName = "GtGainsResponsible"; OldTitles = @("Gevinstansvarlig", "Gains responsible"); NewTitleResource = "SiteFields_GtGainsResponsible_DisplayName" },
    @{ InternalName = "GtGainsOwner"; OldTitles = @("Gevinsteier", "Gains owner"); NewTitleResource = "SiteFields_GtGainsOwner_DisplayName" },
    @{ InternalName = "GtGainsTurnover"; OldTitles = @("Gevinstomsetting", "Gain turnover"); NewTitleResource = "SiteFields_GtGainsTurnover_DisplayName" },
    @{ InternalName = "GtGainsType"; OldTitles = @("Gevinsttype", "Type of gain"); NewTitleResource = "SiteFields_GtGainsType_DisplayName" },
    @{ InternalName = "GtPrereqProfitAchievement"; OldTitles = @("Forutsetninger for gevinstoppnåelse", "Prerequisites for gain achievement"); NewTitleResource = "SiteFields_GtPrereqProfitAchievement_DisplayName" }
)
foreach ($Entry in $FieldRetitleMap) {
    try {
        $Field = Get-PnPField -Identity $Entry.InternalName -ErrorAction SilentlyContinue
        if ($null -eq $Field) { continue }
        $NewTitle = Get-Resource -Name $Entry.NewTitleResource
        if ($Field.Title -ne $NewTitle -and $Entry.OldTitles -contains $Field.Title) {
            # Bevisst UTEN -UpdateExistingLists: en tittel-pushdown ville overkjørt
            # listefelt virksomheten selv har omdøpt. Listefeltene håndteres i stedet
            # enkeltvis (og vaktet) i $ListFieldRetitleMap under.
            Set-PnPField -Identity $Entry.InternalName -Values @{ Title = $NewTitle } >$null
            Write-Host "`t`t[SUCCESS] Field [$($Entry.InternalName)]: [$($Field.Title)] -> [$NewTitle]" -ForegroundColor Green
        }
    }
    catch {
        Write-Host "`t`t[WARNING] Failed to retitle field [$($Entry.InternalName)]: $($_.Exception.Message)" -ForegroundColor Yellow
        $retitleFailures++
    }
}

# --- Gevinstlistene: listetittel og listespesifikke felt --------------------------
# Listene identifiseres på URL (endres aldri); tittelen omdøpes kun fra kjent standard.
# Ressursene gir URL-en nye områder får. Fra 1.14 er den norske URL-en selv i nytte-
# terminologi, mens lister opprettet før 1.14 ligger på den gamle: begge prøves, ellers
# finnes ingen liste på nettopp de områdene steget er til for.
$BenefitListUrls = [ordered]@{
    Analysis = @(((Get-Resource -Name "Navigation_BenefitsAnalysis_Url") -replace "/AllItems\.aspx$", ""), "Lists/Gevinstanalyse og gevinstrealiseringsplan")
    Followup = @(((Get-Resource -Name "Navigation_BenefitsFollowup_Url") -replace "/AllItems\.aspx$", ""), "Lists/Gevinstoppflging")
}
$BenefitLists = @{}
foreach ($Key in $BenefitListUrls.Keys) {
    foreach ($ListUrl in ($BenefitListUrls[$Key] | Select-Object -Unique)) {
        $List = Get-PnPList -Identity $ListUrl -ErrorAction SilentlyContinue
        if ($null -ne $List) {
            $BenefitLists[$Key] = @{ List = $List; Url = $ListUrl }
            break
        }
    }
}

$ListRetitleMap = @(
    @{ List = "Analysis"; OldTitles = @("Gevinstanalyse og gevinstrealiseringsplan", "Benefits analysis and realization plan"); NewTitleResource = "Lists_BenefitsAnalysis_Title" },
    @{ List = "Followup"; OldTitles = @("Gevinstoppfølging", "Benefits follow-up", "Benefit Followup"); NewTitleResource = "Lists_BenefitsFollowup_Title" }
)
foreach ($Entry in $ListRetitleMap) {
    try {
        if (-not $BenefitLists.ContainsKey($Entry.List)) { continue }
        $List = $BenefitLists[$Entry.List].List
        $NewTitle = Get-Resource -Name $Entry.NewTitleResource
        if ($List.Title -ne $NewTitle -and $Entry.OldTitles -contains $List.Title) {
            Set-PnPList -Identity $List.Id -Title $NewTitle >$null
            Write-Host "`t`t[SUCCESS] List at [$($BenefitLists[$Entry.List].Url)]: [$($List.Title)] -> [$NewTitle]" -ForegroundColor Green
        }
    }
    catch {
        Write-Host "`t`t[WARNING] Failed to retitle list [$($Entry.List)]: $($_.Exception.Message)" -ForegroundColor Yellow
        $retitleFailures++
    }
}

# Listefeltene på gevinstanalyse-listen (nettstedsfeltene over oppdateres uten
# pushdown, så hvert listefelt omdøpes her — vaktet på listefeltets egen tittel),
# tittelfeltet («Gevinst» -> «Nyttevirkning») og oppslagsfeltene på oppfølgingslisten.
$ListFieldRetitleMap = @(
    @{ List = "Analysis"; InternalName = "GtGainsResponsible"; OldTitles = @("Gevinstansvarlig", "Gains responsible"); NewTitleResource = "SiteFields_GtGainsResponsible_DisplayName" },
    @{ List = "Analysis"; InternalName = "GtGainsOwner"; OldTitles = @("Gevinsteier", "Gains owner"); NewTitleResource = "SiteFields_GtGainsOwner_DisplayName" },
    @{ List = "Analysis"; InternalName = "GtGainsTurnover"; OldTitles = @("Gevinstomsetting", "Gain turnover"); NewTitleResource = "SiteFields_GtGainsTurnover_DisplayName" },
    @{ List = "Analysis"; InternalName = "GtGainsType"; OldTitles = @("Gevinsttype", "Type of gain"); NewTitleResource = "SiteFields_GtGainsType_DisplayName" },
    @{ List = "Analysis"; InternalName = "GtPrereqProfitAchievement"; OldTitles = @("Forutsetninger for gevinstoppnåelse", "Prerequisites for gain achievement"); NewTitleResource = "SiteFields_GtPrereqProfitAchievement_DisplayName" },
    @{ List = "Analysis"; InternalName = "Title"; OldTitles = @("Gevinst", "Benefit"); NewTitleResource = "ListFields_Benefit_DisplayName" },
    @{ List = "Followup"; InternalName = "GtGainLookup"; OldTitles = @("Gevinst", "Gain"); NewTitleResource = "ListFields_GainLookup_DisplayName" },
    @{ List = "Followup"; InternalName = "GtGainLookup_ID"; OldTitles = @("Gevinst-ID", "Gevinst:ID", "Gain ID"); NewTitleResource = "ListFields_GainLookup_ID_DisplayName" }
)
foreach ($Entry in $ListFieldRetitleMap) {
    try {
        if (-not $BenefitLists.ContainsKey($Entry.List)) { continue }
        $List = $BenefitLists[$Entry.List].List
        $Field = Get-PnPField -List $List.Id -Identity $Entry.InternalName -ErrorAction SilentlyContinue
        if ($null -eq $Field) { continue }
        $NewTitle = Get-Resource -Name $Entry.NewTitleResource
        if ($Field.Title -ne $NewTitle -and $Entry.OldTitles -contains $Field.Title) {
            Set-PnPField -List $List.Id -Identity $Entry.InternalName -Values @{ Title = $NewTitle } >$null
            Write-Host "`t`t[SUCCESS] List field [$($Entry.InternalName)] at [$($BenefitLists[$Entry.List].Url)]: [$($Field.Title)] -> [$NewTitle]" -ForegroundColor Green
        }
    }
    catch {
        Write-Host "`t`t[WARNING] Failed to retitle list field [$($Entry.InternalName)]: $($_.Exception.Message)" -ForegroundColor Yellow
        $retitleFailures++
    }
}

# --- Navigasjonstitler -------------------------------------------------------------
# PnP.PowerShell 3.2.0 (den som følger med pakken) har ingen Set-PnPNavigationNode, så
# tittelen settes på CSOM-noden Get-PnPNavigationNode returnerer. Analyse- og
# oppfølgingsnodene ligger på nivå 2, under «Gevinstoversikt», og Get-PnPNavigationNode
# gir bare nivå 1: menyene gås derfor gjennom nivå for nivå.
$NavRetitleMap = @(
    @{ OldTitles = @("Gevinstoversikt", "Benefits Overview"); NewTitleResource = "Navigation_BenefitsOverview_Title" },
    @{ OldTitles = @("Gevinstanalyse og gevinstrealiseringsplan", "Benefits Analysis and Realization Plan"); NewTitleResource = "Navigation_BenefitsAnalysis_Title" },
    @{ OldTitles = @("Gevinstoppfølging", "Benefits Followup", "Benefits follow-up"); NewTitleResource = "Navigation_BenefitsFollowup_Title" },
    # Ikke en standardtittel fra malene våre, men brukt som overordnet menypunkt i
    # virksomheters egne maler (sett hos en kunde 2026-12). Ingen ressurs: tittelen står her.
    @{ OldTitles = @("Gevinstarbeid"); NewTitle = "Nyttearbeid" }
)
try {
    $NavNodes = @(@(Get-PnPNavigationNode -Location QuickLaunch -ErrorAction Stop) + @(Get-PnPNavigationNode -Location TopNavigationBar -ErrorAction Stop) | Where-Object { $null -ne $_ })
    while ($NavNodes.Count -gt 0) {
        foreach ($Node in $NavNodes) {
            $Entry = $NavRetitleMap | Where-Object { $_.OldTitles -contains $Node.Title } | Select-Object -First 1
            if ($null -ne $Entry) {
                $NewTitle = if ($Entry.NewTitle) { $Entry.NewTitle } else { Get-Resource -Name $Entry.NewTitleResource }
                if ($Node.Title -ne $NewTitle) {
                    $OldTitle = $Node.Title
                    $Node.Title = $NewTitle
                    $Node.Update()
                    # Rett etter Update(): kjøres en annen PnP-cmdlet mens endringen venter,
                    # bytter PnP ut tilkoblingens kontekst, og endringen forkastes uten feil.
                    Invoke-PnPQuery
                    Write-Host "`t`t[SUCCESS] Navigation node: [$OldTitle] -> [$NewTitle]" -ForegroundColor Green
                }
            }
        }
        # Barna til hele nivået hentes i én forespørsel.
        foreach ($Node in $NavNodes) { $Node.Context.Load($Node.Children) }
        Invoke-PnPQuery
        $NavNodes = @($NavNodes | ForEach-Object { $_.Children } | Where-Object { $null -ne $_ })
    }
}
catch {
    Write-Host "`t`t[WARNING] Failed to retitle navigation nodes: $($_.Exception.Message)" -ForegroundColor Yellow
    $retitleFailures++
}

if ($retitleFailures -gt 0) {
    throw "$retitleFailures rename(s) to the v6 benefit terminology failed"
}
