## Testoversikt

Hvilke automatiske tester som dekker hver komponent, lag for lag, med noen ord om hva de sjekker. Hvordan testene skrives og kjøres, og hva vi gjør når en feiler, står i [Testregime](testing.md). Tallene er telt 2026-10-13; radene for porteføljeoversikten, den delte listen, statusformene og datoene er telt på nytt i testfilene 16.11.2026, statusformene igjen 17.11.2026. Legger du til eller fjerner en testfil, oppdaterer du raden for komponenten.

Den overordnede sammenhengen mellom testlagene, CI og UU står i [Testarkitektur](testarkitektur.md). Tallene her er et datert øyeblikksbilde; rapporten fra en testkjøring viser hva som faktisk kjørte og utfallet.

### Lagene

| Lag | Hvor | Kjører | Fanger |
|---|---|---|---|
| Jest (enhet og komponent) | `SharePointFramework/<løsning>/src/**/*.test.ts(x)` | I hvert bygg (`heft test`) | Logikk, reducere og komponenter i jsdom, med SharePoint byttet ut |
| Kjøretidskontrakt | `shared-library/test/runtime/*.test.mjs` | I bibliotekets bygg | Koblingen til ekte PnPjs, med falsk transport |
| Integrasjon | `integration/tests/*.test.ts` | I CI etter hver utrulling til testkanalen, ved siden av E2E; lokalt | Datalaget mot testtenanten: hva SharePoint lagrer og returnerer |
| E2E (Playwright) | `e2e/tests/smoke`, `e2e/tests/flows` (`e2e/tests/local` bare lokalt) | I CI etter hver utrulling til testkanalen | Sider og webdeler i nettleseren, brukerreiser |
| Manuell smoke-test | Issue-maler, se [Smoke test-prosessen](../utgivelse/smoketest.md) | Før utgivelse | Det som ikke er automatisert |

| Lag | Filer | Tester |
|---|---|---|
| Jest | 201 | 1 330: PortfolioExtensions 101, PortfolioWebParts 222, ProgramWebParts 59, ProjectExtensions 118, ProjectWebParts 240, shared-library 590 |
| Kjøretidskontrakt | 2 | 6 |
| Integrasjon | 11 | 50: 20 uten tenant, 30 mot testtenanten |
| E2E | 27 spesifikasjoner | 59: smoke 22, flows 29 (de to i CI), local 8 |

I kolonnene under betyr «skriver» at testen skriver til testtenanten og rydder etter seg. «Indirekte» betyr at komponenten står på en side en E2E-test åpner. Testen sjekker da ikke komponenten selv, men `openPage` feiler fortsatt på feilgrensen «Noe gikk galt», på en webdel fra en annen kanal og på bunter som ikke lastes.

### Porteføljen (PortfolioWebParts)

| Komponent | Jest | E2E | Integrasjon | Ikke dekket / manuelt |
|---|---|---|---|---|
| Porteføljeoversikt | 21 filer, 141: reducer, filtrering, Excel-eksport, antall treff, kolonnemeny, kolonneskjema og visningsskjema, porteføljevelgeren og visningsvelgeren (sammenslått visning, egne visninger, programmer, hvem som kan lage og endre visninger), og datahentingen: kolonnene får visningens rader, og en kolonne som feiler, stopper ikke visningen, står uten data og telles som én feil (`useFetchData.test.tsx`). I datalaget dessuten: hver rad får id-en til den siste publiserte rapporten i sin rapportserie, ingen uten en lesbar id, og id-en går foran en prosjektegenskap med samme navn (`DataAdapter.test.ts`, 4 av filens 17); den sammenslåtte visningen, med hubens egne rader merket (`_isPrimaryHub`) og en hub som ikke kan leses, utelatt og navngitt (`mergedViewData.test.ts`, 9) | Smoke: listen, søk, filter, Excel-eksport. Flows: kolonnemeny på høyreklikk, dra kolonner, panelets topp, tittelknappen, typografi, verktøylinjen på én linje med søkefeltet som gir etter (og innenfor webdelen ved 320 px), navigasjon, ny kolonne (skriver). UU: statusrapporten åpnet med Enter, med fokus, Tab og Shift+Tab, fokus tilbake til stripen etter Escape og «Lukk», og forhåndsvisningen under pekeren, som skal la fokus være og lukkes med Escape (`a11y-surfaces`), og bilder av statusrapportkolonnen i kontrastmodus (`a11y-visual`); begge melder fra når visningen ikke har kolonnen eller rapporter | Prosjektkolonner; ny kolonne i en visning, også med skjulte kolonner (skriver); kolonnekonfigurasjon; standardvisningen og fargene for `Status muligheter` etter oppgradering; en hub nummer to lest som sammenslått visning leser den (`multi-hub`) | — |
| Delt liste (`List`, `Vis eller skjul kolonner`, statusrapportkolonnen) | 8 filer, 82. Statusrapportkolonnen (25): navn og beskrivelse, flisene og formene i statusseksjonenes rekkefølge og flisenes farger, «Ingen publisert rapport» (også for hubens egne rader i en sammenslått visning) og ingenting for en rapport uten seksjoner å vise, forhåndsvisningen (fokus, Escape, pekeren som går) og den festede dialogen (fokus, «Lukk»), én flate åpen om gangen uten at lukkede celler tegnes på nytt, og at en celle som forsvinner, gir flaten fra seg, innstillingen, minstebredden, forklaringen i kolonnetoppen og hentingen av rapportene på ID, bare for hubens egne rader og med verdienes egne ikoner, med jest-axe på cellen og dialogen (`StatusReportColumn.test.tsx`), og forkortelsene i forklaringen (`getSectionAbbreviations.test.ts`). Forklaringen utenfor toppknappen, knappen og fokuset som blir når forklaringen kommer eller går, og kolonnens minstebredde (`ListGrid.test.tsx`, i biblioteket siden 8.12.2026); forklaringen og minstebredden fra kolonnens datatype gjennom registeret (`List.test.tsx`) | Gjennom flytene for porteføljeoversikten | — | — |
| Portefølje aggregeringsoversikt | 10 filer, 78: reducer (51), datahenting, Excel-eksport, verktøylinje, gruppering (også gruppenavn for personer, termer og oppslag), søk i kolonnene som vises | Smoke: aggregeringssidene og Nytteoversikt med filter. Flows: typografi, verktøylinjen på én linje | — | Hubens dataadapter |
| Prosjektutlisting | 6 filer, 35: også fanenes filtre (feltbetingelser med `$ne`/`$in`/`$nin`, tilstand, tilgang) og listevisningens kolonner | Flows: kortets panel viser prosjektnavnet | — | — |
| Prosjekttidslinje (porteføljenivå) | Via bibliotekets `ProjectTimeline` (22) | Smoke: prøveklikk på en prosjektlenke, filter | — | Ingen test av webdelen selv |
| Siste prosjekter | 5: nyeste områder, vis flere/færre, tom, feil | Indirekte (hubens forside) | — | — |
| Ressursallokering | 2 | — | — | Bare Jest |
| Idémodul | 2 filer, 4 | — | — | Bare Jest; idéflyten er manuell |
| Prosjektkort | 2 | — | — | Bare Jest |

### Program (ProgramWebParts)

| Komponent | Jest | E2E | Integrasjon | Ikke dekket / manuelt |
|---|---|---|---|---|
| Programadministrasjon | 8 filer, 48: liste, reducer, kommandoer, fjerning av underområder, hubene fra `AvailableProgramHubs` med programmets egen hub som reserve | Flows: utvalg, grupper, kolonner, søk, høyreklikk, fjerne og legge til et underområde igjen (skriver), faste kolonneoverskrifter | Programmet og prosjektene knyttet begge veier; hubene i `AvailableProgramHubs` og ett søk over dem alle (`multi-hub`) | Programmets egen adapter (legge til og fjerne) |
| Program aggregeringsoversikt | 7, i tillegg til testene for aggregeringsoversikten | — | Søket over programmets prosjekter (`searchAggregatedItems`) | Ingen E2E |
| Programoversikt | 5, i tillegg til testene for porteføljeoversikten | Smoke: underområdene listes med teller | Programmets prosjekter | — |
| Prosjekttidslinje (programnivå) | 2, i tillegg til bibliotekets tidslinje | Smoke: siden lastes; programmets egen tidslinjeside (`Tidslinje.aspx`, ProjectWebParts' tidslinje med programmets elementer) tegner tidslinjen | — | Innholdet sjekkes ikke i E2E |

### Prosjekt (ProjectWebParts)

| Komponent | Jest | E2E | Integrasjon | Ikke dekket / manuelt |
|---|---|---|---|---|
| Prosjektinformasjon | 11 filer, 53, og bibliotekets `CustomEditPanel` (41): komponenten, panelene, reduceren, synkroniseringen til porteføljeområdet og advarselen når den ikke tas | Smoke: monteres, «Vis all prosjektinformasjon». Flows: personvelgeren og panelene (lukker uten å lagre), lenken tilbake til huben, datovelgerens ukenummer for januar 2027 (uke 53, så 1) | Egenskaper tur-retur: datoer i fem tidssoner, tekst, valg, person, termer (skriver); hubraden og synkroniseringen til den, også gjennom ProjectWebParts' adapter (skriver) | Lagring gjøres ikke i E2E, og heller ikke synkronisering uten skrivetilgang til porteføljeområdet (#1794) |
| Fasevelger | 6 filer, 51: reducer, fasedialogen, faseendringen, synkroniseringen til porteføljeområdet og advarselen når den ikke tas | Smoke: fasene vises, prøveklikk på hver | Fasene fra termlageret, etikettene og tekstene; `getPhases`; kjøretidskontrakten for termlageret | Å endre fase er ikke automatisert |
| Prosjektstatus | 17 filer, 97: reducer, seksjoner, verktøylinje, faner, delprosjekter, øyeblikksbildedialogen (fullskjerm, lenker, åpning fra en lenke, eller ny fane når egenskapen er slått av) og øyeblikksbildet (tittel, dato, oppløsning) | Smoke: siden monteres. Flows: kladd opprettet og slettet (skriver), fanene og seksjonene, øyeblikksbildet av en publisert rapport (dialogen med bildet, fullskjerm der nettleseren tillater det, kopiert lenke som åpner det igjen, bildefilen i ny fane), datoene fra en nettleser i Los Angeles (rapportvelgeren, rapportmenyen med klokkeslett og datofeltene i prosjektinformasjonen mot SharePoints egne tekster) | Kladd i en egen rapportserie, fylt ut, lest med personen og slettet (skriver) | Publisering er manuell, så øyeblikksbildeflyten leser en rapport som alt er publisert |
| Risikomatrise og Mulighetsmatrise | 4 og 2, og 15 delte: begge webdelene, prosjekt- og programmodus | Smoke: matrisen i statusrapportens usikkerhetsseksjon (når rapporten har usikkerheter), og `Usikkerhet.aspx` med begge webdelene (`E2E_PAGE_MATRIX` overstyrer navnet); ingen malside har dem, så siden legges på E2E-prosjektet med `npm run add-matrix-page -- <url>` i `integration/`, og testen hopper over til den finnes | Søket med matrisens datakilde, også gjennom ProjectWebParts' adapter på programmet; datakildene finnes etter oppgradering | — |
| Prosjekttidslinje (prosjektnivå) | 4 filer, 17 | Smoke: listen får plass i 1280 og 1920 px. Flows: typografi | — | Tidslinjens stolper |
| Prosjektnyheter | 2 filer, 7 | Indirekte (prosjektets forside) | — | Å opprette en nyhetsside |
| Dynamisk liste | 8 filer, 59 (talt 8.12.2026; hodet er bibliotekets `ListHeader`, og søket i det testes her); tabellen er bibliotekets `ListGrid` (`DynamicListGrid`, 5: markeringen som indekser i listens rader, mappene først, fillenken, navnet og meldingene), og listelesingen, feltreglene, filtrene, søket, selve Excel-eksporten og ny, rediger og slett testes i biblioteket. Her: at slettingen spør i bibliotekets dialog, aldri i nettleserens egen, og at et nytt element i en liste delt av prosjektene får prosjektets felt (`useToolbarItems.test.tsx`) | Flows: typografi, verktøylinjen på én linje (hoppes over når siden mangler) | — | Skriving og egne handlinger |

### Utvidelser (PortfolioExtensions og ProjectExtensions)

| Komponent | Jest | E2E | Integrasjon | Ikke dekket / manuelt |
|---|---|---|---|---|
| Footer | 2 filer, 40: montering, assistenttilgang, hjelp, versjoner | Smoke: versjonen vises | — | Lenker, hjelp og assistent bare i Jest |
| Idébehandling, Idéregistrering, Idé – Prosjektdata | 13, 13 og 11, og delte dialoger (12) | — | — | Idéflyten er manuell |
| Malpakkekatalog | 2 filer, 10 | — | — | Bare Jest |
| Oppsett av prosjekt | 12 filer, 87: utvidelsen, dialogen, reducer, progresjon og feil, og oppsett uten skrivetilgang til porteføljeområdet | — | Bevisst utelatt: kjernen går gjennom JSOM (`syncList`), og hubraden krever et nytt område per kjøring | «Opprett nytt prosjekt» i den manuelle smoke-testen, også med en bruker som bare har lesetilgang til porteføljeområdet (#1794) |
| Oppgradering av prosjekt | 1 | — | Installasjonsloggen etter oppgraderingen (installasjonsskriptet, ikke utvidelsen) | — |
| Dokumentmalvelger | 5 filer, 43 | Smoke: listene får plass, målmappe velges bort igjen (oppretter en mappe ved behov). Flows: kopi av en mal (skriver) | — | — |
| Planner-tiltak | 3 filer, 17 | Smoke: tiltaksfeltet på usikkerhetslisten (popoveren, panelet for nytt tiltak, migreringsdialogen), lesende | — | Skriving til Planner (opprette og synkronisere oppgaver) er manuell: testrammeverket kan ikke slette en Planner-oppgave |

### Det delte biblioteket (shared-library)

| Del | Jest | Integrasjon |
|---|---|---|
| `CustomEditPanel` | 6 filer, 41, også ukenummerene Fluents kalender tegner for januar 2027 | Datoer i fem tidssoner, person og termer |
| `PortalDataService` | 9 | Kolonner, visninger, konfigurasjon, innstillinger, statusrapporter, programrelasjoner |
| `ProjectDataService` | 11 | Egenskaper tur-retur, faser |
| `SPDataAdapterBase` og `EntityPortalService` | 50 | Hubraden og synkroniseringen, og registreringen av et prosjekt uten rad, uten å doble en rad som finnes under gruppe-ID-en eller adressen |
| `searchAggregatedItems` | 4 | Egenskaper og formater, bla mellom sider, oppdeling, eget område |
| Termlageret (`taxonomy`) | 73, og kjøretidskontrakten (4) | Fasene og etikettene |
| `DataSourceService` | 5: listene fra strengene, oppslag på ID og tittel med kolonner, refinere og gruppering, tomt og feilet oppslag (bare logget), kategori og nivå | Matrisenes datakilder slått opp på ID |
| `DataService` (basen for `PortalDataService` og `ProjectDataService`) | 3: konfigurering, feltenes skjemasynlighet (`ShowInEditForm` med flere) | — |
| Ikonhjelperne (`resolveFluentIcon`, `getFluentIcon`, `getFluentIconWithFallback`, `getIconComponentWithFallback`, `isIconAvailable`) | 17: katalognavn og UI Fabric-aliaser (alle peker på katalogen, `CircleFill` fylt), nøkler fra `Object.prototype`, farge/størrelse/klasse, reserven i UI Fabric-fonten, stabile komponentidentiteter | — |
| Statusformene (`statusMark`, `StatusMark`, `StatusGlyph`) | 28, 4 og 7: merket ved statusikonene (`getStatusMark`, `StatusMark`); formen per verdi og seksjon i statusrapportkolonnen (`getStatusShapes`: egne ikoner først, hvert for én farge, og et ikon som tegnes som ikonet til en av formene, også under et UI Fabric-navn (`Asterisk`), holder av den formen; så fargetonen, nøytrale former for andre farger og ulik form for ulike farger så lenge en er ledig), flisens farger med minst 4,5:1 (`getStatusTile`) og fargeklassen (`getStatusColorClass`), alt dette også for en farge skrevet som et fargenavn fra CSS (`green`), og én farge regnet som én uansett hvordan den er skrevet; `StatusGlyph` tegner hver form uten noe som tar fokus, et eget ikon fylt og alene, med jest-axe | — |
| `ListLogger` | 3: feltene, en avvist skriving stopper ikke kalleren | — |
| `withDefaults` og `getDatePickerLocalization` | 4 og 7: standardverdier som React ga dem; ukeregelen fra `minimalDays` eller CLDR-regionen | — |
| Datoer i områdets tidssone (`siteTimeZone`, `pageContext`, `formatDate`, `getDateForExcelExport`, `createSpfiInstance`) | 8, 3, 27, 3 og 4: SharePoints egne overgangsregler (Oslo, New York, Tokyo, Sydney, «siste søndag»), sidekonteksten SPFx gir foran `_spPageContextInfo`, dagen og klokkeslettet områdets lister viser for et område i Oslo, Honolulu og Tokyo, `formatDay` for datovelgerens dag, `formatDayMonth` for dag og måned («3. nov.», med år for et annet år eller når det bes om); kjøretidskontrakten (2) kjører maskinen gjennom fem tidssoner, siden Jest ikke kan flytte den | `project-properties`: en lagret dato formatert for siden og for Excel i fem tidssoner |
| `ListHeader` (fra PortfolioWebParts 8.12.2026) og `sortAlphabetically` | 7 og 3: tittelen, søkefeltet navngitt etter det det søker i, verktøylinjen, feilen i deres sted, tittelen alene, plassholderen mens listen lastes, og kommandolinjen fast bare når den skal; norsk rekkefølge med Æ, Ø og Å etter Z | — (E2E dekker dem gjennom listene) |
| `ListGrid` og `sortItems` (flyttet fra PortfolioWebParts 8.12.2026), `useListGridSort` og `ListGridColumnMenu` | 16, 3, 5 og 3: gruppene, markeringen, kolonnebreddene, kolonnetoppene og forklaringen i dem, og et hode med høyreklikkmeny som sted for fokus; sorteringen etter datatype eller en egen rekkefølge; en liste som sorterer selv (klikk på hodet stigende først, menyens valg, pilen i hodet); menyen med begge sorteringer og breddeendring fra tastaturet | — (E2E dekker dem gjennom porteføljeoversikten og programadministrasjonen) |
| Listelesingen (`fetchListData`, `fetchSingleItem`, `transformListItem`) og feltreglene (`isVisibleListField`, `normalizeViewFieldNames`), fra Dynamisk liste 8.12.2026 | 14 og 2: tom uten listenavn; en kolonne per synlig felt, navngitt og bredde fra kolonnekonfigurasjonen eller feltene, og kolonnene standardvisningen skjuler; valgt visning på ID eller tittel, og alle synlige felt når den ikke kan leses; personer i forespørsler på høyst åtte, flettet på ID; termer på nettstedets språk, også flere og en som er borte fra settet; områdefiltreringen og varselet når feltene mangler; uten kolonnekonfigurasjon; en rad lest på nytt med og uten kolonnene; visningsalias og hvilke felt som vises | — (E2E dekker dem gjennom Dynamisk liste) |
| `filterListItems`, `generateFilters` og `useExportToExcel` (fra Dynamisk liste og porteføljeoversiktene 8.12.2026) | 5, 5 og 4: søket i alle kolonner og filtrene sammen; filtrene en liste tilbyr (verdiene sortert på norsk, personer og oppslag ved navn, ingen for metadata, lang tekst, én verdi eller hundre og flere); eksporten med navn og visning, målingsarket, at den telles, og at en feil, også i radene, gir en toast og telles som feil | — (E2E dekker dem gjennom webdelene) |
| `useListItemActions` (ny, rediger og slett, fra Dynamisk liste 8.12.2026) | 8: et nytt element med skjemaets felt og feltene hvert nytt element får, og ID-en det fikk; en endring med skjemaets felt alene; en lagring som feiler, kastet videre til skjemaet og talt én gang; slettingen spurt om i bibliotekets dialog først, i entall og flertall, så antallet som er slettet og ID-ene; ingenting slettet på «Avbryt» eller Escape; en sletting som feiler, fortalt og talt én gang; ikke noe spørsmål når ingen rad har ID | — (Dynamisk liste skriver ikke i E2E) |
| `DataGridList`, `PeoplePicker`, `FilterPanel`, `Toolbar`, `ProjectTimeline`, `ExcelExportService` | 20, 8, 11, 10, 22, 24 | — (E2E dekker dem gjennom webdelene) |
| Bruksstatistikk (`telemetry`) | 16 filer, 258: porten, kontrakten, batchen og sendingen, at verken feilmeldinger eller nettleserlagring brukes, heartbeaten, områdekoden og testhjelperne; hver løsning teller sine hendelser i egne tester. Se [Bruksstatistikk](bruksstatistikk.md) | Nivåraden på testhuben (`template`). E2E: `tests/smoke/usage-statistics.spec.ts` sjekker batchen på hubens nivå, og hver annen test holder bruksstatistikken i nettleseren |

### Integrasjonstestene

| Fil | Tester | Sjekker |
|---|---|---|
| `harness` | 12, uten tenant | Strengene, AMD-feil, at tjenestene lastes, SPFx-konteksten, språksjekken, sertifikatet, `appOnlyDenied` |
| `html-reporter` | 8, uten tenant | HTML-rapporten fra `src/reporters/html.ts`: treet og statusene, stakken uten roten og Nodes rammer, krok som feilet og `cause`-kjeden, fil som feilet ved lasting, en prosess som døde etter testene og en test som aldri ble ferdig, totalene fra sammendraget, escaping, og at en ødelagt strøm likevel gir en side |
| `reachability` | 3 | Hubens web, søk og termlageret i innloggingsmodusen |
| `portal-data-service` | 2 | Prosjektkolonnene, og at prosjektet finner huben |
| `search` | 4 | Matrisens egenskaper og formater, sider, oppdeling, eget område |
| `term-store` | 3 | Etikettene og reservespråkene, fasetekstene, `getPhases` |
| `project-properties` | 5 (skriver) | Datoer lagret, vist og formatert for siden og Excel i fem tidssoner (områdets sone fra harnessets kontekst), tekst/valg/person, termer |
| `hub` | 5 (2 skriver) | Hubraden, synkroniseringen, ny kolonne i en visning, kolonnekonfigurasjon og innstillinger, program og prosjekter |
| `status-reports` | 1 (skriver) | Kladd i en egen rapportserie, utfylt, lest med personen og slettet |
| `template` | 6 (5 etter full oppgradering) | Installasjonsloggen, fargene for `Status muligheter`, interessentfeltet, programmets `Prosjektloggprodukt` mot `Programleveranser` (hoppes over til `UpgradeAllSitesToLatest.ps1` har lagt den til), matrisenes datakilder, standardvisningen |
| `project-web-parts` | 2 (1 skriver) | ProjectWebParts' synkronisering til huben, og matrisens datakilde på programmet |

### Hull verdt å kjenne til

- **Bare Jest**, uten E2E og integrasjon: Ressursallokering, Idémodul, Prosjektkort, idéutvidelsene, Malpakkekatalog, Oppsett av prosjekt og Oppgradering av prosjekt.
- **Integrasjon, men ingen E2E:** Program aggregeringsoversikt. Matrisene har E2E på statussiden bare der rapporten har usikkerheter, og som webdeler på en side testharnesset legger til (`add-matrix-page`), siden ingen malside har dem.
- **Bare indirekte i E2E:** Siste prosjekter og Prosjektnyheter.
- **Manuelt:** prosjektoppsett (også med en bruker uten skrivetilgang til porteføljeområdet), publisering av statusrapport, idéflyten og å endre fase.
- **Tilgjengelighet (#1788):** `tests/smoke/a11y-baseline.spec.ts` skanner med axe alle PP365-webdeler på sidene i `tests/fixtures/pages.ts`, som er sidene røyktestene åpner, pluss Dynamisk liste. `tests/smoke/a11y-surfaces.spec.ts` åpner panelene, dialogene, menyene og popoverne ingen annen test åpner. Den skanner dem og sjekker at fokus går tilbake når de lukkes med Escape. Statusrapporten i porteføljeoversikten åpnes med Enter, og testen sjekker også at dialogen tar fokus, at Tab går til «Lukk» og lenken og blir i dialogen, at Shift+Tab går rundt til siste kontroll, og at «Lukk» gir fokus tilbake til stripen; forhåndsvisningen under pekeren skal la fokus være og lukkes med Escape. Røyktestene for tiltaksfeltet og «Hent dokumentmal», og flytene for øyeblikksbildet, statusrapporten og programadministrasjonen, skanner flatene de åpner. `tests/smoke/a11y-visual.spec.ts` legger ved målinger og bilder for det visuelle steget: 320 px, tekstavstand og kontrastmodus, og bilder av en celle i statusrapportkolonnen og kolonnetoppen i kontrastmodus. Den feiler ingenting. Skanningene feiler bare for komponentene i `A11Y_BLOCKING`. Resultatet per komponent står i [Tilgjengelighet](tilgjengelighet.md). I Jest gir `pp365-jest-config/lib/axe` det samme for en komponent, brukt i `FieldContainer`, `LoadingSkeleton` og `WebPartTitle`.
- **Utenfor komponentene:** `.tasks/usage-statistics-level.test.js` (49 tester av de rene PowerShell-funksjonene for bruksstatistikk i `Install/Scripts/SharedFunctions.ps1`, kjørt med pwsh over en tabell av scenarier: startnivået ved oppgradering, nivået nettleserne leser, katalogens `telemetryUrl` og oppsummeringen; hoppes over der pwsh mangler), `.tasks/check-channel-ids.test.js` (7 tester, to av dem for at oppgraderingssteget `EnsureFooterExtension.ps1` kjenner bunnteksten til hver kanal i `channels/`), `.tasks/modify-solution-files.test.js` (5 tester: kanal-ID-ene, versjonsstempelet, at bare en kanal med egne ID-er skjuler webdelene, og at `--force` bytter uansett hva `SERVE_CHANNEL` er) og `.tasks/publish-test-report.test.js` (35 tester av testrapportsiden, mot lokale bare repoer: rapport og metadata, én rad per kjøring og forsøk, 7 dager, størrelsesbudsjettet, escaping, antallene, commit uten foreldre, ny runde når den andre jobben pushet først, lengre ventetid og en tydelig melding når rapportrepoet ikke kan nås, ingen publisering til et område som svarer uten innlogging, deploy-nøkkelen på disk, et annet repos mappe og linjen på forsiden, at hver publisering bare endrer og sletter sitt eget, også den første, før grenen finnes, og sammen med publiseringene slik de har vært på `releases/1.15`, i begge rekkefølger, jobbens sammendrag når publiseringen feiler, og at testene aldri venter på ekte), med `npm run test:tasks` (etter `npm run rush:update`: løsningsfilenes test trenger pakkene til `pp365-spfx-tasks`), som pull request-jobben i `ci-build-debug.yml` kjører etter byggingen.
