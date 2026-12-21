<#
Prosjektveiviseren v6 (område C/K): oppdaterer visningsnavn og hjelpetekster fra gevinst- til
nytteterminologi på prosjektområdet.

Kjører KUN når UpgradeAllSitesToLatest.ps1 kalles med -GevinstTilNytte — uten bryteren
beholder prosjektområdene dagens terminologi (opt-in per installasjon).

Endrer bare det brukeren leser: titler og hjelpetekster på områdekolonner og listefelt,
listetitler, visningen «Etter gevinsttype», navn på innholdstyper og navigasjonstitler. Interne
feltnavn (StaticName/Name), liste-URL-er, innholdstype-ID-er og listedata røres aldri. Hver endring
er vaktet på kjente standardverdier fra tidligere versjoner (1.0.0 til 1.13.1, norsk og engelsk)
— har virksomheten selv endret en tekst, hoppes den over. Vakten gjelder PER NIVÅ:
områdekolonner oppdateres uten -UpdateExistingLists, og hvert listefelt endres separat, kun
når listefeltets egen tekst er en kjent standardverdi.

Gevinstsidene (sidetittel, webdelens tittel og datakilde) endres ikke her. Sidene virker som
før: webdelene regner kategoriene «Gevinstoversikt» og «Nytteoversikt» som den samme.
#>

if (-not $GevinstTilNytte.IsPresent) {
    return
}

Write-Host "`t`tEnsuring v6 benefit terminology (gevinst -> nytte) for fields, lists, content types and navigation"

# A change that fails does not keep the others from being tried: each is counted, and the step
# fails at the end, so the site is reported as failed with every change it could take done. A
# table, so the functions below count in the same place.
$BenefitRun = @{ Failures = 0 }

# Gjør én endring og skriver den ut. Handlingen kjøres herfra og ser variablene til den som
# kaller, så parameterne her har navn ingen annen bruker.
function Invoke-BenefitChange {
    param([string]$ChangeTarget, [string]$ChangeText, [scriptblock]$ChangeAction)
    try {
        & $ChangeAction
        Write-Host "`t`t[SUCCESS] $($ChangeTarget.Substring(0, 1).ToUpper())$($ChangeTarget.Substring(1)): $ChangeText" -ForegroundColor Green
    }
    catch {
        Write-Host "`t`t[WARNING] Failed to retitle $($ChangeTarget): $($_.Exception.Message)" -ForegroundColor Yellow
        $BenefitRun.Failures++
    }
}

# Tittel og hjelpetekst på ett felt, på området ($List er $null) eller i en liste. $AllFields er
# feltene hentet i én forespørsel: et oppslag på et felt som ikke finnes, kan gi en feil som
# -ErrorAction ikke stopper.
function Update-BenefitField {
    param($List, [string]$ListUrl, [object[]]$AllFields, [hashtable]$Rule)
    $Field = $AllFields | Where-Object { $null -ne $_ -and $_.InternalName -eq $Rule.Name } | Select-Object -First 1
    if ($null -eq $Field) { return }
    $FieldTarget = if ($null -ne $List) { "list field [$($Rule.Name)] at [$ListUrl]" } else { "field [$($Rule.Name)]" }
    $Texts = @(
        @{ Property = "Title"; Resource = $Rule.TitleResource; Old = $Rule.OldTitles },
        @{ Property = "Description"; Resource = $Rule.DescriptionResource; Old = $Rule.OldDescriptions }
    )
    foreach ($Text in $Texts) {
        if (-not $Text.Resource) { continue }
        $NewText = Get-Resource -Name $Text.Resource
        $OldText = $Field.($Text.Property)
        if ($OldText -eq $NewText -or $Text.Old -notcontains $OldText) { continue }
        $FieldArguments = @{ Identity = $Rule.Name; Values = @{ $Text.Property = $NewText } }
        if ($null -ne $List) { $FieldArguments.List = $List.Id }
        $FieldText = if ($Text.Property -eq "Title") { "[$OldText] -> [$NewText]" } else { "help text updated" }
        # Bevisst UTEN -UpdateExistingLists: en pushdown ville overkjørt listefelt virksomheten
        # selv har endret. Listefeltene håndteres i stedet enkeltvis (og vaktet).
        Invoke-BenefitChange $FieldTarget $FieldText { Set-PnPField @FieldArguments >$null }
    }
}

# --- Feltene: titler og hjelpetekster, med standardverdiene fra før 1.14 -----------
# Hjelpeteksten står på områdekolonnen og på kopien i hver liste, og skjemaet viser listens.
# Engelske verdier står bare der de er endret i 1.14.
$BenefitFieldRules = @(
    @{
        Name = "GtGainsResponsible"
        TitleResource = "SiteFields_GtGainsResponsible_DisplayName"; OldTitles = @("Gevinstansvarlig", "Gains responsible")
        DescriptionResource = "SiteFields_GtGainsResponsible_Description"; OldDescriptions = @(
            'Hvem er gevinstansvarlig for prosjektet?', # 1.2.7-1.13.1
            'Er den rollen som har det overordnede ansvaret for at prosjektets gevinster blir realisert. Den gevinstansvarlige skal normalt være en leder plassert i den delen av en linjeorganisasjon som skal realisere gevinstene.', # 1.2.0-1.2.6
            'Ansvarlig for realisering av gevinst', # 1.0.0-1.1.9
            'Who is responsible for the project''s gains?' # en-US 1.12.0-1.13.1
        )
    },
    @{
        Name = "GtGainsOwner"
        TitleResource = "SiteFields_GtGainsOwner_DisplayName"; OldTitles = @("Gevinsteier", "Gains owner")
        DescriptionResource = "SiteFields_GtGainsOwner_Description"; OldDescriptions = @(
            'Dersom gevinstene skal realiseres i ulike deler av organisasjonen (eller i flere virksomheter) anbefales det å oppnevne en gevinsteier i de ulike delene av linjeorganisasjonen (eller virksomhetene) som eier ulike deler av de planlagte gevinstene. Gevinsteiere har da et distribuert ansvar for sin del av gevinstene, og har en viktig rolle som den gevinstansvarliges forlengede arm og lokale støttespiller.', # 1.2.7-1.13.1
            'Dersom gevinstene skal realiseres i ulike deler av organisasjonen (eller i flere virksomheter) anbefales det å oppnevne en gevinsteier i de ulike delene av linjeorganisasjonen (eller virksomhetene) som eier ulike deler av de planlagte gevinstene. Gevinsteiere har da et distribuert ansvar for sin del av gevinstene, og har en viktig rolle som den gevinstansvarliges "forlengede arm" og lokale støttespiller.', # 1.2.0-1.2.6
            'If the benefits are to be realized in different parts of the organization (or in several businesses), it is recommended to appoint a benefit owner in the different parts of the line organization (or the businesses) that own different parts of the planned benefits. Benefit owners then have a distributed responsibility for their part of the benefits, and play an important role as the benefit responsible''s extended arm and local supporter.' # en-US 1.12.0-1.13.1
        )
    },
    @{
        Name = "GtGainsTurnover"
        TitleResource = "SiteFields_GtGainsTurnover_DisplayName"; OldTitles = @("Gevinstomsetting", "Gain turnover")
        DescriptionResource = "SiteFields_GtGainsTurnover_Description"; OldDescriptions = @(
            'Hvordan skal gevinsten realiseres?', # 1.2.3-1.13.1
            ' Hvordan skal gevinsten realiseres?', # 1.0.0-1.2.2, med mellomrom først
            'How will the gain be realized?' # en-US 1.12.0-1.13.1
        )
    },
    @{ Name = "GtGainsType"; TitleResource = "SiteFields_GtGainsType_DisplayName"; OldTitles = @("Gevinsttype", "Type of gain") },
    @{
        Name = "GtPrereqProfitAchievement"
        TitleResource = "SiteFields_GtPrereqProfitAchievement_DisplayName"; OldTitles = @("Forutsetninger for gevinstoppnåelse", "Prerequisites for gain achievement")
        DescriptionResource = "SiteFields_GtPrereqProfitAchievement_Description"; OldDescriptions = @(
            'Hvilke forutsetninger må ligge til grunn for gevinstoppnåelse?' # 1.2.7-1.13.1
        )
    },
    @{
        Name = "GtRealizationTime"
        DescriptionResource = "SiteFields_GtRealizationTime_Description"; OldDescriptions = @(
            'Forventet tidspunkt for realisering av gevinsten' # 1.0.0-1.13.1
        )
    },
    @{
        Name = "GtDesiredValue"
        DescriptionResource = "SiteFields_GtDesiredValue_Description"; OldDescriptions = @(
            'Oppgi verdien når gevinsten anses som realisert', # 1.2.7-1.13.1
            'Verdi når gevinsten er realisert', # 1.0.0-1.2.6
            'Indicate the value when the gain is considered realized' # en-US 1.12.0-1.13.1
        )
    }
)

# --- Innholdstypene: på området, og kopien i listen som bruker den -----------------
# I en liste har innholdstypen en egen ID som begynner med områdetypens.
$BenefitContentTypes = @{
    Benefit  = @{ Id = "0x01004F466123309D46BAB9D5C6DE89A6CF67"; NameResource = "ContentTypes_Benefit_Name"; OldNames = @("Gevinst") }
    Followup = @{ Id = "0x010039EAFDC2A1624C1BA1A444FC8FE85DEC"; NameResource = "ContentTypes_BenefitFollowup_Name"; OldNames = @("Gevinstoppfølging") }
}

# --- Listene -----------------------------------------------------------------------
# Listene identifiseres på URL (endres aldri), Prosjektegenskaper på tittelen, som er den
# samme som før. Ressursene gir URL-en nye områder får. Fra 1.14 er den norske URL-en til
# gevinstlistene selv i nytteterminologi, mens lister opprettet før 1.14 ligger på den gamle:
# begge prøves, ellers finnes ingen liste på nettopp de områdene steget er til for.
$BenefitListRules = @(
    @{
        Identities       = @(((Get-Resource -Name "Navigation_BenefitsAnalysis_Url") -replace "/AllItems\.aspx$", ""), "Lists/Gevinstanalyse og gevinstrealiseringsplan")
        TitleResource    = "Lists_BenefitsAnalysis_Title"; OldTitles = @("Gevinstanalyse og gevinstrealiseringsplan", "Benefits analysis and realization plan")
        Fields           = $BenefitFieldRules + @(
            @{ Name = "Title"; TitleResource = "ListFields_Benefit_DisplayName"; OldTitles = @("Gevinst", "Benefit") },
            @{
                Name = "GtChangeLookup"
                DescriptionResource = "ListFields_ChangeLookup_Description"; OldDescriptions = @(
                    'Hvilken endring fra endringsanalysen skal gevinsten knyttes mot?' # 1.2.7-1.13.1
                )
            }
        )
        # «Pr gevinsttype» til og med 1.11.1, «Gevinsttype» i 1.12.0, «Etter gevinsttype» fra 1.12.1.
        Views            = @(@{ TitleResource = "View_ByBenefitType_DisplayName"; OldTitles = @("Etter gevinsttype", "Gevinsttype", "Pr gevinsttype") })
        ContentTypes     = @($BenefitContentTypes.Benefit)
    },
    @{
        Identities       = @(((Get-Resource -Name "Navigation_BenefitsFollowup_Url") -replace "/AllItems\.aspx$", ""), "Lists/Gevinstoppflging")
        TitleResource    = "Lists_BenefitsFollowup_Title"; OldTitles = @("Gevinstoppfølging", "Benefits follow-up", "Benefit Followup")
        ContentTypes     = @($BenefitContentTypes.Followup)
    },
    @{
        # Oppslagsfeltene til gevinst ligger i måleindikatorlisten, ikke i oppfølgingslisten.
        Identities       = @(((Get-Resource -Name "Navigation_MeasurementIndicators_Url") -replace "/AllItems\.aspx$", ""), "Lists/Mleindikatorer")
        Fields           = $BenefitFieldRules + @(
            @{ Name = "GtGainLookup"; TitleResource = "ListFields_GainLookup_DisplayName"; OldTitles = @("Gevinst", "Gain") },
            # «Gevinst:ID» til og med 1.11.1, «Gevinst-ID» fra 1.12.0.
            @{ Name = "GtGainLookup_ID"; TitleResource = "ListFields_GainLookup_ID_DisplayName"; OldTitles = @("Gevinst-ID", "Gevinst:ID", "Gain ID") }
        )
    },
    @{
        Identities       = @((Get-Resource -Name "Lists_ProjectProperties_Title"))
        Fields           = $BenefitFieldRules
    }
)

# --- Områdekolonnene og områdets innholdstyper ---------------------------------------
try {
    $BenefitSiteFields = @(Get-PnPField)
    foreach ($BenefitFieldRule in $BenefitFieldRules) {
        Update-BenefitField -List $null -AllFields $BenefitSiteFields -Rule $BenefitFieldRule
    }
}
catch {
    Write-Host "`t`t[WARNING] Failed to retitle the site's fields: $($_.Exception.Message)" -ForegroundColor Yellow
    $BenefitRun.Failures++
}

try {
    $BenefitSiteTypes = @(Get-PnPContentType)
    foreach ($TypeRule in $BenefitContentTypes.Values) {
        $NewName = Get-Resource -Name $TypeRule.NameResource
        $Type = $BenefitSiteTypes | Where-Object { $null -ne $_ -and "$($_.Id.StringValue)" -eq $TypeRule.Id } | Select-Object -First 1
        if ($null -eq $Type -or $Type.Name -eq $NewName -or $TypeRule.OldNames -notcontains $Type.Name) { continue }
        Invoke-BenefitChange "content type" "[$($Type.Name)] -> [$NewName]" { Set-PnPContentType -Identity $TypeRule.Id -Name $NewName >$null }
    }
}
catch {
    Write-Host "`t`t[WARNING] Failed to retitle the site's content types: $($_.Exception.Message)" -ForegroundColor Yellow
    $BenefitRun.Failures++
}

# --- Listene: tittel, felt, visning og innholdstype ----------------------------------
foreach ($ListRule in $BenefitListRules) {
    $List = $null
    $ListUrl = $null
    try {
        foreach ($ListIdentity in ($ListRule.Identities | Select-Object -Unique)) {
            $List = Get-PnPList -Identity $ListIdentity -ErrorAction SilentlyContinue
            if ($null -ne $List) {
                $ListUrl = $ListIdentity
                break
            }
        }
        if ($null -eq $List) { continue }

        if ($ListRule.TitleResource) {
            $NewTitle = Get-Resource -Name $ListRule.TitleResource
            if ($List.Title -ne $NewTitle -and $ListRule.OldTitles -contains $List.Title) {
                Invoke-BenefitChange "list at [$ListUrl]" "[$($List.Title)] -> [$NewTitle]" { Set-PnPList -Identity $List.Id -Title $NewTitle >$null }
            }
        }

        if ($ListRule.Fields) {
            $ListFields = @(Get-PnPField -List $List.Id)
            foreach ($BenefitFieldRule in $ListRule.Fields) {
                Update-BenefitField -List $List -ListUrl $ListUrl -AllFields $ListFields -Rule $BenefitFieldRule
            }
        }

        if ($ListRule.Views) {
            $ListViews = @(Get-PnPView -List $List.Id)
            foreach ($ViewRule in $ListRule.Views) {
                $NewTitle = Get-Resource -Name $ViewRule.TitleResource
                foreach ($View in ($ListViews | Where-Object { $null -ne $_ -and $_.Title -ne $NewTitle -and $ViewRule.OldTitles -contains $_.Title })) {
                    Invoke-BenefitChange "view at [$ListUrl]" "[$($View.Title)] -> [$NewTitle]" { Set-PnPView -List $List.Id -Identity $View.Id -Values @{ Title = $NewTitle } >$null }
                }
            }
        }

        if ($ListRule.ContentTypes) {
            $ListTypes = @(Get-PnPContentType -List $List.Id)
            foreach ($TypeRule in $ListRule.ContentTypes) {
                $NewName = Get-Resource -Name $TypeRule.NameResource
                $Types = $ListTypes | Where-Object { $null -ne $_ -and "$($_.Id.StringValue)".StartsWith($TypeRule.Id, [System.StringComparison]::OrdinalIgnoreCase) -and $_.Name -ne $NewName -and $TypeRule.OldNames -contains $_.Name }
                foreach ($Type in $Types) {
                    Invoke-BenefitChange "content type at [$ListUrl]" "[$($Type.Name)] -> [$NewName]" { Set-PnPContentType -List $List.Id -Identity $Type.Id.StringValue -Name $NewName >$null }
                }
            }
        }
    }
    catch {
        # Et oppslag som stopper, lar resten av listen stå uendret, så området må kjøres på nytt.
        Write-Host "`t`t[WARNING] Failed to retitle the list at [$(if ($ListUrl) { $ListUrl } else { $ListRule.Identities -join '] or [' })]: $($_.Exception.Message)" -ForegroundColor Yellow
        $BenefitRun.Failures++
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
    # Det overordnede menypunktet i standardmalen fra 1.0.0 til 1.11.1; fra 1.12 heter det som
    # oversikten under. Ingen ressurs har tittelen, så den står her.
    @{ OldTitles = @("Gevinstarbeid"); NewTitle = "Nyttearbeid" },
    # Programmer og overordnede prosjekter. Tittelen er vanlig, så den endres bare på lenken til
    # gevinstsiden fra malen.
    @{ OldTitles = @("Gevinster"); NewTitleResource = "ClientSidePages_ProgramBenefitOverview_Title"; UrlPattern = "(ProgramGevinster|OverordnetGevinster)\.aspx$" }
)
try {
    $NavNodes = @(@(Get-PnPNavigationNode -Location QuickLaunch -ErrorAction Stop) + @(Get-PnPNavigationNode -Location TopNavigationBar -ErrorAction Stop) | Where-Object { $null -ne $_ })
    while ($NavNodes.Count -gt 0) {
        foreach ($Node in $NavNodes) {
            $Entry = $NavRetitleMap | Where-Object { $_.OldTitles -contains $Node.Title -and (-not $_.UrlPattern -or "$($Node.Url)" -match $_.UrlPattern) } | Select-Object -First 1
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
    $BenefitRun.Failures++
}

if ($BenefitRun.Failures -gt 0) {
    throw "$($BenefitRun.Failures) rename(s) to the v6 benefit terminology failed"
}
