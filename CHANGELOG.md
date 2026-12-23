# Endringslogg

Sjekk ut [release notes](./releasenotes/1.15.0.md) for høydepunkter og mer detaljert endringslogg for siste hovedversjon.

## 1.16.0 - TBA

### Ny funksjonalitet

- **Ny idémodul.** Hele idéflyten skjer nå i `Idémodul`: å melde inn en idé, sette anbefaling, vurdere ideen på de fem kriteriene, sette beslutning og opprette prosjektdata. Modulen åpner på en startside med egne ideer, alle ideer og køene som venter på behandling, har en oversikt med søk, filtre, gruppering og eksport til Excel, og en idéside som viser fasen ideen er i, statusen med kommentaren, og forrige og neste idé. Områdeadministratorer endrer tekstene og valgene i hver idéprosess i modulens innstillinger, som også kontrollerer at idélisten er satt opp riktig. Se releasenotes for 1.16.0 for detaljer
- Én idéliste per idéprosess: nye installasjoner får listen `Ideer` med innholdstypen `Idé` i stedet for `Idéregistrering` og `Idébehandling`. Listen har egne rettigheter: alle med tilgang til huben kan melde inn ideer og redigere sine egne, og gruppen `Idebehandlere` får det nye tillatelsesnivået `Behandle ideer`, som kan behandle alle ideene
- Nytt skript `Move-IdeasToIdeaList.ps1` i installasjonspakken flytter ideene i en idéprosess fra `Idéregistrering` og `Idébehandling` til én idéliste, med forfattere og datoer. Det sletter ingenting, kan prøves med `-WhatIf` først, og fortsetter der en avbrutt kjøring stoppet. Se [Idémodulen](https://github.com/Puzzlepart/prosjektportalen365/wiki/Idemodulen)
- Personene i `Porteføljeoversikt`, `Aggregert oversikt`, `Prosjektliste`, `Prosjektkort`, `Dynamisk liste` og `Idémodul` kan klikkes for et kort med bilde, stilling, avdeling, e-post, telefon, kontor og leder, og knapper for e-post, chat i Teams og samtale. Kortet åpnes med et klikk, Enter eller mellomrom. Opplysningene hentes fra brukerprofilen i SharePoint først når kortet åpnes, så listen lastes like raskt som før, og det trengs ingen nye tilganger. Personene vises med profilbilde i listen, i en liten størrelse som nettleseren henter etter listen og bare for radene som vises

### Forbedringer

- `Dynamisk liste` har samme tabell og topptekst som hubens lister: tabellen er ett tabulatorstopp med piltaster mellom cellene, kolonneoverskriftene blir stående når radene rulles, Shift-klikk velger flere rader, og tall og datoer sorteres etter verdi. Ny, rediger og slett spør i Prosjektportalens egen dialog i stedet for nettleserens
- Listen under prosjektets tidslinje har fått samme topptekst og tabell som `Dynamisk liste`: søk og filtre på det cellene viser, sortering etter kolonnens type og en kolonnemeny som sorterer begge veier og endrer bredden fra tastaturet. `Slett` spør nå før den sletter, og sier fra hvordan det gikk
- Tabellene i `Hent dokumentmal`, oppsettveiviseren, statusrapportens seksjoner, listevisningen i `Prosjektliste` og dialogen med målinger bruker nå den samme tabellen som hubens lister. Piltastene går mellom avkrysningene, lenkene og kolonneoverskriftene, som i de andre listene, og avkrysningen for en rad malen krever, er deaktivert, så piltastene går forbi den
- Flisene i `Prosjektliste` fordeler seg over hele webdelens bredde, høyst fire på en rad, og kortene blir bredere der det er plass. Søkefeltet og verktøylinjen over dem er de samme som i hubens lister
- Tittelen i listevisningen i `Prosjektliste` har knappen «Åpne prosjektinformasjonspanel» ved siden av seg, som i `Porteføljeoversikt`, og kuttes med «…» før knappen i en smal kolonne
- Fasen i listevisningen i `Prosjektliste` vises som en tag, som i `Porteføljeoversikt`. Et område som venter på oppsett har klokke-taggen fra kortet
- Sorteringsknappen for flisene i `Prosjektliste` står til venstre for visningsvelgeren, så visningsvelgeren ikke flytter seg når du bytter mellom fliser og liste
- Et område som venter på oppsett har knappen «Fullfør oppsett» i listevisningen i `Prosjektliste`, der et prosjekt har hurtigmenyen
- Oppsettveiviseren er 50 % bredere, så beskrivelsene får mer plass, og fanene «Prosjekttillegg» og «Standardinnhold» har kolonnemenyen fra de andre listene (sortering og kolonnebredde). «Standardinnhold» har fått kolonnen «Innholdstype» (Listeinnhold, Planneroppgaver eller Tidslinjeelementer), som listen kan grupperes etter. Begge fanene viser i kolonnen «Angitt i mal» om malen har satt innholdet eller tillegget i Maloppsett. Låsen ved det malen krever, er fylt og i merkefargen. I et lavt eller smalt vindu kan alt i veiviseren rulles fram, også ved 400 % zoom. Meldingen om hva malen inneholder konfigurasjon for, er fjernet: fanene viser hvor mange som er valgt, og «Angitt i mal» hva malen har satt. «Standardinnhold» er nå den første fanen, og den som er åpen når veiviseren starter
- Oppsettveiviseren viser prosjektdata som er funnet for prosjektet, i en egen fane «Prosjektdata», slik `Prosjektinformasjon` viser egenskapene til et prosjekt. Meldingen «Prosjektdata funnet» står nå over fanene og peker på fanen. Fanen og skjemaet viser feltene i elementets innholdstype. Den som har tilgang til å redigere prosjektdataene, kan gjøre det fra fanen, og endringene blir med inn i prosjektinformasjonen når området settes opp. Veiviseren sier fra når den valgte malen har en innholdstype uten noen av feltene som er fylt ut, og hvilke verdier som da ikke blir med, og når prosjektdataene ikke blir brukt fordi det ikke legges på en mal
- Listene i «Hent dokumentmal» er som de andre listene: søk øverst, kolonnemeny på klikk med sortering og (for malene) gruppering, og firkantede avmerkingsbokser også der bare én mappe kan velges. Malene har fått kolonnen «Type» (Word-dokument, Excel-arbeidsbok, Mappe og så videre) og filtre på type og fase
- I kolonnemenyen i alle lister tar et nytt klikk på sorteringen som gjelder (for eksempel «A til Å») bort sorteringen, og listen går tilbake til rekkefølgen den åpnet med
- Tabellene i seksjonene i `Prosjektstatus` har fått kolonnemenyen fra de andre listene: sortering, gruppering og kolonnebredde. Tall og datoer sorteres etter verdi
- Feltene for ideer og idéprosesser har fått nye beskrivelser, som forklarer hva som skal fylles ut, i stedet for å gjenta tittelen. Kriteriene i vurderingen sier hvor mange poeng de gir, og de beregnede feltene hvordan verdien blir til
- Listen i `Administrasjon av underområder` og i dialogen «Legg til underområder» har fått kolonnemenyen fra de andre listene: sortering begge veier og kolonnebredde
- Et klikk på en kolonneoverskrift i `Dynamisk liste` og i tidslinjelisten i `Prosjekttidslinje` åpner kolonnemenyen, som i `Porteføljeoversikt`, og begge listene kan grupperes etter en kolonne fra menyen. En kolonne i `Dynamisk liste` kan grupperes når «Kan grupperes» er satt i Prosjektinnholdskolonner, ellers når felttypen har verdier som går igjen (tekst, valg, oppslag, person og term)
- Listevisningen i `Prosjektliste` har fått kolonnemenyen fra `Porteføljeoversikt`: et klikk på en kolonneoverskrift sorterer begge veier, grupperer etter fase, personene eller de to feltene, og endrer bredden fra tastaturet
- Kolonnemenyen er den samme i alle lister. Sorteringen heter etter kolonnens type, som i SharePoints egne lister («A til Å», «Minste til største», «Eldste til nyeste»), og menyen viser med en hake hvilken sortering og gruppering som gjelder. `Porteføljeoversikt` har fått «Vis eller skjul kolonner» i kolonnemenyen, som `Aggregert oversikt` har
- «Legg til kolonne» og «Vis eller skjul kolonner» ligger i den nye knappen «Handlinger» i verktøylinjen i `Porteføljeoversikt` og `Aggregert oversikt`, mellom visningsvelgeren og filteret, i stedet for i kolonnen «Legg til kolonne» til slutt i listen. Knappen vises for dem som kan endre kolonnene i visningen. Under «Kolonneinnstillinger» i kolonnemenyen står de to i samme rekkefølge
- Kolonnen listen er gruppert etter, er merket i kolonneoverskriften: navnet står i en tag med grupperingsikonet foran, og skjermlesere får vite at listen er gruppert etter kolonnen
- En tom celle er tom i alle lister. `Dynamisk liste` viste «-» der en verdi manglet; visningen av ett element viser fortsatt «-» for et felt uten verdi
- Tekstfelt med flere linjer er like i alle skjemaer, paneler og dialoger. De viser to linjer, åpner seg til kolonnens eget antall linjer («Antall linjer for redigering» i listeinnstillingene) mens de er i bruk, vokser med teksten, og kan dras høyere eller lavere i hjørnet. Når du går ut av feltet, går det tilbake til to linjer, eller så høyt som teksten trenger. Høyden glir mykt begge veier, unntatt for den som har slått av animasjoner. Kolonnene i malen som ikke hadde et antall, har fått tre linjer (SharePoints standard er seks). Feltene for JSON i `Prosjektliste` og for iframe-innhold i `Dynamisk liste`, i innstillingene for webdelene, er de samme
- Siden `Konfigurasjon` på porteføljeområdet har fått `Malpakkekatalog` som eget element. Lenken åpner katalogen direkte, uten at man må finne knappen på listen `Maloppsett`
- Siden `Konfigurasjon` lenker nå til `Grupper på området` og `Termlagringsbehandling`, to av SharePoints egne sider som mange lette etter. `Grupper på området` erstatter `Porteføljeinnsyn`, som gikk til samme side. Termlageret åpnes i en ny fane
- Lenkene på siden `Konfigurasjon` er gruppert på nytt: `Standardinnhold`, `Hjelp og lenker`, `Porteføljedata` og `Innstillinger og drift` erstatter `Lister og bibliotek`, `Konfigurasjon`, `Prosjektdata` og `Avansert`. `Idékonfigurasjon` ligger nå under `Idémodul`, `Tidslinjekonfigurasjon` under `Kolonner og visninger`, og `Ressursallokering` og `Arkiveringslogg` har fått lenker

### Fjernet

- Listekommandoene «Sett anbefaling», «Gå til behandling» og «Opprett prosjektdata» i `Idéregistrering` og `Idébehandling`. Idémodulen gjør jobben deres, og oppgraderingen fjerner kommandoene fra huben

### Feilrettinger

- Rettet en feil hvor tekst i hubens lister ble sortert med «Å» foran «Æ» og «Ø». Listene, og kortene i `Prosjektliste`, følger nå norsk alfabet
- Rettet en feil hvor listevisningen i `Prosjektliste` hadde fast bredde og gikk forbi kanten av en smalere webdel. Den følger nå webdelens bredde, og ruller sidelengs der kolonnene ikke får plass
- Rettet en feil hvor «Legg til kolonne» i kolonnemenyen i `Porteføljeoversikt` kunne velges i en programvisning, der kolonnen «Legg til kolonne» stenger den, og hvor «Vis eller skjul kolonner» i kolonnemenyen i `Aggregert oversikt` var åpen også for den som ikke kan endre kolonnene
- Rettet en feil hvor verktøylinjen over listene hadde en tom verktøylinje ved siden av, som skjermlesere leste opp
- Rettet en feil hvor tooltipen til hurtigmenyen i listevisningen i `Prosjektliste` ikke ble vist
- Rettet en feil hvor en verktøylinje med bare knapper til høyre fikk dobbelt mellomrom før knappene og et tomt felt etter dem (filterknappen i «Hent dokumentmal»)
- Rettet en feil hvor «+N» for stikkordene som ikke fikk plass, forsvant når kolonnen ble smal. Den vises nå uansett bredde, i alle lister og på prosjektkortene
- Rettet en feil i `Dynamisk liste` hvor linjeskiftene i lange tekster forsvant når ett element ble vist alene
- Rettet en feil i `Dynamisk liste` hvor flere personer i samme felt ble vist som én person, og hvor et filter på én verdi ikke fant radene som hadde flere verdier i feltet
- Rettet en feil hvor ikonene i kolonnemenyen ikke sto på linje: sorteringen og grupperingen sto lenger inn enn «Endre kolonnebredde» og «Kolonneinnstillinger»
- Rettet en feil hvor «Endre kolonnebredde» manglet i kolonnemenyen i `Aggregert oversikt`, også i program, så bredden bare kunne endres med musen
- Rettet en feil hvor piltastene ikke flyttet mellom valgene i undermenyene i kolonnemenyen («Kolonneinnstillinger», «Egendefinert sortering»), og hvor en skjermleser ikke fikk vite at undermenyen var en meny
- Rettet en feil i oppsettveiviseren hvor malvelgeren var åpen for endring når området var bestilt med en mal som er skjult i `Maloppsett`. Brukeren kunne tømme feltet og fikk ikke valgt malen igjen. Malen vises nå som eneste valg og er låst, og den kan velges når oppsettveiviseren kjøres på nytt på området. Skjulte maler vises fortsatt ikke på andre områder
- Rettet en feil i `Fasevelger` hvor visningen «Gjeldende fase» i dokumentbiblioteket ikke ble filtrert på den nye fasen etter et fasebytte. Det gjaldt norske og engelske prosjekter og programmer satt opp med 1.12.0 til 1.15.1. Etter oppgraderingen blir visningen riktig ved neste fasebytte

### Merk

- Oppgraderingen flytter ingen ideer. På oppgraderte huber blir `Idéregistrering` og `Idébehandling` stående med ideene sine, uten listekommandoene, og idémodulen viser idéprosessen som ikke flyttet til ideene er flyttet. Kjør `Move-IdeasToIdeaList.ps1` rett etter oppgraderingen. Oppgraderingen skriver ut kommandoen for hver idéprosess som ikke er flyttet
- En idé som ikke er vurdert på alle de fem kriteriene, har prioriteringen «Ikke satt», også i de gamle listene. Delvis vurderte ideer får derfor ny prioritering ved oppgradering
- Siden `Konfigurasjon` lenker til `Ideer` og `Idékonfigurasjon` under `Idémodul`, ikke lenger til de gamle listene. `Prosjektdata` ligger under `Porteføljedata`
- `Idékonfigurasjon` overskrives ikke lenger ved oppgradering: tekstene og valgene administratorene har satt, blir stående

---

## 1.15.1 - 23.12.2026

### Ny funksjonalitet

- `Prosjektliste` viser områder som venter på prosjektoppsett. Områder brukeren eier som er opprettet for et prosjekt, men der oppsettet ikke er kjørt, vises først under `Mine prosjekter` med merket «Venter på oppsett» og knappen «Fullfør oppsett». Områdene hentes fra brukerens grupper i Microsoft Graph, så de vises før søkeindeksen kjenner dem, og krever ingen nye tilganger. Ny egenskap `Vis prosjekter som venter på oppsett (dager tilbake)` (standard 60, 0 slår av) [#1807](https://github.com/Puzzlepart/prosjektportalen365/pull/1807)

### Forbedringer

- `sp-js-provisioning` er oppgradert til 1.6.2. En prosjektmal eller malpakke kan nå aktivere en funksjon på områdesamlingen med `"scope": "site"` i `Features`. En funksjon SharePoint avviser, stopper ikke lenger oppsettet eller importen: den står som feil i loggen, og oppsettet fullføres med advarsler. Malpakker som bruker `"scope": "site"`, krever 1.15.1
- `CleanupProsjektportalenInstall.ps1` beholder nå huben og prosjektområdene som standard. Skriptet fjerner appene (også installasjonen på huben), områdedesignene, site scriptene og søkekonfigurasjonen, og gir huben en ny forside med webdelen `Områder`, som viser områdene i huben. Prosjektområdene røres ikke, og termgruppen `Prosjektportalen` beholdes. Med den nye parameteren `-FullRemoval` slettes også prosjektområdene, huben og termgruppen, etter en tydelig advarsel og en bekreftelse der hubens adresse må skrives inn
- Ny parameter `-PurgeDeletedSites` i `CleanupProsjektportalenInstall.ps1`, sammen med `-FullRemoval`, sletter de slettede områdene fra papirkurven i SharePoint, slik at adressene kan brukes igjen med en gang. Uten parameteren skriver skriptet ut kommandoene som gjør det senere
- `Setup-PPAssistant.ps1 -ProvisionFoundry` setter nå et budsjettvarsel i Azure Cost Management på Foundry-ressursen: 1000 per måned i abonnementets faktureringsvaluta, med e-post ved 50, 80 og 100 prosent og når prognosen passerer 100 prosent. Beløpet settes med `-FoundryBudget`, mottakerne med `-FoundryBudgetEmail`, og `-NoFoundryBudget` dropper varselet. Et budsjett er et varsel, ikke et tak: Azure stopper ikke forbruket [#1801](https://github.com/Puzzlepart/prosjektportalen365/pull/1801)

### Feilrettinger

- Rettet en feil hvor oppgraderingen av en hub fra før 1.8.2 stoppet med «Term ID … is already present in termstore» når en annen hub i samme tenant allerede var oppgradert. Oppgraderingsmalen 1.8.1 hoppes nå over når termsettet «FNs bærekraftsmål» finnes i termlageret
- Rettet en feil hvor søkefeltet i `Prosjektliste` på forsiden var smalt, uansett bredde, og kuttet teksten sin. Det fyller nå raden ved siden av verktøylinjen, over hele webdelens bredde
- Rettet en feil i oppsettveiviseren hvor oppsettet av et nytt prosjektområde noen ganger stoppet med at listen «Project Extensions» ikke finnes på huben. Feilen kom når siden ble vist på et annet språk enn områdets. Oppsettet sjekker nå språket før det starter, laster siden på nytt én gang om nødvendig, og sier fra med en egen melding hvis siden fortsatt er på et annet språk [#1808](https://github.com/Puzzlepart/prosjektportalen365/pull/1808)
- Rettet en feil i oppsettveiviseren hvor bøttene i planen i Planner kom i alfabetisk rekkefølge. De kommer nå i rekkefølgen til oppgavene i `Planneroppgaver` (`GtSortOrder`), slik at fasene står i riktig rekkefølge når tavlen grupperes etter bøtte [#1810](https://github.com/Puzzlepart/prosjektportalen365/pull/1810)
- Rettet en feil i oppsettveiviseren hvor et norsk område knyttet til en engelsk hub ikke ble avvist, og oppsettet stoppet med at listen «Prosjekttillegg» ikke finnes på huben. Området får nå meldingen om at språket må være det samme som på hubområdet, og meldingen sier ikke lenger at området må være norsk [#1808](https://github.com/Puzzlepart/prosjektportalen365/pull/1808)
- Rettet en feil i `Rediger prosjektinformasjon` hvor termvelgeren og forslagene til et termfelt, for eksempel `Tjenesteområde`, åpnet seg bak panelet [#1811](https://github.com/Puzzlepart/prosjektportalen365/pull/1811)
- Rettet en feil hvor `Gå til maloppsett` i dialogen «Prosjektet er allerede satt opp» startet oppsettet uten å fjerne alternative språk og uten språksjekken, slik at oppsettet kunne stoppe med at en liste ikke finnes på huben [#1808](https://github.com/Puzzlepart/prosjektportalen365/pull/1808)
- Rettet en feil i `Prosjektinformasjon` hvor oppsummeringen av en prosjektstatus ikke lenger ble vist når pekeren ble holdt over et statusikon eller en forkortet kommentar, eller når de fikk fokus. Feilen kom i 1.15.0 [#1814](https://github.com/Puzzlepart/prosjektportalen365/issues/1814)
- Rettet en feil i oppsettveiviseren hvor et engelsk område som ennå ikke var koblet til en hub, fikk «Unexpected token '<' … is not valid JSON» i stedet for advarselen om at området ikke er koblet til et hubområde [#1808](https://github.com/Puzzlepart/prosjektportalen365/pull/1808)
- Rettet en feil hvor `UpgradeAllSitesToLatest.ps1` hoppet over oppgraderingen til `Interessentgrupper` på prosjektområdene når huben allerede hadde 1.14.0 eller nyere installert, for eksempel når skriptet ikke ble kjørt ved oppgraderingen til 1.14.0. Steget kjører nå på alle områder der `Interessentregister` mangler feltet `GtStakeholderGroups` eller fortsatt viser et av de gamle feltene, og hopper over områder som er ferdig oppgradert [#1742](https://github.com/Puzzlepart/prosjektportalen365/issues/1742)
- Rettet en feil hvor `UpgradeAllSitesToLatest.ps1` avbrøt hele kjøringen ved første låste prosjektområde i huben (`ReadOnly`, `NoAccess` eller `NoAdditions`, typisk arkiverte prosjekter) med «Attempted to perform an unauthorized operation». Låste områder hoppes nå over og ligger urørt. Feiler tilgangen eller et oppgraderingssteg på et område, går kjøringen videre med områdets øvrige steg og med de neste områdene, og skriptet avslutter med en oppsummering av hvor mange områder som ble oppgradert, og hvilke som ble hoppet over eller feilet, med årsak. I CI feiler kjøringen når et område feilet, men ikke når det bare var låst [#1813](https://github.com/Puzzlepart/prosjektportalen365/pull/1813)
- Rettet en feil hvor et område som ikke er koblet til et hubområde, fikk en tilfeldig adresse fra søk lagret som hubområde i nettleseren i ett år, slik at webdeler og utvidelser lette etter hubens lister på feil sted. Slike områder slår ikke lenger opp noe hubområde, og en adresse som er lagret fra før, fjernes [#1808](https://github.com/Puzzlepart/prosjektportalen365/pull/1808)
- Rettet en feil i `CleanupProsjektportalenInstall.ps1` hvor områdedesignet og site scriptene fra en engelsk installasjon ble liggende igjen, og det samme gjaldt site scriptene som ikke lenger brukes etter oppgradering til 1.14.0 eller nyere (innholdstypene, `Upgrade extension`, `TemplateSelectorCommandSet` og `Footer`). Skriptet sletter nå områdedesign og site scripts for begge språk og alle kanaler, også et områdedesign med eget navn når huben bruker det. Med `-FullRemoval` slettes også en hub som ikke er koblet til en Microsoft 365-gruppe, og meldingene om prosjektområdene viser riktig adresse
- Rettet en feil hvor `Install.ps1` og `UpgradeAllSitesToLatest.ps1` ikke fikk lagt ved loggfilen på oppføringen i `Installasjonslogg` når skriptet ble kjørt med PnP.PowerShell 3.5.0 (`-SkipLoadingBundle`), og `Install.ps1` da feilaktig meldte «Installation log list not found». Advarselen sier nå hva som faktisk feilet
- Rettet en feil hvor `Nytteoversikt` på sider opprettet før 1.14 bare viste tittelkolonnen etter at huben var oppgradert, og listet nyttevirkninger, måleindikatorer og oppfølginger som løse rader. Det gjaldt prosjekter, programmer og overordnede prosjekter, og hubens egen side `Gevinstoversikt.aspx`. Oppgraderingen flyttet standardkolonnene til kategorien «Nytteoversikt», mens sidene og datakildene deres fortsatt har «Gevinstoversikt». Webdelen regner nå de to navnene som samme kategori, så sidene virker igjen uten at noe endres på området, også på låste områder. Kolonner og visninger virksomheten selv har laget i kategorien «Gevinstoversikt», vises også i webdeler med «Nytteoversikt» [#1827](https://github.com/Puzzlepart/prosjektportalen365/pull/1827)
- Rettet en feil hvor hubens menypunkt «Gevinstoversikt» fortsatt pekte på den gamle siden `Gevinstoversikt.aspx` etter oppgradering til 1.14.0 eller nyere. Oppgraderingen gir nå menypunktet tittelen «Nytteoversikt» og lar det peke på `Nytteoversikt.aspx`, også på huber som allerede er oppgradert. Et menypunkt med egen tittel eller adresse røres ikke, og den gamle siden blir liggende [#1827](https://github.com/Puzzlepart/prosjektportalen365/pull/1827)
- Rettet en feil i `UpgradeAllSitesToLatest.ps1 -GevinstTilNytte` hvor menypunktene «Gevinstoversikt», «Gevinstanalyse og gevinstrealiseringsplan» og «Gevinstoppfølging» (og de engelske titlene) aldri fikk nye titler. Steget kalte `Set-PnPNavigationNode`, som ikke finnes i PnP.PowerShell 3.2.0 som følger med pakken, og skrev bare «Failed to retitle navigation nodes». Titlene settes nå direkte på menypunktet, også på undernivåene der analyse- og oppfølgingspunktene ligger. Listene «Gevinstanalyse og gevinstrealiseringsplan» og «Gevinstoppfølging» og feltene deres fikk heller ikke nye titler på prosjektområder opprettet før 1.14: steget lette etter listene på den nye URL-en, og finner dem nå også på den gamle. Menypunktet «Gevinstarbeid» blir «Nyttearbeid». Har du kjørt `-GevinstTilNytte` med en tidligere pakke, kjør `UpgradeAllSitesToLatest.ps1` på nytt med samme bryter: `Install.ps1` kjører ikke dette steget [#1824](https://github.com/Puzzlepart/prosjektportalen365/pull/1824)
- Rettet en feil i `UpgradeAllSitesToLatest.ps1 -GevinstTilNytte` hvor flere tekster på prosjektområder opprettet før 1.14 ble stående med gevinst: oppslagsfeltene «Gevinst» og «Gevinst-ID» i `Måleindikatorer` (steget lette etter dem i feil liste), «Gevinstansvarlig» i `Prosjektegenskaper`, hjelpetekstene på feltene, visningen «Etter gevinsttype», innholdstypene «Gevinst» og «Gevinstoppfølging» og menypunktet «Gevinster» på programmer og overordnede prosjekter. Som før endres bare tekster som er standardverdien fra en tidligere versjon, på norsk og engelsk. Gevinstsidene (sidetittelen og webdelens tittel og visninger) endres ikke [#1824](https://github.com/Puzzlepart/prosjektportalen365/pull/1824)
- Rettet en feil hvor `Install.ps1` avbrøt installasjonen eller oppgraderingen når SharePoint avviste ett enkelt dokument i `Malbibliotek` med «Filen … er endret av …». Innholdsmalen legges nå på opptil tre ganger, slik porteføljemalen allerede gjør
- Rettet en feil hvor en oppgradering fra før 1.14.0 som stoppet underveis og ble kjørt på nytt, ga doble rader i `Listeinnhold`: «Fasesjekkpunkter (tidligere)» og «Planneroppgaver (tidligere)» sto to ganger i oppsettveiviseren. En ny kjøring lar nå radene fra den forrige stå, og oppgraderingen legger overflødige kopier i papirkurven. Kopier som en prosjektmal bruker, eller som er endret, blir stående med en advarsel
- Rettet en feil hvor siden og menypunktet `Porteføljeinnsikt` ble stående på norske installasjoner fra før 1.13.0, og menypunktet åpnet en tom side. Oppgraderingen til 1.13.0 skulle fjerne dem, men lette etter siden på feil navn. De fjernes nå ved neste oppgradering, også på installasjoner som alt er på 1.13 eller nyere, og siden legges i papirkurven. En side som har fått annet innhold, blir stående med en advarsel
- Rettet en feil hvor fem kolonner i `Prosjektinnholdskolonner` beholdt titler med gevinst etter oppgradering til 1.14 eller nyere, blant annet «Forutsetninger for gevinstoppnåelse» i `Nytteoversikt` og «Mulige gevinster» fra idémodulen. Bare titler som er standardverdien fra en tidligere versjon endres

### Merk

- `CleanupProsjektportalenInstall.ps1` sletter ikke lenger prosjektområdene, huben og termgruppen uten `-FullRemoval`. Rutiner som kjører skriptet for å slette alt, må legge til parameteren

---

## 1.15.0 - 19.11.2026

### Ny funksjonalitet

- **Multirapportering av prosjektstatus.** Et prosjekt kan ha flere parallelle rapporteringsserier («delprosjekter») i tillegg til hovedrapporteringen, uten nye felter eller oppgraderingssteg. Se releasenotes for 1.15.0 for detaljer
- **Risiko- og mulighetsmatrise for program og overordnede prosjekter.** Matrisene aggregerer usikkerhetselementer fra underprosjektene, automatisk på program og overordnede prosjekter. Se releasenotes for 1.15.0 for detaljer
- **Minimum lesetilganger på hub.** Ny SharePoint-gruppe som gir eksterne og andre lesetilgang til det prosjektene trenger fra huben, uten tilgang til selve huben. Se releasenotes for 1.15.0 for detaljer
- **Bruksstatistikk til Prosjektportalen-teamet.** Ny global innstilling `UsageStatisticsLevel` i `Globale innstillinger` bestemmer hvor mye bruksstatistikk nettleserne sender (0 = av, 1 = grunnleggende, 2 = standard, 3 = utvidet). Brukere, navn, e-postadresser, innhold og prosjektområdenes adresser sendes aldri. Nye huber får 3. Ved oppgradering får en hub uten innstillingen 0 hvis statistikken for malpakkekatalogen var slått av, ellers 3, og en innstilling som finnes, endres ikke. Hendelser fra malpakkekatalogen sendes nå bare på nivå 2 og 3, og `CatalogTelemetryEnabled` = 0 stopper all bruksstatistikk. `Install.ps1` har ny parameter `-UsageStatisticsLevel` (`Off`, `Basic`, `Standard`, `Extended`), og `-SkipPingback` gjelder fortsatt bare installasjonsmeldingen. Se releasenotes for 1.15.0 og [Bruksstatistikk](https://github.com/Puzzlepart/prosjektportalen365/wiki/Bruksstatistikk)
- Ny egenskap `Vis tittel` i `Risikomatrise` og `Mulighetsmatrise`
- Ny egenskap `Ekskluderte seksjoner` i `Prosjektstatus` for å skjule seksjoner på enkeltprosjekter
- `Prosjektinformasjon` kan vise FN-bærekraftsmål som ikoner (av som standard) [#1230](https://github.com/Puzzlepart/prosjektportalen365/issues/1230)
- Ny egenskap `Minimum antall tegn i kommentar på sjekkpunkt` i `Fasevelger` (0–20 tegn, standard 4 som før)

### Forbedringer

- Tittelen i `Porteføljeoversikt` og `Aggregert oversikt`, også programvariantene, vises nå i kommandolinjen til venstre for søkefeltet for å spare vertikal plass. `Prosjekttidslinje`, `Programtidslinje` og `Ressursallokering` har tilsvarende kompakt tittel sammen med handlingene sine. Når plassen blir trang, gir visningsvelgeren plass først: teksten forkortes til bare ikonet står igjen, før tittel og søkefelt brytes. Det gjelder også `Dynamisk liste` og visningsmodusen i `Prosjektliste`
- **Modernisert teknisk grunnmur (ingen funksjonell endring tilsiktet).** SPFx 1.24 med Heft, Node 26, PnPjs 4.21, React 18, Fluent UI v9 og automatiske tester i hvert bygg og mot testmiljøet. Bygging fra kildekode krever Node 26. Se releasenotes for 1.15.0 for detaljer
- **Tryggere ny kjøring av oppsettveiviseren og import av malpakker.** Med `sp-js-provisioning` 1.6.1 tømmes ikke lenger kolonner, det administratorer har satt, beholdes, og en kolonne SharePoint avviser, en innholdstype som viser til en kolonne som mangler, eller en fil som feiler, stopper ikke lenger oppsettet eller importen. En ny kjøring skriver bare det som er endret, og et oppsett som stoppet underveis, kan fullføres ved å kjøre veiviseren på nytt. Malpakker med filer og områdeegenskaper kan importeres. Se releasenotes for 1.15.0 for detaljer
- **Universell utforming.** Webdelene og utvidelsene er gjennomgått mot WCAG 2.1 AA og er langt bedre å bruke med tastatur og skjermleser. Synlige endringer: tidslinjesøyler i lys tone med kant, nye farger i fasevelgeren, kolonnen `Statusrapport` i `Porteføljeoversikt` som en stripe med fliser og et formmerke ved statusikonene i `Prosjektstatus` og `Prosjektinformasjon`. Se releasenotes for 1.15.0 for detaljer [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Oppsettveiviseren og `Malpakkekatalog` viser feil fra provisjoneringen i den avanserte loggen og avslutter med en advarsel i stedet for å melde at alt gikk bra
- Har et valgt prosjekttillegg sin egen meny, legges ikke malens meny på i tillegg
- Kompatibilitetssjekken i `Malpakkekatalog` beskriver hva importen faktisk gjør med kolonner som finnes fra før
- `Rediger kolonne` og `Legg til kolonne` i `Porteføljeoversikt` og `Aggregert oversikt` er tilgjengelige for områdeadministratorer, og i `Porteføljeoversikt` for den som opprettet visningen
- Flere webdeler laster mindre JavaScript: `Porteføljeoversikt` og `Aggregert oversikt` om lag 25 %, `Prosjektliste` og `Prosjektkort` om lag 35 % og `Prosjekttidslinje` om lag 70 %
- Oppsettveiviseren sorterer maler, utvidelser og listeinnhold alfabetisk
- Et prosjekt som mangler i `Prosjekter` på huben, registreres neste gang noen med skrivetilgang lagrer prosjektinformasjon eller endrer fase, og `Prosjektinformasjon` sier fra når synkroniseringen feiler [#1794](https://github.com/Puzzlepart/prosjektportalen365/pull/1794)
- Prosjektinformasjonspanelet i `Porteføljeoversikt` viser prosjektnavnet øverst
- `Aggregert oversikt` beholder grupperingen når du sorterer, som `Porteføljeoversikt`
- `Administrasjon av underområder` og `Legg til underområder` bruker samme liste som `Porteføljeoversikt`, gruppert per hub og med fase og opprettelsesdato
- PP Assistenten kan kopiere rapporter som formatert tekst til Word, Outlook og Teams
- Ikonene i `Prosjektstatus`, `Porteføljeoversikt` og de aggregerte oversiktene er Fluent UI-ikoner; gamle UI Fabric-navn virker uendret [#1287](https://github.com/Puzzlepart/prosjektportalen365/issues/1287)
- `Åpne øyeblikksbilde` i `Prosjektstatus` viser øyeblikksbildet i fullvindu med fullskjerm og lenke til bildet, og nye øyeblikksbilder er skarpere. Kan slås av med `Åpne øyeblikksbilde i fullvindu`
- Planner-tiltakene og `Hent dokumentmal` bruker samme meldinger, datovelger, personvelger og knapperad som resten av løsningen [#1319](https://github.com/Puzzlepart/prosjektportalen365/issues/1319)
- Prosjektområdet finner huben også når brukeren bare har tilgang til enkelte lister der, og et avslag fra én liste gjør ikke lenger hele huben utilgjengelig
- `Fasevelger` sier fra når arkiveringen ikke kunne føres i `Arkiveringslogg`
- Kolonnene i `Porteføljeoversikt` starter på standardbredden fra `Prosjektkolonner`, som i `Aggregert oversikt`, i stedet for på minimumsbredden. Feltet heter nå «Standard bredde» (før «Maks bredde») og kan endres i kolonneskjemaet i begge webdelene
- Kolonnebredden i `Porteføljeoversikt` og `Aggregert oversikt` kan endres med tastaturet: velg «Endre kolonnebredde» i kolonnemenyen og bruk piltastene [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Kolonnen `Statusrapport` i `Porteføljeoversikt` viser siste statusrapport som en stripe med én flis per statusseksjon, på samme plass i hver rad, og forkortelser i kolonnetoppen viser hvilken seksjon hver flis er. Formen på flisen viser statusen, ikke bare fargen. Når pekeren hviler på stripen, vises en forhåndsvisning (kan slås av med «Vis detaljer når pekeren hviler på stripen» på kolonnen), og klikk, Enter eller mellomrom åpner rapporten med kommentarene og lenke til den [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)

### Fjernet

- Fjernet utdaterte oppgraderingssteg til og med versjon 1.5.0 og den tilhørende taksonomimalen

### Feilrettinger

- `UpgradeAllSitesToLatest.ps1` legger `Footer`-utvidelsen og feltet `Prosjektadministrasjonsroller` på alle prosjektområder som mangler dem, uansett hvilken versjon det oppgraderes fra, og fjerner den utgåtte `Hjelpeinnhold`-utvidelsen. Områder opprettet med `Overordnet mal` får `Footer` igjen (falt bort i 1.14.0)
- Rettet en feil hvor `UpgradeAllSitesToLatest.ps1` hoppet over prosjektområdene på engelske installasjoner, også i oppgraderingen til `Interessentgrupper` fra 1.14.0
- Rettet en feil hvor `UpgradeAllSitesToLatest.ps1` stoppet ved første prosjektområde når det ble kjørt med sertifikat
- Rettet en feil hvor `Install.ps1` lagret sertifikatet fra `-CertificateBase64Encoded` i klartekst i `Installasjonslogg`
- Rettet en feil i `Programmal` hvor `Prosjektloggprodukt` i `Prosjektlogg` slo opp i `Prosjektleveranser`, som programområder ikke har. Oppgraderingen legger kolonnen til på eksisterende programområder
- Rettet en feil hvor fargene for `Status muligheter` aldri ble brukt, og Høy ble vist rødt som for risiko. Oppgraderingen retter radene i `Prosjektkolonnekonfigurasjon`
- Rettet en feil i oppsettveiviseren hvor oppsettet stoppet med «Access is denied» når brukeren manglet skrivetilgang til `Prosjekter` på huben. Oppsettet fullføres nå med en advarsel om at prosjektet ikke er registrert [#1794](https://github.com/Puzzlepart/prosjektportalen365/pull/1794)
- `Kjør oppsettveiviser` og `Gjør om til overordnet prosjekt` legger tilbake menypunktene eierne har lagt til selv, og viser feilen når oppsettet ikke kan startes i stedet for at «Vennligst vent» blir stående
- Rettet en feil hvor `Kjør oppsettveiviser` la til standardinnhold prosjektet allerede hadde, på nytt (for eksempel 126 i stedet for 63 sjekkpunkter), også fra skymaler. Innhold som er lagt til, er nå merket «Lagt til»
- Rettet en feil hvor et prosjektoppsett som stoppet underveis, for eksempel fordi SharePoint strupet kallene, ikke kunne fullføres med `Kjør oppsettveiviser`: menyen ble avvist fordi en side oppsettet hadde laget, ikke var publisert. Siden publiseres nå ved neste kjøring
- Rettet en feil hvor prosjektoppsett som ble startet samtidig, kunne stoppe med `[406]` rett etter at en side var publisert
- Rettet en feil hvor radene i listeinnholdet mistet termen i en taksonomikolonne når kolonnen fulgte med en innholdstype med et annet termsett enn malen angir, for eksempel fasen i alle radene i `Fasesjekkliste Vei` ved import av malpakken Veiprosjekt. En term SharePoint ikke lagrer, står nå som feil i loggen
- Rettet en feil hvor et prosjekt fra en importert malpakke bare fikk Standardmal: pakkens egen prosjektmal ble aldri lagt på. Den legges nå oppå Standardmal, som pakkene er skrevet for
- Rettet en feil hvor en skymal la pakkens prosjektmal på alene, uten Standardmal, så listene manglet innholdstypene de binder (med Enkel prosjektmal 90 feil og en tom fasesjekkliste). Standardmal legges nå på først og pakkens mal oppå
- Rettet en feil hvor `Kjør oppsettveiviser` med «Ikke legg på mal på området» ga prosjektet malen «Ingen mal» og bare de nye tilleggene, og gjorde et program eller overordnet prosjekt til et vanlig prosjekt. Prosjektet beholder nå malen og statusen sin, og de nye tilleggene legges til
- Rettet en feil hvor `Kjør oppsettveiviser` og `Gjør om til overordnet prosjekt` ikke startet på områder med et annet språk enn norsk (siden 1.12.0)
- Rettet en feil i den engelske prosjektmalen hvor oppsettet stoppet ved menyen (siden 1.14.0)
- Rettet feil i meldingene fra oppsettveiviseren: feil fra provisjoneringen ble vist som «[object Object]», forklaringen om hubtilkobling viste HTML-koder, og avbrudd og telleren hadde feil tekst
- Rettet en feil i `Fasevelger` hvor faseendringen stoppet når huben ikke kunne oppdateres. Fasen lagres nå på prosjektet, og en advarsel viser årsaken [#1794](https://github.com/Puzzlepart/prosjektportalen365/pull/1794)
- Rettet en feil hvor `Endre til denne fasen` feilet på prosjekter uten et element i `Prosjektegenskaper`
- Rettet feil i `Fasevelger` hvor dialogen for `Endre til denne fasen` husket forrige gang den var åpen, og feil ved henting av faser eller faseendring ikke ble vist
- Sammenslått visning i `Porteføljeoversikt` sier fra når en hub ikke kunne hentes, og viser ikke lenger én hubs prosjekter under en annens navn
- Rettet flere feil med sortering, gruppering og søk i `Porteføljeoversikt` og `Aggregert oversikt`: tallkolonner ble sortert som tekst, pilen viste feil retning, rader havnet i feil gruppe, søket gjaldt kolonnene fra før, og visningsvalg, gruppering og `viewId` i adressen fulgte ikke det listen viste
- Rettet flere feil i kolonne- og visningsskjemaene i `Porteføljeoversikt` og `Aggregert oversikt`: `Visningsmodus` var tom og gjorde kolonnen om til tekst, låste kolonner og tittelkolonnen kunne slettes, bredder og felt viste og lagret feil verdier, en avvist sletting sa ikke fra, og endringer ble vist feil til siden ble lastet på nytt
- Rettet en feil hvor to kolonner med samme søkeegenskap ble blandet sammen, slik at endringer og sletting kunne treffe den låste kolonnen «Prosjekt»
- Rettet feil i `Porteføljeoversikt` hvor flytteknappene i «Vis eller skjul kolonner» flyttet feil kolonne, `Legg til kolonne` fjernet skjulte kolonner fra visningen, og nye kolonner havnet først
- Rettet to feil i kolonnen `Statusrapport` i `Porteføljeoversikt`: den var tom for prosjekter der siste statusrapport ikke var blant de 500 nyeste publiserte rapportene på huben, og når statusrapportene ikke kunne hentes, viste webdelen bare en feilmelding og ingen prosjekter. Nå blir bare kolonnen tom
- Kolonner som slettes i kolonneskjemaet, og maler som fjernes i `Malpakkekatalog`, legges nå i papirkurven
- Rettet visningen av URL-kolonner (tom lenke) og `Prosent`-kolonner («7.000000000000001%», «0» for tom verdi), og et langt prosjektnavn skyver ikke lenger knappen for prosjektinformasjon ut av kolonnen
- Rettet feil i `Administrasjon av underområder`: listen var tom når `AvailableProgramHubs` var tom, feil ved å legge til og fjerne ble ikke vist, underområder ble fjernet fra programmet før hubene var oppdatert, og utvalget hang igjen
- Rettet en feil hvor `Aggregert oversikt`, tidslinjen i program og matrisene kunne vise elementer to ganger og mangle andre ved mer enn 500 søketreff
- Rettet en feil hvor egenskapsruten til `Aggregert oversikt` og `Idémodul` krasjet når datakilden ikke kunne leses
- Rettet flere feil i `Eksporter til Excel`: en webdeltittel over 31 tegn ga ingen fil, `0`, `false`, tall, prosenter, datoer, `00123` og tekst med ` | ` ble eksportert feil, æ, ø og å forsvant fra filnavnet, en mislykket eksport sa ikke fra, og flere webdeler på samme side kunne blande innstillingene. Eksporten tar nå med søket og filtrene listen viser
- Rettet feil hvor datoer fulgte maskinens tidssone og nettleserens språk i stedet for områdets: datoer i skjemaene ble forskjøvet én dag, oversiktene og Excel-eksporten kunne vise dagen før, og datovelgeren var på engelsk
- Rettet flere feil i `Risikomatrise` og `Mulighetsmatrise`: `Listenavn` og spørringen ble ignorert (siden 1.12.0), endringer i egenskapsruten virket først etter ny lasting, tomme felt ga tomme elementer, bredden ble feil, ID over 99 ble vist som «99+», og egenskapsruten kunne krasje
- Rettet en feil hvor personfelter på statusrapporter ble lagret med bruker-ID fra prosjektområdet i stedet for huben, slik at feil person kunne vises i porteføljen
- Rettet feil i `Prosjektstatus` hvor feil ved henting eller sletting ikke ble vist eller krasjet webdelen, fanene var tomme under lasting, «Kladd, sist endret» sto uten rapport, og en manglende delprosjektliste ikke ble navngitt
- Rettet feil i `Prosjektinformasjon` hvor `Vis flere` for underområdene alltid var på norsk, og webdelen kunne tegne seg på nytt i det uendelige når henting feilet
- Rettet en feil i tilgangskontrollen for prosjektadministrasjon hvor en rolle som viste til et felt prosjektet ikke har, tok fra brukeren tilgangene de andre rollene gav
- Rettet feil i taksonomifeltene i redigeringspanelene hvor Tab eller å gå ut av feltet valgte det første forslaget, og feltet hadde feil navn for skjermlesere
- Etiketten i skjemafelter med ikon er koblet til feltet, så skjermlesere leser navnet og et klikk på etiketten setter markøren i feltet
- Rettet en feil i `Prosjektutlisting` hvor primært og sekundært felt og brukere ikke ble vist på forsider satt opp med 1.10 eller eldre; oppgraderingen retter innstillingen [#1783](https://github.com/Puzzlepart/prosjektportalen365/pull/1783)
- Rettet flere feil i `Prosjektkort` og `Prosjektutlisting`: personfelter ble vist som «Ikke satt» (siden 1.12.0), valgte primære og sekundære felt ble ikke vist eller var tomme i egenskapsruten, felt `Prosjekter` ikke har ga bare en feilmelding, sorteringsknappen viste internt navn, og kortet fant ikke prosjektet på et prosjektområde
- Rettet to feil i `Prosjektliste`: listen lastet i det uendelige når prosjektene ikke kunne hentes, og kortvisningen krasjet når `Bruk dynamiske farger` ble endret
- Bunnteksten vises nå også på SharePoints listesider, unntatt ved enkelte lastinger der SharePoint ikke gjør plassholderne klare ([sp-dev-docs#11070](https://github.com/SharePoint/sp-dev-docs/issues/11070))
- Rettet feil i hjelpen i bunnteksten: eksterne hjelpesider mistet innhold, forsiden fikk ikke hjelp på områdets egen adresse, og de omdøpte gevinstsidene ble fortsatt vist (oppgraderingen legger dem i papirkurven)
- Rettet en feil hvor hver navigering la igjen en bunntekst som fortsatt kjørte
- Rettet en feil hvor «Nyttige lenker» i bunnteksten og hurtigmenyen i `Prosjektutlisting` og `Prosjektkort` ikke lukket seg på første Escape
- Rettet flere feil i `Prosjektnyheter`: «Opprett nyhetsartikkel» feilet når `Områdesider` hadde kolonner `Prosjekter` mangler, og etterlot en halvferdig side, titler med apostrof og navn med `#` eller `%` virket ikke, og manglende tilgang ga en tom liste uten forklaring
- Rettet to feil i migreringen av risikotiltak til Planner: flere tiltak ga én bøtte «Tiltak» per tiltak (siden 1.9.0), og et tiltak Planner avviste, stoppet migreringen av de andre
- Rettet feil i statistikken fra `Malpakkekatalog`: den ble sendt også når `CatalogTelemetryEnabled` var deaktivert, manglet eller ikke kunne leses, og den sendte feilmeldinger. Nå sendes den bare når raden er `1` og nivået for bruksstatistikk er 2 eller 3, uten feilmelding, og aldri fra en katalog dere har satt opp selv
- Rettet to feil i `Malpakkekatalog`: en mal som ikke kunne fjernes, ble meldt som fjernet, og «Oppdater til v…» gjorde en skymal om til en lokal installasjon. Skymaler oppdateres nå med «Oppdater skymal til v…»
- Rettet en feil i `Dynamisk liste` hvor visningsvelgeren ikke lot brukeren bytte visning
- Rettet feil hvor manglende tilgang til huben ga en feilmelding om `SiteId` i `Prosjekttidslinje` og skjulte tiltakskolonnen i `Usikkerhet`
- Rettet en feil hvor en feilmelding med 401 eller 403 i teksten ble tatt for manglende tilgang til huben
- Rettet en feil i tidslinjene for portefølje og program hvor området man står på, ikke alltid ble vist øverst
- Rettet en feil hvor listen i `Prosjekttidslinje` alltid fikk et vannrett rullefelt
- Rettet en feil hvor `Opprett prosjektdata` krasjet for en godkjent idé når idékonfigurasjonen manglet tekst for prosjektdata
- Rettet en feil hvor lukkeknappen i flere dialoger manglet navn for skjermlesere [#1319](https://github.com/Puzzlepart/prosjektportalen365/issues/1319)
- Rettet lokal bygging fra kildekoden: kanalbyggene feilet med mellomrom i stien, `generate-channel-config` laget nye id-er fra Git Bash, og `Build-Release.ps1` fra en fersk klone hoppet over kanalskriptene
- Rettet en feil i `Build-Release.ps1` hvor byggingen fortsatte når JSON-prosjektmalene eller kanalens porteføljemal ikke kunne genereres, så pakken kunne mangle dem, og hvor hver kanalbygging advarte om at kanalfila ikke passet skjemaet uten at noe var galt
- Rettet en feil i `Porteføljeoversikt`, `Aggregert oversikt`, `Prosjektliste` og `Dynamisk liste` hvor tagger skjult bak +n ikke ble synlige igjen når kolonnen ble gjort bredere
- Rettet feil i skjemafeltene for skjermlesere og tastatur: knappen som åpner en valgliste het «Open» på engelsk, et klikk på etiketten til et taksonomifelt nådde ikke feltet, og hjelpeteksten i datofeltene ble lest to ganger [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet en feil i `Prosjektinformasjon` hvor skjermlesere ikke leste spørsmålet i dialogene for `Gjør om til overordnet prosjekt` og `Kjør oppsettveiviser` [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet en feil i `Prosjektnyheter` hvor «Opprett» i dialogen for ny nyhetsartikkel ikke kunne nås med tastaturet eller si hva som manglet, og malfeltet viste feilmelding før noe var valgt [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet feil i `Prosjektstatus` på smale skjermer og ved forstørrelse: verktøylinjen gikk utenfor webdelen eller lå under fanene, og statusene i sammendraget ble så smale at ordene brakk bokstav for bokstav. Verktøylinjer uten søkefelt eller visningsvelger brytes nå så snart de ikke får plass, også i tidslinjene, `Idémodul` og `Administrasjon av underområder` [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet feil i tidslinjene for prosjekt, portefølje og program: Tab fra tidslinjen hoppet over elementene, «I dag» ble dekket av søylene, og månedene i toppen var på engelsk [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet en feil i Planner-tiltak hvor Enter i tiltakscellen åpnet SharePoints visningsskjema og mellomrom merket raden. «Lagre» i «Legg til nytt tiltak» kan nås med tastaturet og sier at den venter på tittel [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- `Risikomatrise` og `Mulighetsmatrise` viser nivået til hver celle i et hjørne og sier det i tekst for skjermlesere og i verktøytipset, ikke bare med farge, og fargene beholdes i kontrastmodus [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet en feil hvor `Hent dokumentmal`, oppsettveiviseren og dialogene for fremdrift og feil var 850 px brede også i smalere vinduer, slik at lukkeknappen og knappene nederst ble liggende utenfor. Lange mappenavn i `Hent dokumentmal` slutter nå med «…» og vises i sin helhet som verktøytips [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet feil i bunnteksten: den gikk utenfor siden fra 481 til om lag 950 px og brytes nå når den ikke får plass, innholdet i «Siste installasjon» gikk utenfor popoveren og viste «[!NOTE]» fra GitHub, og innstillingsikonet i assistenten hadde for svak kontrast [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Paneler som lukkes med et klikk utenfor, gir fokus tilbake til knappen som åpnet dem, også prosjektinformasjonen fra prosjektkortene og porteføljelistene. «+n»-knappen for skjulte tagger åpner menyen med pil ned og heter «+1 flere elementer» [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet feil i `Porteføljeoversikt` og `Aggregert oversikt` for skjermlesere og tastatur: søkefeltet het bare «Søk...» og tømmeknappen «clear», «Vis eller skjul kolonner» het «BrukTilbakestill rekkefølge», fokus forlot panelet når en kolonne ble flyttet, navnene til flere personer i en celle viste seg ikke i verktøytipset, og «Slett» i bekreftelsen hadde fokus fra start. Tømmeknappen i nedtrekkslistene, som `Visningsmodus` i kolonneskjemaet, het «Clear selection» på engelsk; nå «Fjern valget». Hjelpeteksten for `Oppdater visningsmodus globalt` er rettet [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet feil på smale skjermer: listen i `Malpakkekatalog` krympet til nesten ingenting under 720 px, og en idé i `Idémodul` ble bredere enn skjermen ved 320 px [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Kanten for kolonnebredde i `Dynamisk liste` heter nå «Bredde på kolonnen …» med verdien «… piksler» for skjermlesere, som i porteføljelistene; den het «Resize column» på engelsk [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet feil i skjemafeltene for skjermlesere og tastatur: knappen som åpner kalenderen i et datofelt, ble lest som datoen i feltet og hadde ikke navn i et tomt felt, et klikk på etiketten til et dato- eller valgfelt åpnet kalenderen eller listen i stedet for å gi feltet fokus, taksonomifeltets knapp for å velge termer hadde ikke navn, og hjelpeteksten var ikke knyttet til taksonomifeltet eller til et personfelt med valgt person [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet feil i `Fasevelger`: i Windows kontrasttema ble pilene til svarte eller hvite blokker og gjeldende fase skilte seg bare ut med større tekst, og skjermlesere leste ikke hva faseskiftet gjør eller fasens beskrivelse. Webdeltitler og fasenavnene leses ikke lenger to ganger av NVDA [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Rettet en feil i oppsettet av prosjekt hvor Tab inn i listene for prosjekttillegg og standardinnhold landet på «Velg alle», og elementene bare kunne nås med piltastene; nå går Tab til første element som kan velges [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)
- Bekreftelsesdialoger og popovere med tekst før første handling, som fasens popover, «Gjør om til overordnet prosjekt», faseskiftet og Planner-tiltakene, åpner med fokus på innholdet, ikke på første knapp, så skjermlesere leser dem ovenfra [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)

### Merk

- `Tidslinjekonfigurasjon` og `Lenker` på huben får ved oppgradering egne rettigheter, kopiert fra huben, og lesetilgang for `Minimum lesetilganger på hub`. Senere endringer i hubens tilganger gjelder da ikke disse listene
- `Logg` på huben får egne rettigheter, kopiert fra huben, med «bare egne elementer» og uten søk. Bare de som kan administrere lister på huben, ser alle radene. Innstillingen settes på nytt ved hver oppgradering
- `Arkiveringslogg` arver hubens rettigheter på nye installasjoner. På eksisterende huber har medlemmer bare lesetilgang: gi dem tilgang til å bidra før arkiveringen tas i bruk fra `Fasevelger`
- Er `Install.ps1` tidligere kjørt med `-CertificateBase64Encoded`, står sertifikatet fortsatt i klartekst i de eldre radene i `Installasjonslogg`. Slett verdien fra radene, og vurder å bytte sertifikatet
- Bruksstatistikk er på etter oppgraderingen (nivå 3, Utvidet), med mindre statistikken for `Malpakkekatalog` var slått av. Velg nivået med `-UsageStatisticsLevel` når dere oppgraderer, eller endre `UsageStatisticsLevel` i `Globale innstillinger` etterpå. Se [Bruksstatistikk](https://github.com/Puzzlepart/prosjektportalen365/wiki/Bruksstatistikk)
- Kolonnen `Statusrapport` i `Porteføljeoversikt` finner siste statusrapport for hvert prosjekt gjennom SharePoint-søket. En rapport som nettopp er publisert, også et prosjekts første, vises først etter neste indeksering. Til da viser cellen forrige rapport eller «Ingen publisert rapport»

---

## 1.14.1 - 16.10.2026

### Feilrettinger

- Rettet en feil hvor prosjektoppsettet kunne stoppe med `«Access is denied. (Exception from HRESULT: 0x80070005 (E_ACCESSDENIED))»` når skriving til `Logg`-listen ble avvist. En avvist loggskriving stopper nå ikke oppsettet, men logges i nettleserkonsollen med `SPRequestGuid` for videre feilsøking. [#1779](https://github.com/Puzzlepart/prosjektportalen365/pull/1779)

---

## 1.14.0 - 10.09.2026

### Ny funksjonalitet

- **Prosjektveiviseren versjon 6.** Hele malverket er oppdatert til Prosjektveiviseren v6 (Digdir, juni 2026): nye v6-fasesjekkpunkter og -prosjektoppgaver i egne hub-lister med valgbart innholdssett per prosjektmal, terminologiskifte gevinst → nytte i alle brukervendte tekster, nye statusseksjoner for omfang og bærekraft, v6-dokumentmaler og v6-fasetekster, samt egen oppgraderingssti med opt-in-bryter (`-GevinstTilNytte`) for nytteterminologi på eksisterende prosjektområder. Se releasenotes for 1.14.0 for detaljer. [#1044](https://github.com/Puzzlepart/prosjektportalen365/issues/1044)
- **Sentral malpakkekatalog (`Malpakkekatalog`).** Administratorer kan nå bla i og installere malpakker (maler, prosjekttillegg og innholdspakker) direkte fra hubområdet via den nye `Malpakkekatalog`-kommandoen. Pakkene hentes live fra det sentrale katalog-repoet, slik at nye maler kan publiseres uten en ny Prosjektportalen-release. Katalogen viser skjermbilder, avhengigheter/krav (minimumsversjon, Bestillingsportalen, Microsoft Entra og tilgjengelige språk), innholdsoversikt og versjonshistorikk. Importflyten provisjonerer huben (innholdstyper, felt, lister, taksonomi, tillegg og listeinnhold) med kompatibilitetssjekk og stegvis fremdriftsvisning. Maler kan også publiseres som **skymaler** og settes opp direkte i oppsettveiviseren fra `.pppkg`. [#1706](https://github.com/Puzzlepart/prosjektportalen365/issues/1706)
- **Bygg- og anleggsinnhold flyttet ut av kjernen.** B&A-spesifikke lister, kolonner, innholdstyper og taksonomi er fjernet fra standardmalene og gjøres i stedet tilgjengelig som valgfrie malpakker (`Byggprosjekt`, `Anleggsprosjekt`) i malpakkekatalogen. Eksisterende prosjekter påvirkes ikke, men nye miljøer som trenger B&A-funksjonalitet installerer den nå fra katalogen.
- `Interessentgruppe` på `Interessentregister` er konvertert til et nytt multi-select taksonomifelt `GtStakeholderGroups`, med verdier vedlikeholdt sentralt i termlageret under `Prosjektportalen › Interessentgrupper`. Dette erstatter de tidligere Choice-feltene `GtStakeholderGroup` og BA-varianten `GtBAStakeholderGroup`, som er slått sammen til ett felles felt. Endringen fjerner behovet for å skripte ut oppdateringer til alle prosjektsider ved endring av gruppevalgene. [#1742](https://github.com/Puzzlepart/prosjektportalen365/issues/1742)

### Forbedringer

- Oppdatert bundlet `PnP.PowerShell` til `3.2.0`, og versjonskravet er nå samlet i det felles installasjonsskriptet slik at installasjons- og release-flyten bruker samme kilde.
- Lagt til konfigurerbar standard tidsramme (`Standard startdato` og `Standard sluttdato`) i egenskapspanelet for `Prosjekttidslinje`-webdelen i porteføljen, slik at administrator kan velge hvor langt tilbake og frem i tid tidslinjen skal vises som standard
- Forbedret visning av termsett-/taksonomifelt i aggregerte oversikter. Verdier fra søke-egenskaper med prefix `owstaxId` (f.eks. `owstaxIdGtProjectPhase`) vises nå som rene etiketter i stedet for rå søkeresultatformat med GUID-er, og flerverdier vises som separate merker (`tags`)
- Felter med datatype `Tags` (typisk taksonomi-felt, f.eks. `Tjenesteområde`) hvor verdiene har overordnede termer vises nå som et innrykket, sammenleggbart hierarki i filterpanelet i stedet for som flate `:`-separerte tekststrenger (`Overordnet:Underordnet`).
- Overgang til `sp-js-provisioning` `1.3.15` for malbasert opprettelse og oppdatering av innholdstyper med faste ID-er. De 15 site script-filene som kun opprettet tomme innholdstyper er fjernet fra releasepakken, slik at innholdstypene forvaltes gjennom JSON-malene. Eksisterende installasjoner med eldre content type-site scripts kan fortsatt oppgraderes uten egen opprydding av disse site scriptene. [#1744](https://github.com/Puzzlepart/prosjektportalen365/issues/1744)
- SPFx-utvidelsene `Oppgradering av prosjekter`, `Malvelger` og `Footer` legges nå inn via `CustomActions` i JSON-malene (`Standardmal` og `Programmal`) i stedet for via site scripts, og de tre tilhørende site scriptene er fjernet fra releasepakken - området-designet består nå kun av `Regionale innstillinger` og `Setup extension`.
- `Feltfilter` for vertikale faner i `Prosjektutlisting` støtter nå operatorer i tillegg til ren likhet: `$ne` (ikke lik), `$in` (én av) og `$nin` (ingen av).
- Ny innstilling `Vis avsluttede prosjekter` i `Prosjektutlisting`. Prosjekter med Prosjektstatus `Avsluttet` ble tidligere fjernet før vertikalene ble filtrert, og kunne dermed ikke vise avsluttede prosjekter i noen av vertikalene. Innstillingen er av som standard.
- Listeelementer som ikke kunne kopieres under oppsett av et prosjekt (f.eks. fordi målisten mangler et felt) logges nå enkeltvis i oppsettveiviserens avanserte logg med en oppsummerende advarsel, i stedet for at steget rapporterte suksess. Steget feiler kun dersom ingen av elementene kunne kopieres
- `Footer` henter nå GitHub-releaser, hjelpeinnhold, lenker og favorittprosjekter først når den aktuelle knappen åpnes, i stedet for ved hver sideinnlasting. Dette gir raskere innlasting av prosjekt- og porteføljesider

### Feilrettinger

- Rettet en feil hvor valgte filter for Ja/Nei verdier ikke var krysset av når man åpnet filterpanelet på nytt i porteføljeoversikten, selv om filtrene var lagt på korrekt
- Rettet en feil i `Prosjekttidslinje` hvor skjulte SharePoint-systemfelt (f.eks. `Vedlegg`, `Rekkefølge`, `Navn`) feilaktig dukket opp som kolonner i tidslinjelisten og som felter i redigeringspanelet. Felt som er skjult på den valgte innholdstypen (eller på malens innholdstype) ekskluderes nå fra både kolonner og redigeringspanel
- Kolonner i tidslinjelisten følger nå rekkefølgen som er definert på innholdstypen. Felt som er skjult på innholdstypen ekskluderes også fra kolonner og redigeringspanel
- Kolonner i porteføljeoversikten respekterer nå innstillingen `Vis i porteføljeoversikt` i `Prosjektkolonner` listen og fjerner de fra visningen, selv om kolonnen er definert i visningen i `Porteføljevisninger` listen. Tidligere lå disse kolonnene fortsatt i visningen, selv om kolonnen ikke var tilgjengelig i vis/skjul kolonner panelet, og dermed kunne aldri fjernes
- Rettet en feil hvor `Hent dokumentmal` gjorde gjentatte kall mot hubområdet og `Malbibliotek` ved innlasting av dokumentbibliotek, selv om brukeren ikke åpnet dialogen [#1749](https://github.com/Puzzlepart/prosjektportalen365/pull/1749)
- Rettet en feil i `Aggregert oversikt` hvor kolonnene i visningene ikke ble oppdatert ved endring av visning [#1751](https://github.com/Puzzlepart/prosjektportalen365/pull/1751)
- Rettet en feil i oppsettveiviseren hvor private og delte Teams-kanaler (som oppretter egne SharePoint-områder knyttet til huben) feilaktig trigget oppsettveiviseren. Områdene mangler en Microsoft 365-gruppe, noe som førte til feildialogen «Invalid object identifier 'null'.» ved hver sideinnlasting. Veiviseren oppdager nå kanalområder (`TEAMCHANNEL`) og fjernes stille uten å gjøre endringer på området [#1754](https://github.com/Puzzlepart/prosjektportalen365/issues/1754)
- Rettet en feil i `Dynamisk Liste` hvor Ja/Nei verdier alltid viser som "Nei" [#1747](https://github.com/Puzzlepart/prosjektportalen365/pull/1747)
- Rettet en feil i `Porteføljeoversikt` hvor Ja/Nei-kolonner viste råverdiene `0` og `1` i gruppeoverskriftene ved gruppering.
- Ja/Nei-kolonner vises nå alltid med begge valgene i filterpanelet i `Porteføljeoversikt`, og valgene får riktig etikett uavhengig av hvilken kolonne det gjelder. `Eksporter til Excel` bruker nå samme filtrering som listen, slik at eksporten alltid inneholder de samme radene som vises
- Rettet en feil hvor `Porteføljeoversikt` viste hvite, flimrende felter, kun på macOS i Chrome/Edge.

### Merk

- Etter oppgradering bør tenant-administrator regenerere `SearchConfiguration.xml` fra sitt miljø dersom `GtStakeholderGroups` skal brukes som refiner eller i aggregerte oversikter. Det nye feltet fungerer uten denne endringen for visning og redigering i listen.
- Bestillingsportalen-appen for bestilling og provisjonering av prosjekter er flyttet ut av Prosjektportalen-koden og vedlikeholdes nå i [Bestillingsportalen-repoet](https://github.com/Puzzlepart/bestillingsportalen) fra Bestillingsportalen 1.0.0. Oppgrader Prosjektportalen først og deploy og installer deretter Bestillingsportalen v1.0.0. Les mer om dette i releasenotes for 1.14.0.

---

## 1.13.1 - 11.05.2026

### Feilrettinger

- Rettet en feil i JSON-malene for prosjekt- og programområder hvor `Title`-feltet manglet øverst i `FieldRefs` for flere innholdstyper (bl.a. `Usikkerhet`, `Interessent`, `Kommunikasjonselement`, `Sjekkpunkt`, `Prosjektleveranse`, `Prosjektlogg`, `Prosjektoppgave`, `Gevinstoppfølging`, `Gevinst`, `Endring` og `Måleindikator`). `Title` vises nå som første felt i skjemaer og visninger, i tråd med mønsteret fra XML-baserte innholdstyper [#1745](https://github.com/Puzzlepart/prosjektportalen365/issues/1745)
- Rettet en feil i visning av taksonomi-/termsettfelt i `Prosjektinformasjon` hvor etiketten kunne vises som et tall (WssId) i stedet for den faktiske verdien.

NB! Dersom dere nylig har oppgradert til 1.13.0 og opplever at `Title`-feltet hanver i bunnen i skjemaer og visninger for noen av de nevnte innholdstypene er det anbefalt å oppgradere til 1.13.1. Dersom dere har egne tilpassede maler eller tillegg som påvirker innholdstyper er det viktig at disse blir oppdatert slik at `Title`-feltet er det første feltet i `FieldRefs`-seksjonen, ellers vil det fortsatt vises nederst i skjemaer og visninger.

---

## 1.13.0 - 23.04.2026

### Ny funksjonalitet

- Ny webdel `Dynamisk listewebdel` for visning av data fra SharePoint-lister og dokumentbibliotek med fleksible visningsmoduser, filtrering, sortering og tilpassbare kolonner. Opprettelse, redigering og sletting av elementer støttes også direkte fra webdelen.
- `Bestillingsportalen`-skjema kan nå legges til som en Teams-app, slik at brukere kan bestille nye prosjekter og områder direkte fra Teams. Denne appen erstatter PowerAppen som følger med Bestillingsportalen.
- Ny fullskjerm-modus for `Bestillingsportalen`-skjema. Fullskjermmodus brukes automatisk i Teams-appen og kan aktiveres via egenskapspanelet. Fullskjermmodus er på som standard.
- Mulighet for å sortere felter i `Bestillingsportalen`-skjema. Feltene sorteres nå i rekkefølgen de er definert i egenskapspanelet.
- Mulighet for å henting av standard metadata for prosjekttyper i Bestillingsportalen-skjema
- Støtte for beregnede kolonner i aggregerte oversikter [#1563](https://github.com/Puzzlepart/prosjektportalen365/issues/1563)
- Støtte for å bestille underområder direkte fra et program/overordnet område via Bestillingsportalen-skjema. Merk! Krever oppgradering av Bestillingsportalen
- Ny seksjon i `Prosjektinformasjon` som viser underområder tilknyttet området.
- Mal-spesifikt Prosjekttidslinje oppsett og standard tidslinjeelementer. Støtte for forskjellige tidslinjeoppsett og elementer for ulike maler. [#1664](https://github.com/Puzzlepart/prosjektportalen365/issues/1664)
- Ny funksjonalitet i `Prosjektinformasjon` for å kjøre `oppsettveiviseren` på nytt for et prosjekt. Dette lar deg velge en mal, tillegg eller standardinnhold som skal legges til prosjektet. Dette kan brukes for feilsøking eller for å legge til ny funksjonalitet. [#1702](https://github.com/Puzzlepart/prosjektportalen365/issues/1702)
- Ny knapp i `Footer` for å vise en liste over favorittprosjekter som brukeren følger i porteføljen. [#1462](https://github.com/Puzzlepart/prosjektportalen365/issues/1462)
- Lagt til to nye kolonner i `Prosjekter`-listen: `Prosjekttillegg` og `Listeinnhold`, som lagrer navnene på valgte tillegg og listeinnhold (kommaseparert) ved opprettelse av prosjektet. [#1542](https://github.com/Puzzlepart/prosjektportalen365/issues/1542)
- Dynamisk feltrendering i `Bestillingsportalen` som støtter konfigurerbar feltrekkefølge og nivåplassering via `order` og `level` egenskaper
- Lagt til «Se mine bestillinger»-knapp i verktøylinjen i `Bestillingsportalen`-skuffen for rask tilgang til bestillingsstatus
- Ny tilgangsstyring for Prosjektportalen Assistenten basert på prosjektadministrasjonsroller. Ny global innstilling `AssistantAccessMode` med tre moduser: `group` (standard, eksisterende oppførsel), `role` (rollebasert per prosjekt) og `both` (bruker må tilfredsstille både gruppe- og rollesjekk). Ny tilgang `AssistantAccess` som kan tilordnes roller i `Prosjektadministrasjonsroller`-listen.

### Forbedringer

- Modernisert oppsettveiviseren med nytt grensesnitt og forbedret brukeropplevelse. Fremdriften under oppsettveiviseren gir nå mulighet for å se avansert logg for hvert steg i veiviseren [#1731](https://github.com/Puzzlepart/prosjektportalen365/pull/1731)
- Prosjektlistens vertikale faner (tabs) er nå konfigurerbare direkte fra webpartens egenskapspanel. Hver fane kan tilpasses med tittel, ikon, klientfilter, feltfilter, synlighetsregler, tilgangskrav og søkeboks-plassholder. [#1466](https://github.com/Puzzlepart/prosjektportalen365/issues/1466)
- Forbedringer på 'multi-hub' støtte i Porteføljeoversikt. Dette inkluderer en ny Prosjektkolonne `Hubnavn` som kan brukes til filtrering og visning av prosjekter basert på hvilket hubområde de tilhører. Det er også støtte for hubområder som har forskjellige språkinnstillinger slik at den samler både norske og engelske prosjekter i en og samme oversikt. [#1676](https://github.com/Puzzlepart/prosjektportalen365/issues/1676)
- Forbedret formatet på eksportert data av "Målinger" og "Måloppnåelse", disse legger seg nå som et ekstra ark ved eksport [#1383](https://github.com/Puzzlepart/prosjektportalen365/issues/1383)
- Oversikt over siste versjon av Prosjektportalen inkluderer også et sammendrag av hva som er nytt i siste tilgjengelige versjon, i tillegg til lenke til fullstendige release notes [#1696](https://github.com/Puzzlepart/prosjektportalen365/issues/1696)
- Knapp i `Footer` for `Områdeinnstillinger` gir også mulighet for å gå direkte til `Områdeinnhold`.
- Støtte for å angi minimum og maksimum verdier for tall og valuta felt i redigeringspaneler for prosjektinformasjon [#1578](https://github.com/Puzzlepart/prosjektportalen365/issues/1578)
- Støtte for at prosjekter kan lastes inn uten tilgang på hub, der prosjektinformasjon vises fra lokale data og feilmeldinger for prosjektstatus og prosjekttidslinje vises [#1707](https://github.com/Puzzlepart/prosjektportalen365/issues/1707)
- Seksjoner i `Prosjektstatus` vises nå dersom noen av feltene i seksjonen har verdi, ikke bare statusfeltet. Seksjoner som kun er relevante for enkelte innholdstyper vises fortsatt ikke dersom de er helt tomme
- Håndtering av 'overflow' i seksjonsmenyen på toppen av Prosjektstatus siden, slik at seksjonene som ikke får plass i bredden vises i en overflytmeny
- Lagt til beskrivelse på sluttdato-feltet i redigeringspanelet for `Prosjekttidslinje` som indikerer at sluttdato er påkrevd for elementtyper som vises som punkt (diamant/trekant) på tidslinjen
- Lagt til tegnbegrensning (255 tegn) for navn- og tittelfelt i `Hent dokumentmal`-dialogen
- Lagt til validering av URL-felt i redigeringspanelet for prosjektinformasjon, med tydelig feilmelding dersom nettadressen mangler protokoll (http:// eller https://). Forbedret også generelle feilmeldinger ved lagring til å inkludere faktiske feildetaljer fra API-et [#1556](https://github.com/Puzzlepart/prosjektportalen365/issues/1556)
- Forbedret stabilitet for Planner-operasjoner med automatisk gjenforsøk ved forbigående feil, samt bedre deduplisering av oppgaver og feillogging [#1733](https://github.com/Puzzlepart/prosjektportalen365/pull/1733)
- Prosjektinformasjon (kolonner merket med `GtIsRefinable=true` i `Prosjektkolonner`) vises nå som filtre også i aggregerte oversikter (f.eks. Usikkerhetsoversikt, Gevinstoversikt), på linje med `Prosjekttidslinje`. Filtre fra prosjektinformasjon er gruppert under en egen seksjon `Prosjektinformasjon` i filterpanelet som er kollapset som standard
- Ytelsesforbedring: `Prosjektutlisting`, `Prosjekttidslinje` og aggregerte oversikter på samme side deler nå en felles cache for prosjekt-data, slik at kall mot `Prosjekter`-lista og tilhørende søk kun gjøres én gang per side.
- `Hent dokumentmal`-dialogen defaulter nå målmappen til den mappen brukeren befinner seg i, i stedet for roten av biblioteket. Mapper i målmappe-steget kan nå også navigeres med enkelt-klikk [#1738](https://github.com/Puzzlepart/prosjektportalen365/pull/1738)
- `Hent dokumentmal`-knappen skjules dersom brukeren ikke har tilgang på porteføljenivå, da det ikke vil være mulig å hente dokumentmaler uten tilgang på porteføljen
- `Prosjektutlisting` viser nå innlastnings-idikator mens data lastes inn i stedet for en blank side. Gjelder både kort- og listevisning

### Fjernet

- Fjernet Porteføljeinnsikt-siden og alle tilhørende komponenter, inkludert Grafkonfigurasjon-listen, Egendefinerte diagrammer-biblioteket, tilhørende innholdstyper, områdefelt og navigasjonslenker. Eksisterende installasjoner ryddes opp automatisk ved oppgradering. [#1365](https://github.com/Puzzlepart/prosjektportalen365/issues/1365)
- Fjernet den redundante innstillingen `Vis kommandolinje` fra webdelen for oversikt over underområder i program, da den kunne virke forvirrende. Innstillingen styrte ikke selve visningen av kommandolinjen, men kun visningen av øvrige innstillinger knyttet til kommandolinjen
- Fjernet innstillingen `Vis grupperingsvalg` fra porteføljeoversikt og oversikt over underområder i program. Innstillingen hører til gammel funksjonalitet som er fjernet og gjør ingenting

### Feilrettinger

- Rettet en feil hvor feltkonfigurasjoner for maloppsett ikke fungerte, custom feltnavn og beskrivelser laster nå inn korrekt. [#1704](https://github.com/Puzzlepart/prosjektportalen365/issues/1704)
- Rettet en feil hvor URL-felter i prosjektinformasjonen ikke dukket som lenker [#1698](https://github.com/Puzzlepart/prosjektportalen365/issues/1698)
- Rettet en feil i Bestillingsportalen hvor standardverdien for synlighet (`DefaultVisibility`) fra prosjekttypen ikke ble tatt med ved lagring, slik at den alltid falt tilbake til `Private`
- Rettet en feil i Bestillingsportalen hvor en bruker kunne legges til som både eier og medlem, noe som førte til feil ved opprettelse. Det vises nå en feilmelding på medlemsfeltet dersom en bruker allerede er lagt til som eier
- Rettet en feil hvor gruppeoppretting definert i `Tillatelseskonfigurasjon` kunne feile for alle resterende grupper dersom én gruppe feilet under tilrettelegging av tillatelser [#1716](https://github.com/Puzzlepart/prosjektportalen365/issues/1716)
- Rettet en visuell feil hvor `Prosjektinformasjon mangler.`-melding overlappet seksjoner på Prosjektstatus-seksjonen `Overordnet status`
- Rettet en feil hvor sortering ikke fungerte i prosjektoversikten på forsiden av porteføljen
- Rettet en feil i hent dokumentmal hvor validering av navn på filer og mapper ikke intraff på forskjell i små og store bokstaver [#1727](https://github.com/Puzzlepart/prosjektportalen365/issues/1727)
- Rettet en feil i hent dokumentmal hvor punktum i filnavn før fil-endingen behandlet filnavnet og endingen feil [#1727](https://github.com/Puzzlepart/prosjektportalen365/issues/1727)
- Rettet en feil i hent dokumentmal hvor brukeren kunne gi flere filer samme filnavn [#1729](https://github.com/Puzzlepart/prosjektportalen365/issues/1729)
- Rettet en feil hvor tooltip for statusrapport-seksjonen i `Prosjektinformasjon` ikke viste infoknapp med publiseringsdato for statusrapporten
- Rettet en logisk feil i `Prosjekttidslinje` hvor prosjektelementer ikke ble vist dersom `Vis på portefølje` var satt til nei, fordi visningen feilaktig var betinget av portefølje-/programflagg i stedet for kun å sjekke om konfigurasjon eksisterer
- Rettet en feil i `Porteføljeoversikt` hvor gruppering på brukerfelt viste rå SharePoint-verdier (e-post, claim-streng) i stedet for visningsnavn
- Rettet en feil ved eksport til Excel hvor brukerfelt, oppslag og beregnede kolonner ble eksportert med rå SharePoint-verdier i stedet for visningsnavn
- Rettet en feil hvor installasjon til en ny tenant feilet med 403 ved opprettelse av område fordi MSAL-tokenet ikke inneholdt nylig innvilgede tillatelser. Installasjonsskriptet prøver nå automatisk på nytt med en ny tilkobling
- Rettet en feil i filterpanelet hvor beregnede kolonner og brukerfelt viste rå SharePoint-verdier i stedet for visningsnavn.
- Rettet en feil i `Prosjektlisten` hvor listevisningen krasjet dersom prosjektdata ikke var ferdig lastet
- Rettet en visuell feil i `Bestillingsportalen` hvor en advarsel/feilmelding blinket kort i skjemaet etter innsending, forårsaket av at skjemadata ble nullstilt før panelet ble lukket
- Rettet en feil i `Prosjektkort` hvor webdelen krasjet dersom prosjektet manglet data for eier, prosjektleder eller prosjekttype
- Rettet en feil i `Porteføljeoversikt` hvor valg av standardportefølje i egenskapspanelet var deaktivert når porteføljer var konfigurert, slik at standardportefølje aldri kunne settes
- Rettet en feil i `Porteføljeoversikt` hvor nye og redigerte visninger ikke ble oppdatert i visningsvelgeren uten å laste siden på nytt
- Rettet en feil i `Prosjekttidslinje` (listevisning) hvor kolonner ble kuttet av ved mange kolonner, listevisningen har nå horisontal rulling
- Rettet en feil ved eksport til Excel hvor numeriske verdier ble eksportert med unødvendige desimaler (f.eks. `12.0000000000000` i stedet for `12`)
- Rettet en feil i `Risikotiltak` hvor lenken «Gå til oppgaven i Planner» åpnet tasks.office.com i stedet for å navigere direkte til den spesifikke oppgaven i Planner
- Rettet en feil i aggregerte visninger hvor listen ville laste uendelig dersom man valgte visningen som allerede var aktiv
- Rettet en feil hvor webdeler kunne krasje når brukeren navigerte mellom sider på porteføljenivå (f.eks. fra Porteføljeoversikt til Gevinstoversikt). Komponenter demonteres nå korrekt ved sidenavigasjon, slik at pågående asynkrone callbacks fra den forrige siden ikke lenger kjøres mot en delvis demontert komponent
- Rettet en datakorrupsjonsfeil i synkronisering av prosjektegenskaper til hub hvor URL-felter kunne overskrives med tallverdi dersom feltet før var av typen `Number` eller `Currency`
- Rettet en feil hvor `Idémodul` kunne krasje dersom idékonfigurasjonen ikke kunne hentes
- Rettet en feil hvor `Program`-webdeler kunne krasje for programmer uten underprosjekter eller med ugyldig JSON i `GtChildProjects`-feltet.

---

## 1.12.1 - 02.02.2026

### Ny funksjonalitet

- Lagt til støtte for felter av type prosent i redigeringsskjemaer [#1685](https://github.com/Puzzlepart/prosjektportalen365/issues/1685)
- Lagt til støtte for å legge til underområder fra andre hubber via Administrasjon av underområder [#940](https://github.com/Puzzlepart/prosjektportalen365/issues/940)
- Lagt til støtte for å kopiere mapper med innhold fra dokumentmalbibliotek [#1277](https://github.com/Puzzlepart/prosjektportalen365/issues/1277)
  - Brukere kan nå velge mapper i tillegg til filer når de henter dokumentmaler
  - Mapper kopieres rekursivt med all struktur og innhold
  - Systemmapper hoppes automatisk over under kopiering
- Standard logo per mal i maloppsett [#1679](https://github.com/Puzzlepart/prosjektportalen365/issues/1679)

### Forbedringer

- Lagt til karakterteller (maks 255 tegn) for navnefeltet i Bestillingsportalen-skjema som dukker opp dersom bruker overgår 200 tegn
- Lagt til begrensning av antall karakterer for Alias/navn i Bestillingsportalen-skjema
- Redusert maksimal bildestørrelse fra 800KB til 512KB for bildeopplasting i Bestillingsportalen-skjema
- Lagt inn støtte for å bruke SharePoint Managed Path (teams/sites) ved opprettelse av nye områder i Bestillingsportalen
- Lagt til mulihget for å avbryte opprettelse av statusrapport [#1564](https://github.com/Puzzlepart/prosjektportalen365/issues/1564)

### Feilrettinger

- Rettet et problem hvor bildeforhåndsvisning forsvant ved navigasjon mellom nivåer i Bestillingsportalen-skjema
- Rettet et problem hvor nyheter publisert fra prosjekter ikke fikk publiseringsdato
- Rettet en feil med kalkulering av antall tegn tillatt i Alias/navn felt i Bestillingsportalen-skjema (maks 64 tegn inkludert prefiks/suffiks)
- Rettet en feil hvor popover i porteføljeoversikt viste feil statusrapport [#1666](https://github.com/Puzzlepart/prosjektportalen365/issues/1666)

---

## 1.12.0 - 05.11.2025

### Ny funksjonalitet

- Engelsk versjon av Prosjektportalen! Sjekk ut [release notes](./releasenotes/1.12.0.md#prosjektportalen-på-engelsk) for mer informasjon.
- Ny funksjonalitet i fasevelgeren for arkivering av dokumenter og lister som skal arkiveres ved faseendring
  - Elementer som skal til arkivering loggføres i en ny liste på porteføljenivå kalt `Arkiveringslogg`
  - Webhook-integrasjon for ekstern arkivhåndtering som håndterer arkivering av dokumenter og lister basert på loggføringen
  - Nytt taksonomifelt "dokumenttype" i dokumentbiblioteket på nye prosjekter
- Ny status for arkivering av prosjekt, viser informasjon om de siste arkiveringsaktivitetene på prosjektet.

### Forbedringer

- Oppdatert alle dokumentmaler fra Prosjektveiviseren. Lagt inn malene i en egen mappe "Fra Prosjektveiviseren" i malbiblioteket.
- Endret "Ingen fase" til "Idé". For eksisterende installasjoner må dette eventuelt oppdateres manuelt.
- Forbedret ressursallokeringsoversikten, henter nå inn avdelingsinformasjon fra ressursene og viser dette i oversikten, samt tilbyr filter på avdeling.
- Forbedret prosjektliste- og kompaktliste-visning, viser nå både primærfelt og sekundærfelt i visningen for økt synlighet og bedre kontekst i prosjektoversikten [#1659](https://github.com/Puzzlepart/prosjektportalen365/issues/1659)
- Forbedringen rundt innlasting av store mengder prosjekter i prosjektutlisting webdel på forsiden av porteføljen

### Feilrettinger

- Rettet et problem hvor Prosjektstatus-feltene for Prosjektportalen Assistentens vurdering ikke ble installert (Førte til feil i bruk av Prosjektportalen Assistenten mot prosjektstatus)
- Rettet et problem hvor tilpassede malbiblioteket ikke ble valgt når man klikket på "Hent dokumentmal" fra dokumentbiblioteket [#1628](https://github.com/Puzzlepart/prosjektportalen365/issues/1628)
- Rettet et problem hvor Porteføljeoversiktens egenskapspanel ikke fungerte.
- Rettet et problem hvor tallet 0 vises som blankt i gevinstoversikten [#1649](https://github.com/Puzzlepart/prosjektportalen365/issues/1649)
- Rettet et problem hvor programoversikten feilet i å hente komplett data når antall områder tilknyttet hub oversteg 500 elementer.
- Rettet et problem hvor metadatafelt med støtte for flere verdier ikke ble kopiert korrekt ved opprettelse av nytt prosjekt.
- Rettet et problem i `Tidslinjekonfigurasjon`, hvor `Vis på portefølje` og `Vis på program` ikke filtrerte ut `Prosjekt`-elementet i henholdsvis portefølje- og programtidslinje.
- Rettet et problem hvor bruker måtte trykke to ganger for å åpne ytterligere valg som blir gruppert i Porteføljevisningen [#1302](https://github.com/Puzzlepart/prosjektportalen365/issues/1302)
- Rettet et problem der primær- og sekundærbruker, samt deres roller, ikke ble vist korrekt i kortvisning og listevisning i Prosjektutlistingen på forsiden av portalen.
- Rettet et problem hvor `Tillat eksterne gjester` og `Gjest(er)` felt i `Bestill område`-skjema ikke fungerte som forventet selvom det var slått på for områdetypen.
- Rettet et problem hvor endring av rekkefølge på kolonner i en aggregert oversikt-webdel blir ikke korrekt lagret [#1641](https://github.com/Puzzlepart/prosjektportalen365/issues/1641)
- Rettet et problem hvor det ble opprettet en tom plan i Planner ved oppgradering til overordnet prosjekt. Eksisterende plan beholdes nå som forventet [#1555](https://github.com/Puzzlepart/prosjektportalen365/issues/1555)

---

## 1.11.1 - 18.08.2025

### Ny funksjonalitet

- Ny webdel `Prosjektnyheter` for publisering og visning av prosjektnyheter. Webdelen viser nyheter som er publisert fra prosjektet, med mulighet til å opprette nyhetsartikler.
  - Som følge av den nye løsningen følger det også med en Prosjektnyhet-sidemal.
- Ny webdel `Prosjektkort` for visning av prosjektinformasjon som et kort (lik kortvisningen på forsiden av porteføljen).

### Forbedringer

- Muligheter for å angi følsomhets- og oppbevaringsetiketter, områdebilde og mye mer, samt styring av visningsnavn, beskrivelse og hva som er påkrevd i `Bestill område`-skjema [#1623](https://github.com/Puzzlepart/prosjektportalen365/pull/1623)
- Lagt til mulighet for å skjule spesifikke kolonner på et globalt nivå basert på mal (Prosjektkolonner) [#1624](https://github.com/Puzzlepart/prosjektportalen365/issues/1624)
- Prosjekttidslinje senterer seg nå rundt prosjektets tidsforløp (startdato - sluttdato) [#1625](https://github.com/Puzzlepart/prosjektportalen365/issues/1625)
- Muligheter for å tilpasse informasjonen i prosjektkortet på forsiden av porteføljen, inkludert valg av hvilke felt som skal vises og i hvilken rekkefølge. [#1548](https://github.com/Puzzlepart/prosjektportalen365/issues/1548)
- Mulighet for å tilgangsstyre Prosjektportalen Assistenten, slik at den ikke er tilgjengelig for alle brukere. [#1632](https://github.com/Puzzlepart/prosjektportalen365/issues/1632)
- Mulighet for å tilgangsstyre synligheten av `Bestill område` knappen for å benytte seg av Bestillingsportalen, slik at den ikke er tilgjengelig for alle brukere.
- Flere nye felter på Prosjektstatus-listen for å tilrettelegge for KI-behandling av Prosjektstatus
- Tittel angitt i Prosjektnyheter-dialogen brukes nå automatisk som tittel på den opprettede nyhetsartikler

### Feilrettinger

- Eksport av datofelter fra aggregerte oversikter viser nå Excel-vennlig datoformat [#1630](https://github.com/Puzzlepart/prosjektportalen365/issues/1630)

---

## 1.11.0 - 26.03.2025

### Ny funksjonalitet

- Lagt til instrumentvisning for 'Siste måling' på Gevinstoversikt [#1572](https://github.com/Puzzlepart/prosjektportalen365/issues/1572)
- Ny webdel `Idémodul` for visning av idéer (registrering/behandling) samt feltkonfigurasjon slik at relevant data fra idéregistreringen kan videreføres til behandling [#1573](https://github.com/Puzzlepart/prosjektportalen365/issues/1573)
- Lagt til mulighet for egendefinerte farger på fasene i fasevelgeren [#1613](https://github.com/Puzzlepart/prosjektportalen365/issues/1613)
- Prosjektportalen Assistent, forberendende funksjonalitet for kunstig intelligens.

### Forbedringer

- Forbedret feilhåndtering for redigeringspanel for statusrapport [#1578](https://github.com/Puzzlepart/prosjektportalen365/issues/1578)
- Forbedret feilhåndtering for provisjonering av Planner-oppgaver [#1593](https://github.com/Puzzlepart/prosjektportalen365/issues/1593)
- Støtte for frikoblet Porteføljeoversikt [#1599](https://github.com/Puzzlepart/prosjektportalen365/issues/1599)
- Støtte for å inkludere/eksludere tidskomponentene fra datofelter i aggregerte oversikter [#1575](https://github.com/Puzzlepart/prosjektportalen365/issues/1575)
- Footer tar nå mindre plass, samt støtte for minimering og skjuling av footer på globalt nivå [#1586](https://github.com/Puzzlepart/prosjektportalen365/issues/1586)
- Støtte for 24 og 36 mnd for tidsramme i Prosjekttidslinjen [#1448](https://github.com/Puzzlepart/prosjektportalen365/issues/1448)
- Viser nå antall prosjekter i Porteføljeoversikten [#1483](https://github.com/Puzzlepart/prosjektportalen365/issues/1483)
- Ny fasetype `Ferdigstillelsesfase` og mulighet for å gjøre sjekkpunkter obligatoriske [#1590](https://github.com/Puzzlepart/prosjektportalen365/issues/1590)
- Støtte for å definere en initiell (skjult) fase før prosjektet går inn i `Konsept`-fasen for å gjennomgå sjekkpunkter når fase angis for prosjektet [#1616](https://github.com/Puzzlepart/prosjektportalen365/issues/1616)
- Mulighetsmatrise har fått samme tilpasningsmuligheter som Risikomatrise, inkluderer overstyring av farger og konfigurasjon
- Forbedret prosjektstatus siden slik at det er tydeligere hva som er publisert og når. Samt bedre indikasjon på kladd. I tillegg er det gjort en rekke forbedringer på opprettelse, publisering og redigering av prosjektstatus, slik at man unngår å måtte laste inn side på nytt for å se endringer alle elementer på siden. [#1574](https://github.com/Puzzlepart/prosjektportalen365/issues/1574)
- Mulighet for to-veis synkronisering av felter i prosjektinformasjonen. Nye felter som legges til på portefølje synkroniseres opp til prosjektene. NB! Krever synkronisering av prosjektinformasjon for at nye felter kommer med.

### Feilrettinger

- Boolean felttyper vises nå riktig, og filtreres korrekt [#1579](https://github.com/Puzzlepart/prosjektportalen365/issues/1579)
- Prosentkolonner sorteres nå riktig i aggregerte oversikter [#1581](https://github.com/Puzzlepart/prosjektportalen365/issues/1581)
- Fikset et problem hvor skjuling/synliggjøring av visningvelger ikke ble lagret korrekt [#1560](https://github.com/Puzzlepart/prosjektportalen365/issues/1560)
- Rettet et problem dersom brukeren gikk for raskt gjennom fasesjekkpunktene så ble det ikke registrert [#1609](https://github.com/Puzzlepart/prosjektportalen365/issues/1609)
- Rettet et problem hvor menyer i porteføljeoversikt og aggregerte oversikter havnet utenfor skjermen [#1540](https://github.com/Puzzlepart/prosjektportalen365/issues/1540)
- Dersom det var flere enn 16 sjekkpunkter så havnet disse utenfor "Endre til fase..."-dialogen. [#1607](https://github.com/Puzzlepart/prosjektportalen365/issues/1607)
- Rettet et problem hvor programvisninger forble aktive selvom visningsvelgeren ble skrudd av [#1566](https://github.com/Puzzlepart/prosjektportalen365/issues/1566)

---

## 1.10.0 - 23.09.2024

NB: Som en del av denne versjonen kreves det godkjenning av en ny app-registrering ved installasjon eller oppgradering av Prosjektportalen 365. Dette skyldes at den tidligere PnP Management Shell-appen ikke lenger er tilgjengelig. Appen må godkjennes av en Global Administrator eller Application Administrator. Godkjenningsprosessen vil automatisk starte ved installasjon. Merk at oppdateringer og installasjoner nå må gjøres med PowerShell 7 eller nyere. [Les mer om dette her](https://github.com/Puzzlepart/prosjektportalen365/blob/main/releasenotes/1.10.0.md#overgang-til-nyeste-pnp-powershell)

### Ny funksjonalitet

- Overgang til PnP PowerShell 2.12.0 og endringer på autentisering mot Microsoft 365 [#1226](https://github.com/Puzzlepart/prosjektportalen365/issues/1226)
- Lagt til muligheten for et summeringsfelt i prosjektstatusseksjoner, denne kan summere eller finne gjennomsnitt av verdier basert på en kolonne i en liste- eller usikkerhetsseksjon [#1485](https://github.com/Puzzlepart/prosjektportalen365/issues/1485)
- Lagt til mulighet for å legge til eller endre valg og verdier for idémodul, dette kan konfigureres med JSON i `Idékonfigurasjon` listen [#1488](https://github.com/Puzzlepart/prosjektportalen365/issues/1488)
- Lagt til en aggregert oversikt for `Ressursallokering` i program og overordnet område mal [#1490](https://github.com/Puzzlepart/prosjektportalen365/issues/1490)

### Forbedringer

- En ny visning i Porteføljeoversikt vil være personlig som standard [#1539](https://github.com/Puzzlepart/prosjektportalen365/issues/1539)

### Feilrettinger

- Rettet et problem hvor planneroppgaver ikke ble provisjonert i riktig rekkefølge [#1530](https://github.com/Puzzlepart/prosjektportalen365/issues/1530)
- Rettet et problem med eksport til Excel for aggregerte oversikter [#1519](https://github.com/Puzzlepart/prosjektportalen365/issues/1519)
- Rettet et problem med visningskolonner i aggregerte oversikter [#1447](https://github.com/Puzzlepart/prosjektportalen365/issues/1447)
- Rettet et problem hvor tillatelseskonfigurasjon feilet dersom man ikke er eier på hub [#1549](https://github.com/Puzzlepart/prosjektportalen365/issues/1549)
- Rettet et problem hvor provisjonering av dokumentbibliotek bare hentet 100 elementer [#1547](https://github.com/Puzzlepart/prosjektportalen365/issues/1547)
- Rettet et problem hvor opprettelse av statusrapporter feilet dersom URL-felt var i bruk [#1546](https://github.com/Puzzlepart/prosjektportalen365/issues/1546)
- Rettet et problem hvor eiere av personlige visninger ikke kunne redigere kolonner [#1553](https://github.com/Puzzlepart/prosjektportalen365/issues/1553)
- Rettet et problem hvor Prosjektkolonnekonfigurasjon verdier som inneholder punktum ikke ble korrekt vist på Porteføljeoversikten [#1557](https://github.com/Puzzlepart/prosjektportalen365/issues/1557)

---

## 1.9.1 - 07.05.2024

### Forbedringer

- Standard forhåndsvisning for migrerte tiltak (Tiltakshåndtering) er nå satt til 'Ingen forhåndsvisning' [#1480](https://github.com/Puzzlepart/prosjektportalen365/issues/1480)
- Mulighet for å skru på/av informasjonsmelding for dynamisk hjemmeside, standard av [#1484](https://github.com/Puzzlepart/prosjektportalen365/issues/1484)
- Tidslinjeliste baserer seg nå på område-id for å hente tidslinjeelementer, dette for å sikre at elementene hentes og vises riktig [#1477](https://github.com/Puzzlepart/prosjektportalen365/issues/1477)
- Støtte for tallfelt i redigeringspaneler for prosjektstatus, prosjektinformasjon og tidslinje-liste [#1496](https://github.com/Puzzlepart/prosjektportalen365/issues/1496)
- Forbedret ytelsen betraktelig og innlasting av store mengder prosjekter i prosjektutlisting webdel på forsiden av porteføljen [#1493](https://github.com/Puzzlepart/prosjektportalen365/pull/1493)
- Forbedret skript for å oppgradere eksisterende prosjektområder [#1475](https://github.com/Puzzlepart/prosjektportalen365/issues/1475), [#1487](https://github.com/Puzzlepart/prosjektportalen365/issues/1487)
- Forbedret filtreringsmuligheter for prosjekttidslinje på Porteføljenivå og Program/overordnet for underområder. Det er nå mulig å filtrere på prosjekter og prosjektinformasjon som er presisert i listen `Prosjektkolonner` [#1489](https://github.com/Puzzlepart/prosjektportalen365/issues/1489)
- Oppdatert `Fasesider` prosjekttillegg til å støtte den nye vertikale inndeling [#1521](https://github.com/Puzzlepart/prosjektportalen365/issues/1521)
- Dersom det er angitt et nytt navn til et prosjekt etter opprettelse blir dette nå synkronisert ned til porteføljen [#1518](https://github.com/Puzzlepart/prosjektportalen365/issues/1518)

### Feilrettinger

- Rettet et problem hvor listedata tilhørende tidligere prosjektstatusrapporter ikke ble hentet inn [#1472](https://github.com/Puzzlepart/prosjektportalen365/issues/1472)
- Rettet et problem hvor 'Hooks' ikke ble kjørt riktig på grunn av manglende 'body' i `POST` forespørsel [#1479](https://github.com/Puzzlepart/prosjektportalen365/issues/1479)
- Rettet et problem hvor dynamisk endring av prosjektforside via fasevelger ikke fungerte [#1481](https://github.com/Puzzlepart/prosjektportalen365/issues/1481)
- Rettet et problem hvor noen underområder ikke var klikkbare i administrasjon av underområder webdel [#1468](https://github.com/Puzzlepart/prosjektportalen365/issues/1468)
- Rettet et problem hvor URL til KUR-side ble feil ved godkjenning av en idé [#1393](https://github.com/Puzzlepart/prosjektportalen365/issues/1393)
- Rettet et problem hvor `Gjør om til overordnet prosjekt` knapp ble igjen etter omgjøringen og at `Administrer underområder` knapp ikke lengre var synlig [#1412](https://github.com/Puzzlepart/prosjektportalen365/issues/1412)
- Rettet et problem hvor `Vis alle målinger` ikke var synlig i `Gevinster for underområder` (Program/overordnet område) [#1461](https://github.com/Puzzlepart/prosjektportalen365/issues/1461)
- Rettet et problem hvor 'Tittel' fra `Prosjektkolonner` listen ikke ble angitt som visningsnavn for felter i Prosjektinformasjon [#1458](https://github.com/Puzzlepart/prosjektportalen365/issues/1458)
- Rettet et problem hvor kolonner var synlige i `Vis eller skjul kolonner` panelet på porteføljeoversikten selv om de skulle vært skjult [#1442](https://github.com/Puzzlepart/prosjektportalen365/issues/1442)
- Rettet et problem hvor sorteringsindikatorene for kolonner i aggregerte oversikter ikke var riktig sjekket av [#1429](https://github.com/Puzzlepart/prosjektportalen365/issues/1429)
- Rettet et problem hvor mapper ikke ble provisjonert dersom det eksisterte mapper med samme navn i prosjektet [#1497](https://github.com/Puzzlepart/prosjektportalen365/issues/1497)
- Rettet et problem hvor tekstfeltet knyttet til `Fase` ikke ble riktig synkronisert til portefølje [#1492](https://github.com/Puzzlepart/prosjektportalen365/issues/1492)
- Rettet et problem med visning av tallverdier i aggregerte oversikter hvor det ble lagt på en stor mengde desimaler [#1498](https://github.com/Puzzlepart/prosjektportalen365/issues/1498)
- Rettet et problem hvor publiseringsikon ikke ble vist i historikk nedtrekksmeny for `Statusrapporter` [#1350](https://github.com/Puzzlepart/prosjektportalen365/issues/1350)
- Rettet et problem hvor noen Idémodul listekommandoer ikke ble vist dersom andre Idé-lister var definert i `Idékonfigurasjon` [#1430](https://github.com/Puzzlepart/prosjektportalen365/issues/1430)
- Rettet et problem hvor avviklede termer ble vist i nedtrekksmenyer for taksonomi felter [#1499](https://github.com/Puzzlepart/prosjektportalen365/issues/1499)
- Rettet et problem hvor antall linjer angitt for et 'multi-linje' felt ikke ble reflektert i det nye redigeringspanelet [#1500](https://github.com/Puzzlepart/prosjektportalen365/issues/1500)
- Rettet et problem hvor valuta ikke ble riktig sortert på porteføljeoversikt og andre aggregerte oversikter [#1369](https://github.com/Puzzlepart/prosjektportalen365/issues/1369)
- Rettet et problem hvor eksportering av visninger som inneholdt felttypene 'valuta' og 'nummer' ble vist med masse desimaler [#1395](https://github.com/Puzzlepart/prosjektportalen365/issues/1395)
- Rettet et problem med visning av 'valuta' felt-verdier i redigeringspaneler for prosjektstatus og prosjektinformasjon [#1503](https://github.com/Puzzlepart/prosjektportalen365/issues/1503)
- Rettet et problem hvor visnings-id ikke la seg i URL feltet ved innlastning eller bytting av visninger i Porteføljeoversikt [#1355](https://github.com/Puzzlepart/prosjektportalen365/issues/1355)
- Rettet et problem hvor visnings-id ikke la seg i URL feltet ved opprettelse av nye visninger, samt oppdatering av visningen (Porteføljeoversikter og andre aggregerte oversikter) [#1441](https://github.com/Puzzlepart/prosjektportalen365/issues/1441)
- Rettet et problem hvor `Standardmal` ble satt som standard selvom andre maler var angitt som standard [#1471](https://github.com/Puzzlepart/prosjektportalen365/issues/1471)
- Rettet et problem hvor taksonomifelt i redigeringspanel ikke støttet nivåer av termer [#1504](https://github.com/Puzzlepart/prosjektportalen365/issues/1504)
- Rettet et problem hvor "Ansvarlig"-feltet i administrering av tiltak ikke viste personen som er valgt i feltet [#1506](https://github.com/Puzzlepart/prosjektportalen365/issues/1506)
- Rettet et problem hvor det ikke var mulig å lagre tom verdi i valuta/tall felt fra redigeringspanel [#1510](https://github.com/Puzzlepart/prosjektportalen365/issues/1510)
- Rettet et problem hvor lenke til prosjektets tidslinje ikke lenket riktig for program [#1511](https://github.com/Puzzlepart/prosjektportalen365/issues/1511)
- Rettet et problem hvor Ja/Nei kolonner ble vist som 1/0 i filterpanel [#1522](https://github.com/Puzzlepart/prosjektportalen365/issues/1522)
- Rettet et problem hvor migrering av tiltak feilet og frøs [#1524](https://github.com/Puzzlepart/prosjektportalen365/issues/1524)

---

## 1.9.0 - 08.02.2024

I denne versjonen er det gjort flere endringer på det visuelle uttrykket til Prosjektportalen, flere av komponentene er blitt helrenovert og fått nytt utseende og tilpasningsmuligheter. Sjekk ut [release notes](./releasenotes/1.9.0.md) for oversikt. Noen av de mest omfattende er:

- **Prosjektutlisting (forsiden av Prosjektportalen)**
  - Ny og interaktiv kortvisning med dynamiske farger og ny kommandolinje som er fullstendig tilpasningsvennlig [#1231](https://github.com/Puzzlepart/prosjektportalen365/pull/1231)
  - Ny listevisning med bedre sortering og metadata visning [#1236](https://github.com/Puzzlepart/prosjektportalen365/pull/1236)
  - Tilpasningsvennlig hurtigmeny for å komme fortere til sider eller lister på prosjektet [#1236](https://github.com/Puzzlepart/prosjektportalen365/pull/1236), [#1253](https://github.com/Puzzlepart/prosjektportalen365/pull/1253)
- **Porteføljeoversikt og aggregerte oversikter**
  - Porteføljeoversikt og aggregerte oversikt webdeler har fått oppdatert utseende med mer interaktivitet [#1255](https://github.com/Puzzlepart/prosjektportalen365/pull/1255)
  - Nye og forbedrete paneler for opprettelse og redigeringer av visninger og kolonner direkte i Porteføljeoversikten og aggregerte oversikter [#1202](https://github.com/Puzzlepart/prosjektportalen365/issues/1202), [#1203](https://github.com/Puzzlepart/prosjektportalen365/issues/1203), [#1210](https://github.com/Puzzlepart/prosjektportalen365/issues/1210), [#1199](https://github.com/Puzzlepart/prosjektportalen365/pull/1199), [#1272](https://github.com/Puzzlepart/prosjektportalen365/pull/1272)
  - Ny kolonneredigering for visninger i porteføljeoversikt og aggregerte oversikter ved bruk av `drag and drop` for å endre rekkefølge på kolonnene, samt skjul/vis [#1206](https://github.com/Puzzlepart/prosjektportalen365/issues/1206), [#1280](https://github.com/Puzzlepart/prosjektportalen365/pull/1280)
- **Fasevelger**
  - Ny, responsiv og mer interaktiv fasevelger [#1270](https://github.com/Puzzlepart/prosjektportalen365/pull/1270)
  - Ny og mer oversiktlig visning av fasesjekkpunkter og oppsummering ved endring av fase [#1289](https://github.com/Puzzlepart/prosjektportalen365/pull/1289)
  - Betraktelig forbedring rundt synkroniseringstid av faseendring [#1232](https://github.com/Puzzlepart/prosjektportalen365/pull/1232)
- **Prosjektstatus**
  - Nytt og forbedret utseende for prosjektstatusrapporter med seksjonsnavigator i toppen, seksjoner og matriser er fornyet [#1286](https://github.com/Puzzlepart/prosjektportalen365/pull/1286)
  - Nytt og forbedret panel for redigering og opprettelse av prosjektstatusrapporter [#1282](https://github.com/Puzzlepart/prosjektportalen365/pull/1282)
- **Prosjektinformasjon**
  - Prosjektinformasjon har fått oppdatert utseende med mer interaktivitet [#1262](https://github.com/Puzzlepart/prosjektportalen365/pull/1262)
  - Nytt og forbedret panel for redigering av prosjektinformasjon [#1227](https://github.com/Puzzlepart/prosjektportalen365/issues/1227)
  - Betraktelig forbedring rundt synkroniseringstid av prosjektinformasjon [#1232](https://github.com/Puzzlepart/prosjektportalen365/pull/1232)

### Ny funksjonalitet

- Støtte for å installere ulike kanaler for å kunne separere installasjoner i samme tenant [#1068](https://github.com/Puzzlepart/prosjektportalen365/issues/1068)
- Rask tilgang til nyttig informasjon med Footer for Prosjektportalen [#1290](https://github.com/Puzzlepart/prosjektportalen365/pull/1290)
- Idémodul er nå en del av standard + prosjektscoring og konfigurasjon [#1082](https://github.com/Puzzlepart/prosjektportalen365/issues/1082)
- Tving oppsett av prosjektmal dersom mal er låst og "Konfigurer automatisk" er satt til "Ja" i Maloppsett listen [#1115](https://github.com/Puzzlepart/prosjektportalen365/issues/1115)
- Mulighet for å angi etiketter på planneroppgaver [#1083](https://github.com/Puzzlepart/prosjektportalen365/issues/1083)
- Mulighet for å angi sortering på planneroppgaver [#1056](https://github.com/Puzzlepart/prosjektportalen365/issues/1056)
- Støtte for å håndtere tiltak for usikkerheter i Planner [#1273](https://github.com/Puzzlepart/prosjektportalen365/issues/1273)
- Støtte for tooltip-kolonne i porteføljeoversikten [#1079](https://github.com/Puzzlepart/prosjektportalen365/issues/1079)
- Visninger for programmer i Porteføljeoversikt [#933](https://github.com/Puzzlepart/prosjektportalen365/issues/933)
- Støtte for egendefinerte rekkefølger for kolonner i porteføljeoversikten [#1114](https://github.com/Puzzlepart/prosjektportalen365/issues/1114)
- Nye og forbedrete paneler for opprettelse og redigeringer av visninger og kolonner direkte i Porteføljeoversikten og aggregerte oversikter [#1202](https://github.com/Puzzlepart/prosjektportalen365/issues/1202), [#1203](https://github.com/Puzzlepart/prosjektportalen365/issues/1203), [#1210](https://github.com/Puzzlepart/prosjektportalen365/issues/1210), [#1199](https://github.com/Puzzlepart/prosjektportalen365/pull/1199)
- Ny kolonneredigering for visninger i porteføljeoversikt og aggregerte oversikter ved bruk av `drag and drop` for å endre rekkefølge på kolonnene, samt skjul/vis [#1206](https://github.com/Puzzlepart/prosjektportalen365/issues/1206)
- Ny oversikt: Kommunikasjonsplaner under Programminnhold [#965](https://github.com/Puzzlepart/prosjektportalen365/issues/965)
- Informasjon om valgte elementer for programadministrasjon og prosjektoppsett-dialog [#1189](https://github.com/Puzzlepart/prosjektportalen365/pull/1189)
- Nytt panel for redigering av prosjektinformasjon [#1227](https://github.com/Puzzlepart/prosjektportalen365/issues/1227)
- Nytt panel for redigering og opprettelse av prosjektstatusrapporter [#1282](https://github.com/Puzzlepart/prosjektportalen365/pull/1282)
- Nytt panel for redigering og opprettelse av tidslinjeelementer [#1288](https://github.com/Puzzlepart/prosjektportalen365/pull/1288)
- Ny og interaktiv kortvisning med dynamiske farger og ny kommandolinje som er fullstendig tilpasningsvennlig [#1231](https://github.com/Puzzlepart/prosjektportalen365/pull/1231)
- Ny listevisning av prosjekter med bedre sortering og metadata visning [#1236](https://github.com/Puzzlepart/prosjektportalen365/pull/1236)
- Tilpasningsvennlig hurtigmeny for å komme fortere til sider eller lister på prosjektet [#1236](https://github.com/Puzzlepart/prosjektportalen365/pull/1236)

### Forbedringer

- Store forbedringer på rammeverk, oppgradering til siste @pnp/sp v3 som vil øke ytelsen og brukeropplevelsen [#1219](https://github.com/Puzzlepart/prosjektportalen365/pull/1219)
- Kolonner i aggregerte oversikter kan nå gjøres grupperbare [#1020](https://github.com/Puzzlepart/prosjektportalen365/issues/1020)
- Malbibliotek-sti kan nå konfigureres i maloppsett-lista [#1179](https://github.com/Puzzlepart/prosjektportalen365/issues/1179)
- Prosjektinformasjon og prosjektnyheter vises nå i en vertikal seksjon på forsiden for å utnytte plassen bedre [#731](https://github.com/Puzzlepart/prosjektportalen365/issues/731)
- Støtte for egne visningsnavn og beskrivelser for prosjektinformasjon-felter for f.eks. Program [#1225](https://github.com/Puzzlepart/prosjektportalen365/pull/1314)
- Støtte for mer enn 500 restultater på oversikter i program [#1343](https://github.com/Puzzlepart/prosjektportalen365/issues/1343)
- Søket på porteføljeforsiden inkluderer nå prosjekteiere, prosjektledere, prosjekttype og tjenesteområder [#1281](https://github.com/Puzzlepart/prosjektportalen365/issues/1281)
- Forbedringer rundt rapportering og logging av feil/begrensninger under provisjonering av planneroppgaver [#1158](https://github.com/Puzzlepart/prosjektportalen365/pull/1158)
- Betraktelig forbedring rundt synkronisering av prosjektinformasjon [#1232](https://github.com/Puzzlepart/prosjektportalen365/pull/1232)
- Siste prosjekter webdel har fått nytt utseende og mer interaktiv [#1243](https://github.com/Puzzlepart/prosjektportalen365/pull/1243)
- Porteføljeoversikt og aggregerte oversikt webdeler har fått oppdatert utseende med mer interaktivitet [#1255](https://github.com/Puzzlepart/prosjektportalen365/pull/1255)
- Forbedret prosjekttidslinje for lettere navigasjon til prosjekters tidslinjer (fra venstre marg) [#1265](https://github.com/Puzzlepart/prosjektportalen365/pull/1265)
- Forbedret tidslinjeliste for å lettere opprette, redigere og slette elementer [#1265](https://github.com/Puzzlepart/prosjektportalen365/pull/1265)
- Visuelle forbedringer på kolonner og datatyper i porteføljeoversikt og aggregerte oversikter [#1268](https://github.com/Puzzlepart/prosjektportalen365/pull/1268)
- Programadministrasjon webdel har fått nytt utseende og mer interaktiv [#1298](https://github.com/Puzzlepart/prosjektportalen365/pull/1298)
- Alle filterpanel har fått et fornyet utseende med mer interaktivitet [#1299](https://github.com/Puzzlepart/prosjektportalen365/pull/1299)
- Hjelpeinnhold er flyttet til footer og fått nytt visuelt utseende [#1295](https://github.com/Puzzlepart/prosjektportalen365/pull/1295)
- Hjelpeinnhold har fått inført nivå, for å lettere skille om hjelpeinnholdet gjelder porteføljenivå eller prosjektnivå for eksempel [#1309](https://github.com/Puzzlepart/prosjektportalen365/pull/1309)

### Feilrettinger

- Fikset et problem hvor 'Alle prosjekter' ikke kunne settes som standard vertikal [#1163](https://github.com/Puzzlepart/prosjektportalen365/issues/1163)
- Fikset et problem med datatype filnavn for aggregerte oversikter [#1201](https://github.com/Puzzlepart/prosjektportalen365/pull/1201)
- Fikset et problem hvor prosjektforsiden ikke blir riktig vist etter Microsoft sin ny områdeoppretter [#1344](https://github.com/Puzzlepart/prosjektportalen365/issues/1344)

---

## 1.8.4 - 25.08.23

### Feilrettinger

- Rettet et problem hvor noen gjestebrukere ikke fikk opp prosjektadministrasjonsmuligheter [#1245](https://github.com/Puzzlepart/prosjektportalen365/issues/1245)
- Rettet et problkem hvor visningspanelet for prosjekter viser feil informasjon på porteføljeoversikten [#1247](https://github.com/Puzzlepart/prosjektportalen365/issues/1247)

---

## 1.8.3 - TBA

### Forbedringer

- Søk i aggregerte oversikter søker nå også på prosjektnavn [#1123](https://github.com/Puzzlepart/prosjektportalen365/issues/1123)
- Støtte for manuelle konfigurasjoner (JSON-format) i risikomatrise [#1120](https://github.com/Puzzlepart/prosjektportalen365/issues/1120)
- Porteføljeoversikten støtter nå visning av URL-kolonner [#1130](https://github.com/Puzzlepart/prosjektportalen365/pull/1130)
- Fiks for synkronisering dersom prosjekt mangler i den sentrale prosjekter-listen [#1121](https://github.com/Puzzlepart/prosjektportalen365/issues/1121)

### Feilrettinger

- Rettet et problem hvor låst mal hindret mulighet for å gjøre et prosjekt om til overordnet prosjekt [#1134](https://github.com/Puzzlepart/prosjektportalen365/issues/1134)
- Fikset et problem hvor 'Hooks' ikke ble kjørt på slutten av provisjoneringen av et prosjekt [#1127](https://github.com/Puzzlepart/prosjektportalen365/issues/1127)
- Fikset et problem hvor prosjekttidslinje på prosjektnivå ikke returnerte tidslinje-elementer for prosjektet [#1172](https://github.com/Puzzlepart/prosjektportalen365/pull/1172)
- Rettet en feil hvor Excel eksporten gir feilmelding når datofelt mangler data. [#1180](https://github.com/Puzzlepart/prosjektportalen365/issues/1180)
- Fikset et program hvor prosjekter ble vist selvom det ikke var tilknyttet prosjekter til et program [#1150](https://github.com/Puzzlepart/prosjektportalen365/pull/1150)

---

## 1.8.2 - 08.06.23

### Forbedringer

- Lagt inn nye knapper på 'Konfigurasjon' siden for Prosjektportalen (Prosjekter, Prosjektstatus og Tidslinjeinnhold), samt skjult 'Maloppsett' og 'Tidslinjeinnhold' fra områderinnhold [#1072](https://github.com/Puzzlepart/prosjektportalen365/issues/1072)
- Porteføljeoversikt: vis personlige visninger som egen "seksjon" [#1045](https://github.com/Puzzlepart/prosjektportalen365/issues/1045)
- Endret feltet GtSearchQuery til Note for å støtte lange spørringer. NB: Vil ikke endres gjennom oppgradering. Endre manuelt felttype til "Flere linjer med tekst" ved behov. [#970](https://github.com/Puzzlepart/prosjektportalen365/issues/970)
- Endret standardsortering av dokumentbiblioteker til å sortere på filnavn (var "Ingen" før)
- Standard visningsmodus er nå lagt til som egenskap for prosjektliste-webdelen [#1053](https://github.com/Puzzlepart/prosjektportalen365/issues/1053)

### Feilrettinger

- Fiks for uthenting av prosjektinformasjon for brukere uten tilgang til hubområdet [#1080](https://github.com/Puzzlepart/prosjektportalen365/issues/1080)
- Håndterer deaktiverte/stengte kontoer i kopiering av tillatelseskonfigurasjon [#1085](https://github.com/Puzzlepart/prosjektportalen365/issues/1085)
- Fiks for feil som noen ganger kunne oppstå i Prosjektinformasjon-webdelen [#1086](https://github.com/Puzzlepart/prosjektportalen365/issues/1086)
- Fiks for Gevinstoversikt på prosjektnivå [#1095](https://github.com/Puzzlepart/prosjektportalen365/issues/1095)
- Aggregerte oversikter henter nå ut alle elementer - tidligere ble det kun hentet maksimalt 500 [#1099](https://github.com/Puzzlepart/prosjektportalen365/issues/1099)
- Fikset problem dersom det ble oppgitt for mange vedlegg eller sjekkpunkter i planneroppgaver og innhold manglet [#1039](https://github.com/Puzzlepart/prosjektportalen365/issues/1039)
  - Det loggføres i `Logg` listen dersom begrensninger er nådd.
- Fiks for #1049 (feil ved publisering av statusrapporter) [#1049](https://github.com/Puzzlepart/prosjektportalen365/issues/1049)
- Oppgraderingsoperasjonene som kjører før oppgradering varsler nå om feil, og det ble rettet feil som gjorde at oppgradering i 1.8.0 og 1.8.1 ikke fungerte fullstendig [#1094](https://github.com/Puzzlepart/prosjektportalen365/issues/1094)
- Fikset et problem hvor "Vis i statusseksjonen" verdien ikke ble overholdt i visning av statusseksjoner

---

## 1.8.1 - 31.03.2023

### Forbedringer

- Dersom bruker har "Full kontroll" tilgangsnivå på området får bruker fulle rettigheter på området [#1054](https://github.com/Puzzlepart/prosjektportalen365/issues/1054)
- Tilgang for å opprette porteføljeoversikt-visninger er nå basert på tilgang til listen [#932](https://github.com/Puzzlepart/prosjektportalen365/issues/932)
- Alfabetisk sortering av filterverdier for ressursallokering [#1059](https://github.com/Puzzlepart/prosjektportalen365/issues/1059)
- Håndterer ugyldig låst mal (i property bag) i prosjektoppsettet [#1057](https://github.com/Puzzlepart/prosjektportalen365/issues/1057)
- Fjerning av unødvendig ekstra scrollbar på hjelpeinnholdsvinduet [#997](https://github.com/Puzzlepart/prosjektportalen365/issues/997)

### Feilrettinger

- Rettet feil i oppgraderingsskriptet der noen tenants ikke kunne hente alle hub children [#1041](https://github.com/Puzzlepart/prosjektportalen365/pull/1041)
- Rettet feil hvor kommandolinjen ikke ble vist som standard [#1042](https://github.com/Puzzlepart/prosjektportalen365/issues/1042)
- Rettet feil ved provisjonering av Bygg- og anleggsprosjekter dersom Fasesjekkliste var valgt [#1052](https://github.com/Puzzlepart/prosjektportalen365/issues/1052)
- Rettet feil hvor det ikke var mulig å synkronisere data fra 'Prosjektdata'-listen (Idébehandling) [#1048](https://github.com/Puzzlepart/prosjektportalen365/pull/1048)
- Rettet feil hvor termset for `FNs bærekraftsmål` manglet [#1058](https://github.com/Puzzlepart/prosjektportalen365/issues/1058)

---

## 1.8.0 - 28.02.2023

### Ny funksjonalitet

- 'Auto-complete' søk for maler i prosjektoppsett dialog [#837](https://github.com/Puzzlepart/prosjektportalen365/issues/837)
- Sok etter prosjekttillegg og standardinnhold i prosjektoppsett dialog [#839](https://github.com/Puzzlepart/prosjektportalen365/issues/839)
- Nytt felt: `FNs bærekraftsmål`, i prosjektinformasjon [#454](https://github.com/Puzzlepart/prosjektportalen365/issues/454)
- Mulighet for å se alle prosjekter man har tilgang til på forsiden [#724](https://github.com/Puzzlepart/prosjektportalen365/issues/724)
- Konfigurasjon av tekstfarge på prosjekttidslinje [#767](https://github.com/Puzzlepart/prosjektportalen365/issues/767)
- Statusrapport sammendrag i prosjektinformasjon [#368](https://github.com/Puzzlepart/prosjektportalen365/issues/368)
- Integrasjon av bygg- og anleggsmodulen (prosjektportalen365-bygganlegg) i Prosjektportalen 365 [#910](https://github.com/Puzzlepart/prosjektportalen365/issues/910)
  - For brukere som har skal oppgradere og ønsker bygg- og anllegsinnhold, må følgende parameter legges til: `-IncludeBAContent`. ⚠️
- Støtte for flere Planner planer per prosjekt [#906](https://github.com/Puzzlepart/prosjektportalen365/issues/906)
- Støtte for etikett på prosjektleveranser - tidslinje [#917](https://github.com/Puzzlepart/prosjektportalen365/issues/917)
- Dynamisk risiko- og mulighetsmatrise: Konfigurasjon av størrelse, farger osv... [#433](https://github.com/Puzzlepart/prosjektportalen365/issues/433)
- Lagt til nye felter for muligheter (status og kommentar), til prosjektstatus listen med tilhørende statusrapport seksjon 'Muligheter' [#499](https://github.com/Puzzlepart/prosjektportalen365/issues/#499)
- Søtte for å gjøre spesifikke maloppsett obligatoriske [#839](https://github.com/Puzzlepart/prosjektportalen365/issues/839)
- Nytt standard prosjekttillegg for fasesider [#784](https://github.com/Puzzlepart/prosjektportalen365/issues/784)
- Ny liste `Lists/Logg` [#842](https://github.com/Puzzlepart/prosjektportalen365/issues/842)
  - Det er opprettet en ny liste hvor systemet lagrer hendelser eller feil som oppstår (eksempel: ved prosjektopprettelse, endring av faser, osv...)

### Forbedringer

- Standard gruppering av tidslinje er satt til 'Type' [#768](https://github.com/Puzzlepart/prosjektportalen365/issues/768)
- Diverse UI/UX forbedringer for program komponentene [#693](https://github.com/Puzzlepart/prosjektportalen365/issues/693)
- Omdøpt 'Risikooversikt' til 'Usikkerhetsoversikt', dette inkluderer også statusrapport seksjonene. [#499](https://github.com/Puzzlepart/prosjektportalen365/issues/#499)
- Omarbeidet søkeopplevelse i hele Prosjektportalen [#884](https://github.com/Puzzlepart/prosjektportalen365/issues/884)
- Ekskludering av private/delte kanal områder når man søker etter områder (Program administrasjon) [#915](https://github.com/Puzzlepart/prosjektportalen365/issues/915)
- Aggregert innhold: Støtte for dokumentnavnkolonne med filtypeikon [#962](https://github.com/Puzzlepart/prosjektportalen365/issues/962)
- 'Oversikt' program webdel vil nå vise alle prosjekter, i samme stil som 'Porteføljeoversikt', med `øye` ikon som vises ved prosjekter brukeren ikke har tilgang til. [#961](https://github.com/Puzzlepart/prosjektportalen365/issues/961)
- Vis alle prosjekter i 'Administrasjon webdel' for program ruavhengig av tilganger, et `øye` ikon vises ved prosjekter brukeren ikke har tilgang til. [#972](https://github.com/Puzzlepart/prosjektportalen365/issues/972)
- Tittelkolonnen for aggregerte webdeler er nå gjengitt som en klikkbar lenke til listeelementet [#947](https://github.com/Puzzlepart/prosjektportalen365/issues/947)
- Vedvarende valg ved søk i Program Admin [#849](https://github.com/Puzzlepart/prosjektportalen365/issues/849)
- Persister søkeboksinnhold når du bytter fane i prosjektutlistingswebdelen [#989](https://github.com/Puzzlepart/prosjektportalen365/issues/989)
- Tidslinjen for et programs prosjekter viser nå en annen informasjonsmelding [#995](https://github.com/Puzzlepart/prosjektportalen365/issues/995)

### Feilrettinger

- Rettet et feil hvor ressursallokeringswebdelen ikke lastet på grunn av elementer som ikke var tildelt bruker eller rolle [#904](https://github.com/Puzzlepart/prosjektportalen365/issues/904)
- Rettet et problem hvor hubsite ikke ble funnet, noe som førte til inkonsekvenser og feil [#640](https://github.com/Puzzlepart/prosjektportalen365/issues/849)
- Rettet et feil hvor noen ganger rollen ble vist som eier av en ressursallokeringsoppføring [#916](https://github.com/Puzzlepart/prosjektportalen365/issues/916)
- Rettet et feil hvor '? Hjelp tilgjengelig'-knappen ikke ble vist ordentlig [#902](https://github.com/Puzzlepart/prosjektportalen365/issues/902), [#974](https://github.com/Puzzlepart/prosjektportalen365/issues/974)
- Rettet et feil hvor besøkende til et prosjekt ikke så fasevelger-webdelen [#948](https://github.com/Puzzlepart/prosjektportalen365/issues/948)
- Rettet et feil hvor det ikke var mulig å kollapse grupper i aggregerte webdeler [#945](https://github.com/Puzzlepart/prosjektportalen365/issues/945)
- Rettet et feil hvor '? Hjelp tilgjengelig'-knappen ikke kom med på eksisterende prosjekter [#844](https://github.com/Puzzlepart/prosjektportalen365/issues/844)
- Rettet et feil hvor webdeler ikke ble lastet ordentlig fordi brukeren ikke hadde en e-postkonto [#844](https://github.com/Puzzlepart/prosjektportalen365/issues/844)
- Rettet feil hvor brukere ikke kunne oppgradere fra 1.5.4-versjoner eller tidligere [#901](https://github.com/Puzzlepart/prosjektportalen365/issues/901)
- Rettet en feil hvor deler av 'Fasevelger' webdelen ikke ble vist ordentlig [#920](https://github.com/Puzzlepart/prosjektportalen365/issues/920)
- Rettet en feil hvor planneroppgaver uten 'plannavn' i 'Listeinnhold' mislyktes under prosjektoppsett [#976](https://github.com/Puzzlepart/prosjektportalen365/issues/976)
- Rettet en feil hvor lagring av øyeblikksbilde ikke fungerte i prosjektstatus [#955](https://github.com/Puzzlepart/prosjektportalen365/issues/955)
- Rettet feil med prosjektutlistingswebdelen, hvor gjester kunne se fanen "Alle prosjekter" [#996](https://github.com/Puzzlepart/prosjektportalen365/issues/996)
- Rettet standard overskriftsetiketter for usikkerhetsmatrisene [#999](https://github.com/Puzzlepart/prosjektportalen365/issues/999)
- Håndtering av ugyldige spesialtegn ved generering av et øyeblikksbilde for prosjektstatus [#1033](https://github.com/Puzzlepart/prosjektportalen365/issues/1033)

---

## 1.7.2 - 26.10.2022

### Ny funksjonalitet

- Added support to run hooks when changing phases [#747](https://github.com/Puzzlepart/prosjektportalen365/issues/747)
  - Example: Trigger API's, Flows, Logic Apps, Azure Functions, etc...
- Added check if projecttemplate is attempted to be applied to portfolio level [#748](https://github.com/Puzzlepart/prosjektportalen365/issues/748)
- Added better error handling for ProjectTimelines (Portfolio and project level) [#755](https://github.com/Puzzlepart/prosjektportalen365/issues/755)
- Custom Risk matrix cells (colors, headers, text, etc...) [#624](https://github.com/Puzzlepart/prosjektportalen365/issues/624)
- Script to fix planner issues, see 'Ensure-PlannerPlans' script [#752](https://github.com/Puzzlepart/prosjektportalen365/issues/752)
- Added 'Description' and 'Tag' as two new default fields to ProjectTimelineContent list [#764](https://github.com/Puzzlepart/prosjektportalen365/issues/764)
- Added better error handling for Resource allocation [#776](https://github.com/Puzzlepart/prosjektportalen365/issues/776)
- Added support for description/notes on planner tasks [#704](https://github.com/Puzzlepart/prosjektportalen365/issues/704)
- Added support for preview type on planner tasks [#718](https://github.com/Puzzlepart/prosjektportalen365/issues/718)
- Fix for problems where aggregated webpart pages didn't work properly [#754](https://github.com/Puzzlepart/prosjektportalen365/issues/754)
  - Top navigation bar elements ('Erfaringslogg', 'Gevinst-', 'Risiko-' and 'Leveranseoversikt') needs to be checked and fixed manually after upgrade to 1.7.2 ⚠️
- Integrated IdeaProcessing (from prosjektportalen365-addons) directly in Prosjektportalen 365 with improvements and new additions [#777](https://github.com/Puzzlepart/prosjektportalen365/issues/777)
  - This also adds sync functionality to synchronize ProjectData to newly created projects based off of ideas
  - Remove old IdeaProcessing webparts if you have used idea processing prior to 1.7.2 ⚠️
- Displaying parent projects in Project Information webpart [#760](https://github.com/Puzzlepart/prosjektportalen365/issues/760)
- Added ability to hide certain parts of the Project Information webpart [#670](https://github.com/Puzzlepart/prosjektportalen365/issues/670)
- Added inline help content function to sitepages and lists [#788](https://github.com/Puzzlepart/prosjektportalen365/issues/788)
- Added pre populated elements to help content list [#799](https://github.com/Puzzlepart/prosjektportalen365/issues/799)
- Added ability to group ProjectTimeline by projects, category and type (Project level) [#766](https://github.com/Puzzlepart/prosjektportalen365/issues/766)
  - Users can now also filter by category, found in the filter panel
- Project Admin Roles: Possiblity to select what roles and groups have permissions to which webparts and webpart components [#765](https://github.com/Puzzlepart/prosjektportalen365/issues/765)
- Added a script to ensure planner plans. This fixes an issue where the planner webpart stops working. [#752](https://github.com/Puzzlepart/prosjektportalen365/issues/752)
- Added a new section in ProjectInformation webpart to show parent/child projects. [#760](https://github.com/Puzzlepart/prosjektportalen365/issues/760)

### Forbedringer

- Changed phase callout from hover to clickable [#734](https://github.com/Puzzlepart/prosjektportalen365/issues/734)
- Installation now uses the new PnP.PowerShell module [#417](https://github.com/Puzzlepart/prosjektportalen365/issues/417)
  - Use -Interactive instead of -UseWebLogin when upgrading/installing ⚠️
- Information messages now uses a newer and stable version to render HTML [#762](https://github.com/Puzzlepart/prosjektportalen365/issues/762)
- Reduced amount of calls when loading ProjectTimeline, this improves the speed by alot! [#743](https://github.com/Puzzlepart/prosjektportalen365/issues/743)
- Filterpanel for Timeline: Project is now collapsed by default in the panel [#776](https://github.com/Puzzlepart/prosjektportalen365/issues/776)
- Restructured configuration page using 3 columns [#712](https://github.com/Puzzlepart/prosjektportalen365/issues/712)
- Multi taxonomy terms (ex: 'Tjenesteområde') are now shown as labels instead of just text [#827](https://github.com/Puzzlepart/prosjektportalen365/issues/827)
- Changed to use panel for showing ProjectInformation instead of dialog. [#725](https://github.com/Puzzlepart/prosjektportalen365/issues/725)
- Default grouping for timeline has been set to Type [#776](https://github.com/Puzzlepart/prosjektportalen365/issues/776)

### Feilrettinger

- Fixed slow loading of project logos [#648](https://github.com/Puzzlepart/prosjektportalen365/issues/648)
- Fixed a bug where default column values were wiped when importing documents through TemplateSelector dialog [#761](https://github.com/Puzzlepart/prosjektportalen365/issues/761)
- Fixed a bug where users could't see the callout dialog for ProjectTimeline at the bottom of the page [#771](https://github.com/Puzzlepart/prosjektportalen365/issues/771)
- Fixed a bug with ProgramAdministration where ProjectTable did not keep selected items while searching [#759](https://github.com/Puzzlepart/prosjektportalen365/issues/759)
- Fixed a bug where adding projects as children did not sync properly [#800](https://github.com/Puzzlepart/prosjektportalen365/pull/800)

---

## 1.6.1 - 01.07.2022

### Ny funksjonalitet

- Added ViewId for views in aggregated web parts which is set in the url

---

## 1.6.0 - 16.06.2022

### Ny funksjonalitet

- Added timeline configuration list (Customize how timeline elements are displayed, their colors, sorting and more) [#678](https://github.com/Puzzlepart/prosjektportalen365/issues/678)
  - This applies to Portfolio, Project and Program timelines
- Added possibility to include project deliveries on timeline (beta) [#679](https://github.com/Puzzlepart/prosjektportalen365/issues/679)
  - This applies to Portfolio, Project and Program timelines
- Added ability to run hooks in the txt provisioning template [#700](https://github.com/Puzzlepart/prosjektportalen365/issues/700)
  - Example: Trigger API's, Flows, Logic Apps, Azure Functions, etc...
- Added 'Prosjektinnholdskolonner' list to define columns which are used for the aggregated web parts [#706](https://github.com/Puzzlepart/prosjektportalen365/issues/706)
  - 'Datakilder' has been expanded with 'Prosjekt odata spørring' column to filter the projects in the datasource query

### Forbedringer

- Expanded aggregated webparts with similar functionality as PortfolioOverview [#706](https://github.com/Puzzlepart/prosjektportalen365/issues/706)
  - Views, Filters, Grouping has been added to make them more dynamic
  - The aggregated webparts are: 'Erfaringslogg', 'Leveranseoversikt' and 'Risikooversikt'
  - 'Gevinstoversikt'has been reworked as an aggregated webpart and will work the same
  - 'Datakilder' list has been expanded with three new columns connected to 'Prosjektinnholdskolonner' list
- Improvements to styling, sorting and information messages for the Document Template Selector [#711](https://github.com/Puzzlepart/prosjektportalen365/issues/711)

### Feilrettinger

- Fixed issue with syncing of project properties not always triggering [#736](https://github.com/Puzzlepart/prosjektportalen365/issues/736)
- Fixed issue with resource allocation percentage not showing [#610](https://github.com/Puzzlepart/prosjektportalen365/issues/610). NB: The script UpgradeAllSitesToLatest.ps1 needs to be run to fix the issue for old sites!
- Fixed issue with setup dialog, where having more than 6 default items didn't render well [#702](https://github.com/Puzzlepart/prosjektportalen365/issues/702)

---

## 1.5.0 - 01.04.2022

### Ny funksjonalitet

- Added functionality for dynamic welcomepages based on project phases [#643](https://github.com/Puzzlepart/prosjektportalen365/issues/643)
- Added 'Vis alle egenskaper' button with panel to ProjectInformation webpart [#650](https://github.com/Puzzlepart/prosjektportalen365/issues/650)
- Added support for {site} token in Planner-tasks [#646](https://github.com/Puzzlepart/prosjektportalen365/issues/646)
- Add possibility to lock'project template configurations [#645](https://github.com/Puzzlepart/prosjektportalen365/issues/645)
- Changed header in projectstatus report to show date when published instead of when created [#654](https://github.com/Puzzlepart/prosjektportalen365/issues/654)
- Supporting permission groups for specific project template [#651](https://github.com/Puzzlepart/prosjektportalen365/issues/651)
- Added Program and parent functionality (Can add projects as children of another to give the following overviews):
  - General Overview and status (Portfolio overview)
  - Gains overview
  - Timeline
  - Deliveries
  - Risks and benefits

### Forbedringer

- If there are no items in the list "Fasesjekkeliste". "Gå til fasesjekklisten" button won't show and the empty dialog when changing phase is skipped [#660](https://github.com/Puzzlepart/prosjektportalen365/issues/660)

### Feilrettinger

- Fixed bug where ProjectTimeline would not load properly [#661](https://github.com/Puzzlepart/prosjektportalen365/issues/661)
- Fixed bug where Risks, Deliveries and Exp.Log would sometimes not load [#668](https://github.com/Puzzlepart/prosjektportalen365/issues/668)

---

## 1.4.0 - 08.02.2022

### Ny funksjonalitet

- Added new template configuration list "Maloppsett" used for project setup [#617](https://github.com/Puzzlepart/prosjektportalen365/issues/617) [#594](https://github.com/Puzzlepart/prosjektportalen365/issues/594)
- Added GtProjectLifecycleStatus in "Prosjektegenskaper" and as a filter in "Porteføljeoversikt" [#587](https://github.com/Puzzlepart/prosjektportalen365/issues/587)

### Forbedringer

- No longer resetting portfolio navigation on upgrade [#567](https://github.com/Puzzlepart/prosjektportalen365/issues/567)

### Feilrettinger

- Fixed persistant filter checkbox on view change [#545](https://github.com/Puzzlepart/prosjektportalen365/issues/545)
- Fixed installation error with hidden fieldrefs [#622](https://github.com/Puzzlepart/prosjektportalen365/issues/622)
- Fixed issue where changing phase via phase selector web part was not synced to the portfolio site [#628](https://github.com/Puzzlepart/prosjektportalen365/issues/628)
- Fixed small alignment issue with project template selector [#638](https://github.com/Puzzlepart/prosjektportalen365/issues/638)
- Reformulated GtShowInPorfolio description to encompass more than uncertainties [#615](https://github.com/Puzzlepart/prosjektportalen365/issues/615)
- Added support for syncing number and currency fields in project properties [#612](https://github.com/Puzzlepart/prosjektportalen365/issues/612)
- Changed behavior when deleting a status report [#597](https://github.com/Puzzlepart/prosjektportalen365/issues/597)
- Changed behavior when deleting timeline item [#569](https://github.com/Puzzlepart/prosjektportalen365/issues/569)

---

## 1.3.1 - 20.12.2021

### Ny funksjonalitet

- Added upgrade script for existing projects to add 1.3.0 functionality (project timeline page) [#591](https://github.com/Puzzlepart/prosjektportalen365/issues/591)

---

## 1.3.0 - 22.10.2021

### Ny funksjonalitet

- Added a new project webpart 'Prosjekttidslinje' for showcasing projects and items for the current project on a timeline [#497](https://github.com/Puzzlepart/prosjektportalen365/issues/497)
- Added read-only project cards to project list on the frontpage [#498](https://github.com/Puzzlepart/prosjektportalen365/issues/498)
- Added new multi-user field _Prosjektstøtte_ [#526](https://github.com/Puzzlepart/prosjektportalen365/issues/526)
- Added "Avventer" as a new choice for "Prosjektstatus" [#537](https://github.com/Puzzlepart/prosjektportalen365/issues/537)

### Forbedringer

- Removed "Home" from Portfolio menu bar [#527](https://github.com/Puzzlepart/prosjektportalen365/issues/527)
- Removed list views and risk matrix from previous status reports [#374](https://github.com/Puzzlepart/prosjektportalen365/issues/374)
- Improved rendering of user fields in "Prosjektinformasjon" [#576](https://github.com/Puzzlepart/prosjektportalen365/issues/576)
- Added visual indicator in the portfolio overview for projects where you don't have access [#563](https://github.com/Puzzlepart/prosjektportalen365/issues/563) [#578](https://github.com/Puzzlepart/prosjektportalen365/issues/578)

### Feilrettinger

- Fixed UI bug by downgrading the `office-ui-fabric-react` package version to `6.214.0` [#535](https://github.com/Puzzlepart/prosjektportalen365/issues/535)
- Fixed redirect after creating a new project status [#530](https://github.com/Puzzlepart/prosjektportalen365/issues/530)
- Fixed project wizard bug when project is attached to another hub [#532](https://github.com/Puzzlepart/prosjektportalen365/issues/532)
- Fixed wrong phases being displayed when switching between projects with different phases [#520](https://github.com/Puzzlepart/prosjektportalen365/issues/520)
- Fixed issue with upgrading where deprecated pages/webparts were not removed [#588](https://github.com/Puzzlepart/prosjektportalen365/issues/588)

---

## 1.2.9 - 08.09.2021

### Ny funksjonalitet

- Added multiline text-wrapping in project status [#493](https://github.com/Puzzlepart/prosjektportalen365/issues/493)
- Added description for site template [#500](https://github.com/Puzzlepart/prosjektportalen365/issues/500)

### Feilrettinger

- Fixed issue where the site design had to be applied post project creation [#492](https://github.com/Puzzlepart/prosjektportalen365/issues/492)
- Fixed date not being recognized when exporting Portfolio overview to Excel. [#495](https://github.com/Puzzlepart/prosjektportalen365/issues/495)
- Fixed issue where changing project phase did not always update the portfolio page [#518](https://github.com/Puzzlepart/prosjektportalen365/issues/518)

---

## 1.2.8 - 17.06.2021

### Ny funksjonalitet

- Added rich text and lineshift support to field in project information [#502](https://github.com/Puzzlepart/prosjektportalen365/issues/502)

### Feilrettinger

- Fixed issue with checklist status field missing options [#485](https://github.com/Puzzlepart/prosjektportalen365/issues/485)

---

## 1.2.7 - 20.05.2021

### Ny funksjonalitet

- Added a new portfolio webpart, 'Prosjekttidslinje' for showcasing projects on a timeline [#435](https://github.com/Puzzlepart/prosjektportalen365/issues/435)
- Added list 'Tidslinjeinnhold' to portfolio level [#437](https://github.com/Puzzlepart/prosjektportalen365/issues/437)
- Added 'Description' to document templates [#379](https://github.com/Puzzlepart/prosjektportalen365/issues/379)
- Supporting pre-defined template setting [#461](https://github.com/Puzzlepart/prosjektportalen365/issues/461)
- Added "Last Report Date" to Portfolio status overview [#393](https://github.com/Puzzlepart/prosjektportalen365/issues/393)
- Added report created date next to Project Status title [#456](https://github.com/Puzzlepart/prosjektportalen365/issues/456)

### Feilrettinger

- Avoiding overwrite of portfolio views, columns, column configuration and insights graphs on update [#440](https://github.com/Puzzlepart/prosjektportalen365/issues/440)
- Overwriting configuration page to support new configuration links on update [#425](https://github.com/Puzzlepart/prosjektportalen365/issues/425)
- Fixed portfolio overview crashing when default view was selected [#428](https://github.com/Puzzlepart/prosjektportalen365/issues/428)
- Fixed inconsistent version history settings of lists [#465](https://github.com/Puzzlepart/prosjektportalen365/issues/465)
- Fixed Excel export issues at portfolio level [#480](https://github.com/Puzzlepart/prosjektportalen365/issues/480)

### Forbedringer

- Changed Portfolio status view columns from "comments" to "status" [#451](https://github.com/Puzzlepart/prosjektportalen365/issues/451)
- Improved project properties sync and fetching [#444](https://github.com/Puzzlepart/prosjektportalen365/issues/444) [#449](https://github.com/Puzzlepart/prosjektportalen365/issues/449)
- Overviews using PortfolioAggregation (Benefit overview, Experience log, Delivery overview, Risk overview) now initially sort on project and grouping now automatically sorts group from A-Z by project. Also removes groups when sorting to avoid the issue found in [#459](https://github.com/Puzzlepart/prosjektportalen365/issues/459)
- Updated description for most of the SiteFields throughout 'Prosjektportalen' [#467](https://github.com/Puzzlepart/prosjektportalen365/issues/467)
- Deactivated Export to Excel button on portfolio overview as well as aggregated portfolio pages (Gevinstoversikt, Erfaringslogg, Leveranseoversikt, Risikooversikt) [#475](https://github.com/Puzzlepart/prosjektportalen365/issues/475)

---

## 1.2.6 - 03.03.2021

### Ny funksjonalitet

- Added project template name to project properties [#380](https://github.com/Puzzlepart/prosjektportalen365/issues/380)
- Added support for phase sub text in phase selector [#381](https://github.com/Puzzlepart/prosjektportalen365/issues/381)
- Added support for navigation folders in document template picker [#382](https://github.com/Puzzlepart/prosjektportalen365/issues/382)
- Added support for permission configuration using a configuration list on the hubsite [#387](https://github.com/Puzzlepart/prosjektportalen365/issues/387)
- Added Description field to Usikkerhet [#410](https://github.com/Puzzlepart/prosjektportalen365/issues/410)
- Enabled version history on Prosjektmaler list [#359](https://github.com/Puzzlepart/prosjektportalen365/issues/359)

### Feilrettinger

- Fixes issues with single folder in "Hent dokumentmal" [#376](https://github.com/Puzzlepart/prosjektportalen365/issues/376)
- Issues with custom project fields [#378](https://github.com/Puzzlepart/prosjektportalen365/issues/378)
- Fix for visible check in project information web part [#385](https://github.com/Puzzlepart/prosjektportalen365/issues/385)
- Setting phase check list and planner task list as visible [#389](https://github.com/Puzzlepart/prosjektportalen365/issues/389)
- Flexible portfolio aggregation web part [#394](https://github.com/Puzzlepart/prosjektportalen365/issues/394)
- Copying for documents to new projects [#399](https://github.com/Puzzlepart/prosjektportalen365/issues/399)
- Fixes issues with more than one status report template [#400](https://github.com/Puzzlepart/prosjektportalen365/issues/400)
- Fixed issues with missing projects on the front page [#364](https://github.com/Puzzlepart/prosjektportalen365/issues/364)
- Fixed support for latest PnP PowerShell [#377](https://github.com/Puzzlepart/prosjektportalen365/issues/377)

---

## 1.2.4 - 30.11.2020

### Ny funksjonalitet

- Added "default" option for extensions, similar to list content [#328](https://github.com/Puzzlepart/prosjektportalen365/issues/328)
- Added info message if there are unpublished statusreports [#340](https://github.com/Puzzlepart/prosjektportalen365/issues/340)
- Added published/unpublished indicators for statusreports in dropdown and ribbon [#341](https://github.com/Puzzlepart/prosjektportalen365/issues/341)
- Added possiblity to delete unpublished statusreports [#343](https://github.com/Puzzlepart/prosjektportalen365/issues/343)
- Added PNG snapshot when publishing project status [#337](https://github.com/Puzzlepart/prosjektportalen365/issues/337)

### Feilrettinger

- Restricted access for members to certain lists [#356](https://github.com/Puzzlepart/prosjektportalen365/issues/356)
- Improved failure handling for PlannerConfiguration task in Project Setup [#329](https://github.com/Puzzlepart/prosjektportalen365/issues/329)
- Support adding AD groups to get porfolio insights from SP group [#332](https://github.com/Puzzlepart/prosjektportalen365/issues/332), [#352](https://github.com/Puzzlepart/prosjektportalen365/issues/352)
- Change to latest statusreport when creating a new statusreport [#343](https://github.com/Puzzlepart/prosjektportalen365/issues/343)
- Issue were user couldn't exit the portfolio filter pane [#353](https://github.com/Puzzlepart/prosjektportalen365/issues/353)

---

## 1.2.3 - 2020-10-07

### Ny funksjonalitet

- Descriptions on configuration page [#301](https://github.com/Puzzlepart/prosjektportalen365/issues/301)
- New group "Porteføljeinnsyn". Grants users in this group insight into all projects in the portfolio [#305](https://github.com/Puzzlepart/prosjektportalen365/issues/305)
- "Porteføljeinnsyn" button on configuration page for adding users to the group [#306](https://github.com/Puzzlepart/prosjektportalen365/issues/306)
- Risk matrix toggle: Before and after risk reduction measures [#293](https://github.com/Puzzlepart/prosjektportalen365/issues/293)
- Support for planner tasks references/attachments [#287](https://github.com/Puzzlepart/prosjektportalen365/issues/287)

### Feilrettinger

- View in portfolio overview was not changeable for non-admin users [#308](https://github.com/Puzzlepart/prosjektportalen365/issues/308)
- Projects set to Avsluttet are no longer visible on the front page [#307](https://github.com/Puzzlepart/prosjektportalen365/issues/307)

### Forbedringer

- Disabled "Ny statusrapport" when a report is unpublished. [#309](https://github.com/Puzzlepart/prosjektportalen365/issues/309)

---

## 1.2.2 - 2020-06-24

### Ny funksjonalitet

- Planner tasks copied to the project site during provisioning get label Metodikk [#276](https://github.com/Puzzlepart/prosjektportalen365/issues/276)

---

#### 1.2.1 - 2020-05-22

### Ny funksjonalitet

- Not using refiners from search anymore in `PortfolioOverview`, retrieving the values from the current collection instead [#244](https://github.com/Puzzlepart/prosjektportalen365/issues/244)
- Removed lists Information and Milestones [#266](https://github.com/Puzzlepart/prosjektportalen365/issues/266)

### Feilrettinger

- Removed "Add to portfolio" on Opportunities [#270](https://github.com/Puzzlepart/prosjektportalen365/issues/270)

---

## 1.2.0 - 2020-02-21

### Ny funksjonalitet

- Support for different phase term sets (to fully support different project templates/types) [#201](https://github.com/Puzzlepart/prosjektportalen365/issues/201)
- Support for different project metadata for different project types/templates
- Ability to connect template(s) to list content config
- Support for provisioning documents and folders to new project sites [#190](https://github.com/Puzzlepart/prosjektportalen365/issues/190)
- New column `Skjult` added to the list `Listeinnhold` [#227](https://github.com/Puzzlepart/prosjektportalen365/issues/227)
- Add the ability to set a template in Prosjektmaler as default [#233](https://github.com/Puzzlepart/prosjektportalen365/issues/233)
- Add the ability to set a icon for Prosjektmaler [#233](https://github.com/Puzzlepart/prosjektportalen365/issues/233)
- Improved layout for project template selector [#233](https://github.com/Puzzlepart/prosjektportalen365/issues/233)
- Support for role-only for resource allocation [#214](https://github.com/Puzzlepart/prosjektportalen365/issues/214)
- Misc allocation improvements [#139](https://github.com/Puzzlepart/prosjektportalen365/issues/139)
- Moving planner configuration to `Lists/Listeinnhold` (also support for cascade import [#228](https://github.com/Puzzlepart/prosjektportalen365/issues/228)
- Add `Gevinsteier` to `Gevinstanalyse og gevinstrealiseringsplan` [#162](https://github.com/Puzzlepart/prosjektportalen365/issues/162)
- Improved UI for summary view phase change modal [#235](https://github.com/Puzzlepart/prosjektportalen365/issues/235)
- Support for description for list content configurations ([#240](https://github.com/Puzzlepart/prosjektportalen365/issues/240))

### Feilrettinger

- Header columns mispositioned in portfolio overview [#207](https://github.com/Puzzlepart/prosjektportalen365/issues/207)
- Issue with mandatory project properties not synced to created projects [#215](https://github.com/Puzzlepart/prosjektportalen365/issues/215)
- Disabled template dropdown in project configurator if there's only 1 template selected

---

## 1.1.9 - 2020-01-20

### Feilrettinger

- Fixed rendering of status sections, some properties had no effect [#180](https://github.com/Puzzlepart/prosjektportalen365/issues/180)
- Sync project propertes after phase change [#196](https://github.com/Puzzlepart/prosjektportalen365/issues/196)
- Fixed an issue with installation script
- Fixed an overview with retrieving document template and library picker [#197](https://github.com/Puzzlepart/prosjektportalen365/issues/197)

### Ny funksjonalitet

- Installation writes to output which user it is connected with [#187](https://github.com/Puzzlepart/prosjektportalen365/issues/187)

---

## 1.1.8 - 2020-01-10

### Feilrettinger

- Stopped using PnP connections (which caused some issues) [#185](https://github.com/Puzzlepart/prosjektportalen365/issues/185)
- Removed library URL field from Listeinnhold list [#183](https://github.com/Puzzlepart/prosjektportalen365/issues/183)

---

## 1.1.7 - 2020-01-09

### Ny funksjonalitet

- RiskMatrix added as separate web part #97
- RiskMatrix added to project status [#172](https://github.com/Puzzlepart/prosjektportalen365/issues/172)
- Improved error messages when provisioning new projects [#170](https://github.com/Puzzlepart/prosjektportalen365/issues/170)
- Including previous budget numbers in new project status [#167](https://github.com/Puzzlepart/prosjektportalen365/issues/167)
- Better support for the Portfolio administrator role [#133](https://github.com/Puzzlepart/prosjektportalen365/issues/133)
- Made it possible to work with draft and published versions of project status reports [#119](https://github.com/Puzzlepart/prosjektportalen365/issues/119)
- Support for copying more than 100 items in CopyListData (up to 500)
- Support for installing to /teams/ [#177](https://github.com/Puzzlepart/prosjektportalen365/issues/177)

### Feilrettinger

- Fixed lookups in list 'Prosjektkolonnekonfigurasjon' [#142](https://github.com/Puzzlepart/prosjektportalen365/issues/142)
- Fixed colors and columns not matching content [#134](https://github.com/Puzzlepart/prosjektportalen365/issues/134)
- Fixed an issue with invalid web part properties on Oppgaver.aspx [#164](https://github.com/Puzzlepart/prosjektportalen365/issues/164)
- Added support for currency fields in Portfolio Insights [#155](https://github.com/Puzzlepart/prosjektportalen365/issues/155)
- Fields with \_ in field name doesn't sync to portfolio
- Persists selection for ListContentSection/ExtensionsSection [#182](https://github.com/Puzzlepart/prosjektportalen365/issues/182)

---

## 1.1.6 - 2019-11-14

### Feilrettinger

- Fixed a bug with current phase not being displayed in phase web part on project frontpage [#149](https://github.com/Puzzlepart/prosjektportalen365/issues/149)

---

## 1.1.5 - 2019-11-13

### Ny funksjonalitet

- Support for PSCredential in Install script [#145](https://github.com/Puzzlepart/prosjektportalen365/issues/145)
- Added missing resource for choice option (Choice_GtResourceAbsence_Linetasks) [#148](https://github.com/Puzzlepart/prosjektportalen365/issues/148)

### Feilrettinger

- Fixed project column configuration to make status colors work in portfolio overview [#142](https://github.com/Puzzlepart/prosjektportalen365/issues/142)

---

## 1.1.4 - 2019-10-30

### Ny funksjonalitet

- Added list 'Interessentregister' to portfolio level
- Using list fields instead of content type for 'Dokumenter' to keep the OOTB document type dropdown [#136](https://github.com/Puzzlepart/prosjektportalen365/issues/136)
- Updated Standardmal.txt to include Parameters
- Fixed colors and columns not matching content for resource allocation [#134](https://github.com/Puzzlepart/prosjektportalen365/issues/134)

---

## 1.1.3 - 2019-10-15

### Feilrettinger

- Fixed issue with document template selector on frontpage [#128](https://github.com/Puzzlepart/prosjektportalen365/issues/128)
- Include active/inactive projects field to filter projects from portfolio #99
- Fixed planner task creation. Still creating a plan even though setting `copyPlannerTasks` is set to `false` [#132](https://github.com/Puzzlepart/prosjektportalen365/issues/132)
- Fixed an issue with duplicate list items [#135](https://github.com/Puzzlepart/prosjektportalen365/issues/135)

---

## 1.1.2 - 2019-10-10

### Feilrettinger

- Added `-SkipTaxonomy` switch to Install script

---

## 1.1.1 - 2019-10-09

### Feilrettinger

- Fixed handling of user fields in project properties sync
- Fixed cache issue for ProjectInformation web part
- Economy fields also hidden from list instance due to issue with content type updates
- Added around in PortfolioOverview to fix issue with scroll [#116](https://github.com/Puzzlepart/prosjektportalen365/issues/116)

---

Formatet er basert på [Keep a Changelog](http://keepachangelog.com/en/1.0.0/) og dette prosjektet følger [Semantic Versioning](http://semver.org/spec/v2.0.0.html).
