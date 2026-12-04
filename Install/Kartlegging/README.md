# Kartlegging av kundetilpasninger

Verktøyet kartlegger en kundes tilpasninger av Prosjektportalen 365 før en oppgradering. Det
leser, og endrer ingenting i tenanten. Designet og fasene står i
[docs/plans/kartlegging-av-kundetilpasninger.md](../../docs/plans/kartlegging-av-kundetilpasninger.md).

**Status: fase 1–4.** Manifestet, leserne, modellen, standarden per versjon, sammenligningen,
regelkatalogen og rapporten er ferdige. Leserne og kjeden er prøvd mot testhuben 4.12.2026, og
katalogen mot en hub formet som 1.10.0. Kontrollen før og etter (fase 5) og regelpakkene for
områdene (fase 6) gjenstår.

## Kort fortalt

```powershell
Import-Module ./Install/Kartlegging/Kartlegging.psd1
Start-PP365Kartlegging -Manifest ../kunde/pp365-kartlegging.json -Hub prod -ToVersion 1.15.0
```

Det leser huben, lager standarden i versjonen huben står på og i tilversjonen, og skriver
`rapport.md` i eksportmappen. Rapporten har det som må gjøres før og etter oppgraderingen, det som
er til opplysning, tilpasningene som ikke står i kundens repo, og avvik mellom repoet og huben.

## Krav

- PowerShell 7.4 eller nyere.
- PnP.PowerShell 3, gjerne versjonen som følger med utgivelsespakken (`Install/PnP.PowerShell/`).
- Lesetilgang til huben og eksempelområdene, og til termlageret for termsettene.
- Et manifest i kundens repo, og en eksportmappe som git ignorerer der.

## Manifestet

Ett manifest per kunde, i kundens repo, for eksempel `pp365-kartlegging.json`. Stier er relative
til manifestfilen. Skjemaet er [Data/manifest.schema.json](Data/manifest.schema.json), og
`$schema` gir hjelp i VS Code.

```json
{
  "$schema": "https://raw.githubusercontent.com/Puzzlepart/prosjektportalen365/main/Install/Kartlegging/Data/manifest.schema.json",
  "manifestVersion": 1,
  "customer": "contoso",
  "tenant": "contoso.sharepoint.com",
  "exportFolder": "Oppgradering/Eksport",
  "hubs": [
    {
      "id": "prod",
      "url": "https://contoso.sharepoint.com/sites/prosjektportalen",
      "role": "production",
      "channel": "main",
      "language": "nb-NO",
      "sampleSites": ["https://contoso.sharepoint.com/sites/prosjekt-fra-2023"]
    }
  ],
  "sources": {
    "hubTemplates": [{ "path": "Maler/Portfolio", "hubs": ["prod"] }],
    "projectTemplates": ["Maler/Prosjektmaler/*.txt"],
    "extensions": ["Maler/Tillegg/*.txt"]
  },
  "ownedRows": [{ "list": "TemplateOptions", "keys": ["Contoso*"] }]
}
```

`clientId` kan utelates: da brukes den samme appen som i `Install.ps1`. Legg eksportmappen i
`.gitignore` i kundens repo før første kjøring. Verktøyet nekter å skrive en eksport i en mappe git
ikke ignorerer, og aldri i dette repoet.

Kontroller manifestet uten å logge på:

```powershell
Import-Module ./Install/Kartlegging/Kartlegging.psd1
Read-PP365Manifest -Path ../kunde/pp365-kartlegging.json
```

## Eksporten

```powershell
Import-Module ./Install/Kartlegging/Kartlegging.psd1
Export-PP365Tenant -Manifest ../kunde/pp365-kartlegging.json
```

- `-Hub prod` leser bare de hubene.
- `-Part Rows` leser installasjonsloggen, listene, radene, filene og termsettene. Det tar under et
  minutt og passer før og etter hvert steg i en oppgradering.
- `-Part Structure` tar bare PnP-malene for huben og eksempelområdene, som tar noen minutter.
- `-ConnectParameters @{ DeviceLogin = $true }` logger på med en kode, i den nettleseren du velger.

Hver hub får en mappe `<hub>-<tidspunkt>/` i eksportmappen:

| Fil | Innhold |
|---|---|
| `export.json` | Hub, språk, installert versjon og kanal, verktøy- og PnP-versjon, delene som ble lest, advarsler og feil |
| `installLog.json` | Tittel, versjon, kanal og tidspunkter fra installasjonsloggen, nyeste først |
| `lists.json` | Alle listene på huben, med ressursnøkkelen for standardlistene |
| `rows/<liste>.json` | Radene i konfigurasjonslistene, med oppslagene oversatt til nøkler |
| `files/<liste>/<fil>` | Prosjektmalene og tilleggene, som tekst |
| `termSets.json` | Termgrupper og termsett med navn og ID |
| `hub.xml`, `sites/<område>.xml` | PnP-malen for huben og eksempelområdene |

En del som feiler, stopper ikke resten. Les `errors` og `warnings` i `export.json`. Feiler PnP-malen i
ett kall, hentes den én handler om gangen, til `hub-<Handler>.xml`, og `templateHandlers` i
`export.json` sier hvilke som ble lest. Feiler `Fields`, leses kolonnene med `Get-PnPField`, og et
oppslag til en liste som ikke finnes, meldes med kolonnens navn. Feiler `Lists`, hentes listene én og
én. Regler som trenger en del som mangler, står under «Ikke kontrollert» i rapporten, og advarslene
fra eksporten står i et vedlegg.

### Det som ikke leses

- Personer: kolonner med personer, og hvem som opprettet og endret radene.
- Kommandolinjen og brukeren i installasjonsloggen, fordi kommandolinjen kan ha hemmeligheter.
- Innholdet i listene med prosjektdata. Bare konfigurasjonslistene i
  [Data/config-lists.json](Data/config-lists.json) leses rad for rad. PnP-malen tar listene uten
  innhold.
- Grupper og medlemmer.

Det PnP-malen og filene likevel har av personer, byttes ut før noe leser det: brukere i
rolletildelingene på lister med unike tillatelser blir `{user}`, e-postadresser blir `{email}`, og
forfatterlistene i webdelene (`authors`, `authorByline`, `persons`, `people`) tømmes. Det samme
gjelder tekstkolonnene i radene. Grupper står. Antallet som er byttet ut, står som `redactions` i
`export.json`.

Påloggingen er `-Interactive` med app-ID-en fra manifestet, som i `Install.ps1`. Den åpner
standardnettleseren. Er den logget på med en konto i en annen tenant, gir det første kallet til huben
`Unauthorized`. Bruk da `-ConnectParameters @{ DeviceLogin = $true }` og logg på i riktig
nettleserprofil.

Listene finnes på adressen, ikke tittelen, så verktøyet virker på norske og engelske huber. Et
oppslag blir nøkkelen til raden det peker på (`{ "list": "ProjectColumns", "key": "GtProjectName" }`),
og en ID som ikke finnes, blir merket `unresolved`. Områdets adresse blir `{site}` og hub-ID-en
`{hubsiteid}`.

## Kartleggingen

`Start-PP365Kartlegging` setter delene sammen. Hver del kan også kjøres for seg:

| Kommando | Gjør |
|---|---|
| `Export-PP365Tenant` | Leser huben, se over |
| `ConvertTo-PP365Model` | Gjør eksporter, kundens repo (`-Manifest -Hub`) eller en PnP-mal om til modellen |
| `New-PP365Baseline` | Lager standarden i en versjon og et språk fra git-taggen |
| `Compare-PP365Model` | Sammenligner tenanten med repoet og standarden |
| `Invoke-PP365UpgradeRules` | Kjører regelkatalogen for fra- og tilversjonen |
| `Write-PP365Report` | Skriver `rapport.md` og `funn.json` |

- `-ExportFolder` bruker eksporter som finnes, for eksempel én med `-Part Rows` og én med
  `-Part Structure`, i stedet for å lese huben på nytt.
- `-FromVersion` overstyrer versjonen i installasjonsloggen. `-ToVersion` er standard versjonen i
  repoet eller utgivelsespakken.
- Standarden leses fra git-taggene, så den som kjører, trenger en klone av prosjektportalen365 med
  taggene (`git fetch --tags`), og `-Repo <sti>` når verktøyet kjøres fra utgivelsespakken.
  Standarden og ressurshistorikken legges i `~/.pp365/kartlegging/` og brukes igjen.

Eksportmappen får også `model.json` (tenanten) og `comparison.json` (sammenligningen).

## Regelkatalogen

Reglene står i [Rules/](Rules/), som JSON:

- `generic.json` gjelder hver oppgradering. Reglene leser forskjellen mellom standarden i fra- og
  tilversjonen og holder den opp mot huben: rader uten nøkkelverdien malen finner dem på, nye rader
  med oppslag på faste ID-er, lenker til sider nye prosjekter ikke får, maler som skriver over
  rader, tekster som får nye navn, termsett i feil gruppe, og hubens meny og velkomstside.
- `<versjon>.json` har det oppgraderingsskriptene gjør ved den versjonen, med `introducedIn` som
  porten i skriptet (`$PreviousVersion -lt [version]"x.y.z"`).

Endrer en PR malen, fanger de generelle reglene det. Får skriptene et nytt versjonssteg, eller
sletter, endrer navn på eller skriver over et steg noe på huben, får steget en regel i samme PR, med
`source` som peker på skriptet. Et steg som gir rader nye navn før malen legges på, er en
`Transform`-regel. Testene kontrollerer katalogen.

## Testene

```powershell
pwsh -NoProfile -File Install/Kartlegging/Tests/Run-Tests.ps1
```

Testene kjører mot falske PnP-cmdleter og en oppdiktet hub i minnet ([Tests/MockPnP.ps1](Tests/MockPnP.ps1)),
på norsk og engelsk. De kontrollerer også at koden bare kaller PnP-cmdleter og git-kommandoer som
leser, og at hvert PnP-kall finnes med de parameterne i PnP.PowerShell-versjonen som følger med
pakken. `Upgrade110.Tests.ps1` lager standarden i 1.10.0 og 1.15.0 fra taggene, legger kjente
tilpasninger på en hub formet som 1.10.0, og kjører hele katalogen og rapporten. Uten taggene hopper
den over det og kontrollerer bare katalogen. Testene sier
ingenting om hvordan SharePoint faktisk svarer, så prøv en ny versjon av leserne mot testhuben før
den brukes hos en kunde.

Testdataene er oppdiktet. Ingen kundenavn, kundedata eller eksporter i dette repoet.
