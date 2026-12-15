# Skjermede prosjekter – løsningsforslag

**Status:** vedtatt plan, 9. november 2026. Den ble lagt for 1.15 og gjelder nå 1.16.0. Avgjørelsene fra gjennomgangen 25. november 2026 står i avsnitt 17 og går foran det som ellers står her. Prøvingen i en tenant 26. og 27. november 2026 står i avsnitt 18, og to av funnene der ble avgjort 1. desember 2026. Prøvingen 3. til 7. desember 2026, av det som da sto igjen, står i avsnitt 19. Eksisterende prosjekter på en kundes hub, og avgjørelsen 8. desember 2026 om å ta kolonnebyttet og flyttingen inn i produktet, står i avsnitt 20. Gjennomgangen av grenen før merge 9. desember 2026 står i avsnitt 21, og avgjørelsene der går foran det som står før. Forslaget bygger på kartleggingen i `skjermede-prosjekter.md`, på `releases/1.15` og på PR #1805 («Minimum lesetilganger på hub»), som merges før arbeidet starter. Prøvene før merge, 11., 14. og 15. desember 2026, står også i avsnitt 21.

## 1. Hva vi lager

Et nytt prosjekttillegg, «Skjerming», som kobles til prosjektmalene som skal være skjermet. For et skjermet prosjekt lagres statusrapporter, øyeblikksbilder, prosjektinformasjon og arkivlogg på prosjektområdet i stedet for på porteføljehuben. Dataene følger dermed prosjektets tilganger. Porteføljeledere og andre som skal ha innsyn, legges i en innsynsgruppe. De ser status og prosjektinformasjon i portefølje- og programoversiktene, men ikke prosjektets dokumenter eller sider.

Løsningen er generisk. Den virker på en eksisterende hub med både vanlige og skjermede prosjekter, og på en ny hub.

## 2. Beslutninger

| Tema | Beslutning |
|---|---|
| Hvordan skjerming slås på | Per prosjekt, styrt av malen. Maloppsett kobler malen til tillegget «Skjerming» via `GtProjectExtensions` og låser det med `IsDefaultExtensionsLocked`. |
| Leveranse | Lister, innholdstyper og tilganger leveres av Prosjekttillegget «Skjerming». Standardmalene endres ikke. |
| Huboppføring | Et skjermet prosjekt får **ingen** oppføring i hublisten Prosjekter, og den må aldri opprettes senere. |
| Hva som skjermes | Statusrapporter (også utkast), Prosjektstatusvedlegg (øyeblikksbilde og persistert seksjonsdata), prosjektinformasjon og Arkiveringslogg. |
| Tidslinje | Tidslinjeelementer på prosjektnivå er **ikke med** i 1.16.0. Prosjekttidslinjen viser prosjektperioden og leveransene, men det går ikke å legge til elementer. |
| Program | Full støtte. Både programmer og underprosjekter kan være skjermet. Et program som ikke er skjermet, lagrer fortsatt tittel og URL for skjermede underprosjekter i `GtChildProjects`. Det er akseptert. |
| Tilgang på huben for prosjektdeltakere | Minimumsgruppen fra #1805 er nok når webdelene kjører. Den som oppretter prosjektet, må være leser eller medlem på huben, fordi oppsettet leser lister som minimumsgruppen ikke dekker. |
| Innsynsgruppe | Konfigureres i Tillatelseskonfigurasjon med en ny kolonne, `GtPermissionScope`. Standardraden bruker gruppen Porteføljeinnsyn. Medlemmene kopieres når prosjektet opprettes, som i dagens SitePermissions. |
| Hva innsynsgruppen ser | Bare data i portefølje og program, inkludert informasjonspanelet. Prosjektets sider kan ikke åpnes. |
| Logg | Skrives til huben som i dag. Siden #1805 kan også brukere med bare minimumsgruppen skrive til Logg, og hver bruker ser bare egne oppføringer (`LogSecurity.xml`). |
| Porteføljesiden | Leser skjermede data via søk. Endringer vises etter noen få minutter. |
| Statuskolonnen | Søket finner siste publiserte rapport. Selve rapporten leses fra listen på prosjektområdet, med alle seksjoner og kommentarer. |
| Malspesifikke innholdstyper | Støttes for status, som for andre prosjekter. De må arve fra `0x010022252E35737A413FB56A1BA53862F6D5`. |
| Migrering | **Ikke inkludert.** Beskrivelsen av tillegget sier at eksisterende prosjekter ikke flyttes automatisk. |
| Fjerne skjerming | Ikke støttet. Skjerming går én vei. |
| Issue | Ett hovedissue med avkrysningsliste per fase, uten kundedetaljer. Underissues lages når arbeidet starter. |

## 3. Prinsipper

1. **Skjermingen må være trygg som utgangspunkt.** Hvor prosjektdata ligger, avgjøres av prosjektområdet selv. Kan det ikke avgjøres, skrives ingenting. Huben brukes aldri som reserve, verken av ruting eller av synkronisering.
2. **Konfigurasjonen blir på huben.** Statusseksjoner, kolonnekonfigurasjon, maler, Tidslinjekonfigurasjon og Globale innstillinger leses fortsatt fra huben. Prosjektdeltakere trenger bare lesetilgang til dem, og det gir minimumsgruppen fra #1805.
3. **Lagrede spørringer skal ikke måtte endres.** Skjermede data bruker de samme innholdstype-ID-ene (eller typer som arver fra dem), så `ContentTypeId:0x…*`-spørringene i Portefoljevisninger og Datakilder finner dem.
4. **Vanlige prosjekter merker ingen forskjell.** De bruker de samme kodestiene som i dag. Porteføljeleserne får et ekstra søk for skjermede prosjekter.

## 4. Arkitektur

```
Hub                                                   Skjermet prosjektområde
┌──────────────────────────────────────┐            ┌───────────────────────────────────────┐
│ Maloppsett ──► Prosjekttillegg       │  oppsett   │ Prosjektegenskaper  (CT arver 0x0100805E…)│
│               «Skjerming»            │ ─────────► │ Prosjektstatus      (CT 0x010022252E…) │
│ Tillatelseskonfigurasjon             │            │ Prosjektstatusvedlegg                 │
│   (Porteføljeinnsyn, Skjermede lister)│            │ Arkiveringslogg                       │
│ Statusseksjoner, kolonnekonfig,      │  leses av  │                                       │
│ Tidslinjekonfigurasjon, CT-er        │ ◄───────── │ Tilgang: områdets grupper             │
│ Prosjekter / Prosjektstatus / …      │            │   + Porteføljeinnsyn (Les, listenivå) │
│   (bare vanlige prosjekter)          │            └───────────────────────────────────────┘
│ Logg (alle prosjekter)               │                              ▲
└──────────────────────────────────────┘                              │ søk, filtrert etter tilgang
                 ▲ REST (vanlige) + søk (skjermede)                    │ (DepartmentId = hubens ID)
        Portefølje- og programwebdeler ────────────────────────────────┘
```

## 5. Avhengigheter i 1.15

**PR #1805 (Minimum lesetilganger på hub)**
- `resolveHubUrl` finner huben via `_api/web/HubSiteData`, så brukere uten tilgang til selve huben finner den likevel.
- `isListAvailable(list)` og `_deniedLists` i `PortalDataService` merker en liste som avvist for resten av økten etter en 403. Listen identifiseres bare med nøkkel, ikke med område. **Det må endres:** for nøkler som rutes til prosjektområdet, skal tilgjengeligheten gjelde prosjektområdet, og en 403 på huben skal ikke stenge den lokale listen.
- `getStatusReports` returnerer `[]` når huben er utilgjengelig. For et skjermet prosjekt er det feil, fordi dataene ligger lokalt.
- Prosjektstatus, Prosjekttidslinje og Prosjektnyheter viser «ingen tilgang» ved 403 fra huben. Disse kodestiene rutes på nytt for skjermede prosjekter.
- Release notes for #1805 ber administratorer gi minimumsgruppen tilgang til Prosjektstatus, Prosjektstatusvedlegg og Tidslinjeinnhold for å låse opp status. Det gjelder ikke skjermede prosjekter, og det må stå i release notes for skjerming.
- Logg får egne tilganger (`LogSecurity.xml`): minimumsgruppen kan skrive, og hver bruker leser bare egne oppføringer. Arkiveringslogg er lesbar for alle med tilgang, og minimumsgruppen har ingen rolle der. Det er enda en grunn til at skjermede prosjekter har sin egen Arkiveringslogg.
- **Prøvd 3. desember 2026** (19): en bruker med bare minimumsgruppen fikk lese hubens innholdstype for prosjekt med feltene. Skjermet prosjektstatus leser likevel statusfeltene fra den lokale innholdstypen (17, punkt 11).

**PR #1794 (oppsett og synkronisering uten skrivetilgang til huben)**
- Oppsettet har en bryter, `hasHubWriteAccess === false`, som hopper over huboppføring, idédata, TimelineConfiguration og hubloggen. Skjerming bruker samme mekanisme, men **hubloggen skilles ut** og skrives fortsatt.
- `SpEntityPortalService.ensureEntityItem` oppretter huboppføringen hvis den mangler, ved lagring av prosjektinformasjon (`syncPropertyItemToHub`) og ved faseendring (`syncPhaseToHub`). **For skjermede prosjekter må begge stoppes før de kaller tjenesten.** Ellers gjenoppretter en bruker med skrivetilgang på huben oppføringen.
- `hubSyncError` gir advarselen «Porteføljeområdet ble ikke oppdatert». Den skal ikke vises for skjermede prosjekter, fordi det ikke er en feil at huben ikke oppdateres.

**sp-js-provisioning 1.5.0**
- Oppretter innholdstyper med fast ID, binder dem til lister og setter `Security` på lister, med gruppen angitt med navn. SitePermissions kjører før ApplyTemplate, så gruppen finnes når tillegget brukes.
- Ved ny kjøring oppdateres eksisterende listekolonner, og lister beholder innholdstyper og visninger.

## 6. Prosjekttillegget «Skjerming»

Tillegget er en sp-js-provisioning-fil i hubbiblioteket Prosjekttillegg (`Skjerming.txt` / `Shielding.txt`). Det leveres som standardinnhold fra `Templates/Content/Portfolio_content.<språk>/ProjectExtensions/`, med `GtShieldsProjectData = 1`, på samme måte som prosjektmalene lastes opp til Prosjektmaler.

**Endret under implementasjonen:** Filen er et tomt skjema. Lister, innholdstyper, felt og tilganger lages av oppsettsoppgaven `ShieldProjectData` (7) med `ShieldedProjectService` i shared-library, ikke av statiske `SiteFields`, `ContentTypes`, `Lists` og `Security` i tillegget. Grunnene:
- Innholdstypene og feltene kopieres fra huben, så malens egne innholdstyper og egne felt støttes uten at tillegget må vedlikeholdes ved siden av hubens innholdstyper.
- Listetitlene kommer fra ressursene, så samme kode virker på begge språk.
- Oppsettet kan kjøres på nytt («Kjør oppsettveiviser») og tar da med nye felt, som `syncList` gjør for prosjektegenskaper.
- Arbeidsantakelse 3 og 4 (13) gjelder dermed ikke sp-js-provisioning.

**Prosjekttillegg-listen** får en ny ja/nei-kolonne, `GtShieldsProjectData`. Den markerer at tillegget skjermer, slik at oppsettet vet det før oppgavene kjører.

## 7. Prosjektoppsett (ProjectExtensions)

**Skjermet oppsett** er avgjort av at et av de valgte tilleggene har `GtShieldsProjectData`, eller at prosjektet er skjermet fra før (skjerming kan ikke fjernes).

| Oppgave | Endring ved skjermet oppsett |
|---|---|
| PreTask | Ingen endring. Entitetstjenesten trengs for å lese hubens felt. |
| SitePermissions | Leser den nye kolonnen `GtPermissionScope`. *Område* er dagens oppførsel. *Skjermede lister* oppretter gruppen og legger inn medlemmene, men gir ingen tilgang på området; navnene sendes videre til `ShieldProjectData`. Rader med *Skjermede lister* hoppes over for vanlige prosjekter. |
| SetupProjectInformation | Lager først den lokale statuslisten, tom (`startShielding`), så prosjektet er skjermet før egenskapene lagres (18). Hopper over `_addEntryToHub` og `updateIdeaData`. Hubloggen skrives. |
| ApplyTemplate | Tillegget brukes (tomt skjema). |
| **Ny: ShieldProjectData** (rett etter ApplyTemplate) | 1. Prosjektegenskaper: malens prosjektinnholdstype opprettes lokalt med samme ID (og innholdstypene den bygger på), bindes til listen og gis elementet, med `GtSiteId`, `GtSiteUrl` og `GtGroupId`. Innholdstypen opprettes med JSOM, siden REST-API-et gir den en egen ID (18). 2. Arkiveringslogg og Prosjektstatusvedlegg opprettes. 3. Prosjektstatus fullføres **sist**, med malens statusinnholdstype og feltene fra huben. Listen finnes da allerede, tom, fra `SetupProjectInformation`. Den avgjør at prosjektet er skjermet, så et oppsett som stopper underveis, skriver ingenting til huben (18). En liste uten elementer mister malens standardinnholdstype, som en ny liste gjør. 4. Alle fire listene bryter arven med kopi og gir gruppene fra SitePermissions lesetilgang. 5. `ShieldedProject: true` skrives i `TemplateParameters` (til informasjon). Prosjektegenskaper og Prosjektstatus er synlige lister, fordi søket ikke tar med skjulte; de to andre er skjulte, som på huben (18). Feltene legges til listene fra områdekolonner på prosjektområdet, som lages fra hubens skjema der området mangler dem, også når prosjektegenskapene lages i `SetupProjectInformation` (18). Det tjenesten går videre uten, står som advarsel i veiviserens avanserte logg. Velges ingen mal (veiviserens «Ikke legg på mal på området», som den foreslår for et prosjekt som er satt opp), brukes malparametrene som er lagret i `TemplateParameters` på elementet i Prosjektegenskaper. Listene får da innholdstypene til malen prosjektet ble satt opp med (18). Et prosjekt som ble satt opp før det ble skjermet, har feltene i Prosjektegenskaper som kolonner på listen, som søket ikke gir verdiene fra: oppsettet bytter dem med områdekolonner og skriver verdiene tilbake (20). |
| TimelineConfiguration | Hoppes over. |
| `_ensureParentProjectPatch` | Hoppes over; `GtIsParentProject` settes lokalt som før. |
| Fullføringsdialogen | Viser ikke advarselen om at prosjektet ikke er registrert på huben. |

## 8. Datalaget (shared-library)

**Hvordan et prosjekt vet at det er skjermet**
- Sannheten er den lokale listen Prosjektstatus. Den finnes bare hvis tillegget er brukt.
- `SPDataAdapterBase.configure` sjekker listen én gang, sammen med lastingen av Globale innstillinger, og bufrer svaret for økten.
- Feiler sjekken med noe annet enn «finnes ikke», blir prosjektdata skrivebeskyttet med en lokalisert melding.
- `TemplateParameters.ShieldedProject` brukes bare til informasjon. Property bag brukes ikke, fordi gruppeområder har NoScript.

**Rutingen i `PortalDataService`**
- Konfigurasjonen får `projectDataWeb?: IWeb` og en privat metode `_webFor(listKey)`. `PROJECT_STATUS` og `PROJECT_STATUS_ATTACHMENTS` går til `projectDataWeb` når prosjektet er skjermet. Alt annet går til huben.
- `_getList`, filoppslaget i `getStatusReportAttachments` og `getListFields` bruker `_webFor`.
- Er prosjektet skjermet og `projectDataWeb` mangler, kastes en feil. `this.web` starter som det lokale området og blir huben først når huben er funnet. Den reserven skal aldri avgjøre hvor prosjektdata skrives.
- `isListAvailable` og `_deniedLists` tar hensyn til ruting (se 5).

**Feil som rettes samtidig**
- `getContentTypeFields` ignorerer `web`-parameteren.
- `getStatusReportAttachments` oppretter mappen ved lesing (`ensureAttachmentsFolder`). Det feiler for innsynsgruppen, som bare har Les.
- `usePublishReport` og `useDeleteReport` oppretter hver sin egen `PortalDataService`. De skal bruke `SPDataAdapter.portalDataService`.

**`ProjectDataService` og synkronisering**
- `getProjectInformationData` faller ikke tilbake til hubentiteten for skjermede prosjekter.
- `updateProjectPhase` og `syncPhaseToHub` skriver bare lokalt. `syncPropertyItemToHub` hoppes over. Ingen av dem kaller `ensureEntityItem` (se 5).

## 9. Prosjektets webdeler

**Prosjektstatus**
- Lister og vedlegg rutes via `_webFor`. `snapshotUrl` og lenkene i SnapshotDialog peker da automatisk til prosjektområdet.
- Statusfeltene leses fra den lokale innholdstypen, ikke fra hubens: fra statuslistens egen kopi av den, siden innholdstypen på prosjektområdet opprettes uten felt (17, punkt 11).
- Sjekkene for hubtilgang (`useProjectStatusDataFetch`, prøvelesing av Statusseksjoner) skal ikke stoppe et skjermet prosjekt. Statusseksjoner og kolonnekonfigurasjon leses fortsatt fra huben.
- Redigeringspanelet sender ikke `targetWeb`, så `ensureUser` kjører allerede mot prosjektområdet. Det blir riktig med skjerming.

**Prosjektinformasjon**
- Ingen hubsynkronisering og ingen advarsel om at porteføljeområdet ikke ble oppdatert.
- Statussammendraget leser lokalt via `_webFor`.
- Overordnede og underordnede prosjekter, se 11.

**Prosjektfaser og arkiv**
- `writeToArchiveLog` og `getArchiveStatus` leser `portalDataService.web` direkte og trenger egen ruting til den lokale Arkiveringslogg.
- Logg skrives fortsatt til huben.

**Prosjekttidslinje**
- `fetchData` krever i dag huben, og `fetchProjectData` leser datoene fra hublisten Prosjekter. For skjermede prosjekter leses datoene fra det lokale egenskapselementet.
- Leveranser fra prosjektområdet vises som i dag når det er slått på.
- Knappen for å legge til elementer skjules, og en kort melding forklarer at elementer ikke støttes på skjermede prosjekter.
- **Garanti:** ingen kode skriver til hublisten Tidslinjeinnhold for et skjermet prosjekt.

**Prosjektnyheter** kopierer ingen prosjektfelt til nyhetssiden for et skjermet prosjekt. Siden ligger på nyhetsområdet (huben som standard), der flere kan lese den, så bare område- og hub-ID knytter den til prosjektet. Siden #1805 tåler den også at Prosjekter-oppføringen mangler.

**Footer** (PortfolioExtensions): `getProjectDetails` leser lokalt på skjermede prosjekter.

## 10. Porteføljesiden

| Leser | Endring |
|---|---|
| Porteføljeoversikt, ledervisning og refinere | Ingen kodeendring. Lagrede spørringer finner skjermede prosjekter og status via innholdstype og `DepartmentId`. Duplikatsjekken (nøyaktig ett prosjekttreff per område) holder, fordi skjermede prosjekter ikke har huboppføring. |
| Sammenslått visning over flere huber (`mergedViewData`) | Hver hub leses med visningens søk rettet mot den, så et skjermet prosjekt får rad og hub fra søket. Rader fra andre huber enn webdelens egen viser ikke status, heller ikke for skjermede prosjekter (17, punkt 1). |
| **Statuskolonnen** | Søket etter publiserte rapporter finner også rapportene på skjermede prosjektområder. Raden får rapportens id (`StatusReportId`) og, når rapporten ligger utenfor huben, prosjektområdets adresse (`StatusReportWebUrl`). Kolonnen leser rapporten etter id fra listen på det området, med samme navn og felt som hublisten. |
| **Prosjektliste og prosjektkort** | Leser hubelementer med REST som før, og supplerer med søk etter skjermede prosjekter (`ContentTypeId:0x0100805E…* -SiteId:{hub}`). Personer bygges fra `RefinableString50/51`, siden bruker-ID fra huben ikke finnes. |
| **PortfolioAggregation `fetchProjectsByDataSource`** | OData-filteret kan ikke oversettes automatisk. Skjermede prosjekter hentes med datakildens KQL (`GtSearchQuery`) når den er fylt ut. Begrensningen dokumenteres. |
| **Informasjonspanelet** (tittelkolonnen) | Leser prosjektinformasjonen fra prosjektområdets Prosjektegenskaper, som innsynsgruppen kan lese. |
| Porteføljetidslinje | Ingen endring. Prosjektets periode og budsjett kommer fra søk. |
| Ressursallokering, gevinster, siste prosjekter, Excel-eksport | Ingen endring. |

## 11. Program og overordnede prosjekter

| Situasjon | Løsning |
|---|---|
| Skjermet program | `GtChildProjects` lagres bare lokalt. `updateProjectInHub` hoppes over. `fetchChildProjects` leser det lokale egenskapselementet, som allerede har samme JSON. |
| Skjermet underprosjekt | `_updateChildProjectParents` skriver ikke `GtParentProjects`. Underprosjektet har ingen huboppføring, og programadministratoren har normalt ikke skrivetilgang på området. |
| Finne overordnede prosjekter | `getParentProjects` spør i dag hubens Prosjekter med `Contains(GtChildProjects, webUrl)`. For skjermede programmer suppleres dette med søk. Implementert som søk på `GtChildProjectsOWSMTXT` (site-ID eller URL), der treff på hubens egne oppføringer filtreres bort. Virker ikke søket i testtenanten, legges et eget felt med underprosjektenes site-ID-er til, skrevet sammen med `GtChildProjects` og koblet til en administrert egenskap (13, punkt 5). |
| Kandidater i programadministrasjonen | Søket etter prosjekter (`hubSiteProjects`) viser skjermede prosjekter bare for dem med tilgang. Programadministratoren må derfor være i innsynsgruppen. |
| Programoversikt | Som porteføljen. Data om underprosjekter filtreres etter tilgang. |
| Usikkerhetsmatrisen på overordnede prosjekter | Virker når listen over underprosjekter leses lokalt. Risikoene hentes via søk. |

## 12. Drift

- **Installasjon og oppgradering:**
  - Prosjekttillegg får kolonnen `GtShieldsProjectData`, og Tillatelseskonfigurasjon får `GtPermissionScope`.
  - Standardraden for Porteføljeinnsyn med omfanget *Skjermede lister* legges inn **bare hvis den mangler**. DataRows i Tillatelseskonfigurasjon bruker `GtSPGroupName` som nøkkel med `Overwrite`. En kunde som allerede har en rad for Porteføljeinnsyn, ville ellers fått den overskrevet. Bruk mønsteret i `PostInstallUpgrade.ps1`.
  - Tillegget «Skjerming» lastes opp til Prosjekttillegg.
  - Søkekonfigurasjonen endres ikke. Søket finner programmet ved underprosjektets site-ID i `GtChildProjectsOWSMTXT`, og det trengs ikke noe nytt felt (17, punkt 3, og 19).
- **Oppgradering av skjermede områder:** 1.16.0 har ingen skjermede områder å oppgradere og får ikke noe delskript. Listene bygges fra hubens innholdstyper når prosjektet settes opp, og «Kjør oppsettveiviser» legger til det som har kommet til siden. En senere versjon som endrer innholdstypene for status, arkivlogg eller prosjekt, må ta med hvordan skjermede områder får endringen (17, punkt 2).
- **Et eksisterende prosjekt som skjermes:** oppsettet flytter ingenting fra huben. `Install/Scripts/MoveShieldedProjectData.ps1` følger med pakken og kopierer prosjektets statusrapporter, vedlegg og arkiveringslogg til prosjektområdet, og kan deretter flytte hubens kopier og raden i Prosjekter til hubens papirkurv (20).
- **Innsynsgruppen** er et øyeblikksbilde fra oppsettet. SitePermissions hopper over grupper som er tomme på huben, så Porteføljeinnsyn må ha medlemmer når prosjektet opprettes.
- **PP-assistenten** skriver `GtAi*`-feltene i Prosjektstatus, alltid på hubens liste. Den får ikke støtte for skjermede prosjekter i 1.16.0 (21): for et skjermet prosjekt finner den ingen publisert rapport på huben, sier fra og skriver ingenting. Feltene ligger på hubens liste, utenfor statusinnholdstypen, så oppsettet gir den lokale statuslisten det hublisten har gitt sin egen kopi av innholdstypen, og ikke feltene til hublistens andre innholdstyper (17, punkt 4, og 18). Da kan en senere versjon av assistenten skrive dit.
- **Lokalisering:** nye meldinger og kolonnenavn legges i alle tre lokaliseringsfilene og i resx-filene for malene.
- **Dokumentasjon:** release notes, CHANGELOG, `.development-guide` og wikitekst. Release notes skal si at oppsettet ikke flytter noe fra huben, men at skriptet gjør det (20), at skjerming ikke kan fjernes, og at tilgangene i #1805 til Prosjektstatus, Prosjektstatusvedlegg og Tidslinjeinnhold ikke trengs for skjermede prosjekter.

## 13. Arbeidsantakelser om plattformen

| # | Antakelse | Konsekvens hvis den ikke holder |
|---|---|---|
| 1 | Skjulte lister på et prosjektområde koblet til huben blir gjennomsøkt med hubens `DepartmentId`. | **Holder ikke** (18): søket tar ikke med elementer i skjulte lister. Synlige lister på prosjektområder er indeksert med hubens `DepartmentId`, så Prosjektegenskaper og Prosjektstatus er synlige på et skjermet prosjekt. |
| 2 | `ContentTypeId:0x0100805E…*` treffer en lokal innholdstype som arver fra prosjektinnholdstypen, og listefelt gir de samme `*OWS*`-egenskapene. | **Holder ikke for kolonner opprettet på listen** (18): søket gir `*OWS*`-verdier bare for et felt som er lagt til listen fra en områdekolonne. Feltene opprettes derfor som områdekolonner på prosjektområdet først. |
| 3 | Innholdstyper kan opprettes med fast ID på prosjektområdet (`web.contentTypes.add`), og felt kan legges til listens innholdstype med JSOM. | **Holder ikke for REST** (18): `web.contentTypes.add` gir innholdstypen en egen ID under Element. Den opprettes med JSOM (`SP.ContentTypeCreationInformation.set_id`), som sp-js-provisioning gjør med CSOM. Feltlenkene virker. SharePoint lenker selv et nytt listefelt til listens standardinnholdstype, så lenkene leses etter at feltene er lagt til. En slik lenke sier det feltet selv sier, så listens kopi av innholdstypen får etterpå det hubens innholdstype sier om feltet (skjult, obligatorisk). |
| 4 | Lesetilgang på listene gis til gruppene SitePermissions opprettet i samme oppsett. | Gjøres nå i `ShieldedProjectService.grantRead` (6). |
| 5 | Usikkert om `GtChildProjectsOWSMTXT:"{siteId}"` er søkbar. | **Holder** (19): søket i JSON-feltet finner programmets element på underprosjektets område-ID. Det trengs ikke noe eget felt for site-ID-er (11). |
| 6 | Gjennomsøkingsforsinkelsen er noen få minutter. | Akseptert. |

## 14. Ikke omfattet

- Migrering av eksisterende prosjekter fra huben i oppsettet. Skriptet `MoveShieldedProjectData.ps1` gjør det for statusrapporter, vedlegg og arkiveringslogg (20).
- Å fjerne skjerming fra et prosjekt.
- Tidslinjeelementer på prosjektnivå.
- Idédata som ligger på huben før prosjektet finnes.
- Synkronisering av innsynsgruppens medlemskap etter oppsettet.
- Tilgang til prosjektets sider for innsynsgruppen.
- DynamicList konfigurert mot hublister.

## 15. Faser

1. **Datalag:** deteksjon av skjerming, `_webFor`, rutingsbevisst `isListAvailable`, feilrettingene i 8, `ProjectDataService` og stopp av hubsynkronisering. Enhetstester.
2. **Tillegg og oppsett:** tillegget, kolonnene `GtShieldsProjectData` og `GtPermissionScope`, standardraden, SitePermissions, oppsettsflagget, ShieldProjectData og levering av tillegget.
3. **Prosjektstatus og prosjektinformasjon:** ruting, lokale statusfelt, lenker, statussammendrag, arkiv, nyheter og footer.
4. **Prosjekttidslinje:** lokale datoer, skjult legg-til og meldingen.
5. **Porteføljen:** statuskolonnen, prosjektliste og prosjektkort, PortfolioAggregation, informasjonspanelet og sammenslått visning over flere huber.
6. **Program:** lokal lagring, ingen `GtParentProjects`, felt og søk for overordnede prosjekter, kandidater.
7. **Drift og dokumentasjon:** installasjon og oppgradering, søkekonfigurasjon, PP-assistenten, lokalisering, release notes, CHANGELOG, utviklerguide og wikitekst.
8. **Test:** integrasjonstest etter mønsteret i `integration/tests/hub-minimum-read.test.ts`, og e2e med et skjermet testprosjekt. Testene skal vise at status, vedlegg, prosjektinformasjon og arkivlogg havner på prosjektområdet, at ingenting skrives til hublistene, og at innsynsgruppen ser data i porteføljen.

## 16. Akseptansekriterier

1. Et prosjekt opprettet med en mal som har «Skjerming», har ingen oppføring i hublistene Prosjekter, Prosjektstatus, Prosjektstatusvedlegg eller Tidslinjeinnhold, verken etter oppsett, lagring av prosjektinformasjon, faseendring eller publisering av status.
2. Statusrapporter, utkast, øyeblikksbilder og arkivlogg ligger på prosjektområdet og kan bare leses av prosjektets grupper og innsynsgruppen.
3. En prosjektdeltaker med bare minimumsgruppen fra #1805 kan opprette, redigere og publisere status og redigere prosjektinformasjon.
4. Porteføljeoversikten, statuskolonnen, prosjektlisten og programoversikten viser det skjermede prosjektet for innsynsgruppen og prosjektets medlemmer, og ikke for andre.
5. Prosjekttidslinjen på et skjermet prosjekt viser prosjektperioden uten feil, og det går ikke å legge til elementer.
6. Vanlige prosjekter på samme hub oppfører seg som før.
7. Kan ikke skjermingen avgjøres, skrives ingen prosjektdata, og brukeren får en melding.

## 17. Avgjørelser fra gjennomgangen 25. november 2026

Gjennomgangen tok de åpne punktene i saken og funnene fra kartleggingen av grenen. Punktene har samme nummer som i gjennomgangen.

| # | Tema | Avgjørelse |
|---|---|---|
| 1 | Sammenslått visning over flere huber | Et skjermet prosjekt fra en annen hub viser ikke status, som de andre radene fra den huben. Statuskolonnen tegner en rapport med seksjonene til huben webdelen står på, og de er ikke nødvendigvis den andre hubens. |
| 2 | Oppgradering av skjermede områder | Ikke noe delskript i 1.16.0. «Kjør oppsettveiviser» dokumenteres som måten å oppdatere et skjermet prosjekt på. Selvreparering i statuswebdelen er foreslått som egen sak, og er ikke avgjort. |
| 3 | Søkekonfigurasjon for `GtChildProjects` | Venter på prøving i tenant: et skjermet program med ett underprosjekt. Svikter søket, letes det først etter en løsning uten nytt felt. Prøvd 3. og 4. desember 2026 (19): søket virker, og det trengs ikke noe nytt felt. |
| 4 | PP-assistenten | Støtten for skjermede prosjekter tas i denne runden, ikke som egen sak: assistenten skal kunne brukes i et skjermet prosjekt og finne informasjon om dem. Den leser med brukerens egne rettigheter. Oppsettet legger hublistens egne kolonner, `GtAi*`, på den lokale statuslisten. **Endret 9. desember 2026** (21): ikke i 1.16.0. Releasenotes og wikiteksten sier at assistenten ikke støtter skjermede prosjekter ennå, og oppsettet legger fortsatt kolonnene på den lokale statuslisten. |
| 5 | Utviklerguide og wikitekst | Skrives etter rettelsene og prøvingen i tenant. |
| 6 | Integrasjonstest | Før merge: struktur og tilganger, ingen hubrader, datalaget og søk, mot et skjermet testprosjekt reservert for testen. |
| 7 | e2e | Før merge: statusutkast, prosjektinformasjon, prosjekttidslinje og porteføljen, mot et eget skjermet testprosjekt. Hvem som ikke ser prosjektet, og oppsettet av et skjermet prosjekt, prøves for hånd. |
| 8 | Program | Programmets prosjektliste, tidslinje og aggregeringer tar med skjermede prosjekter, lest fra prosjektets eget område. Det gjelder også programmets egen rad når programmet er skjermet. |
| 9 | Et eksisterende prosjekt som får tillegget | Oppsettet flytter og sletter ingenting. Det forteller hva som blir liggende på huben, med lenker til listene og følgen av å la det ligge: der tillegget velges, og igjen når oppsettet er ferdig. Oppføringen i Prosjekter må fjernes for at porteføljen skal vise prosjektet riktig. Porteføljen får ingen egen regel for dette, og det lages ingen nye felt. **Endret 8. desember 2026** (20): oppsettet bytter prosjektets egne kolonner i Prosjektegenskaper med områdekolonner, med verdiene, og skriptet `MoveShieldedProjectData.ps1` følger med pakken. Oppsettet endrer fortsatt ingenting på huben. |
| 10 | Enhetstester | Etter risiko: reglene som verner selve skjermingen. Feltkopieringen og søkespørringene festes av integrasjonstesten. |
| 11 | Statusfeltene på et skjermet prosjekt | Leses fra statuslistens egen kopi av innholdstypen. Innholdstypen på prosjektområdet opprettes uten felt, så redigeringspanelet fikk bare tittelen. Funnet er lest fra koden og må bekreftes i tenant. |

**Nye felt:** Løsninger uten nye felt foretrekkes. Skjerming avgjøres fortsatt av at prosjektområdet har sin egen statusliste, og `ShieldedProject` i `TemplateParameters` er bare til informasjon.

**Ikke prøvd ennå:** Ingenting av løsningen er kjørt i en tenant per 25. november 2026. Arbeidsantakelsene i avsnitt 13 og akseptansekriteriene i avsnitt 16 står derfor ubekreftet.

## 18. Prøving i tenant, 26. og 27. november 2026

Åtte nye prosjektområder på testhuben ble satt opp med tillegget «Skjerming», de fire første med Standardmal. Det første (26. november, bygget av `fc5be371f`) stoppet i `ShieldProjectData`. Det andre (27. november, bygget av `b8770b5df`) fullførte alle ti stegene og er det første skjermede prosjektet i en tenant. Det tredje (27. november, en lokal bunt med rettelsene for feltene under) fullførte også, med feltene lagt til fra områdekolonner. Det fjerde (27. november, en lokal bunt med koden i `3c27e93ae`) fullførte uten advarsler, med statuspanelet som på et vanlig prosjekt. Det femte (30. november, bygget fra testkanalen, 1.15.0.1473, med malen Byggprosjekt) fullførte uten advarsler med malens egne innholdstyper. Det sjette (30. november, samme bygg, med malen Hovedprosjekt (delprosjekter) og dens obligatoriske prosjekttillegg) fullførte også; avansert logg ble ikke lest der, siden nettleserruten var lukket under oppsettet. Det sjuende (2. desember, en lokal bunt med koden i `29ec01664`, Standardmal) ble stoppet med vilje i ApplyTemplate og fullført av veiviseren etterpå (raden om et oppsett som stopper, under). Det åttende (2. desember, en lokal bunt med koden i `bd8351bc9`, Byggprosjekt) ble stoppet på samme måte og fullført uten mal (raden om neste kjøring etter stoppet, under). Det som står under, er målt i tenanten.

**Det som virker på det skjermede prosjektet**

- Oppsettet: de tre innholdstypene med hubens ID-er, de fire listene med egne tilganger og Porteføljeinnsyn som leser, prosjektegenskapene med prosjektinnholdstypen og områdets ID, adresse og gruppe, og ingen rad i hubens Prosjekter, Prosjektstatus eller Tidslinjeinnhold. `SitePermissions` laget Porteføljeinnsyn med medlemmet fra huben, uten tilgang på området.
- Prosjektsiden: statusrapport som kladd og publisert (redigeringspanelet har statusfeltene, 17 punkt 11), øyeblikksbilde og seksjonsdata i det lokale Prosjektstatusvedlegg, prosjektinformasjon lagret uten huboppføring og uten advarsel, faseendring, og prosjekttidslinjen med prosjektperioden og meldingen om at elementer ikke kan registreres. Hublistene var uendret gjennom alt dette.
- Porteføljen (det tredje området): prosjektet står i porteføljeoversikten «Alle prosjekter» med verdiene fra søket, for en eier av området. Statuskolonnen sier «Ingen publisert rapport»: ingen rapport er publisert der. Prosjektlisten på hubens forside viste det ikke (se funnene).
- Det fjerde området: statuspanelet har de 24 feltene et vanlig prosjekt har, med de sju statusfeltene obligatoriske, budsjettfeltene på plass og ingen tittel. En rapport med budsjettall ble lagret som kladd og publisert, med øyeblikksbilde og seksjonsdata i områdets egen liste. «Rediger prosjektinformasjon» viser 15 felt og ingen budsjettfelt. Hublistene var uendret. Etter gjennomsøkingen (lest 30. november) viser porteføljeoversiktens statuskolonne rapporten, med dato og verdien for hver seksjon, og rapportens budsjettall står i søket (`GtBudgetTotalOWSCURR`, `GtCostsTotalOWSCURR`, `GtProjectForecastOWSCURR`). Rapporten på det andre området, med kolonner opprettet på listen, er indeksert uten verdier, og oversikten sier «Ingen publisert rapport» for den.
- Det sjette området (rapportserier): statuslistens kopi av malens statusinnholdstype (`…F6D5DE`) har hubens 30 lenker, de samme 26 redigerbare feltene og det ene obligatoriske («Overordnet status»), og egenskapslistens kopi har hubens 45. Statuswebdelen har serievelgeren med hovedrapporteringen og de sju delprosjektene. Med bygget av grenen etter flettingen med `releases/1.16` (`0d4632689`, 1. desember) ble én rapport lagret og publisert i hovedserien og én i serien for DP1. Begge ligger i områdets egen liste, den andre med `GtSiteId` på formen `<områdets ID>-DP1`, hver med øyeblikksbilde og seksjonsdata i områdets Prosjektstatusvedlegg. Alle skrivingene siden gjorde, gikk til prosjektområdet, og huben har ingen rad for området i Prosjekter, Prosjektstatus eller Tidslinjeinnhold. Hver serie viser sin egen rapport. Hva porteføljen viser for et prosjekt med flere serier, er lest 4. desember (19).

**Funn og følger**

| Funn | Følge |
|---|---|
| Det første oppsettet stoppet med «Finner ikke innholdstype». REST-API-et hadde gitt prosjektinnholdstypen en egen ID under Element, så listen kunne ikke få den under hubens ID. | Innholdstypen opprettes med JSOM. Lagrer SharePoint den likevel under en annen ID, stopper oppsettet med begge ID-ene i meldingen. |
| Søket tar ikke med skjulte lister. På fire prosjektområder og huben hadde hver skjulte liste 0 elementer i søk og hver synlige liste alle, også Arkiveringslogg og Prosjektstatusvedlegg på huben. | Prosjektegenskaper og Prosjektstatus er synlige lister på et skjermet prosjekt, og synkroniseringen av prosjektegenskaper (`syncList`) skjuler ikke listen igjen. Prosjektstatusvedlegg og Arkiveringslogg er skjulte, som på huben. |
| Søket gir `*OWS*`-verdier bare for felt som er lagt til listen fra en områdekolonne. Elementet i Prosjektegenskaper på det første området ble indeksert med alle elleve prøvde egenskaper tomme, også for felt som har en områdekolonne med samme ID på området. Forskjellen står i listefeltets `SourceID`: områdets ID når feltet er lagt til fra en områdekolonne, listens ID når det er opprettet på listen fra XML. `syncList` og skjermingstjenesten opprettet nesten alle feltene på listen (36 av 37, 42 av 43 og 14 av 14 `Gt`-felt på det andre området). | Feltene legges til fra områdekolonner på prosjektområdet, som lages fra hubens områdekolonner der området mangler dem: i skjermingstjenesten, og i `syncList` for et skjermet prosjekt (`fromSiteColumns`, som oppsettet setter selv, siden prosjektet ikke er skjermet ennå når prosjektegenskapene lages). Kan en områdekolonne ikke lages, får listen en egen kolonne som før, og loggen sier hva det koster. Et skjermet prosjektområde får dermed rundt 75 områdekolonner til. På det tredje området er alle `Gt`-feltene i de tre listene lagt til fra områdekolonner (37, 33 og 14). Etter gjennomsøkingen har prosjektegenskapene der verdiene (`GtSiteIdOWSTEXT`, `GtProjectLifecycleStatusOWSCHCS`, `GtInstalledVersionOWSTEXT`, `GtProjectTemplateOWSTEXT`), og porteføljeoversikten på huben viser prosjektet med mal og livssyklus. Det andre området, med kolonner opprettet på listene, står i oversikten uten verdier og uten sin publiserte rapport. |
| På det tredje området manglet statuspanelet de fire budsjettfeltene, viste tittelen som obligatorisk felt og krevde ingen av de sju statusfeltene (22 felt til redigering mot hubens 25). Områdekolonnen var laget fra feltet slik prosjektinnholdstypen har det, og den skjuler budsjettfeltene i skjemaene sine: kolonnen ble skjult i statuslisten også. En feltlenke SharePoint lager på prosjektområdet, sier det feltet selv sier, ikke det hubens innholdstype sier (tittelen skjult, statusfeltene obligatoriske). | En områdekolonne lages fra hubens egen områdekolonne, som i oppsettets eget steg for områdekolonner. Et felt hubens innholdstype skjuler i skjemaene sine uten at feltet selv er skjult, blir en kolonne på listen i Prosjektegenskaper, skjult som på andre prosjekter: «Rediger prosjektinformasjon» leser listens felt, og porteføljeoversikten viser budsjettallene fra den publiserte statusrapporten. Listens kopi av innholdstypen får det hubens innholdstype sier om hvert felt (skjult, obligatorisk), og det er den kopien statuspanelet leser. Prøvd på det fjerde området: statuslistens kopi gir de samme 25 redigerbare feltene og de samme sju obligatoriske som hubens innholdstype, med tittelen skjult; alle 45 lenkene i egenskapslistens kopi er som hubens; de fire budsjettfeltene er skjulte kolonner på egenskapslisten og synlige områdekolonner i statuslisten. |
| Prosjektlisten på hubens forside viste ingen skjermede prosjekter, enda søket finner egenskapselementene deres. Søket navngir en egenskap i svaret slik spørringen navngir den, med skrivemåten spørringen bruker først: områdets adresse ble bedt om som `SPWebURL` og lest som `SPWebUrl`. Det samme gjaldt prosjektkortet for ett skjermet prosjekt. Radene innsynsgruppen får i porteføljeoversikten ba ikke om adressen i det hele tatt, så informasjonspanelet fikk ikke vite hvor prosjektet skulle leses. Enhetstestene svarte med navnene koden leser, og fanget det ikke. | De tre spørringene ber om `SPWebUrl` under det navnet, og testene har en stedfortreder for søket som svarer slik SharePoint gjør. Prøvd 30. november med bygget fra testkanalen (1.15.0.1473): prosjektlisten på hubens forside viser de tre skjermede testprosjektene, og telleren gikk fra 43 til 46 prosjekter. Prosjektkortet for ett prosjekt og radene innsynsgruppen får, er prøvd 3. og 4. desember (19). |
| Et eksisterende prosjekt som får tillegget, har allerede feltene i Prosjektegenskaper som kolonner på listen. Porteføljen finner elementet, men uten verdier i kolonnene. | **Avgjort 1. desember 2026: en kjent begrensning.** Oppsettet endres ikke, og ellers står 17, punkt 9. Release notes og wikiteksten sier at porteføljen viser et slikt prosjekt uten verdiene fra Prosjektegenskaper, også når oppføringen i Prosjekter er fjernet. Vurdert og valgt bort: at oppsettet gjør feltene om og tar vare på verdiene, et eget skript som gjør det samme, og at «Skjerming» ikke tilbys for et prosjekt som er satt opp. Begrensningen er målt på det andre området, som har kolonner opprettet på listen, og ble prøvd på et eksisterende prosjekt 7. desember (19). **Endret 8. desember 2026** (20): på en kundes hub fant heller ikke programmets visninger prosjektene, og oppsettet bytter nå kolonnene med områdekolonner. |
| Statuspanelet på det skjermede prosjektet viste 33 felt, mot 24 på et vanlig prosjekt: de åtte bygg- og anleggsfeltene og «Delprosjektleder» i tillegg. Oppsettet tok med alle feltene hublisten har utenfor statusinnholdstypen, og de hører til hublistens andre innholdstyper. KI-kolonnene ligger i hublistens egen kopi av statusinnholdstypen (36 lenker mot innholdstypens 29). | Listen får det hublisten har gitt sin egen kopi av innholdstypen, og ingenting fra hublistens andre innholdstyper. |
| Avansert logg hadde 47 advarsler «Could not add the field … Ukjent feil» for felt som var på plass. SharePoint lenker selv et nytt listefelt til listens standardinnholdstype, og koden lenket en gang til. | Lenkene leses etter at feltene er lagt til, og bare de som mangler, lages. På det tredje området sto seks advarsler igjen, for de skjulte hjelpefeltene til taksonomifeltene (notatfeltene, `TaxCatchAll` og `TaxCatchAllLabel`): SharePoint lenker dem sammen med taksonomifeltet og avviser en lenke til. Avviser SharePoint en lenke, leses lenkene på nytt, og det advares bare om et felt som fortsatt mangler. En advarsel betyr da at noe mangler. På det fjerde området hadde skjermingssteget 78 logglinjer og ingen advarsler. |
| En innholdstype-ID som slutter på to sifre, ble tatt for innebygd og aldri opprettet på prosjektområdet (lest fra koden, ikke prøvd): «Prosjekt (ByggAnlegg)» `…0CBA`, «Enkel prosjektmal» `…0C01` og statusinnholdstypene deres. Oppsettet ville stoppet for hver mal med egen innholdstype. | Hele rekken av innholdstyper under Element opprettes, unntatt dem området har. Prøvd på det femte området med malen Byggprosjekt: «Prosjekt», «Prosjekt (ByggAnlegg)», «Prosjektstatus» og «Prosjektstatus (ByggAnlegg)» er opprettet med hubens ID-er, listene har malens innholdstyper, og lenkene i listenes kopier er som hubens (50 for prosjekt, 37 for status). Statuspanelet har 32 felt, ti av dem obligatoriske, som hubens innholdstype sier. |
| Et oppsett som stopper i `ShieldProjectData`, etterlater et prosjekt som ikke er skjermet og ikke står på huben. Lagres prosjektinformasjon der, opprettes huboppføringen. | **Avgjort 1. desember 2026: statuslisten lages først.** I et skjermet oppsett lager veiviseren den lokale statuslisten tom før prosjektegenskapene, og `ShieldProjectData` gir den til slutt innholdstype, felt og tilganger. Prosjektet regnes dermed som skjermet fra det steget. Stopper oppsettet senere, skrives prosjektdata bare på prosjektområdet til «Kjør oppsettveiviser» har fullført, og ingenting havner på huben. Det koster ingen nye felt og ingen nye kall for vanlige prosjekter. Om webdelene skal si fra at skjermingen ikke er fullført, avgjøres når det bygges (`ShieldedProject` i `TemplateParameters` skrives sist). Valgt bort: et merke i `TemplateParameters` som datalaget leser når statuslisten mangler (ett kall til på alle vanlige prosjekter), og bare melding og veiledning (ingen sperre). Bygget 1. desember 2026 (avsnitt 7). Prøvd 2. desember på det sjuende området med en lokal bunt: oppsettet ble stoppet ved å forlate siden åtte sekunder ut i ApplyTemplate. Statuslisten fantes da, tom og synlig, laget ett sekund før Prosjektegenskaper, og spørringen datalaget avgjør skjermingen med, fant den. Elementet i Prosjektegenskaper hadde mal og tillegg, og hubens Prosjekter, Prosjektstatus og Tidslinjeinnhold var uendret. Ved neste kjøring fullførte veiviseren alle stegene: statuslisten fikk statusinnholdstypen og mistet Element, og listene, tilgangene og egenskapselementet (prosjektinnholdstypen, områdets ID, adresse og gruppe, `ShieldedProject`) ble som på det fjerde området. Huben fikk bare oppføringene i Logg, som skrives dit også for skjermede prosjekter. |
| Ved neste kjøring etter stoppet foreslo veiviseren «Ikke legg på mal på området», og standardinnholdet fra første kjøring (Fasesjekkpunkter og Planneroppgaver) var merket «Lagt til», enda det aldri ble kopiert. Begge leses fra elementet i Prosjektegenskaper (`GtProjectTemplate` siden 1.13, `GtProjectListContent` siden 1.15), som `SetupProjectInformation` skriver før malen legges på og innholdet kopieres. Det gjelder alle oppsett som stopper før malen er lagt på eller innholdet kopiert, ikke bare skjermede. Uten mal får `ShieldProjectData` ingen malparametre (`templateSchema` er `{ Parameters: {} }`): Prosjektegenskaper får verken prosjektinnholdstypen eller feltene, elementet får ikke områdets ID, adresse og gruppe, og statuslisten får standard statusinnholdstype, ikke malens. Det samme skjer når «Kjør oppsettveiviser» oppdaterer et ferdig skjermet prosjekt (17, punkt 2), siden veiviseren foreslår «Ikke legg på mal på området» for ethvert prosjekt som er satt opp. Lest i koden, ikke prøvd. Ingenting havner på huben. | **Avgjort 2. desember 2026: skjermingssteget bruker de lagrede malparametrene.** Velges ingen mal, leser `ShieldProjectData` malparametrene første kjøring lagret i `TemplateParameters` på elementet i Prosjektegenskaper. En ny kjøring uten mal lar dem stå, og det gjør også «Kjør oppsettveiviser» med mal (`skipUpdateTemplateParameters`). Listene får dermed innholdstypene til malen prosjektet ble satt opp med, og elementet får områdets ID, adresse og gruppe. Det gjelder både et oppsett som ble stoppet og oppdateringen av et ferdig skjermet prosjekt. Velges en mal, brukes malens parametre som før. Det koster ingen nye felt og ingen nye kall: steget leste elementet fra før, for å skrive `ShieldedProject`. Valgt bort: at veiviseren foreslår malen når oppsettet ikke er fullført, som ikke hjelper oppdateringen. Malens innhold er likevel ikke lagt på etter et stopp, så wikiteksten må si at malen må velges på nytt etter et avbrutt oppsett, og at innhold merket «Lagt til» må velges om det skal med. På det sjuende området ble Standardmal valgt på nytt og standardinnholdet ikke valgt. Bygget 2. desember 2026 (avsnitt 7). Prøvd samme dag på det åttende området med en lokal bunt av `bd8351bc9`. Første kjøring, med Byggprosjekt og «Skjerming», ble stoppet åtte sekunder ut i ApplyTemplate. Prosjektegenskaper hadde da ingen prosjektinnholdstype, og elementet hadde Byggprosjekts malparametre, men ingen ID, adresse eller gruppe for området. Neste kjøring beholdt veiviserens «Ikke legg på mal på området» og valgte ikke noe innhold. Skjermingssteget leste elementet én gang, og listene fikk Byggprosjekts innholdstyper: «Prosjekt (ByggAnlegg)» i Prosjektegenskaper og «Prosjektstatus (ByggAnlegg)» i Prosjektstatus, som mistet Element. Elementet fikk innholdstypen, områdets ID, adresse og gruppe og `ShieldedProject`. Med koden før rettelsen ville statuslisten fått hubens generelle statusinnholdstype, og elementet ville stått uten områdets ID (lest i koden). De fire listene har egne tilganger med Porteføljeinnsyn som leser, og huben fikk bare oppføringene i Logg. Prøvd 7. desember også på et ferdig skjermet prosjekt, med testkanalens veiviser (19). |
| Testhuben fikk 30. november et bygg uten skjerming lagt over grenens, av et push til `releases/1.16`, mens de skjermede testprosjektene fantes. Lest i koden, ikke prøvd: i et slikt bygg lagrer «Opprett» statusrapporten i hubens liste, og faseendring og «Rediger prosjektinformasjon» registrerer prosjektet på huben med alle egenskapene. Dagen etter kjørte nettleseren forrige byggs statuswebdel i noen minutter etter oppgraderingen, uten feilmelding, mens bunnteksten viste den nye versjonen. | Kan bare skje der et bygg uten skjerming legges på en kanal som har skjermede prosjekter, som på testhuben. Før noe prøves for hånd der: se at nyeste grønne kjøring er grenens, og at siden henter appkatalogens nyeste bunt. Skrevet inn i release-ferdigheten, CI-kapittelet og `.development-guide/spfx/testing.md`. |
| En nettleser får utdelt en komponents gamle manifest ved første forespørsel etter en oppgradering, uansett hvor lenge siden oppgraderingen var: oppsettveiviseren lastet ikke 18 timer etter, og porteføljeoversikten viste «Noe gikk galt» i én nettleser mens samme bruker fikk den riktige i en annen. | Skrevet inn i `.development-guide/spfx/testing.md` og release-ferdigheten. |

**Innsynsgruppen må ha medlemmer:** Porteføljeinnsyn var tom på testhuben. Da hopper `SitePermissions` over gruppen, og listene får ikke egne tilganger (12).

**Prøvd 3. til 7. desember 2026** (19): det som sto igjen her, unntatt arkiveringsloggen.

## 19. Prøving i tenant, 3. til 7. desember 2026

Gjennomgangen tok punktene som sto igjen under «Ikke prøvd ennå» i avsnitt 18, ett om gangen, unntatt arkiveringsloggen. Den 3. og 4. desember kjørte testhuben bygget av `0d4632689`. Den 7. desember la en kjøring av testkanalen på grenen (`191793599`) ut teksten om eksisterende prosjekter, statuslisten først og de lagrede malparametrene, og de to siste punktene ble prøvd på det bygget. To nye prosjektområder ble satt opp på testhuben: det niende, et skjermet program med Programmal og «Skjerming», og det tiende, et vanlig prosjekt med Standardmal som fikk tillegget etterpå. Det som står under, er målt i tenanten.

**Det som virker**

- **Innsynsgruppen** (en testbruker som bare var med i Porteføljeinnsyn på det fjerde området): porteføljeoversikten viser prosjektet med verdiene fra søket, statuskolonnen viser rapporten med alle seksjoner og kommentarer, og informasjonspanelet viser feltene som har verdi. Prosjektets sider gir «Du trenger tilgang». Brukeren kan åpne området og lese de fire skjermede listene, og ser ingen elementer i de andre listene.
- **Andre** (en testbruker uten tilgang til området): prosjektets sider og statusliste gir «Du trenger tilgang», og fanen «Tilgang til» i prosjektlisten på hubens forside tar ikke med prosjektet. Porteføljeoversikten og «Siste prosjekter» viste det likevel en stund (se funnet om søket).
- **En prosjektdeltaker med bare minimumsgruppen** (en gjestekonto i «Minimum lesetilganger på hub» og i prosjektets medlemsgruppe, satt som prosjektleder): opprettet, lagret og publiserte en statusrapport og redigerte prosjektinformasjonen. Alt ble skrevet på prosjektområdet. Huben ble bare lest (Statusseksjoner, Prosjektadministrasjonsroller, Prosjektkolonner og hubens innholdstype for prosjekt), og hubens lister var uendret.
- **Skjermet program med underprosjekt** (det niende området, med det fjerde som underprosjekt): programmet fikk ingen rad på huben, og listen over underprosjekter (`GtChildProjects`) ligger bare på programmets eget element. Underprosjektet fikk ikke `GtParentProjects` og ble ikke endret. Programmets oversikt, tidslinje og aggregering av usikkerheter tar med underprosjektet. Tidslinjen leste datoene rett fra underprosjektets område, uten å vente på søket. Etter gjennomsøkingen finner søket i `GtChildProjectsOWSMTXT` på underprosjektets område-ID programmets element, og underprosjektet viser programmet under «Overordnede prosjekter» (17, punkt 3).
- **To huber** (en testside på en annen hub, med porteføljeoversikten satt opp med den huben først og testhuben som nummer to): den sammenslåtte visningen tar med testhubens skjermede prosjekter med verdiene fra søket og uten statusrapport, som testhubens vanlige rader. Den første hubens egne rader har status (17, punkt 1).
- **Prosjektkortet** på en prosjektnyhet for et skjermet prosjekt leser prosjektets egenskaper fra prosjektområdet. Nyhetssiden får bare område- og hub-ID, ingen prosjektfelt (9).
- **Aggregeringene:** hubens usikkerhetsoversikt viser en risiko fra et skjermet prosjekt. En datakilde med OData-filter på prosjektene (`GtProjectLifecycleStatus eq 'Aktivt'`) tar med risikoen når prosjektet er aktivt i sitt eget element, og ikke når filteret er «Avsluttet» (10).
- **Flere rapportserier:** porteføljeoversikten har én rad for hovedserien og én for delprosjektet, hver med sin egen rapport, lest fra prosjektets liste. Lenken «Åpne statusrapporten» åpner riktig serie på prosjektets statusside, også uten `scope` i adressen.
- **Når skjermingen ikke kan avgjøres** (sjekken av statuslisten fikk svaret 500 i nettleseren): statuswebdelen viser ingen rapport og ingen knapper, bare meldingen om at prosjektdata ikke vises eller lagres før det er avklart. Ingenting ble skrevet til huben.
- **Et eksisterende prosjekt som får tillegget** (det tiende området, med en rad i Prosjekter og en publisert rapport på huben): varselet «Prosjektet har data på porteføljeområdet, og de flyttes ikke» kom der tillegget ble valgt og igjen i dialogen når oppsettet var ferdig, med lenker til hubens lister (17, punkt 9). Oppsettet skrev bare til Logg på huben, så raden og rapporten der ble verken slettet eller endret. Prosjektet ble skjermet som et nytt, statussiden viste «Ingen rapporter funnet», og en senere endring av prosjektinformasjonen ble bare lagret lokalt. Porteføljeoversikten viste prosjektet to ganger: én rad uten verdier og én med hubens verdier og den gamle rapporten. Da raden var fjernet og søket hadde fått det med, viste den prosjektet én gang, uten verdier. Det er den kjente begrensningen (18), som oppsettet nå fjerner (20).
- **«Kjør oppsettveiviser» uten mal på et ferdig skjermet prosjekt** (det femte området, Byggprosjekt, med testkanalens veiviser, se funnene): listene beholdt malens innholdstyper og felt, og elementet beholdt malparametrene. Porteføljeinnsyn fikk lesetilgang til listene og ingen rolle på området, og huben fikk bare oppføringene i Logg.

**Funn og følger**

| Funn | Følge |
|---|---|
| Rader i Tillatelseskonfigurasjon uten mal gjelder også skjermede prosjekter. Testhubens rad «Redaktører → Rediger» ga hubens redaktører redigeringstilgang til hele det skjermede området, også de skjermede listene, som arver områdets tilganger. Standardinstallasjonen har bare raden for Porteføljeadministratorer. | Skal stå i utviklerguiden og wikiteksten: en rad som ikke skal gjelde skjermede prosjekter, knyttes til malene som ikke er skjermet. |
| Innsynsgruppen har Begrenset tilgang på området og lesetilgang til de fire listene. Sidene kan ikke åpnes, men listenes visninger kan, med områdets topptekst, og listene kan eksporteres. Gruppen ser ikke mer der enn i porteføljen. | «Prosjektets sider kan ikke åpnes» (2) gjelder sidene. Skal stå i wikiteksten. |
| Lenken «Åpne statusrapporten» i statuskolonnens rapportvisning går til prosjektets statusside, som innsynsgruppen ikke kan åpne. Vanlige prosjekter gjør det samme for den som ikke har tilgang til prosjektområdet. | Avgjort 9. desember 2026 (21): lenken blir stående. Wikiteksten sier at innsynsgruppen leser rapporten i porteføljen og ikke kan åpne prosjektets sider. |
| Søket filtrerer etter tilgangene et element hadde da det sist ble gjennomsøkt, ikke etter gruppemedlemskapet nå. 56 minutter etter at en bruker ble tatt ut av prosjektets grupper, ga søket fortsatt brukeren 90 elementer fra området og selve området. Bare egenskapselementet, som var endret i mellomtiden, var borte. Porteføljeoversikten sluttet da å vise prosjektet, mens «Siste prosjekter» fortsatt viste det. | Gjelder alle områder, men betyr mer for skjermede prosjekter. Skal stå i wikiteksten: den som fjernes fra et skjermet prosjekt, kan se data fra det i porteføljen og søket til elementene er gjennomsøkt på nytt, og «Indekser liste på nytt» på Prosjektegenskaper og Prosjektstatus framskynder det. |
| En deltaker trenger en prosjektadministrasjonsrolle, som prosjektleder, for å lage status og redigere prosjektinformasjon. Det fjerde området hadde bare «SP områdeadministrator» i administrasjonsrollene, så knappene var grået ut for gjestekontoen til den ble prosjektleder. | Gjelder alle prosjekter. Skal stå i wikiteksten om skjerming, siden deltakerne der ofte bare har minimumsgruppen. |
| Når skjermingen ikke kan avgjøres, viser statuswebdelen den generelle overskriften «Det har oppstått en feil» med den riktige teksten. Overskriften «Prosjektdata er ikke tilgjengelig» brukes ikke. Prosjektinformasjon viser verdiene fra prosjektets egen liste, tilbyr redigering og viser ingen melding. Lagres det, blir det lokalt, siden prosjektet regnes som skjermet. | Akseptansekriterium 7 holder for status, ikke for prosjektinformasjon. Avgjort 9. desember 2026 (21): prosjektinformasjon og fasevelgeren viser meldingen og sperrer redigering, og kriteriet står som det er. |
| «Kjør oppsettveiviser» og «Gjør om til overordnet prosjekt» legger alltid på main-kanalens oppsettveiviser (`projectSetupComponentId.ts`). På testhuben er det dev-hubens bygg, uten skjerming. Den behandlet det femte området som et vanlig prosjekt: registrerte det i hubens Prosjekter og ga Porteføljeinnsyn lesetilgang til hele området. Raden og rollen ble fjernet etterpå. | Rammer ikke produksjon, der bare main-kanalen finnes. På testhuben brukes knappene ikke på skjermede prosjekter før dev-huben har et bygg med skjerming. Testkanalens veiviser legges på som egendefinert handling i stedet. Skrevet inn i `.development-guide/spfx/testing.md` og release-ferdigheten. |
| Velges en annen portefølje alene i porteføljevelgeren på en side på en annen hub, viser oversikten fortsatt sidehubens prosjekter. | Gjelder ikke skjerming. Ikke undersøkt. |

**Akseptansekriteriene** (16): 1, 2, 3, 5 og 6 holder slik de er prøvd. 4 holder for porteføljeoversikten, statuskolonnen og prosjektlisten, med forbeholdet om søket over; programoversikten ble prøvd for innsynsgruppen 14. desember 2026 og holder (21). 7 holder for status, ikke for prosjektinformasjon.

**Prøvd siden:** arkiveringsloggen 11. desember 2026, og programmet og den sammenslåtte visningen for en bruker som bare er med i innsynsgruppen 14. desember 2026 (21).

## 20. Eksisterende prosjekter på en kundes hub, desember 2026

Fem eksisterende prosjektområder og et program fikk «Skjerming» på en kundes hub, med en forhåndsutgave av pakken (1.15.0.496) og tre skript utenfor produktet: ett som la skjermingen til huben, ett som kopierte prosjektdata fra huben, og ett som gjorde Prosjektegenskaper om til områdekolonner. Skriptene ble kjørt med `-WhatIf` først, og flyttingen og kolonnebyttet på ett område før resten. Det som står under, er målt der.

- **Prosjektdata fra huben:** 70 statusrapporter, også rapportseriene (`GtSiteId` på formen `<områdets ID>-<serie>`), 122 filer i Prosjektstatusvedlegg og arkiveringsloggen ble kopiert til prosjektområdene, med opprettet, endret, forfatter og redigerer som på huben. Filene fikk likevel trolig opprettet og endret én time for sent, eller to for filer laget i sommertid (21). Statussidene viser historikken. Hubens kopier og radene i Prosjekter ble så flyttet til hubens papirkurv. En oppbevaringspolicy på huben avviste å slette en mappe med filer i: filene flyttes nå først, så mappen, så rapporten.
- **Programmet fant ikke prosjektene:** Programadministrasjon sa «Ingen områder er koblet til programmet», og Programoversikt viste ingen prosjekter, mens aggregeringene for underområdene viste dataene. Programmets visninger finner prosjektene med `GtSiteIdOWSTEXT` (`ProgramWebParts/src/data/hubSiteProjects.ts`), og prosjektene hadde feltene i Prosjektegenskaper som kolonner på listen, som søket ikke gir verdiene fra (18). Porteføljen viste dem uten verdier.
- **Kolonnebyttet:** skriptet byttet kolonnene med områdekolonner fra hubens, ett felt om gangen: sikkerhetskopi av skjema og verdier først, områdekolonnen før listekolonnen slettes, verdiene tilbake uten ny versjon (personer med ID, termer med term-ID), og hver verdi sammenlignet med kopien. SharePoint sletter et taksonomifelts skjulte notatfelt sammen med feltet, så notatfeltet slettes bare om det fortsatt finnes. Én kjøring stoppet på det, og den neste fortsatte fra sikkerhetskopien. Etter gjennomsøkingen gir søket `GtSiteIdOWSTEXT` for alle seks områdene, og programmets visninger, porteføljen og fanen «Programmer» i prosjektlisten på huben viser dem riktig.
- **Programmet var ikke merket som program på sitt eget element:** `GtIsProgram` var usann i programmets Prosjektegenskaper, mens raden i Prosjekter hadde sann. Uten raden ville fanen «Programmer» ikke vist programmet. Feltet ble satt for hånd før kolonnebyttet. Et oppsett uten mal beholder flaggene prosjektets eget element har (`templateRecord.ts`), så den usanne verdien ble stående. Avgjort 9. desember 2026 (21): oppsettet retter flaggene fra raden i Prosjekter.

**Avgjort 8. desember 2026: kolonnebyttet og flyttingen tas inn i produktet i 1.16.0.** Det erstatter den kjente begrensningen (18) og endrer 17, punkt 9.

- **Oppsettet** bytter kolonnene i Prosjektegenskaper (`ShieldedProjectService.replaceListColumns`, fra `ShieldProjectData` før feltene lenkes til innholdstypen). Sikkerhetskopien er en fil i prosjektområdets Områderessurser (`pp365-list-columns-<listens ID>.json`), som skrives før noe endres og flyttes til papirkurven når alle verdiene er tilbake. Får listen ikke områdekolonnen, lages listekolonnen på nytt fra kopien med verdiene, og resten av kolonnene blir stående. Står en fil igjen fra et oppsett som stoppet midt i, skrives verdiene fra den tilbake i feltene som er tomme. Oppslagskolonner, felt hubens innholdstype skjuler i skjemaene sine (de forblir listens egne, som `syncList` gjør for alle prosjekter) og felt med en annen type enn hubens blir stående, og det som ikke lar seg bytte, står som advarsel i veiviserens avanserte logg. Søket henter elementet på nytt når oppsettet lagrer områdets ID og adresse på det etterpå. Varselet om eksisterende data sier ikke lenger at prosjektet vises uten verdier.
- **Skriptet** `Install/Scripts/MoveShieldedProjectData.ps1` følger med pakken, og varselet viser til det. Det kjøres av en administrator rett etter skjermingen, før noen lager statusrapporter i prosjektet. Skriptet som la skjermingen til huben, og skriptet som byttet kolonnene, tas ikke med: oppgraderingen gjør det første (12), og oppsettet det andre.

**Prøvd 8. desember 2026 på det tiende området** (19), med testkanalens bygg av `51c79b196` (kjøringen var grønn, også e2e og integrasjonstestene). Området fikk tillegget 7. desember og hadde 41 kolonner på listen i Prosjektegenskaper, mens fasen allerede var en områdekolonne. Elementet fikk først testverdier for personer, datoer, termer og notat, så prøven dekket de typene også. Veiviseren kjørte med testkanalens egendefinerte handling og standardvalgene («Ikke legg på mal på området», ingenting valgt), på halvannet minutt og uten feil. Det som står under, er målt i tenanten.

- 36 felt kommer nå fra områdekolonner. Som listens egne står de fire skjulte budsjettfeltene, `TemplateParameters` og fasens skjulte notatfelt igjen. Fasen var allerede en områdekolonne, så notatfeltet ble ikke byttet.
- Alle verdiene er som før: de 22 tekstverdiene, termene, personene, datoene og ja/nei-feltene. Elementet gikk fra versjon 7.0 til 9.0, som er de to vanlige oppdateringene oppsettet gjør. Tilbakeskrivingen laget altså ingen versjon.
- Sikkerhetskopien ble flyttet til områdets papirkurv. Listens kopi av prosjektinnholdstypen har hubens 45 lenker, med det samme om skjult og obligatorisk. Huben fikk bare de to oppføringene i Logg.
- Søket hentet elementet på nytt om lag en halvtime etter oppsettet, med `GtSiteIdOWSTEXT`, prosjektnummer, livssyklusstatus, mal, datoer og prosjektleder. Porteføljeoversikten viser prosjektet én gang med verdiene, som det fjerde området. Det andre området har fortsatt kolonnene på listen og står uten verdier.

**Prøvd 14. desember 2026:** skriptet fra en pakke bygget av CI, likt det i `Install/Scripts`, først med `-WhatIf` og så med `-RemoveFromHub`, på et nytt testprosjekt med en rapport og en arkivoppføring på huben. Filene fikk tidsstempler én time for sent. Skriptet ble rettet 15. desember 2026 og prøvd på nytt med personer og termer, og den prøven fant og rettet to feil til (21).

## 21. Gjennomgang før merge, 9. desember 2026

Grenen ble gått gjennom for merge: koden, releasenotes, CHANGELOG, dokumentasjonen og det som sto igjen. Gjennomgangen fant seks feil i koden grenen har lagt til, og to mindre funn. Punktene under ble avgjort samme dag, ett for ett.

**Feilene i koden**

1. **Oppsettet skjermer når skjermingen ikke kan avgjøres** (`ProjectExtensions/src/extensions/projectSetup/index.ts`). `SPDataAdapter.isShieldedProject` er sann også når tilstanden er `unresolved`. En lesing som feiler under oppsettet, gjør derfor et vanlig prosjekt skjermet for godt, uten rad på huben. Rettes slik: oppsettet stopper med en melding når tilstanden er uavklart, og skjermer bare et prosjekt som allerede er skjermet eller har fått tillegget.
2. **Kolonnebyttet kjøres på nytt etter et stopp** (`shared-library/src/services/ShieldedProjectService/listColumns.ts` og `ShieldedProjectService.ts`). For kolonnene som ennå ikke er byttet, gjelder verdiene i sikkerhetskopien fra første kjøring, og de skrives over det som står i feltene. Endringer mellom kjøringene går tapt uten varsel, men kan hentes fra versjonshistorikken. Rettes slik: verdiene i feltene går foran kopien, og kopien fyller bare tomme felt. To tilgrensende tilfeller vurderes samtidig: en verdi som er tømt mellom kjøringene, fylles inn igjen, og kopien til en kolonne som feilet, flyttes til papirkurven uten varsel. Rettet 10. desember 2026: før noe endres, får kopien verdiene som er satt siden i kolonnene som fortsatt er listens egne, og den skrives på nytt. En verdi som er tømt mellom kjøringene, fylles fortsatt inn igjen fra kopien. Det er prisen for at en kolonne som mistet verdiene sine i den stoppede kjøringen, får dem tilbake. I en kolonne som allerede er byttet, beholdes en verdi som er satt siden, og veiviserens logg nevner den, siden kopien med den gamle verdien går til papirkurven.
3. **Prosjektkortet** (`PortfolioWebParts/src/data/DataAdapter.ts`, `fetchEnrichedProject`). Når elementet til et skjermet prosjekt leses, sendes ikke personfeltene med. Personene slås da opp med prosjektområdets ID-er blant hubens brukere, og kortet viser feil person eller «Ikke satt». Rettes slik: feltene sendes med.
4. **Statusskjemaet** (`ProjectWebParts/src/components/ProjectStatus/EditStatusPanel/EditProjectStatusPanel.tsx`). Skjemaet får huben som `targetWeb`, så personer og termer slås opp der, mens rapporten lagres på prosjektområdet. Person- og termfelt blir ikke lagret, og for en bruker med rettigheter på huben kan en person bli lagret som en annen. En kunde har sett følgen. Årsaken er lest i koden og ikke prøvd i en tenant. Rettes slik: skjemaet får webben der rapportlisten ligger (`getProjectDataWeb()`).
5. **Prosjektliste** (`DataAdapter.ts`, `_fetchShieldedProjectItem`). De tre forsøkene deler én spørring, som PnPjs endrer for hvert kall, så forsøkene med færre felt sender de samme feltene. Er kortets primær- eller sekundærfelt et felt som ikke kan leses fra prosjektets liste, forsvinner alle skjermede prosjekter fra Prosjektliste. Rettes slik: en ny spørring for hvert forsøk.
6. **Innholdstypen for eldre prosjekter** (`ProjectExtensions/src/extensions/projectSetup/tasks/ShieldProjectData/index.ts`). Mangler `ProjectContentTypeId` i malparametrene, får Prosjektegenskaper ingen innholdstype, og elementet får ikke områdets ID, adresse og gruppe. Steget melder likevel at alt gikk bra. Rettes slik: samme standardverdi som `usePropertiesSync` bruker.

**Mindre funn**

- Prosjektinformasjonspanelet i porteføljen, fra Prosjektliste og fra porteføljeoversiktens kolonne, henter statusrapporter fra hubens liste (`ProjectWebParts/src/components/ProjectInformation/data/fetchProjectStatusReportData.ts`). For et skjermet prosjekt viser panelet ingen rapport, eller en gammel rapport fra før skjermingen.
- Den vanlige visningen i porteføljeoversikten tar bare med områder som har nøyaktig ett prosjektelement i søket (`DataAdapter.ts`, `_fetchDataForView`, og `ProgramWebParts/src/data/SPDataAdapter.ts`). Det er eldre kode. Så lenge et eksisterende prosjekt som er skjermet har raden sin i Prosjekter, ser medlemmene ikke prosjektet i oversikten, mens innsynsgruppen ser det to ganger.

**Avgjørelser**

| # | Tema | Avgjørelse |
|---|---|---|
| 1 | Feilene i koden | Alle seks rettes før merge, med tester, i rekkefølgen 4, 3, 1, 5, 6, 2. Rettet 10. desember 2026: 4, 3 og 1 i `28292b35e`, som er med i forhåndsutgaven 1.15.0.498, og deretter 5, 6 og 2. |
| 2 | Ny forhåndsutgave til kunden | Når 4, 3 og 1 er rettet og testet, bygges en ny forhåndsutgave av pakken fra grenen til kundens hub, som i 20. |
| 3 | Integrasjonstest og e2e | Før merge, som i 17, punkt 6 og 7. Skrevet 10. desember 2026, mot to nye skjermede prosjekter på testhuben, ett for hver testtype. De er satt opp med Standardmal og «Skjerming», og e2e-prosjektet har én publisert rapport, siden et nytt utkast kopierer verdiene fra forrige rapport. CI får adressene som `INTEGRATION_SHIELDED_PROJECT_URL` og `E2E_SHIELDED_PROJECT_URL`. Integrasjonstesten (`integration/tests/shielded-project.test.ts`) sjekker at datalaget finner listen for statusrapporter, at de fire listene for prosjektdata har egne tilganger med lesetilgang for innsynsgruppen, at hublistene ikke har noe fra prosjektet, og at egenskapene ligger på prosjektets eget element. Den skriver, publiserer og leser en rapport med vedlegg på prosjektområdet, og sjekker at søket finner prosjektet slik porteføljen gjør. E2e (`e2e/tests/flows/shielded-project.spec.ts`) sjekker statussiden med en kladd på prosjektområdet, merket på prosjektinformasjonen, tidslinjens melding og porteføljeoversikten. Søket hoppes over det første døgnet etter en endring, til søkeindeksen har fått den med. |
| 4 | Det som ikke er prøvd | Prøves før merge: arkiveringsloggen, programmet og den sammenslåtte visningen for en bruker som bare er med i innsynsgruppen, og `MoveShieldedProjectData.ps1` fra en pakke bygget av CI. Skriptet kjøres med `-WhatIf` først, så på et nytt testprosjekt med rapporter på huben. Prøvd 11., 14. og 15. desember 2026, se «Prøvene før merge» under tabellen. |
| 5 | «Åpne statusrapporten» for innsynsgruppen (19) | Lenken blir stående, som for vanlige prosjekter. Wikiteksten sier at innsynsgruppen leser rapporten i porteføljen og ikke kan åpne prosjektets sider. |
| 6 | Uavklart skjerming (19) | Prosjektinformasjon og fasevelgeren viser meldingen og skjuler redigering så lenge det er uavklart, slik statussiden gjør. Statussiden får overskriften «Prosjektdata er ikke tilgjengelig». Akseptansekriterium 7 står som det er. Gjort 10. desember 2026: meldingen er én komponent i shared-library (`ShieldedProjectUnresolvedMessage`). Statussiden viser den med overskriften «Prosjektdata er ikke tilgjengelig». Prosjektinformasjon og fasevelgeren viser fortsatt verdiene, så der heter den «Kan ikke endres nå», og datahentingen gir da ingen rett til å redigere, kjøre oppsettet på nytt eller bytte fase. Rettighetene blir ikke sjekket. |
| 7 | `GtIsProgram` på programmets eget element (20) | Når et eksisterende prosjekt skjermes, leser oppsettet prosjektets rad i Prosjekter og retter `GtIsProgram` og `GtIsParentProject` på prosjektets eget element. Huben blir bare lest, og det lages ingen nye felt. Gjort 10. desember 2026: et oppsett som skjermer prosjektet, leser raden med det samme oppslaget som et vanlig prosjekt bruker (`getEntityItem`), og raden slår på flaggene den har. Raden kan bare slå et flagg på, så et flagg som prosjektets eget element har, beholdes. Kan ikke raden leses, går oppsettet videre med flaggene fra malen og elementet. |
| 8 | PP-assistenten | Ikke i 1.16.0. Det endrer 17, punkt 4. Releasenotes og wikiteksten sier at assistenten ikke støtter skjermede prosjekter ennå. |
| 9 | Prosjektinformasjonspanelet i porteføljen | Ingen endring i koden. Releasenotes og wikiteksten sier at panelet ikke viser statusrapporten for skjermede prosjekter, men at statuskolonnen gjør det. |
| 10 | Den vanlige visningen | Filteret endres ikke. Varselet i oppsettet og wikiteksten sier også at prosjektets medlemmer ikke ser prosjektet i oversikten før raden i Prosjekter er fjernet. Varselet er endret 10. desember 2026: så lenge raden ligger der, ser ikke medlemmene prosjektet i porteføljeoversikten, og innsynsgruppen ser det to ganger. Wikiteksten sier det samme fra 15. desember 2026. |
| 11 | Utviklerguide og wikitekst | Begge skrives før merge, med funnene i 19 og 20. Wikiteksten publiseres når 1.16.0 slippes. Før merge kommer også tilleggene i releasenotes, guidens genererte README og høyere dekningsgulv. Gjort 15. desember 2026: kapittelet `spfx/skjermede-prosjekter.md` i utviklerguiden, skjermingssteget i oppgavelisten i `maler/js-provisjoneringsmal.md`, guidens README generert på nytt, utkastet til wikisiden i `docs/wiki/Skjermede-prosjekter.md` med lenkene fra tre andre wikisider, tilleggene i releasenotes fra avgjørelse 8, 9 og 10, og dekningsgulvene i alle seks løsningene fra CI-ens tall for `10ee86d95` (kjøring 48570635592), rundet ned og ett poeng under. Koden er ikke endret siden den kjøringen. |
| 12 | Saken og PR-en | PR-en til `releases/1.16` lages når alt over er ferdig, og saken oppdateres samtidig med én kommentar og sjekklisten. Grenen deler filer med #1809 (oppsettdialogen, tekstfilene og CHANGELOG) og #1807 (`DataAdapter.ts`). |
| 13 | Termer i statusskjemaet (10. desember) | Rettes på denne grenen, selv om feilen ikke gjelder skjerming. Prøvd hos kunden uten å endre noe: statusskjemaet viste et tall i stedet for termens navn, på prosjektområdet og på huben likt. Leses rapportene som en liste med tekstene (`$expand=FieldValuesAsText`), gir SharePoint termens nummer i områdets skjulte termliste som tekst, og som `Label`. Navnet hentes nå fra den listen (`TaxonomyHiddenList`), med én lesing til når rapportene har termer. «Ny statusrapport» kopierte termen slik den ble lest, så den nye rapporten fikk nummeret lagret som navn. Termen kopieres nå med navnet. Rapporter som allerede har nummeret som navn, må få termen skrevet på nytt. |

**Prøvene før merge, 11., 14. og 15. desember 2026**

Testhuben kjørte grenens bygg (`10ee86d95`) fra kjøringen av testkanalen 10. desember.

- **Arkiveringsloggen** (11. desember, det femte området). «Bruk arkivfunksjonalitet» ble slått på i fasevelgeren, uten adresse til arkivet, så bare loggen skrives. To faseskifter sendte én liste til arkiv hver gang. Begge oppføringene havnet i prosjektets egen Arkiveringslogg, med operasjon, omfang, status «Til arkiv», referanse og områdets adresse. Huben fikk ingen oppføring og ingen rad i Prosjekter, og fasen ble lagret på prosjektets eget element. Etter en ny innlasting leser fasevelgeren «Sendt til arkivering: 2 liste(r)» fra prosjektets egen logg.
- **Innsynsgruppen og programmet** (14. desember). Testbrukeren var med i Porteføljeinnsyn og redaktør på det skjermede programmet, og var tatt ut av gruppene på det fjerde området, programmets underprosjekt. Programmets oversikt over underområder viser underprosjektet med mal og prosjektstatus. Tidslinjen for underområdene viser perioden, lest fra underprosjektets område. Programmets usikkerhetsoversikt viser ikke underprosjektets risiko, siden usikkerhetslisten ikke er åpen for innsynsgruppen. Underprosjektets sider gir «Du trenger tilgang». Hubens porteføljeoversikt viser prosjektet med mal, prosjektstatus og datoen for siste rapport. Informasjonspanelet viser egenskapene uten statusrapport (avgjørelse 9).
- **Den sammenslåtte visningen** (samme bruker, testsiden på den andre huben med «Vis alle hubber»). Testhubens skjermede prosjekter står der med verdiene fra søket og datoen for siste rapport, og uten status, som i 19.
- **Flytteskriptet** (14. desember). `MoveShieldedProjectData.ps1` kom fra en pakke bygget av CI og er likt det i `Install/Scripts`. Prosjektet ble satt opp som et vanlig prosjekt med Standardmal. Det fikk en publisert rapport med de to filene, en arkivoppføring og en rad i Prosjekter på huben, og ble så skjermet med testkanalens veiviser uten mal.
  - `-WhatIf` fant rapporten, filene, oppføringen og raden, og endret ingenting.
  - Kjøringen med `-RemoveFromHub` kopierte rapporten og oppføringen til prosjektets egne lister, med filene i rapportens nye mappe. Den sjekket at alt var der, og flyttet så hubens filer, mappe, rapport, oppføring og rad til hubens papirkurv.
  - Rapporten og oppføringen beholdt Opprettet og Endret, og står som versjon 1.0. Opprettet av og Endret av er de samme som på huben. Samme konto laget dataene og kjørte skriptet, så det prøver ikke at personene beholdes.
  - Statussiden viser den flyttede rapporten med seksjonene, og huben har ingenting igjen av prosjektet. Porteføljeoversikten viser prosjektet én gang, med rapportens dato.
- **Flytteskriptet på nytt** (15. desember, det tiende området). Skriptet var det i `Install/Scripts`, med rettingen av tidene. Det flyttet rapporten området fikk på huben før det ble skjermet (19), uten `-RemoveFromHub`. Først fikk rapporten verdier som prøver personer og termer:
  - En prosjektleder og to personer i Prosjektstøtte. Opprettet av og Endret av ble satt til to andre testbrukere enn kontoen som kjørte skriptet. Filene fikk de samme personene, og tidene ble stående. Brukerne har andre ID-er på prosjektområdet enn på huben.
  - To termkolonner med flere verdier (Prosjekttype og Tjenesteområde), lagt til statuslistene på huben og prosjektet for prøven og tatt bort etterpå. Testhubens statusliste har ingen termkolonner. SharePoint lot de skjulte termfeltene (`TaxCatchAll`) stå igjen på begge listene.
  - Første kjøring stoppet da rapporten skulle kopieres, med «Finner ikke den angitte brukeren .» (funn 2 under). Den lot et tomt element stå igjen i prosjektets statusliste (funn 3), og det elementet stoppet neste kjøring.
  - Med begge feilene rettet kopierte skriptet rapporten med de to filene. Kolonne for kolonne er kopien lik originalen. Personene er de samme og har prosjektområdets egne ID-er. Termene har samme term-ID og navn, også i det skjulte notatfeltet. Filene har samme størrelse, tider og personer. Det tomme elementet fra første kjøring ble flyttet til prosjektets papirkurv.

**Funn**

| Funn | Følge |
|---|---|
| Flytteskriptet ga de to filene Opprettet og Endret én time for sent: 10:19:30 UTC. Rapporten ble publisert, og filene laget, 09:19:30 UTC. Rapporten og oppføringen fikk riktig tid. Målt på testhuben 15. desember 2026: rapportene leses med `Get-PnPListItem`, som gir tidene i UTC. Filenes elementer ble lest gjennom filen, med `Get-PnPFile -AsListItem`, som gir tidene i områdets tidssone uten å si hvilken (`DateTimeKind.Unspecified`), og skriptet tolket dem som UTC. | Rettet 15. desember 2026: skriptet leser filenes elementer fra listen med `Get-PnPListItem -Id`, slik rapportene leses. Den lesingen ga de samme tidene som REST for de samme filene på testhuben. Skriptet er også kjørt mot en etterligning av huben og prosjektet der `Get-PnPFile -AsListItem` gir tidene som målt. Det gamle skriptet ga filene tidene én time for sent om vinteren og to om sommeren, og det rettede ga hubens tider. Prøvd i tenanten 15. desember 2026, se over. Flyttingen hos kunden 8. desember (20) brukte det gamle skriptet, så filene der har trolig tidene for sent. Det synes ingen steder, siden filene leses etter adresse. |
| Flytteskriptet stoppet ved en rapport med flere personer i et personfelt (Prosjektstøtte), med «Finner ikke den angitte brukeren .». Innloggingsnavnene kommer fra en PowerShell-pipeline som `PSObject`, og PnP.PowerShell leser hvert navn i en liste med `as string`, som da gir ingenting. Én person, Opprettet av og Endret av, termer og flervalg kommer fram som tekst. | Rettet 15. desember 2026: navnene sendes som en liste av tekst (`[string[]]`). Et skript fra før rettingen stopper ved den første rapporten med flere personer i et personfelt. |
| En kopi som feilet, ble stående som et tomt element i prosjektets statusliste. Med innholdstype lager `Add-PnPListItem` elementet før den setter verdiene. Statussiden viser rapporten med høyest ID først, så elementet ville vist som den nyeste rapporten. Neste kjøring stopper, siden elementet ser ut som en rapport laget på prosjektet. | Rettet 15. desember 2026: rapporten lages uten verdier, og verdiene, tidene og personene settes i et eget steg. Feiler det, går kopien til prosjektets papirkurv, og skriptet stopper og sier hvilken rapport og hvorfor. Det samme gjelder arkivoppføringene. Et tomt element som et skript fra før rettingen har latt stå igjen, må fjernes for hånd. |
| Programadministrasjonen viser «Ingen områder er koblet til programmet» for innsynsbrukeren, mens administratoren ser underprosjektet. Siden tar bare med prosjekter som søket finner området til (`toHubSiteProjects`), og søket gir ikke områder brukeren ikke kan åpne. Det er eldre kode, og knappene for å legge til og fjerne er grået ut for brukeren. | Ingen endring i koden. Skal stå i wikiteksten: programadministrasjonen viser bare underprosjekter brukeren har tilgang til. |
| Det første faseskiftet på et prosjekt uten fase skrev oppføringen i arkiveringsloggen med tom melding. Dialogen faller tilbake på sjekklisten til fasen som er merket som første, mens loggen bruker fasen i tilstanden. | Gjelder alle prosjekter, ikke skjerming. Ikke rettet. |
| Mens skjermingen startes, viser steg 3 i veiviseren oppgavens interne navn, «SetupProjectInformation». | Mindre. Ikke rettet. |
