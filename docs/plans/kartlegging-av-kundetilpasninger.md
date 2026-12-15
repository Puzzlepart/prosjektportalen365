# Kartlegging av kundetilpasninger før en oppgradering

Planlagt 3. desember 2026. En kunde ble oppgradert fra 1.13.1 til 1.15.0 i desember 2026. Før og
etter oppgraderingen ble kundens tilpasninger kartlagt for hånd og med engangsskript. Vi eksporterte
hubens faktiske tilstand og hentet standarden per versjon fra taggene i dette repoet. Så
sammenlignet vi tenant, kundens repo og standarden, krysset resultatet med det oppgraderingen gjør,
og sammenlignet eksportene før og etter. Det fant feil ingen visste om på forhånd.

Denne planen gjør engangsskriptene om til et verktøy i `Install/Kartlegging/`. Det skal kunne
brukes hos alle kunder, og reglene for hva en oppgradering gjør, skal endres i samme PR som
produktendringen som gir dem.

## Bakgrunn: hva håndkartleggingen fant

Funnene er beskrevet som typer, fordi det er typene verktøyet skal se etter:

| # | Funn | Hvorfor det skjedde |
|---|---|---|
| F1 | Datakilder uten `GtDataSourceId` ville blitt doble | Malen finner radene i `Datakilder` på `GtDataSourceId` (`KeyColumn`). Rader fra før ID-en kom, blir ikke funnet og legges inn på nytt |
| F2 | Fargerader i `Prosjektkolonnekonfigurasjon` pekte på feil kolonner | Malen legger inn radene med faste oppslags-ID-er (43 og 45). På en hub med en annen historikk er det andre kolonner (`PostInstall.ps1` har en kommentar om dette) |
| F3 | Kundens menytillegg lenket til sider som fikk nytt navn i 1.14.0 (gevinst ble nytte) | Oppsettet av nye prosjekter stopper når SharePoint avviser et menypunkt til en side eller liste som ikke finnes |
| F4 | Kundens maler skrev over utvidelser og listeinnhold på rader i `Maloppsett` | Datarader med `UpdateBehavior="Overwrite"`. PnP legger inn dataradene selv når malen kjøres uten `Lists`-handleren |
| F5 | Kundens innholdstyper feilet på en ny hub | Kolonnene for bygg og anlegg ble tatt ut av standardmalen. På en hub som oppgraderes, blir de stående, så feilen synes bare på en ny hub |
| F6 | Hubens hurtigstartmeny og velkomstside ble satt tilbake | `Install.ps1` tømmer hurtigstartmenyen hver gang, og `WebSettings.xml` setter velkomstsiden |
| F7 | Standardverdier på eksisterende områder fikk ikke nye navn | Oppgraderingen gir bare nye områder de nye navnene. Det krevde et eget skript per område |

To ting til var like nyttige som funnene: det som bare fantes i tenanten og ikke i kundens repo
(ukjente tilpasninger), og det som var forskjellig mellom kundens repo og tenanten (avvik).

## Mål og ikke-mål

**Mål**

- Før en oppgradering: en rapport som sier hva som må gjøres før og etter, hva som er til
  opplysning, og hvilke tilpasninger som ikke står i kundens repo.
- Etter en oppgradering: en kontroll som viser hva som endret seg, og om hver endring var ventet.
- Det samme verktøyet hos alle kunder. Alt kundespesifikt ligger i et manifest i kundens repo.
- Reglene endres sammen med produktet, i samme PR, av den som endrer malen eller
  oppgraderingsskriptet.

**Ikke-mål**

- Verktøyet endrer ingenting i tenanten. Det leser. Regelpakkene på områdene (fase 6) er et eget
  verktøy med egne sikkerhetsregler.
- Det retter ikke funnene selv. Rapporten sier hva som må gjøres.
- Det erstatter ikke `Install.ps1` eller `UpgradeAllSitesToLatest.ps1`.
- Det leser ikke prosjektdata, personer eller hemmeligheter.
- Kundenes manifest, eksporter og rapporter havner aldri i dette repoet.

## Beslutninger

Tatt 3. desember 2026:

| # | Beslutning | Hvorfor |
|---|---|---|
| B1 | Verktøyet ligger i `Install/Kartlegging/` og følger med utgivelsespakken | Reglene for oppgraderingen til X følger pakken for X. Den som oppgraderer, har verktøyet uten å klone repoet. `Build-Release.ps1` får én `Copy-Item`-linje |
| B2 | Bare PowerShell, med PnP.PowerShell-versjonen som følger med pakken (3.2.0 i dag) | Én runtime, den samme `Install.ps1` krever. PnP leser både en eksport av en hub og en utgitt `.pnp`-mal, så standarden og tenanten kan normaliseres med samme kode |
| B3 | Testene er en egen harness med falske PnP-cmdleter og en tenant i minnet | Kjøres med `pwsh -File` uten ekstra moduler, lokalt og i CI |
| B4 | Planen, README og rapporten er på norsk. Navn i koden er på engelsk | Som veiledningen og oppgraderingsdokumentene |
| B5 | Manifest og eksporter ligger hos kunden. Verktøyet nekter å skrive en eksport i dette repoet, og i et annet git-repo bare til en mappe git ignorerer | Repoet er offentlig, og git-historikken glemmer ikke |

PowerShell 7.4 eller nyere kreves, fordi PnP.PowerShell 3 krever det.

## Oversikt

```mermaid
flowchart LR
  M[Manifest i kundens repo] --> L[Leserne]
  L --> E[Eksport: rader, logg, termsett, filer, PnP-mal]
  E --> N[Normalisering]
  K[Kundens maler og filer] --> N
  P[Utgitt pakke for fra- og tilversjonen] --> S[Standarden per versjon]
  N --> T[Modell: tenant]
  N --> R[Modell: kundens repo]
  S --> F[Modell: standard fra og til]
  T --> C[Sammenligning i tre ledd]
  R --> C
  F --> C
  C --> G[Regelkatalogen]
  G --> Rap[Rapport og funn.json]
  E2[Ny eksport etter oppgraderingen] --> FE[Før og etter]
  G --> FE
```

## Mappestruktur

```text
Install/Kartlegging/
  README.md                    bruksanvisning (norsk)
  Kartlegging.psd1             modulmanifest
  Kartlegging.psm1             laster Private/ og eksporterer kommandoene
  Private/                     én fil per del: Common, Resources, Manifest, Rows, Export (fase 1),
                               TemplateXml, Model (fase 2), Baseline, Compare (fase 3),
                               Rules, Report, Kartlegging (fase 4)
  Data/
    config-lists.json          konfigurasjonslistene: ressursnøkkel, identitetsnøkkel, oppslag
    manifest.schema.json       JSON-skjema for manifestet
    model.schema.json          JSON-skjema for modellen (fase 2)
  Rules/
    generic.json               regler som gjelder hver oppgradering
    1.13.0.json, 1.14.0.json   regler for det en versjon gjør; små versjoner deler fil
                               (1.11.1-1.12.1.json). Filnavnet styrer ingenting, introducedIn gjør det
  Tests/
    Run-Tests.ps1              kjører alle testene
    TestHarness.ps1            Assert-funksjonene
    MockPnP.ps1                falske PnP-cmdleter og tenanten i minnet
    Fixtures/                  oppdiktede huber (contoso), aldri kundedata
```

I utgivelsespakken blir det `Kartlegging/` ved siden av `Install.ps1`, uten `Tests/`. Verktøyet
finner ressursfilene (`Resources.*.resx`) både der pakken legger dem (rotmappen i pakken) og der de
ligger i repoet (`Templates/Portfolio/`).

Kommandoene (engelske navn, norske meldinger):

| Kommando | Fase | Gjør |
|---|---|---|
| `Read-PP365Manifest` | 1 | Leser og kontrollerer manifestet |
| `Export-PP365Tenant` | 1 | Leser hubene og eksempelområdene i manifestet til en eksportmappe |
| `ConvertTo-PP365Model` | 2 | Normaliserer en eksport, kundens repo eller en PnP-mal til modellen |
| `New-PP365Baseline` | 3 | Lager modellen av standarden for en versjon og et språk |
| `Compare-PP365Model` | 3 | Sammenligner tenant, kundens repo og standarden |
| `Invoke-PP365UpgradeRules` | 4 | Kjører regelkatalogen for fra- og tilversjonen |
| `Write-PP365Report` | 4 | Skriver rapporten |
| `Test-PP365Upgrade` | 5 | Sammenligner eksportene før og etter med de ventede endringene |
| `Start-PP365Kartlegging` | 4 | Kjører alt over i rekkefølge for én hub |

## Manifestet

Ett manifest per kunde, i kundens repo, i JSON. Stier er relative til manifestfilen.
Listene heter det samme som i ressursfilene (`TemplateOptions` for `Lists_TemplateOptions_*`), så
manifestet er det samme på norske og engelske huber.

```json
{
  "$schema": "https://raw.githubusercontent.com/Puzzlepart/prosjektportalen365/main/Install/Kartlegging/Data/manifest.schema.json",
  "manifestVersion": 1,
  "customer": "contoso",
  "tenant": "contoso.sharepoint.com",
  "clientId": "00000000-0000-0000-0000-000000000000",
  "exportFolder": "Oppgradering/Eksport",
  "hubs": [
    {
      "id": "prod",
      "url": "https://contoso.sharepoint.com/sites/prosjektportalen",
      "role": "production",
      "channel": "main",
      "language": "nb-NO",
      "sampleSites": [
        "https://contoso.sharepoint.com/sites/prosjekt-fra-2023",
        "https://contoso.sharepoint.com/sites/program-fra-2023"
      ]
    }
  ],
  "sources": {
    "hubTemplates": [{ "path": "Maler/Portfolio", "hubs": ["prod"] }],
    "projectTemplates": ["Maler/Prosjektmaler/*.txt"],
    "extensions": ["Maler/Tillegg/*.txt"],
    "scripts": ["Skript/*.ps1"]
  },
  "ownedRows": [
    { "list": "TemplateOptions", "keys": ["Contoso*"] },
    { "list": "ProjectColumns", "keys": ["GtContoso*"] }
  ]
}
```

| Felt | Påkrevd | Betydning |
|---|---|---|
| `manifestVersion` | ja | `1`. Verktøyet avviser en versjon det ikke kjenner |
| `customer` | ja | Kortnavn, brukes bare i navnet på eksportmappen |
| `tenant` | ja | Vertsnavnet. Alle adressene må ligge under det |
| `clientId` | nei | Entra ID-appen for interaktiv pålogging. Standard er den samme som i `Install.ps1` |
| `exportFolder` | ja | Hvor eksportene skrives. Må være ignorert av git i kundens repo |
| `hubs[].id` | ja | Kort navn som brukes på kommandolinjen (`-Hub prod`) og i mappenavn |
| `hubs[].url` | ja | Huben (porteføljeområdet) |
| `hubs[].role` | ja | `production`, `test`, `course` eller `other` |
| `hubs[].channel` | ja | Kanalen huben installeres i: `main`, `test`, `i18n` eller `kurs`. En annen verdi gir en advarsel |
| `hubs[].language` | ja | `nb-NO` eller `en-US`. Leseren sammenligner med språket på huben og advarer ved avvik |
| `hubs[].sampleSites` | nei | Områder som eksporteres med huben. Ta gjerne med et prosjekt og et program fra før forrige store versjon |
| `sources.*` | nei | Hvor kundens maler, prosjektmaler, tillegg og skript ligger, som stier eller mønstre |
| `ownedRows` | nei | Rader kunden eier uten at de står i repoet, per liste. `keys` er identitetsnøkler med `*` som jokertegn |

## Modellen

Én normalisert JSON-modell for tenanten, kundens repo og standarden, så de kan sammenlignes ledd
for ledd. Skjemaet blir `Data/model.schema.json` i fase 2. Prinsippene:

- **Nøklene er de samme på alle huber.** Kolonner på internt navn, innholdstyper på ID, lister på
  ressursnøkkelen når adressen er en standardadresse i et av språkene (ellers på adressen),
  visninger på liste og tittel, rader på listens identitetsnøkkel, sider på filnavn, menypunkter
  på stien av titler.
- **Oppslag peker på nøkler, ikke ID-er.** `{ "list": "ProjectColumns", "key": "GtProjectName" }`.
  En ID som ikke finnes, blir `{ "list": "ProjectColumns", "id": 43, "unresolved": true }`.
- **Det som varierer fra hub til hub, blir tokens:** områdets adresse blir `{site}`, hub-ID-en
  `{hubsiteid}`, liste-ID-er `{list:<nøkkel>}`. Termsett-ID-er beholdes, fordi de er de samme overalt.
- **Ressursnøkkelen følger verdien** når verdien er en standardverdi, så sammenligningen ser at
  «Nytteoversikt» og «Benefit overview» er den samme standardverdien.
- **Det som ikke trengs, er tatt ut:** systemkolonner, tidspunkter, versjoner og ID-er (unntatt
  rad-ID-en, som F2 trenger).

```json
{
  "schema": "pp365-kartlegging/model@1",
  "source": { "kind": "tenant", "hub": "prod", "version": "1.13.1", "channel": "main", "language": "nb-NO", "readAt": "2026-12-01T10:15:00Z", "tool": "1.15.0" },
  "siteFields": { "GtProjectPhase": { "id": "…", "type": "TaxonomyFieldType", "group": "…", "displayName": { "value": "Fase", "resource": "SiteFields_GtProjectPhase_DisplayName" }, "hidden": false } },
  "contentTypes": { "0x0100…": { "name": "…", "parent": "0x01", "fieldLinks": [{ "field": "GtProjectPhase", "hidden": false, "required": false }] } },
  "lists": { "TemplateOptions": { "url": "Lists/Maloppsett", "templateType": 100, "hidden": true, "contentTypes": ["0x0100…"], "fields": { }, "views": { } } },
  "rows": {
    "DataSources": {
      "identityKey": ["Title", "GtDataSourceCategory"],
      "upgradeKey": "GtDataSourceId",
      "items": [{ "id": 12, "key": "Alle risikoelementer|Risikooversikt", "values": { "GtDataSourceId": null, "GtDataSourceLevel": ["Portefølje"] } }]
    }
  },
  "files": { "ProjectExtensions/Navigasjon.txt": { "hash": "sha256:…", "links": ["SitePages/Gevinstoversikt.aspx"] } },
  "pages": { "Home.aspx": { "title": "…", "webParts": [{ "component": "…", "title": "…", "properties": { } }] } },
  "navigation": { "quickLaunch": [{ "title": "…", "url": "…", "children": [] }], "topNavigation": [] },
  "customActions": [],
  "webSettings": { "welcomePage": "SitePages/Home.aspx" },
  "termSets": [{ "group": "…", "groupId": "…", "name": "…", "id": "…" }],
  "installLog": [{ "title": "…", "version": "1.13.1", "channel": "main", "start": "…", "end": "…" }]
}
```

Hver rad har to nøkler, fordi de svarer på forskjellige spørsmål:

- **Identitetsnøkkelen** er det en rad kjennes igjen på mellom huber: `GtInternalName` i
  `ProjectColumns`, `GtInternalName` og kategori i `ProjectContentColumns`, filnavnet i
  bibliotekene, tittel og kategori i `DataSources`, ellers tittelen. Det er de samme nøklene som
  kundenes kopieringsskript bruker i dag. Lister der standardradene ikke har tittel, bruker
  kolonnen malen finner dem på (`GtSettingsKey`, `GtSPGroupName`, `GtProjectAdminPermission`).
  Nøklene står i `Data/config-lists.json`.
- **Oppgraderingsnøkkelen** er `KeyColumn` i malens datarader, det malen finner raden på. Den
  kommer fra standarden for tilversjonen. F1 er en rad der identitetsnøkkelen treffer en standardrad,
  men oppgraderingsnøkkelen ikke gjør det.

## Leserne (fase 1)

`Export-PP365Tenant -Manifest <sti> [-Hub <id>] [-Part All|Rows|Structure]` leser hver hub og
eksempelområdene til en ny mappe under `exportFolder`, `<hub>-<tidspunkt>/`:

| Fil | Innhold |
|---|---|
| `export.json` | Hub, adresse, språk, verktøyversjon, PnP-versjon, delene som ble lest, og feilene |
| `installLog.json` | Tittel, versjon, kanal, start og slutt fra `InstallationLog`. Aldri kommandolinjen, brukeren eller vedlegget |
| `lists.json` | Alle listene på huben: adresse, ressursnøkkel hvis det er en standardliste, tittel, type, skjult, antall elementer |
| `rows/<nøkkel>.json` | Radene i konfigurasjonslistene, med oppslagene oversatt til nøkler |
| `files/<nøkkel>/<fil>` | Prosjektmalene og tilleggene (`ProjectTemplates`, `ProjectExtensions`) som tekst |
| `termSets.json` | Termgrupper og termsett med navn og ID, ikke termene |
| `hub.xml`, `sites/<område>.xml` | PnP-malen med kolonner, innholdstyper, lister (også skjulte), sider, meny, egendefinerte handlinger og innstillinger |

Slik er leserne uavhengige av kunden:

- **Listene finnes på adressen, ikke tittelen.** Adressene i ressursfilene for begge språk snus til
  en tabell fra adresse til ressursnøkkel. En liste med en annen adresse er kundens egen og står i
  `lists.json` uten ressursnøkkel.
- **Konfigurasjonslistene står i `Data/config-lists.json`** med ressursnøkkel, identitetsnøkkel og
  hvilke kolonner som er oppslag eller lister av ID-er (`GtPortfolioColumnOrder`). Bare de listene
  leses rad for rad. Det er den samme listen som i eksportskriptene i dag: `TemplateOptions`,
  `ListContent`, `ProjectExtensions`, `ProjectTemplates`, `StatusSections`, `PortfolioViews`,
  `ProjectColumns`, `ProjectColumnConfiguration`, `ProjectContentColumns`, `DataSources`,
  `Global_Settings`, `TimelineConfiguration`, `Idea_Configuration`, `Permission_Configuration`,
  `ProjectAdminRoles` og `ProjectAdminPermissions`.
- **Oppslagene oversettes i to omganger:** først en tabell fra ID til nøkkel for hver
  konfigurasjonsliste, så verdiene. Det er logikken i kopieringsskriptene, bare uten å skrive.
- **Ingenting er hardkodet for én kunde:** ingen titler, ingen adresser, ingen app-ID utover
  standarden i `Install.ps1`.

Sikkerhetsreglene fra eksportskriptene blir krav som testene håndhever:

- Bare `Connect-PnPOnline` og `Get-*`/`Read-*`-cmdleter. En test leser koden (AST) og feiler på alle
  andre PnP-verb.
- Ingen personer: kolonner av typen `User` og `UserMulti`, `Author` og `Editor` tas ikke med. PnP-malen
  har likevel brukere i rolletildelingene på lister med unike tillatelser, og forfattere med
  visningsnavn i webdelen for sidetittelen. Alt verktøyet skriver av fritekst (malen, filene og
  tekstkolonnene), får derfor brukere byttet med `{user}` og e-postadresser med `{email}`, og
  forfatterlistene i webdelene tømmes. Grupper står.
- Ingen hemmeligheter: `InstallCommand` og vedleggene i installasjonsloggen leses ikke.
- Ingen prosjektdata: `Get-PnPListItem` kalles bare på konfigurasjonslistene. Malen tar listene
  uten innhold.
- Eksporten skrives ikke i dette repoet, og i et annet git-repo bare til en mappe `git check-ignore`
  sier er ignorert.
- En del som feiler, stopper ikke resten. Feilen står i `export.json`.
- Parameterne i hvert PnP-kall finnes i PnP.PowerShell-versjonen som følger med pakken. Testen
  laster modulen fra `Install/PnP.PowerShell/` og hopper over kontrollen med en melding hvis det ikke
  går.

## Standarden per versjon (fase 3)

`New-PP365Baseline -Version 1.10.0 -Language nb-NO` lager modellen av standarden fra kildene ved
git-taggen for versjonen (besluttet 4.12.2026, i stedet for å laste ned utgivelsespakken):

1. Henter `Templates/Portfolio`, `Templates/JsonTemplates` og `Templates/Taxonomy` ved taggen med
   `git archive`. Det krever en klone av repoet med taggene (`-Repo`, standard er repoet verktøyet
   ligger i).
2. Leser `Portfolio.xml` med `xi:include` løst opp, slik `Convert-PnPFolderToSiteTemplate` gjør når
   `Build-Release.ps1` bygger `Portfolio.pnp` for main-kanalen. Det trenger verken PnP eller nett.
3. Erstatter `{resource:…}` i hubmalen og `{{…}}` i prosjektmalene med verdiene for språket fra
   ressursfilene ved taggen, og beholder nøkkelen ved siden av verdien.
4. Normaliserer med samme kode som eksporten fra tenanten og kundens maler.
5. Legger resultatet i en buffer i brukerprofilen (`~/.pp365/kartlegging/`), ikke i et repo.

For main-kanalen er malene i pakken de samme som kildene (kontrollert 14.10.2026, se kommentaren i
`ci-releases.yml`), så dette er det som ble installert. Andre kanaler skiller seg bare i
komponent-ID-ene.

Til «eldre standard» leser verktøyet ressursfilene ved alle taggene fra 1.0.0 til tilversjonen. Da
kjennes også tekster fra versjoner før fraversjonen igjen, for områder som ble opprettet tidligere.

## Sammenligningen (fase 3)

Hvert element sammenlignes i tre ledd: tenanten (T), kundens repo (R) og standarden for
fraversjonen (S).

| Utfall | Når |
|---|---|
| Standard | T er lik S |
| Eldre standard | T er lik standarden i en eldre versjon, for eksempel en tekst fra før 1.14.0 |
| Kjent tilpasning | T er lik R, eller raden står i `ownedRows` |
| Ukjent tilpasning | T er forskjellig fra S og finnes ikke i R eller `ownedRows`. Bør inn i kundens repo |
| Avvik | R har elementet, men T er forskjellig fra R |
| Mangler | Elementet er i S eller R, men ikke i T |

Kolonner sammenlignes på et fast sett av egenskaper (type, visningsnavn, beskrivelse, påkrevd,
skjult, valg, standardverdi, gruppe), ikke hele skjemaet. Store tekster, som sideinnhold og filer,
sammenlignes på hash, og lenkene i dem trekkes ut.

## Regelkatalogen (fase 4)

Reglene er data i `Rules/*.json`. Regeltypene er PowerShell-funksjoner i `Private/Rules/`, og en
regel peker på typen med navn. En ny regel er som regel bare en ny JSON-blokk. En ny regeltype
trengs bare når oppgraderingen gjør noe nytt.

### Når en regel gjelder

Fraversjonen er `InstallVersion` i nyeste rad i installasjonsloggen. Tilversjonen er pakken
verktøyet kom med, eller `-TargetVersion`.

- `"when": "everyUpgrade"`: hver gang `Install.ps1 -Upgrade` kjøres, som tømmingen av
  hurtigstartmenyen.
- `"introducedIn": "1.14.0"`: når fraversjonen er eldre enn 1.14.0 og tilversjonen er 1.14.0 eller
  nyere. Det er samme test som `$PreviousVersion -lt [version]"1.14.0"` i `PostInstallUpgrade.ps1`.
- `"fixedIn": "1.16.0"`: gjelder ikke når tilversjonen er 1.16.0 eller nyere.
- `"since": "1.15.0"` med `everyUpgrade`: et steg som kjøres hver gang, men kom med 1.15.0 (som
  raden for bruksstatistikk).

En regel av typen `Transform` gir ingen funn. Den beskriver rader oppgraderingsskriptene endrer før
malen legges på (gevinst blir nytte i 1.14.0), og de generelle reglene, som leser hva malen gjør,
ser huben slik den er etter de stegene. Versjonsreglene ser huben slik den er nå.

### Format

```json
{
  "id": "1.15.0/column-config-fixed-lookup",
  "introducedIn": "1.15.0",
  "fixedIn": null,
  "type": "fixedLookupMismatch",
  "params": { "list": "ProjectColumnConfiguration", "lookupColumn": "GtPortfolioColumn" },
  "phase": "after",
  "severity": "medium",
  "title": "Fargerader som peker på feil kolonne",
  "consequence": "Malen legger inn {count} rader med faste kolonne-ID-er. På denne huben er ID-ene andre kolonner: {items}.",
  "fix": "Slett radene etter oppgraderingen. PostInstall.ps1 legger inn riktige rader med samme tittel.",
  "source": ["Templates/Portfolio/Objects/Lists/Prosjektkolonnekonfigurasjon.xml", "Install/Scripts/PostInstall.ps1"],
  "expected": { "rowsAdded": { "list": "ProjectColumnConfiguration" } }
}
```

| Felt | Betydning |
|---|---|
| `id` | `<versjon>/<navn>` eller `generic/<navn>`. Endres aldri, så funn kan følges over tid |
| `when`, `introducedIn`, `fixedIn` | Når regelen gjelder, se over |
| `type`, `params` | Regeltypen og parameterne den tar |
| `phase` | `before`, `after` eller `info`: hvilken del av rapporten funnet havner i |
| `severity` | `high` (oppgraderingen eller nye prosjekter stopper, eller data blir feil), `medium`, `low`, `info` |
| `title`, `consequence`, `fix` | Tekstene i rapporten, med plassholdere som regeltypen fyller |
| `source` | Filene i produktet som gir regelen. En PR som endrer dem, bør se på regelen |
| `expected` | Endringen regelen venter, til kontrollen etter oppgraderingen (fase 5) |

### Regeltypene vi starter med

De fleste funnene kan leses ut av forskjellen mellom standarden for fra- og tilversjonen, holdt opp
mot tenanten. De reglene gjelder hver oppgradering og trenger ingen vedlikehold. Det skriptene gjør
utenom malen, må stå som egne regler.

| Regeltype | Funn | Kilde | Ser etter |
|---|---|---|---|
| `rowsMissingUpgradeKey` | F1 | Standarden | Rader der identitetsnøkkelen treffer en standardrad i tilversjonen, men oppgraderingsnøkkelen er tom eller en annen |
| `rowsReturnByTitle` | | Standarden | Standardrader i lister med `UpdateBehavior="Skip"` på tittel som kunden har slettet eller gitt ny tittel. De kommer tilbake |
| `standardRowsOverwritten` | | Standarden | Standardrader med `UpdateBehavior="Overwrite"` som kunden har endret. Endringene går tapt |
| `fixedLookupMismatch` | F2 | Standarden og regel | Datarader i tilversjonen med oppslag som tall, der raden med den ID-en på huben er en annen enn malen mener |
| `customLinksToMissingTargets` | F3 | Standarden | Lenker i kundens tillegg og prosjektmaler (repo og tenant) til sider og lister som et nytt prosjekt i tilversjonen ikke får |
| `customTemplateOverwritesRows` | F4 | Kundens repo | Datarader med `UpdateBehavior="Overwrite"` i kundens maler, uansett hvilke handlere malen kjøres med |
| `customTypesUseRemovedFields` | F5 | Standarden | Kolonner kundens innholdstyper og lister bruker, som tilversjonen ikke har. Huben beholder dem, men en ny hub mangler dem |
| `hubNavigationReset` | F6 | Regel | Hurtigstartmeny med innhold, en annen velkomstside enn standarden, og sider som bygges på nytt |
| `standardValueRenamed` | F7 | Standarden | Ressursverdier som er endret mellom versjonene, og som eksempelområdene fortsatt har. Til opplysning, og grunnlag for en regelpakke (fase 6) |
| `termSetIdConflict` | | Regel | Termsett-ID-er tilversjonen oppretter, som finnes i en annen termgruppe. Oppgraderingen stopper på dem |

I tillegg leser de generelle reglene standardrader som har fått ny tittel (den gamle blir stående
ved siden av den nye), rettinger i standardrader som ikke kommer fram fordi listen har
`UpdateBehavior="Skip"`, standardmalene innholdsmalen skriver over, installasjonsloggen
oppgraderingen tar startversjonen fra, og om nivået for bruksstatistikk er valgt.

Versjonsreglene dekker hvert versjonsstyrte steg en hub på 1.10.0 møter på vei til 1.15.0
(gjennomgått 4.12.2026, 94 steg i `Install.ps1`, malen, `PreInstallUpgrade.ps1`, `PostInstall.ps1`,
`PostInstallUpgrade.ps1` og `UpgradeAllSitesToLatest.ps1`). Regeltypene med parametere er
`ListHasContent`, `PageExists`, `NavigationLink`, `RowValue`, `DuplicateRows`, `MissingRow`,
`TermSetConflict`, `ListTitle`, `FileLinks`, `FieldChoices`, `PagesWithWebPart`, `HubNavigationReset`,
`InstallLogCheck`, `Notice` og `Transform`.

### Når produktet endres

En PR som endrer malen eller oppgraderingsskriptene, tar stilling til katalogen:

- Endrer den bare datarader, kolonner, ressursverdier eller sider, fanger de generelle reglene det.
  Ingen ny regel trengs.
- Gjør skriptene noe nytt med hubene, får `Rules/<versjon>.json` en regel med `source` som peker på
  skriptet.
- Fase 4 legger dette inn i `pp365-templates`-skillen og i PR-malen. En CI-kontroll som sammenligner
  standarden for forrige utgivelse med grenen og lister det ingen regel dekker, kan komme senere.

## Rapporten (fase 4)

`Write-PP365Report` skriver `rapport.md` og `funn.json` i eksportmappen, formet som «Funn i
produksjon» i oppgraderingsdokumentene:

1. Hode: hub, fra- og tilversjon, kanal, språk, tidspunktet for eksporten og verktøyversjonen.
2. **Må gjøres før oppgraderingen**: funn med `phase: before`, de alvorligste først.
3. **Må gjøres etter oppgraderingen**: funn med `phase: after`.
4. **Til opplysning**: funn med `phase: info`.
5. **Ukjente tilpasninger**: det som bare finnes i tenanten. Bør inn i kundens repo.
6. **Avvik mellom repoet og tenanten**.
7. Vedlegg: reglene som ble kjørt uten funn, så leseren ser hva som er kontrollert, og antall rader
   per liste og utfall.

Hvert funn har tittel, konsekvens, elementene det gjelder (liste og nøkkel, eller side og webdel),
tiltaket og regel-ID-en. Rapporten blir i kundens eksportmappe. Kunden kan kopiere den inn i sin
egen oppgraderingsplan.

## Før og etter (fase 5)

`Test-PP365Upgrade -Before <eksport> -After <eksport>` sammenligner modellene før og etter
oppgraderingen. Hver endring får ett av tre utfall:

- **Ventet**: endringen står i en regels `expected`, eller i forskjellen mellom standarden for fra-
  og tilversjonen (nye rader, nye verdier, overskrevne standardrader).
- **Uventet**: alt annet. Det var her overskrivingen i F4 ble funnet.
- **Rettet**: et funn fra rapporten før oppgraderingen som ikke finnes lenger.

`-Part Rows` på eksporten tar under et minutt og holder til konfigurasjonslistene. Den passer også
til å ta en ny eksport etter hvert steg i en oppgradering.

## Regelpakker på områdene (fase 6)

Den siste delen gjør om skriptet som ga eksisterende områder nytteterminologien, til en generell
kjører med regelpakker per oppgradering:

- En regelpakke er data: gamle og nye verdier per kolonne, liste, visning, innholdstype, side og
  menypunkt, hentet fra historikken i ressursfilene.
- Kjøreren endrer bare det som har en kjent standardverdi, og melder det som står igjen
  («Gevinst står igjen»).
- `-WhatIf`, én CSV-rad per område, og `-TemporaryAccess` (midlertidig
  områdesamlingsadministrator, gitt først og fjernet etterpå, bare der kjøreren ga den).
- Testharnessen med en tenant i minnet og områder i ulike tilstander tas med.

Den skriver til tenanten og hører derfor ikke til kartleggingen. Den får egen plan når fase 5 er
ferdig.

## Kundedata

- Manifestet ligger i kundens repo. Eksporter og rapporter ligger i en mappe kundens git ignorerer.
- Verktøyet nekter å skrive en eksport i dette repoet, og i et annet git-repo til en mappe som ikke
  er ignorert.
- Eksportene har ingen personer, ingen innhold fra prosjektene og ingen kommandolinjer fra
  installasjonsloggen.
- Testdataene i `Tests/Fixtures/` er oppdiktet (contoso). Ingen kundenavn i regler, tester, plan,
  endringslogg eller commit-meldinger. Et funn fra en kunde skrives som en regeltype.

## Tester

`pwsh -File Install/Kartlegging/Tests/Run-Tests.ps1` kjører alle testene. Harnessen er den samme
typen som i skriptet for nytteterminologien: `Assert-True` og `Assert-Equal`, falske PnP-cmdleter
som globale funksjoner, og en tenant i minnet med huber i ulike tilstander. Hver testfil bygger
tenanten på nytt.

Testene sier ingenting om hvordan PnP.PowerShell og SharePoint faktisk svarer. Derfor kontrolleres
parameterne mot modulen som følger med pakken, og hver fase prøves med en lesing av testhuben før
den regnes som ferdig.

CI-jobben legges til når fase 1 er prøvd mot testhuben. Den kjører testene når
`Install/Kartlegging/**` eller `Templates/**` endres, fordi en endring i ressursfilene kan flytte en
listeadresse.

## Faser

| Fase | Innhold | Ferdig når |
|---|---|---|
| 1 | Manifestet, leserne, harnessen, sikkerhetstestene og parameterkontrollen | Ferdig 4.12.2026 (CI-jobben gjenstår) |
| 2 | Modellen og normaliseringen: eksporten og kundens repo til modellen | Ferdig 4.12.2026 |
| 3 | Standarden per versjon og sammenligningen i tre ledd | Ferdig 4.12.2026 |
| 4 | Regelkatalogen, rapporten og `Start-PP365Kartlegging`. Med i `Build-Release.ps1` | Ferdig 4.12.2026: rapporten mot testhuben og mot en hub formet som 1.10.0 |
| 5 | Kontrollen før og etter | Uventede endringer på testhuben fanges |
| 6 | Regelpakker på områdene | Egen plan |

## Åpne spørsmål

- Skal rapporten også finnes på engelsk for huber på `en-US`? Teksten i reglene kan få en
  engelsk variant senere uten å endre formatet.
- Hvor skal bufferen for standarden ligge på Windows og macOS? Forslag: `~/.pp365/kartlegging/`.
- Skal verktøyet ligge i utgivelsespakken fra fase 1, eller først når rapporten finnes (fase 4)?
  Forslaget er fase 4, fordi eksporten alene ikke er til mye hjelp for en kunde.
- Kundenes egne eksportskript kan pensjoneres når fase 2 er ferdig. Hvem gjør det hos hver kunde?

## Logg

**3. desember 2026: fase 1 bygd.** `Read-PP365Manifest`, `Export-PP365Tenant`,
`Data/config-lists.json`, `Data/manifest.schema.json` og harnessen med 39 tester i fem filer
(manifest, eksportmappe, ressurser, eksport, sikkerhet), grønne på 5 sekunder. Det som kom fram
underveis:

- `-Includes` på PnP-cmdletene som henter, er en dynamisk parameter og står ikke i noe
  parametersett. Parameterkontrollen regner den som gyldig i alle sett.
- SharePoint skriver `<Value>` i skjemaet til et taksonomifelt med navneromsattributter. Et mønster
  som ser etter `<Value>` uten attributter, finner aldri notatkolonnen som hører til feltet.
- Listeadressene i ressursfilene kan ha æ, ø og å (`Lists/Porteføljevisninger`). Oppslaget prøver
  derfor også adressen med bare ASCII-tegn, fordi SharePoint fjerner slike tegn i en adresse laget
  fra en tittel.

**4. desember 2026: prøvd mot testhuben** (`pp365-test`, 1.15.0 i kanalen `test`), med `-Part Rows`
og `-Part Structure`, uten feil:

- 75 lister, 38 av dem standard og 45 systemlister. Alle 16 konfigurasjonslistene, 395 rader,
  18 malfiler, 67 termsett og 571 rader i installasjonsloggen, uten kommandolinjen. Malen tok de 30
  listene som ikke er systemlister.
- Antakelsene holdt: oppslagene peker på liste-ID eller adresse og blir nøkler, `-Fields` gir
  `FileLeafRef`, `FileRef` og `ContentTypeId`, `Lists/Porteføljevisninger` finnes med ø, og hub-ID og
  adresse blir tokens. Ingen CSOM-objekter havnet i JSON som tekst.
- De 17 oppslagene som ikke ble løst, er ekte: kolonnerekkefølgen i «Alle prosjekter» har ID-er i
  `Prosjektkolonner` som ikke finnes lenger. De kommer fra e2e-testen
  `portfolio-overview-column.spec.ts`, som sletter testkolonnen, men ikke ID-en i rekkefølgen.
- PnP-malen hadde personer, som testene ikke fanget fordi den falske malen var uten:
  `admin@…` i 10 rolletildelinger og forfattere med visningsnavn i webdelen for sidetittelen på
  13 sider. Rettet med utbyttingen over, og prøvd på den ekte malen: 36 personer byttet ut, ingenting
  utenfor forfatterlistene og rolletildelingene endret, og filen er fortsatt gyldig XML. Den falske
  malen har nå en bruker, forfattere og en adresse, og en ny test dekker dem (40 tester).
- `-Interactive` ga `Unauthorized` da standardnettleseren var logget på med en konto i en annen tenant.
  Device-pålogging i riktig nettleserprofil virket.

Gjenstår i fase 1: CI-jobben.

**4. desember 2026: fase 1 committet (`3ab175919`), fase 2–4 bygd.** Første reelle mål er en kunde på
1.10.0 som skal til 1.15.0.

- Fase 2: `ConvertTo-PP365Model` leser eksporter (også to fra samme hub), kundens repo og PnP-maler.
  Malene leses med `xi:include` løst opp og `{resource:…}` og `{{…}}` erstattet, uten PnP.
- Fase 3: `New-PP365Baseline` bygger standarden fra git-taggen (2–3 sekunder per versjon, deretter
  fra bufferen). Ressurshistorikken leser alle taggene, også 1.0.3–1.2.2 (`no-NB.resx`) og 1.0.0–1.0.2
  (tekstene i malene), og gir de samme versjonsområdene som kartleggingen for hånd hadde funnet.
  `Compare-PP365Model` gir utfallene i planen. Oppslag på rad-ID i standardradene sammenlignes ikke,
  fordi ID-ene følger historien til huben.
- Fase 4: 40 regler. `Start-PP365Kartlegging` kjører kjeden og skriver rapporten. `Build-Release.ps1`
  tar verktøyet med i pakken, uten testene. `pp365-templates`-skillen og PR-malen sier at et nytt
  versjonssteg får en regel i samme PR.
- Klart: rapporten kjører mot testhuben (1 funn: påminnelsen om UpgradeAllSitesToLatest) og mot en
  hub formet som 1.10.0, laget fra standarden ved taggen med tilpasninger lagt på
  (`Upgrade110.Tests.ps1`). Der viser den F1–F7 og stegene for 1.11–1.15: slettingen av
  grafkonfigurasjonen og de egne diagrammene, siden og menypunktet for Porteføljeinnsikt, dobbel
  rolle og doble `AvailableProgramHubs`, termsett, v6-titler, gevinstdatakilder og hubens meny.
- 63 tester i åtte filer, grønne på 26 sekunder.

Funn i produktet underveis, som bør meldes eller sjekkes:

- På en ny 1.15.0-hub peker oppslagene i `Datakilder` til `Prosjektinnholdskolonner` på feil rader,
  fordi tre rader er satt inn tidlig i `Prosjektinnholdskolonner.xml` etter at ID-ene ble skrevet. På
  huber installert med en eldre versjon stemmer de. Må prøves på en ny hub.
- På en hub installert med 1.10.0 er rad 43 og 45 i `Prosjektkolonner` `GtBAProjectSupport` og
  `GtBAProjectSHA`, så fargeradene for omfang og bærekraft peker dit (F2). Bare radene for muligheter
  ryddes av `PostInstallUpgrade.ps1`.
- 1.13.0 sletter `Portefoljeinnsikt.aspx` uten ø, men 1.10.0 kalte siden `Porteføljeinnsikt.aspx`.
  Bekreftet på en 1.10.0-hub: siden og menypunktet blir stående.
- `Lists/@.xml` inkluderer `FasesjekklisteV6.xml` og `PlanneroppgaverV6.xml`, mens filene heter
  `…v6.xml`. Verktøyet tåler det (Linux skiller på store og små bokstaver).
- `Prosjektkolonner` og `Prosjektinnholdskolonner` gikk fra Overwrite til Skip i 1.13.0, så rettinger
  i eksisterende rader kommer ikke fram på oppgraderte huber (regelen
  `generic/standard-changes-not-applied`).

Gjenstår:

- CI-jobben, og fase 5 (før og etter) og 6 (regelpakker).
- Det eksporten ikke leser i dag, og som noen steg trenger: rolletildelingene på listene (malen
  endrer arv på listene som får `MinimumReadSecurity`), radene i `Hjelpeinnhold`, `Lenker` og
  `Grafkonfigurasjon`, termene (bare termsettene), filene i `SiteAssets`, regionale innstillinger,
  NoScript og gruppene.
- F2 melder bare når målet ikke finnes på huben ennå, eller ID-en ikke er en rad. Der begge radene
  finnes, kan ikke verktøyet vite hva malen mente.

**4. desember 2026: første kjøring hos en kunde (1.10.0 → 1.15.0, PnP.PowerShell 3.3.0).** Rapporten
ble kontrollert for hånd mot eksporten. Seks funn stemte: datakilder uten ID, grafkonfigurasjonen,
valgene for interessentgruppe, bruksstatistikken, fargene for muligheter og nye rader ved siden av
gamle. Elleve feil er rettet (verktøyversjon 0.2.0, som også bygger standarden på nytt):

- PnP-malen for huben feilet i ett kall med «Sequence contains no matching element». Nå hentes den én
  handler om gangen når det skjer (`hub-<Handler>.xml`), og `export.json` sier hvilke som feilet.
- En regel som trenger en del eksporten mangler, står under «Ikke kontrollert», ikke «kontrollert uten
  funn», og feilene fra eksporten står øverst i rapporten.
- Sammenligningen: lister fra en eldre versjon matcher på adressen, og SharePoints egne biblioteker
  telles ikke. `ContentTypeId` sammenlignes med radens innholdstype, og en undertype godtas. `Order`
  og andre kolonner eksporten ikke leser, sammenlignes ikke (en manglende parentes gjorde at
  kontrollen aldri kjørte). Flervalg med `;#` er likt en liste. Filene innholdsmalen legger i
  bibliotekene (som `Fasesider.txt`), er standard. Rader og verdier fra eldre maler er eldre standard:
  historikken leser malen ved siste patch i hver mindre versjon (`Get-PP365RowHistory`).
- F2 bruker plassen i fraversjonens mal når raden fantes der før, og tilversjonens når både raden og
  målet er nye. En ID som ikke finnes, står som «peker på en rad som ikke finnes».
- Oppsummeringen i et funn gjentar ikke punktene, og en melding står som tekst.
- F7 finner tekster som står rett i JSON-malene («Gevinstarbeid» i 1.10.0).
- Installasjonsloggen: færre enn to rader med tittelen fra `Install.ps1` betyr at
  `UpgradeAllSitesToLatest.ps1` regner fra rader uansett tittel.

Mot testhuben ga rettingene 217 rader som standard (fra 164), 77 som eldre standard (fra 2) og 101
ukjente (fra 229).

Senere samme dag: én handler om gangen hos kunden ga fem av sju. Bare `Fields` («Sequence contains no
matching element») og `Lists` («Ugyldig feltnavn. {00000000-…} …/Lists/Prosjekter») feilet, trolig på
én kolonne med et oppslag til en liste som ikke finnes. Når de feiler, leses nå kolonnene med
`Get-PnPField` (bare hubens egne, ikke SharePoints), og et oppslag til en liste som ikke finnes,
meldes med kolonnens navn. Listene hentes én og én, så bare listen med feilen faller bort. Advarslene
står i et vedlegg til rapporten. At siden og menypunktet for Porteføljeinnsikt heter
`Porteføljeinnsikt.aspx` med ø på en 1.10.0-hub, og blir stående etter 1.13.0, er bekreftet hos
kunden.
