## Maler

`Templates/` er Rush-prosjektet `pp365-templates`. Det holder innholdet installasjonen legger på porteføljehuben, og malene oppsettveiviseren legger på nye prosjektområder. Site scriptene ligger i `SiteScripts/src` (se [Site design og site scripts](site-design-og-site-scripts.md)), og ID-ene for hver installasjonskanal i `channels/` (se [Installasjonskanaler](kanaler.md)).

Ferdigheten [`pp365-templates`](../../.claude/skills/pp365-templates/SKILL.md) har oppskrifter på vanlige oppgaver, for eksempel en ny prosjektegenskap fra felt til oppgradering av eksisterende prosjekter.

### Mappene

| Kilde | Innhold | Blir til |
|---|---|---|
| `Portfolio/Portfolio.xml` og `Portfolio/Objects/` | Hubens nettstedskolonner, innholdstyper, lister med startrader, sider, navigasjon og egendefinerte handlinger. `Portfolio.xml` tar inn `Objects/<Type>/@.xml` med `xi:include`, og de lister én fil per kolonne, innholdstype, liste og side | `Portfolio.pnp` |
| `Portfolio/Resources.no-NB.resx` og `Resources.en-US.resx` | Tekstene, brukt som `{resource:Nøkkel}` i PnP-malen. Språket velges etter områdets LCID (1044 eller 1033) | En del av `Portfolio.pnp`. Filene følger også med utgivelsespakken, for installasjonsskriptene |
| `JsonTemplates/_JsonTemplateProject.json`, `_JsonTemplateProgram.json` og `_JsonTemplateParent.json` | Prosjekt-, program- og overordnet mal for oppsettveiviseren; se [Prosjektmaler (JSON)](js-provisjoneringsmal.md) | `Content/Portfolio_content.<språk>/ProjectTemplates/*.txt` (generert) |
| `Content/Portfolio_content.no-NB/` og `Content/Portfolio_content.en-US/` | Innholdsmalen for hvert språk: de genererte prosjektmalene, standardoppsettet for risiko- og mulighetsmatrisen under `SiteAssets/`, dokumentmalene i `Malbibliotek/` (bare norsk) og radene i v6-listene for fasesjekkpunkter og Planner-oppgaver. Filene skrives for hvert språk og bruker ikke ressurstokens | `Portfolio_content.<språk>.pnp` |
| `Taxonomy/Taxonomy.xml` | Termgruppen og termsettene for en ny tenant | `Taxonomy.pnp` |
| `Upgrade/<versjon>/<versjon>.xml` | Termer som eksisterende tenanter skal få (1.8.1, 1.12.0 og 1.14.0) | `<versjon>.pnp` |
| `.tasks/` | Skriptene som genererer tekstfilene og prosjektmalene (under) | |

`.pnp`-filene lages bare av `Install/Build-Release.ps1`, med `Convert-PnPFolderToSiteTemplate` fra PnP.PowerShell; se [Bygge en ny utgivelse](../utgivelse/bygge-utgivelse.md). Med `-SkipBuildPnPTemplates`, som `[apps-only]`-kjøringene i CI bruker, lages de ikke.

### Bygge og validere

Kjør skriptene i `Templates/`. Alle står i [npm-skript](../spfx/npm-skript.md).

- `npm run build` kjører `generate-resx-json` (skriver `Templates/Resources.json`), `generate-resx-ts` (skriver `src/loc/shared/` i alle seks SPFx-løsningene) og `generate-project-templates` (skriver `.txt`-malene). Ingen løsning avhenger av `pp365-templates` i Rush, så kjør det selv etter hver endring i en `.resx`-fil eller en JSON-mal.
- `npm run validate-loc` skriver rapporter, men avslutter med 0 også når noe mangler. Les dem:
  - `resx-ts-report.json`: nøkler som mangler i et av språkene;
  - `pnp-missing-resource-tokens-report.json`: `{resource:}`-tokens i porteføljemalen som et språk mangler;
  - `<mal>-validation.md` ved siden av hver generert `.txt`: tokens som ikke ble byttet ut, for eksempel en `ControlId_` som mangler i kanalfila.
- `<mal>-validation.md`-filene ligger i repoet, og hver kjøring skriver et nytt tidsstempel i dem. Ta dem bare med i en commit når malinnholdet er endret.

`Templates/Resources.json`, `.txt`-filene under `ProjectTemplates/` og `src/loc/shared/` i løsningene er genererte og står i `.gitignore`. Rediger kildene, ikke dem.

### Tekstene (`.resx`)

- De to filene har de samme nøklene i samme rekkefølge, stort sett alfabetisk. Legg en ny nøkkel inn for hånd ved siden av naboen i begge filene.
- Én nøkkel brukes fire steder: `{resource:Nøkkel}` i `Portfolio/`, `{{Nøkkel}}` i JSON-malene, `Get-Resource -Name Nøkkel` i `Install/Scripts`, og `import resource from 'SharedResources'` i koden. Navn som koden og malene må være enige om, som listetitler og valgverdier, deler derfor én nøkkel.
- Hold verdiene ikke-tomme og på én linje: `generate-resx-ts` utelater tomme verdier fra språkfila og escaper bare `"`.
- `pwsh assets/scripts/Check-HardcodedAttributes.ps1 -Path <fil eller mappe>` lister `DisplayName`- og `Description`-verdier som ikke bruker `{resource:`.

### Slik når innholdet huben

`Install/Install.ps1` legger malene på huben.

- **Ny installasjon:** `Taxonomy.pnp`, så `Portfolio.pnp` og innholdsmalen for språket, søkekonfigurasjonen (`Install/SearchConfiguration.xml`) og `Scripts/PostInstall.ps1`.
- **Oppgradering (`-Upgrade`):** `Scripts/PreInstallUpgrade.ps1` før appene, så `Portfolio.pnp` uten håndtererne `Navigation`, `SupportedUILanguages` og `Files` (standardverdien til `-UpgradeExcludeHandlers`), innholdsmalen med bare `Files`, søkekonfigurasjonen, `PostInstall.ps1` og `Scripts/PostInstallUpgrade.ps1`.
- `Taxonomy.pnp` legges aldri på ved oppgradering. Nye termer for eksisterende tenanter går i en ny `Upgrade/<versjon>`-mal, som `PreInstallUpgrade.ps1` legger på bak en versjonssjekk.
- Innholdsmalen legges på med bare `Files` ved oppgradering. Filene byttes ut (også prosjektmalene i `Prosjektmaler`), men radene i innholdsmalens lister legges ikke inn; eksisterende huber får nye slike rader bare fra `PostInstallUpgrade.ps1`.
- `-SkipTemplate`, som `[apps-only]` bruker, hopper over malene. Før- og ettersteget for oppgradering kjører likevel.

Oppgraderingssteg til og med versjon 1.5.0 er fjernet, siden disse versjonene ikke lenger er i bruk.

Startrader (`<pnp:DataRows>`) oppfører seg etter `UpdateBehavior`:

- `Skip` (de fleste listene, f.eks. `Prosjektkolonner` med nøkkel `GtInternalName`, `Globale innstillinger` med `GtSettingsId` og fra 1.16 `Idekonfigurasjon` med `Title`) legger til rader der nøkkelen mangler, og endrer aldri en rad som finnes.
- `Overwrite` (`Maloppsett`, `Hjelpeinnhold`, `Prosjektadministrasjonstilganger` og `Tillatelseskonfigurasjon`) skriver radene sine på nytt ved hver oppgradering.
- På en ny hub er ID-en til en startrad plasseringen dens i `DataRows`, og oppslag mellom startrader bruker de ID-ene. Legg derfor nye rader sist; flytt eller sett aldri inn rader foran andre.

Hubens sider har `Overwrite="false"`, unntatt `Idemodul.xml` og `Konfigurasjon.xml`, så andre sider som finnes, blir stående. Navigasjonen hoppes over ved oppgradering; nye noder legges til i `PostInstallUpgrade.ps1`.

#### Rettigheter på hubens lister

En ny liste på huben får én av disse:

- **`Security/MinimumReadSecurity.xml`:** oppsett prosjektene leser (`Globale innstillinger`, `Prosjektkolonner`, `Maloppsett` og de andre listene som inkluderer filen). Eiere har full kontroll, medlemmer og besøkende kan lese, og gruppen `Minimum lesetilganger på hub` kan lese.
- **`Security/MinimumReadCopySecurity.xml`:** oppsett prosjektene leser, på en liste som arvet hubens rettigheter før 1.15.0 (`Lenker`, `Tidslinjekonfigurasjon`). Rettighetene kopieres når arven brytes, så ingen mister tilgangen de hadde gjennom huben, heller ikke kundenes egne grupper, og gruppen kan lese.
- **`Security/DefaultSecurity.xml`:** oppsett som bare brukes på huben (`Porteføljevisninger`, `Installasjonslogg`). Samme rettigheter som `MinimumReadSecurity.xml`, uten gruppen. `Installasjonslogg` deles ikke med gruppen, fordi radene har kommandolinjen og sporingsloggen fra installasjonen.
- **`Security/LogSecurity.xml`** (bare `Logg`): rettighetene kopieres fra huben, og gruppen kan bidra. Listen har «bare egne elementer» for lesing og redigering (`ReadSecurity` og `WriteSecurity` lik 2) og er tatt ut av søket (`NoCrawl`). Bare de som kan administrere lister på huben (eiere, og medlemmer med redigeringstilgang), ser alle radene. `PostInstall.ps1` setter innstillingene også på huber som har listen fra før.
- **`Security/IdeaSecurity.xml`** (bare `Ideer`, idémodulens liste): rettighetene gis her og kopieres ikke fra huben. Eiere har full kontroll, medlemmer og besøkende kan bidra, og gruppen `Idebehandlere` har nivået «Behandle ideer», som `Security.xml` lager: bidra og «Overstyr listeatferd», uten «Behandle lister». Listen har «les alle» og «rediger bare egne» (`ReadSecurity` 1, `WriteSecurity` 2), så medlemmer og besøkende redigerer bare egne ideer, behandlerne alle, og ingen av dem kan endre listen og slå innstillingen av. Den som har tilgang til huben på andre måter, ser ikke ideene før de legges i en av gruppene. Prøvd på testtenanten (V1 i `docs/plans/ideamodule-revamp.md`).
- **Ingen:** lister brukerne skriver til eller som har data om alle prosjekter (`Prosjekter`, `Prosjektstatus`, `Tidslinjeinnhold`, `Arkiveringslogg`). De arver fra huben. `Arkiveringslogg` får ikke «bare egne elementer», fordi prosjektet skal se hva andre har arkivert.

Gruppen har ingen rettigheter på selve huben. Den får aldri en liste med data om alle prosjekter som standard. Mappen `SiteAssets/Konfigurasjon` (matrisene) får gruppen fra `PostInstall.ps1`, fordi innholdsmalen bare legges på med `Files` ved oppgradering. En sikkerhetsfil uten kopi (`MinimumReadSecurity.xml`, `DefaultSecurity.xml`) på en liste som arver, bryter arven uten å kopiere rettighetene ved neste oppgradering, så kundenes egne tilganger på den listen faller bort. Bruk `MinimumReadCopySecurity.xml` for en slik liste. Skriv i endringsloggen under `### Merk` at listen ikke lenger arver.

#### Idémodulens lister

- Hver idéprosess er en rad i `Idékonfigurasjon` og har én idéliste med innholdstypen `Idé`. Nye huber får listen `Ideer` (`Lists/Idea/Ideer.xml`, med rettighetene i `Lists/Security/IdeaSecurity.xml`), og raden `Standard` peker på den. `Idékonfigurasjon` er `Skip`, så en oppgradering endrer ingen rad.
- `Idéregistrering` og `Idébehandling` lages ikke lenger. På oppgraderte huber blir de stående som arkiv: `PreInstallUpgrade.ps1` fjerner de tre gamle listekommandoene ved hver oppgradering, og `PostInstallUpgrade.ps1` skriver ut flyttekommandoen for hver idéprosess som fortsatt peker på to lister.
- `Install/Scripts/Move-IdeasToIdeaList.ps1` flytter ideene i en idéprosess til én liste. Administratoren kjører det; `Install.ps1` gjør det aldri. Reglene er rene funksjoner i `SharedFunctions.ps1` og testes i `.tasks/idea-move.test.js`.
- `PostInstall.ps1` skriver formlene for poengsum og prioritering på feltene og listene som bruker dem, nye og gamle. Prioriteringen er «Ikke satt» til alle de fem kriteriene er satt.
- En idéliste til lages for hånd etter wikisiden [Idémodulen](https://github.com/Puzzlepart/prosjektportalen365/wiki/Idemodulen), og modulens innstillinger kontrollerer den.

### Slik når innholdet prosjektområdene

Et prosjektområde får malen én gang, når oppsettveiviseren kjører: se [Prosjektmaler (JSON)](js-provisjoneringsmal.md). Malinnholdet på eksisterende prosjekter endres etterpå bare på tre måter:

- en administrator kjører veiviseren på nytt fra `Prosjektinformasjon` («Kjør oppsettveiviser»);
- egenskapslisten får nye felter fra hubens innholdstype når noen lagrer egenskapspanelet i `Prosjektinformasjon` (ikke når webdelen har `skipSyncToHub`);
- `Install/Scripts/UpgradeAllSitesToLatest.ps1 -Url <hub>` kjører hvert skript i `Install/Scripts/UpgradeAllSitesToLatest/` på alle gruppeområder i huben som har egenskapslisten (`Prosjektegenskaper`, på engelsk `ProjectProperties`). CI kjører det bare med `[upgrade-all-sites-to-latest]` i emnelinjen. Låste områder (`LockState` ulik `Unlock`, typisk arkiverte prosjekter) hoppes over og ligger urørt. Hvert område og hvert steg kjøres for seg: feiler ett, går kjøringen videre med områdets øvrige steg og med de neste områdene. Til slutt skriver skriptet hvor mange områder som ble oppgradert, og hvilke som ble hoppet over eller feilet, med årsak. I CI gir et område som feilet, exit-kode 1 etter kjøringen; et område som ble hoppet over, gjør det ikke.

### Oppgraderingssteg

Stegene i `PreInstallUpgrade.ps1` og `PostInstallUpgrade.ps1` sjekker `$PreviousVersion -lt [version]"x.y.z"`, der `$PreviousVersion` er den nyeste versjonen i hubens `Installasjonslogg`. Skriptene i `UpgradeAllSitesToLatest/` sjekker `$global:__PreviousVersion`, den nest nyeste versjonen i loggen, altså den huben hadde før siste oppgradering.

- Bruk den åpne versjonen i `CHANGELOG.md` (`## x.y.z - TBA`) som `x.y.z`. Versjonen i `package.json` er forrige utgivelse helt til versjonen økes, og et steg som sjekker mot den, hopper over huber som er oppgradert fra den utgivelsen.
- Hver installasjon logger versjonen fra `package.json`. Fram til versjonen økes, kjører et steg for neste versjon derfor på nytt ved hver oppgradering, også ved hver CI-kjøring mot testkanalen. Hvert steg må tåle det, og ingen steg skal endre kundens egne rader eller navn.
- Hent lokaliserte navn med `Get-Resource -Name <Nøkkel>`. En ukjent nøkkel gir `Write-Error`, som stopper skriptet.
- Et steg i `UpgradeAllSitesToLatest/` med en billig sjekk av om området allerede er riktig, trenger ingen versjonssperre: uten sperre retter neste oppgradering også et område en tidligere oppgradering hoppet over (ikke i huben ennå, eller uten tilgang). `EnsureFooterExtension.ps1`, `EnsureProjectAdminRolesField.ps1` og `EnsureProgramProjectLogProductLookup.ps1` kjører slik.
- Et steg skriver minst én linje for hvert område det gjelder, også når området allerede er riktig eller blir stående med en advarsel. Et steg som ikke fikk gjort jobben sin, kaster en feil etter å ha gjort det det kan (tell elementene som feilet, gå videre med resten, og kast til slutt): hovedskriptet fanger feilen for hvert steg, kjører områdets øvrige steg og fører området opp som feilet. Det ingen kjøring kan endre, er en advarsel og ikke en feil, ellers feiler hver kjøring: listefeltet `GtStakeholderGroup` på prosjektområder fra tidlig i 2022 har `CanToggleHidden="FALSE"` og kan ikke skjules. Det som markerer området som ferdig, gjøres sist i steget, så en feil før det blir tatt opp igjen ved neste kjøring. Et steg sletter aldri verdier. SharePoint beholder element-ID-ene når et oppslag pekes mot en annen liste, så de viser da til andre elementer; et steg som peker om et oppslag, gjør det bare når ingen elementer har en verdi i kolonnen.
- `EnsureProgramProjectLogProductLookup.ps1` gir `Prosjektlogg` på programområder (`GtIsProgram` på egenskapselementet) oppslagskolonnen `Prosjektloggprodukt` (`GtProjectLogProductLookup`) mot programmets `Programleveranser`. Fram til 1.15.0 pekte `Programmal` den på `Prosjektleveranser`, som programområder ikke har. `sp-js-provisioning` sendte `{listid:...}` uoppløst, SharePoint avviste kolonnen og motoren logget det bare som informasjon, så programområder fra før 1.15.0 mangler den (alle fem på testkanalen 2026-11-06). Steget legger den til når den mangler, og peker den om når den slår opp i en liste området ikke har eller i `Prosjektleveranser`, så lenge ingen elementer har en verdi i den. En kolonne med verdier, en kolonne mot en annen liste og et program uten `Programleveranser` blir stående, med en linje i loggen.

Flere regler og eksempler står i `pp365-templates`, «Writing upgrade steps».
