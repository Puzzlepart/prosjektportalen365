# Kartlegging av kundetilpasninger

Verktøyet kartlegger en kundes tilpasninger av Prosjektportalen 365 før en oppgradering. Det
leser, og endrer ingenting i tenanten. Designet og fasene står i
[docs/plans/kartlegging-av-kundetilpasninger.md](../../docs/plans/kartlegging-av-kundetilpasninger.md).

**Status: fase 1.** Manifestet og leserne er ferdige og prøvd mot testhuben 4.12.2026.
Normaliseringen, standarden per versjon, sammenligningen, reglene og rapporten kommer i fase 2–5.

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

En del som feiler, stopper ikke resten. Les `errors` og `warnings` i `export.json`.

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

## Testene

```powershell
pwsh -NoProfile -File Install/Kartlegging/Tests/Run-Tests.ps1
```

Testene kjører mot falske PnP-cmdleter og en oppdiktet hub i minnet ([Tests/MockPnP.ps1](Tests/MockPnP.ps1)),
på norsk og engelsk. De kontrollerer også at koden bare kaller PnP-cmdleter som leser, og at hvert
kall finnes med de parameterne i PnP.PowerShell-versjonen som følger med pakken. Testene sier
ingenting om hvordan SharePoint faktisk svarer, så prøv en ny versjon av leserne mot testhuben før
den brukes hos en kunde.

Testdataene er oppdiktet. Ingen kundenavn, kundedata eller eksporter i dette repoet.
