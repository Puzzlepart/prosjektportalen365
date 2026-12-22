## Skjermede prosjekter

Fra 1.16.0 kan et prosjekt være skjermet. Statusrapportene (også utkast), vedleggene deres, prosjektegenskapene og arkiveringsloggen ligger da i lister på prosjektområdet, ikke på huben, og prosjektet får ingen rad i hublisten `Prosjekter`. Bare prosjektets medlemmer og en innsynsgruppe kan lese dem, og porteføljen og programmene finner dem med søk. Konfigurasjonen leses fortsatt fra huben: statusseksjoner, kolonner, maler, innholdstyper og Globale innstillinger. `Logg` skrives til huben som før.

Designet, avgjørelsene og prøvene i tenant står i `docs/plans/skjermede-prosjekter-losningsforslag.md`. Hva en administrator gjør, står i wikien, og utkastet i `docs/wiki/Skjermede-prosjekter.md` til det er publisert.

Tre regler holder løsningen sammen:

- **Prosjektområdet avgjør selv om det er skjermet**, ut fra om det har den lokale listen `Prosjektstatus`. Kan det ikke avgjøres, leses og skrives ingen prosjektdata. Huben er aldri reserve.
- **Et skjermet prosjekt skriver aldri til `Prosjekter` eller `Tidslinjeinnhold` på huben** (`SHIELDED_PROJECT_HUB_ONLY_LISTS`), og ingen kode oppretter en huboppføring for det senere.
- **De lokale listene har hubens innholdstype-ID-er**, eller typer som arver fra dem, så de lagrede søkene i porteføljevisningene og datakildene finner også skjermede data.

### Hvordan et prosjekt blir skjermet

- Prosjekttillegget `Skjerming` (`Shielding` på engelske huber) er en tom sp-js-provisioning-fil i hubbiblioteket `Prosjekttillegg`, med `GtShieldsProjectData` = 1. Det følger ikke med installasjonen eller oppgraderingen. En administrator henter det fra malpakkekatalogen, der pakken heter `pp-skjerming` (kilden ligger i repoet `prosjektportalen-hosting`).
- Kolonnen settes av `shieldsProjectData` i pakkens manifest når tillegget legges til (`PackageInstaller` i PortfolioExtensions). Mangler biblioteket kolonnen, stopper det før noe skrives, siden tillegget ellers ville blitt lagt til uten å skjerme noe.
- Maloppsett kobler malen til tillegget i `GtProjectExtensions` og låser valget med `IsDefaultExtensionsLocked`. Standardmalene endres ikke.
- Oppsettet er skjermet når et valgt tillegg har `GtShieldsProjectData`, eller når prosjektet er skjermet fra før. Skjerming kan ikke fjernes.
- Innsynsgruppen er raden i `Tillatelseskonfigurasjon` med omfanget «Skjermede lister» (`GtPermissionScope`). Installasjonen legger inn en rad for `Porteføljeinnsyn` hvis den mangler (`PostInstall.ps1`).
- Rader i `Tillatelseskonfigurasjon` uten mal gjelder alle oppsett, også skjermede (`_getPermissionConfiguration` i `SitePermissions`), og gir gruppen rettighetsnivået på hele prosjektområdet, også på listene for prosjektdata, som kopierer områdets tilganger når de bryter arven. En rad som ikke skal gjelde skjermede prosjekter, knyttes til malene som ikke er skjermet.

### Oppsettet (ProjectExtensions)

Oppgavene står i `ProjectExtensions/src/extensions/projectSetup/tasks/`. For et skjermet oppsett gjør de dette:

- **`SitePermissions`** lager gruppene fra radene med «Skjermede lister» på prosjektområdet og kopierer medlemmene, men gir dem ingen tilgang til området. `ShieldProjectData` gir dem lesetilgang til de fire listene. En gruppe som er tom på huben, hoppes over, og radene hoppes over for vanlige prosjekter.
- **`SetupProjectInformation`** kaller først `startShielding` (i `tasks/ShieldProjectData`). Den lager den lokale statuslisten tom og synlig, så prosjektet er skjermet fra det steget. Et oppsett som stopper senere, skriver da ingenting til huben.
  - Huboppføringen og idédataene hoppes over, men hubloggen skrives.
  - Skjermes et eksisterende prosjekt, leser steget prosjektets rad i hubens `Prosjekter` og slår på `GtIsProgram` og `GtIsParentProject` på det lokale elementet (`withEntryFlags` i `templateRecord.ts`). Raden kan bare slå et flagg på. Huben blir bare lest.
- **`ShieldProjectData`** kjører rett etter `ApplyTemplate` og bruker `ShieldedProjectService` i shared-library:
  1. `Prosjektegenskaper` får malens prosjektinnholdstype med hubens ID, og typene den bygger på. Elementet får innholdstypen, `GtSiteId`, `GtSiteUrl` og `GtGroupId`. Innholdstypene lages med JSOM (`ensureContentType`), siden REST-API-et gir en ny innholdstype sin egen ID.
  2. `Arkiveringslogg` og `Prosjektstatusvedlegg` lages.
  3. `Prosjektstatus` fullføres sist, med malens statusinnholdstype og hubens felt. En liste uten elementer mister standardinnholdstypen `Element`, som en ny liste gjør.
  4. Alle fire listene bryter arven med kopi og gir gruppene fra `SitePermissions` lesetilgang (`grantRead`).
  5. `ShieldedProject: true` skrives i `TemplateParameters`, bare til informasjon.
- **Felt** legges til listene fra områdekolonner på prosjektområdet. Mangler området en kolonne, lages den fra hubens skjema. Et felt hubens innholdstype skjuler i skjemaene (budsjettfeltene), blir en skjult kolonne på listen.
- **Synlighet:** `Prosjektegenskaper` og `Prosjektstatus` er synlige, fordi søket ikke tar med skjulte lister. De to andre listene er skjulte, som på huben.
- **Advarsler:** det tjenesten går videre uten, står som advarsel i veiviserens avanserte logg.
- **Uten mal:** velges «Ikke legg på mal på området», bruker steget malparametrene som er lagret i `TemplateParameters` på egenskapselementet (`fromStoredTemplateParameters` i loggen). Mangler `ProjectContentTypeId`, brukes standardinnholdstypen for prosjekt.
- **Uavklart skjerming:** kan ikke datalaget avgjøre om prosjektet er skjermet, stopper oppsettet med `ShieldingUnresolved` før noe skrives.
- **Oppdatering:** det finnes ikke noe oppgraderingsskript for skjermede områder i 1.16.0. `Kjør oppsettveiviser` tar med felt som har kommet til på hubens innholdstyper. På testhuben legger den knappen alltid på main-kanalens veiviser (se «Når en test feiler» i [Testing](testing.md)).

### Et prosjekt som skjermes etter oppsettet

Prosjekter som ble satt opp før de ble skjermet, har feltene i `Prosjektegenskaper` som kolonner på listen. Søket gir ikke verdiene fra slike kolonner, så porteføljen og programmene ville vist prosjektet uten egenskaper.

`ShieldProjectData` setter derfor `replaceListColumns` for `Prosjektegenskaper`, og `ShieldedProjectService.replaceListColumns` (hjelperne i `listColumns.ts`) bytter kolonnene med områdekolonner. Slik gjør den det:

- **Sikkerhetskopi:** verdiene skrives først til `SiteAssets/pp365-list-columns-<listens ID>.json`. Kopien går til papirkurven når alle verdiene er tilbake.
- **Skriving:** verdiene skrives tilbake med JSOM `systemUpdate`, så elementet ikke får en ny versjon. Termer går gjennom `sp.taxonomy.js`.
- **Når området ikke tar kolonnen:** listekolonnen lages på nytt fra kopien, med verdiene.
- **En ny kjøring etter et stopp:** kopien som står igjen, fyller bare tomme felt. En verdi som er satt siden, beholdes og nevnes i loggen.
- **Kolonner som står:** oppslagskolonner, felt hubens innholdstype skjuler, og felt av en annen type enn hubens forblir listens egne.

Oppsettet flytter ingenting fra huben. Det gjør `Install/Scripts/MoveShieldedProjectData.ps1`, se «Drift» under.

### Datalaget (shared-library)

- **Tilstanden:** `PortalDataService.configure` avgjør ved hver konfigurering, altså hver sidelasting, om prosjektet er skjermet (`_resolveShieldedProject`), ved å se etter den lokale listen `Prosjektstatus`. `shieldedProjectState` blir `shielded`, `none` eller `unresolved` når lesingen feilet. På huben, og med en oppgitt `url`, sjekkes det ikke.
- **Rutingen:** `_webFor(list)` sender `SHIELDED_PROJECT_DATA_LISTS` (statuslisten og vedleggene) til prosjektområdet når prosjektet er skjermet. Er tilstanden uavklart, kaster den `ShieldedProjectUnresolvedError`, og ellers går alt til huben. `getProjectDataWeb()` gir webben der prosjektdataene ligger, og statusskjemaet bruker den som `targetWeb`, så personer og termer slås opp der rapporten lagres (`getReportWeb` i `useEditStatusPanel.ts`).
- **Mens det er uavklart:** `isListAvailable` er usann for datalistene, og webdelene viser `ShieldedProjectUnresolvedMessage` fra shared-library. Statussiden viser den med overskriften «Prosjektdata er ikke tilgjengelig». Prosjektinformasjon og fasevelgeren viser fortsatt verdiene, med overskriften «Kan ikke endres nå». Datahentingen gir da ingen rett til å redigere, kjøre oppsettet på nytt eller bytte fase, og rettighetene sjekkes ikke.
- **Ingen hubsynkronisering:** `syncPropertyItemToHub` hoppes over, og `updateProjectPhase` skriver bare lokalt. Ingenting kaller `ensureEntityItem`, som ellers ville laget huboppføringen igjen. Advarselen om at porteføljeområdet ikke ble oppdatert, vises ikke.
- **Arkiveringsloggen:** `writeToArchiveLog` og `getArchiveStatus` bruker den lokale `Arkiveringslogg`.
- **Termer i statusrapporter:** `getStatusReports` leser `FieldValuesAsText`, som gir en terms nummer i områdets skjulte termliste, ikke navnet. Navnene hentes fra `TaxonomyHiddenList` på webben rapportene ligger på (`termNames.ts`), bare når en rapport har en term. Det gjelder alle prosjekter, ikke bare skjermede.

### Webdelene på prosjektet

- **Prosjektstatus** leser statusfeltene fra statuslistens egen kopi av innholdstypen, siden innholdstypen på prosjektområdet lages uten felt.
- **Prosjektinformasjon** og **Prosjektstatus** viser merket «Skjermet» ved tittelen (`ShieldedIndicator` i shared-library, gjennom `WebPartTitle`s `indicator`). Merket vises bare når tilstanden er `shielded`. Et klikk åpner en forklaring som navngir innsynsgruppen. Den og varselet i oppsettveiviseren navngir bare `Porteføljeinnsyn`, også når flere grupper har omfanget «Skjermede lister». Det er et valg, og wikien sier det.
- **Prosjekttidslinjen** leser periodedatoene fra det lokale egenskapselementet. Den har ingen knapp for å legge til elementer, men en melding om at tidslinjeelementer ikke støttes på skjermede prosjekter.
- **Prosjektnyheter** kopierer ingen prosjektfelt til nyhetssiden. Siden ligger på nyhetsområdet, der flere kan lese den, så den får bare område- og hub-ID.
- **Bunnteksten** (PortfolioExtensions) leser prosjektets detaljer lokalt.

### Porteføljen og programmene

- **Porteføljeoversikten, refinerne og porteføljetidslinjen** finner det lokale egenskapselementet med de lagrede søkene, på innholdstype og `DepartmentId`.
- **Et prosjekt som er skjermet etter oppsettet**, kan ha den gamle raden sin i `Prosjekter`, og da gir søket to treff. `withoutOutdatedHubEntries` i shared-library (`util/shieldedProjects.ts`) beholder bare treffet fra prosjektets eget område. Et nytt søk etter prosjekter må derfor velge `SiteId`, området elementet ligger på, og sende treffene gjennom funksjonen.
  - Til raden er fjernet, kan den fortsatt gi gamle opplysninger: når bare raden svarer til filteret i en visning eller en datakilde, i prosjektkortet (`fetchEnrichedProject`), i programmets prosjektliste og tidslinje (`fetchShieldedProjectItems` leser bare prosjekter uten rad) og når overordnede prosjekter hentes (`getParentProjects`).
- **Statuskolonnen** finner siste publiserte rapport med søk og leser selve rapporten fra listen på prosjektområdet (`getShieldedReportIds` i `StatusReportColumn/data.ts`). I den sammenslåtte visningen over flere huber viser rader fra andre huber ingen status, heller ikke for skjermede prosjekter.
- **Prosjektliste og prosjektkortet** leser hubens elementer som før, og finner skjermede prosjekter med søk på prosjektinnholdstypen uten hubens egne elementer (`-SiteId:{hub}`, `DataAdapter.ts`). Hvert element leses fra prosjektområdet (`_fetchShieldedProjectItem`), med personene derfra, siden ID-ene deres er prosjektområdets. Tåler ikke listen et felt, prøves lesingen igjen med færre felt, og hvert forsøk er en ny spørring. Har prosjektet også en rad på huben, viser Prosjektliste bare elementet fra prosjektområdet (`_fetchAllProjectItems`).
- **Aggregeringene med datakilde** kjører datakildens OData-filter mot egenskapselementet til hvert skjermet prosjekt (`_findShieldedProjects`).
- **Prosjektinformasjonspanelet** i porteføljen leser egenskapene fra prosjektområdet. Statusrapporten leses fra hubens liste, så for et skjermet prosjekt viser panelet ingen rapport. Det er en kjent begrensning, og statuskolonnen viser rapporten.
- **Programmene:**
  - Et skjermet program har `GtChildProjects` bare lokalt, og `PortalDataService.getChildProjects` leser det derfra.
  - Underprosjektets `GtParentProjects` skrives ikke.
  - Overordnede prosjekter finnes med søk på `GtChildProjectsOWSMTXT` (underprosjektets site-ID).
  - Tidslinjen for underområdene leser skjermede underprosjekter fra deres egne områder (`fetchShieldedProjectItems` i `ProgramWebParts/src/data/shieldedChildProjects.ts`).
  - Programadministrasjonen finner underprosjektene med et søk etter områder (`toHubSiteProjects`), så den viser bare de brukeren kan åpne, og hvert av dem én gang. En som bare er med i innsynsgruppen, ser ingen der. Det er eldre kode.

### Drift

- **Installasjon og oppgradering:** `Prosjekttillegg` får kolonnen `GtShieldsProjectData`, og `Tillatelseskonfigurasjon` får `GtPermissionScope`. Raden for `Porteføljeinnsyn` legges inn bare hvis den mangler. Tillegget følger ikke med. Søkekonfigurasjonen endres ikke.
- **Flytteskriptet:** `Install/Scripts/MoveShieldedProjectData.ps1` følger med pakken (`Scripts/` i utgivelsen). Det kopierer et skjermet prosjekts statusrapporter med vedlegg og arkiveringslogg fra huben. Med `-RemoveFromHub` flytter det etterpå hubens kopier og prosjektets rad i `Prosjekter` til hubens papirkurv. Kjør med `-WhatIf` først.
  - **Hva som beholdes:** Opprettet, Endret, Opprettet av og Endret av. Personer kopieres etter innloggingsnavn, og termer etter term-ID.
  - **Filenes tider** leses fra bibliotekets elementer med `Get-PnPListItem`. `Get-PnPFile -AsListItem` gir tidene i områdets tidssone uten å si hvilken, og de ble først kopiert én eller to timer for sent.
  - **Flere personer i et felt** sendes som `[string[]]`. PnP leser hver person i en liste med `as string`, og fra en PowerShell-pipeline er de `PSObject`.
  - **Rapporter** lages uten verdier, og verdiene settes i et eget steg. Med innholdstype lager `Add-PnPListItem` elementet før verdiene. En kopi som feiler halvveis, går til prosjektets papirkurv, og skriptet stopper.
  - **Filene** kopieres i et eget løp over alle rapporter som har en kopi, også kopier fra en tidligere kjøring. En kjøring som stoppet ved en fil, fullføres derfor av den neste: en fil kjennes på navnet i mappen til rapportens kopi.
  - **Filene i en mappe** finnes fra de samme elementene (`Get-LibraryFiles`), ikke med en lesing av mappen. En mappe som ikke finnes, har ingen filer, og en lesing som feiler, stopper skriptet. Skriptets første utgave leste mappe for mappe og tok enhver feil for en tom mappe, også i kontrollen før rydding.
  - **Ryddingen** står bak `ShouldProcess`: med `-Confirm` spør skriptet før noe flyttes til hubens papirkurv.
  - **Tester:** `.tasks/move-shielded-project-data.test.js` kjører hele skriptet over stedfortredere for PnP-kommandoene, mot en hub og et prosjekt i minnet (`npm run test:tasks`).
  - **Oppbevaringspolicy:** filene flyttes før mappen. En oppbevaringspolicy på huben avviser å slette en mappe med filer i.
- **Innsynsgruppen** er et øyeblikksbilde fra oppsettet. Senere endringer i gruppen på huben når ikke prosjekter som alt er opprettet, før oppsettveiviseren kjøres på nytt: da legger `SitePermissions` til hubgruppens medlemmer igjen, og ingen fjernes.
- **Søket** følger tilgangen hvert element hadde da det sist ble indeksert, ikke gruppemedlemskapet nå. Tas noen ut av en gruppe, kan de se prosjektets elementer i søket til elementene indekseres på nytt, ved en endring eller med «Indekser liste på nytt».
- **PP-assistenten** støtter ikke skjermede prosjekter i 1.16.0. Den skriver `GtAi*`-feltene på hubens liste og finner ingen publisert rapport der for et skjermet prosjekt. Oppsettet gir likevel den lokale statuslisten de samme `GtAi*`-feltene som hublisten.

### Testing

- **Enhetstester:** reglene som verner skjermingen, er dekket i `ShieldedProjectService`, skjermingssteget i oppsettet, datalagets ruting, meldingen når det er uavklart, og at et prosjekt med en gammel rad på huben vises én gang (se [Testoversikt](testoversikt.md)).
- **Integrasjonstesten** `integration/tests/shielded-project.test.ts` kjører mot et skjermet prosjekt som er reservert for den (`INTEGRATION_SHIELDED_PROJECT_URL`). Den sjekker listene og tilgangene, at huben ikke har noe fra prosjektet, rapporter med vedlegg på prosjektområdet, og at søket finner prosjektet.
- **E2e** `e2e/tests/flows/shielded-project.spec.ts` kjører mot et annet reservert prosjekt (`E2E_SHIELDED_PROJECT_URL`). Den sjekker statussiden med en kladd, merket i prosjektinformasjonen, tidslinjens melding og porteføljeoversikten.
- **Søketestene** hoppes over det første døgnet etter en endring av prosjektenes egenskaper, til søket har indeksert dem.
- **Testhuben:** bruk aldri `Kjør oppsettveiviser` på et skjermet testprosjekt der. Knappen legger på main-kanalens veiviser, og et eldre main-bygg uten skjerming gjør prosjektet til et vanlig prosjekt. Hvordan testkanalens veiviser legges på, står under «Når en test feiler» i [Testing](testing.md).
