<!--
Utkast til wikisiden «Idemodulen» (https://github.com/Puzzlepart/prosjektportalen365/wiki/Idemodulen),
D47 i docs/plans/ideamodule-revamp.md. Flytteskriptet og oppgraderingen lenker til siden. Den
publiseres på wikien først når brukeren sier ja, og før 1.16 slippes.
-->

# Idémodulen

Fra versjon 1.16 registreres, anbefales, vurderes og besluttes ideer i idémodulen på huben. Hver
idéprosess har én idéliste. Denne siden er for administratorer: hvordan idéprosessene er satt
opp, hvordan en idéliste lages for hånd, og hvordan ideer fra en tidligere versjon flyttes til én
liste.

## Idéprosesser og idélister

- En idéprosess er en rad i listen **Idékonfigurasjon** på huben. Raden har prosessens navn, og
  tittelen på listen ideene ligger i.
- En ny installasjon har prosessen **Standard** med listen **Ideer** (engelsk: Ideas).
- Huben kan ha flere idéprosesser, hver med sin egen liste. Modulen åpner i den første, og
  brukeren bytter i nedtrekkslisten **Idéprosess** på startsiden. Valget huskes på enheten.
- En områdeadministrator endrer en prosess under **Innstillinger** på idémodulens startside: navn
  og liste, overskrift og setning på startsiden, tekstene i anbefalingen og beslutningen, og
  valgene der, med verdien hvert valg skriver i listen. Der legges også nye prosesser til
  (**Ny prosess**), og der kontrolleres listen (**Kontroll av listen**).

## Lage en idéliste for hånd

En ny idéprosess trenger en liste, som lages for hånd før eller etter at prosessen legges til i
innstillingene. Listen må være satt opp slik listen Ideer er:

1. Lag en ny, tom liste på huben, med den tittelen prosessen skal bruke.
2. **Innholdstypen Idé.** I listeinnstillingene, under avanserte innstillinger, tillat
   administrasjon av innholdstyper. Legg til innholdstypen **Idé** (engelsk: Idea) fra områdets
   innholdstyper, gjør den til standard og fjern **Element**. Idé har alle feltene modulen leser,
   også poengsummen og prioriteten.
3. **Rettigheter per element.** Under avanserte innstillinger: lesetilgang til alle elementer, og
   opprette elementer og redigere bare elementer brukeren selv har opprettet.
4. **Tillatelser.** Stopp arvingen av tillatelser fra huben, og gi:
   - hubens eiere: **Full kontroll**
   - hubens medlemmer og besøkende: **Bidra**
   - de som behandler ideene, for eksempel gruppen **Idebehandlere** (engelsk: Idea processors):
     **Behandle ideer** (engelsk: Process ideas)

   Fjern de andre tilgangene listen fikk med seg da arvingen stoppet. Nivået Behandle ideer lar
   en behandler redigere alle ideer, også andres, uten å kunne endre listen. Det er laget på huben
   av installasjonen.
5. **Visningen.** Idémodulens oversikt viser kolonnene i listens standardvisning, med fase, score
   og prioritering etter tittelen. Legg til kolonnene dere vil se der.
6. Legg prosessen til i idémodulen med **Ny prosess** under Innstillinger, eller endre listen til
   en prosess der. **Kontroll av listen** sier fra om noe av dette mangler.

## Flytte ideer fra Idéregistrering og Idébehandling

Før 1.16 lå ideene i to lister, Idéregistrering og Idébehandling, med tre listekommandoer.
Oppgraderingen til 1.16 fjerner kommandoene og lar ideene ligge i de gamle listene. Idémodulen
viser ikke ideene før de er flyttet, og hver oppgradering minner om det til de er flyttet. Flytt
dem rett etter oppgraderingen.

### Slik flytter du

1. For prosessen **Standard** er mållisten **Ideer**, som oppgraderingen laget. For en annen
   prosess lager du mållisten for hånd først, som beskrevet over.
2. Kjør skriptet fra installasjonspakken, først med `-WhatIf`. Det leser, forteller hva det ville
   gjøre og skriver ingenting til SharePoint:

   ```powershell
   .\Scripts\Move-IdeasToIdeaList.ps1 -Url https://contoso.sharepoint.com/sites/pp365 -WhatIf
   ```

   Les advarslene, og loggen skriptet skriver (se under).
3. Kjør skriptet på nytt uten `-WhatIf` for å flytte ideene.
4. Har huben flere prosesser som ikke er flyttet, nevner du prosessen og mållisten:

   ```powershell
   .\Scripts\Move-IdeasToIdeaList.ps1 -Url https://contoso.sharepoint.com/sites/pp365 -Process "Innovasjon" -TargetList "Innovasjonsideer"
   ```

Du logger på som ved installasjonen. Skriptet trenger tilgang til å lese de gamle listene og
skrive i mållisten og Idékonfigurasjon.

### Hva skriptet gjør

- Hver rad i Idéregistrering blir én rad i mållisten, med verdiene fra raden i Idébehandling som
  hører til den, på samme rad.
- Tittel, Innmelder og Andre kommentarer finnes på begge radene. Verdien fra Idébehandling brukes
  når den er fylt ut, ellers verdien fra Idéregistrering.
- Opprettet og Opprettet av beholdes fra registreringen. Endret og Endret av tas fra den raden som
  ble endret sist.
- Alle kolonner mållisten har med samme interne navn kopieres, også kolonner dere har lagt til
  selv. Skriptet sier fra om kolonner med verdier som mållisten mangler, før det kopierer noe.
  Verdiene der blir liggende i de gamle listene.
- Lenken til prosjektdata kopieres som den er. Poengsum og prioritet regnes ut på nytt i
  mållisten.
- Har én idé flere rader i Idébehandling, flyttes den nyeste. De andre blir liggende i
  Idébehandling, og loggen nevner dem. En rad i Idébehandling uten registreringsrad flyttes som en
  egen idé.
- Vedlegg blir liggende i de gamle listene, og loggen nevner hvilke ideer som har vedlegg.
- Når alle ideene er flyttet, peker prosessens rad i Idékonfigurasjon på mållisten, og
  idémodulen viser ideene.
- Skriptet sletter ingenting. Idéregistrering og Idébehandling blir liggende som de var, som et
  arkiv.
- Versjonshistorikken flyttes ikke, og lenker som inneholder en idés gamle ID, peker fortsatt til
  den gamle listen.

### Hvis skriptet stopper

Kjør det på nytt fra samme mappe. Ideer som allerede er flyttet, kjennes igjen på opprettet-tid,
forfatter og tittel, og hoppes over. En rad skriptet rakk å lage, men ikke å fylle ut, fullføres
fra loggen. Ingenting må ryddes for hånd. Idékonfigurasjon endres først når alle ideene er
flyttet.

### Loggen

Hver kjøring skriver en CSV-fil i mappen du kjører fra (eller i `-LogFolder`), med én rad per
idé: ID-ene i de gamle listene, ID-en i mållisten og hva som skjedde.

| Status | Betyr |
|---|---|
| Moved | Flyttet i denne kjøringen |
| AlreadyMoved | Flyttet i en tidligere kjøring |
| Unfinished | Raden ble laget, men ikke fylt ut. Neste kjøring fullfører den |
| Failed | Ikke flyttet. Neste kjøring prøver igjen |
| LeftInArchive | En eldre rad i Idébehandling for en idé som ble flyttet |
| WouldMove, WouldFinish | Hva en kjøring uten `-WhatIf` ville gjort |
