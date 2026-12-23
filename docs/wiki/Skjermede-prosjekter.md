<!--
Utkast til wikisiden «Skjermede prosjekter» (https://github.com/Puzzlepart/prosjektportalen365/wiki/Skjermede-prosjekter),
avgjørelse 11 i avsnitt 21 i docs/plans/skjermede-prosjekter-losningsforslag.md. Siden publiseres når
1.16.0 slippes, og denne kommentaren tas ikke med. Samtidig får tre sider på wikien en lenke hit:

- _Sidebar, under «Bruk og tilpasning», etter Idémodulen:
  - [Skjermede prosjekter](Skjermede-prosjekter)
- «Hvem kan se hva, og hvor?», en ny del til slutt:
  ### I skjermede prosjekter
  Fra versjon 1.16.0 kan et prosjekt være skjermet. Statusrapportene og prosjektinformasjonen ligger
  da på prosjektområdet, og bare prosjektets medlemmer og innsynsgruppen («Porteføljeinnsyn») ser
  dem. Se [Skjermede prosjekter](Skjermede-prosjekter).
- «Datatilgjengelighet, rettigheter og tilganger», en ny setning til slutt:
  Fra versjon 1.16.0 kan et prosjekt skjermes, så statusrapportene og prosjektinformasjonen ligger på
  prosjektområdet og bare leses av prosjektets medlemmer og en innsynsgruppe. Se
  [Skjermede prosjekter](Skjermede-prosjekter).
-->

# Skjermede prosjekter

Fra versjon 1.16.0 kan et prosjekt være skjermet. Statusrapportene og prosjektinformasjonen ligger da
på prosjektområdet i stedet for på porteføljeområdet, og bare prosjektets medlemmer og en
innsynsgruppe kan lese dem. Denne siden er for administratorer: hva skjerming betyr, hvordan den tas i
bruk, hva innsynsgruppen ser, og hvordan et prosjekt som allerede er satt opp, får skjerming.

## Hva skjerming betyr

For et vanlig prosjekt lagres statusrapporter, øyeblikksbilder og en kopi av prosjektinformasjonen på
porteføljeområdet, og alle som kan lese porteføljeområdet, kan lese dem for alle prosjekter. For et
skjermet prosjekt ligger de på prosjektområdet:

| | Vanlig prosjekt | Skjermet prosjekt |
| --- | --- | --- |
| Statusrapporter, også utkast | Prosjektstatus på porteføljeområdet | Prosjektstatus på prosjektområdet |
| Øyeblikksbilder og frosne seksjonsdata | Prosjektstatusvedlegg på porteføljeområdet | Prosjektstatusvedlegg på prosjektområdet |
| Prosjektegenskaper | Prosjektegenskaper på prosjektområdet, kopiert til Prosjekter på porteføljeområdet | Bare Prosjektegenskaper på prosjektområdet |
| Arkiveringslogg | Porteføljeområdet | Prosjektområdet |
| Tidslinjeelementer | Tidslinjeinnhold på porteføljeområdet | Kan ikke registreres |
| Logg | Porteføljeområdet | Porteføljeområdet, som før |

- **Prosjektets medlemmer** leser og skriver som før.
- **Innsynsgruppen** kan lese de fire listene for prosjektdata og ingenting annet på prosjektområdet.
- **Andre** ser ikke prosjektet i porteføljen og kan ikke lese dataene.
- **Konfigurasjonen** leses fortsatt fra porteføljeområdet: statusseksjoner, kolonner, maler og
  innstillinger.
- **Merket «Skjermet»** står ved tittelen i Prosjektinformasjon og Prosjektstatus. Et klikk på
  merket forklarer hva skjermingen betyr.
- **Skjerming kan ikke fjernes** fra et prosjekt.

## Slik tar dere det i bruk

1. Hent tillegget **Skjerming** fra malpakkekatalogen. Åpne **Maloppsett** på porteføljeområdet, velg
   **Malpakkekatalog** på kommandolinjen, og sett filteret **Type** til **Tillegg**. Åpne pakken
   **Skjerming**, og velg **Legg til som prosjekttillegg**. **Malpakkekatalog** vises for eiere av
   porteføljeområdet. Tillegget legges i listen **Prosjekttillegg**, og heter Shielding på engelske
   huber. Det følger ikke med installasjonen eller oppgraderingen.
2. Legg tillegget til i kolonnen **Utvidelser** på malene i **Maloppsett** som skal være skjermet, og
   huk av for **Lås valgte utvidelser?**, så tillegget ikke kan velges bort. Alle som setter opp et
   prosjekt med en annen mal, kan også velge tillegget i oppsettveiviseren. Skal det bare følge
   malene, huk av for **Skjult** på tillegget i **Prosjekttillegg**.
3. Legg dem som skal se skjermede prosjekter, inn i gruppen **Porteføljeinnsyn** på porteføljeområdet.
   Installasjonen legger inn en rad for gruppen i **Tillatelseskonfigurasjon** med omfanget
   «Skjermede lister», som gir lesetilgang til listene for prosjektdata og ingenting annet. Hadde
   gruppen en rad der fra før, legges ingen ny inn. Kontroller da raden: med omfanget «Område» får
   gruppen rettighetsnivået på hele prosjektområdet, også på skjermede prosjekter. Flere grupper kan
   få innsyn med flere rader med omfanget «Skjermede lister». Forklaringen på merket «Skjermet» og
   varselet i oppsettveiviseren navngir likevel bare Porteføljeinnsyn.
4. Se over de andre radene i **Tillatelseskonfigurasjon**. En rad uten mal gjelder alle prosjekter,
   også de skjermede, og gir gruppen rettighetsnivået på hele prosjektområdet, med listene for
   prosjektdata. En rad som ikke skal gjelde skjermede prosjekter, knyttes til malene som ikke er
   skjermet.
5. Prosjektets deltakere trenger bare **Minimum lesetilganger på hub** på porteføljeområdet. Den som
   oppretter prosjektet, må være leser eller medlem på porteføljeområdet. For å lage statusrapporter
   og redigere prosjektinformasjonen må deltakeren ha en prosjektadministrasjonsrolle, for eksempel
   prosjektleder, som i andre prosjekter.

Innsynsgruppen kopieres til prosjektområdet når prosjektet opprettes: en gruppe med samme navn får
de samme medlemmene. Senere endringer i gruppen på porteføljeområdet når ikke prosjekter som alt er
opprettet, før oppsettveiviseren kjøres på prosjektet igjen: da legges nye medlemmer til, men ingen
fjernes. Legg ellers personen til i gruppen på prosjektområdet, eller ta personen ut der. En gruppe
som er tom på porteføljeområdet, hoppes over, så Porteføljeinnsyn må ha medlemmer før prosjektet
opprettes.

## Hva innsynsgruppen ser

- **Porteføljeoversikten** viser skjermede prosjekter med prosjektinformasjonen.
- **Statuskolonnen** viser siste publiserte rapport med alle statusseksjoner og kommentarer. Lenken
  «Åpne statusrapporten» går til prosjektets statusside, som innsynsgruppen ikke kan åpne: les
  rapporten i porteføljen.
- **Prosjektliste** og **prosjektinformasjonspanelet** viser prosjektinformasjonen. Panelet viser
  ikke statusrapporten for et skjermet prosjekt; statuskolonnen gjør det.
- **Programmets oversikt** og **tidslinjen for underområdene** viser skjermede underprosjekter.
- **Usikkerheter, leveranser og annet** som hentes fra prosjektområdenes egne lister, vises bare for
  dem som kan lese listene. Innsynsgruppen kan ikke det.
- **Prosjektets sider** kan ikke åpnes. Innsynsgruppen får «Du trenger tilgang». Visningene til de
  fire listene for prosjektdata kan åpnes, og listene kan eksporteres.
- **Programadministrasjonen** viser bare underprosjekter brukeren kan åpne. Den som skal legge til og
  fjerne underprosjekter, trenger derfor tilgang til underprosjektenes områder. Det holder ikke å
  være med i innsynsgruppen.

Porteføljen finner skjermede prosjekter og statusrapporter med søk, så endringer vises etter noen
minutter. Søket følger tilgangen hvert element hadde da det sist ble indeksert. Tas noen ut av
innsynsgruppen eller prosjektet, kan de derfor se prosjektets data i porteføljen til elementene
indekseres på nytt. Det skjer når elementet endres, eller med **Indekser liste på nytt** i listens
innstillinger.

## Når skjermingen ikke kan avgjøres

Prosjektområdet avgjør selv om prosjektet er skjermet. Kan det ikke avgjøres, for eksempel fordi
SharePoint svarer med en feil, leses og skrives ingen prosjektdata:

- **Statussiden** viser «Prosjektdata er ikke tilgjengelig».
- **Prosjektinformasjon** og **fasevelgeren** viser verdiene, men de kan ikke endres.
- **Oppsettveiviseren** stopper med en melding.

Last siden på nytt senere. Varer det, kontroller tilgangen til listen Prosjektstatus på
prosjektområdet.

## Et prosjekt som allerede er satt opp

Et eksisterende prosjekt får skjerming med **Kjør oppsettveiviser** i Prosjektinformasjon, med
tillegget Skjerming valgt. Er tillegget skjult i **Prosjekttillegg**, kan det ikke velges, men det
følger malene det er koblet til.

- **Varselet i veiviseren** viser hvilke data prosjektet har på porteføljeområdet, med lenker til
  listene.
- **Feltene i Prosjektegenskaper** gjøres om til områdekolonner, med verdiene, så porteføljen og
  programmet finner prosjektet i søket.
- **Data på porteføljeområdet flyttes ikke av oppsettet.** De er fortsatt lesbare for alle som
  kan lese porteføljeområdet.
- **Raden i Prosjekter** oppdateres ikke lenger. Porteføljen og programmene viser prosjektet én gang,
  med opplysningene fra prosjektområdet. Noen steder kan de likevel vise gamle opplysninger fra raden,
  for eksempel i en visning som filtrerer på en verdi bare raden har.

Rydd derfor bort dataene på porteføljeområdet når prosjektet er skjermet. Skriptet under gjør det.

### Flytte dataene fra porteføljeområdet

Skriptet **MoveShieldedProjectData.ps1** i mappen Scripts i installasjonspakken flytter prosjektets
data fra porteføljeområdet til prosjektområdet. Det kjøres av en administrator med PowerShell 7.4 eller
nyere, rett etter at prosjektet er skjermet, før noen lager statusrapporter i prosjektet.

1. Pakk ut hele installasjonspakken, så skriptet finner PnP.PowerShell og filene det bruker.
2. Se hva skriptet vil gjøre, uten å endre noe:
   `./Scripts/MoveShieldedProjectData.ps1 -HubUrl <porteføljeområdet> -ProjectUrl <prosjektet> -WhatIf`
3. Kopier dataene: kjør det samme uten `-WhatIf`. Porteføljeområdet beholder sine kopier.
4. Når statussiden på prosjektet viser rapportene, rydd porteføljeområdet: kjør med `-RemoveFromHub`.
   Skriptet flytter da porteføljeområdets rapporter, filer, arkivoppføringer og prosjektets rad i
   Prosjekter til papirkurven der.

**Dette kopieres:**

- **Statusrapportene**, også rapportseriene, den eldste først.
- **Filene til hver rapport**, øyeblikksbildet og de frosne seksjonsdataene.
- **Prosjektets oppføringer i arkiveringsloggen.**
- **Opprettet, Endret, Opprettet av og Endret av** beholdes på alt.
- **Personer og termer** kopieres etter hvem og hva de er, ikke etter ID-ene på porteføljeområdet.

**Dette blir igjen:**

- **Oppslag** i porteføljeområdets lister.
- **Personer prosjektområdet ikke finner.** Skriptet nevner dem.
- **Filer lagt ved selve rapportelementet** (elementvedlegg). Filene i Prosjektstatusvedlegg
  kopieres.
- **Tidslinjeelementene.** De mister koblingen til prosjektet når raden i Prosjekter fjernes.

**Når skriptet stopper:**

- **Rapporter laget på prosjektet:** har prosjektets statusliste rapporter som ikke er kopier,
  stopper skriptet, fordi statussiden viser rapporten med høyest ID først.
- **Kolonner som mangler:** har porteføljeområdets rapporter verdier i kolonner prosjektets liste
  ikke har, stopper skriptet før noe kopieres. Kjør oppsettveiviseren på prosjektet igjen, eller
  kjør med `-IgnoreMissingColumns` for å la de verdiene ligge.
- **En kopi som feiler:** går den halvveis, flyttes kopien til prosjektets papirkurv, og skriptet
  sier hvilken rapport eller fil det gjelder og hvorfor. Rett årsaken og kjør skriptet igjen. En ny
  kjøring kopierer bare det som mangler, også en fil til en rapport som alt er kopiert.
- **`-RemoveFromHub`** fjerner ingenting før alt er på prosjektet, og ingenting hvis en liste eller
  et bibliotek ikke kan leses. Med `-Confirm` spør skriptet før det rydder.

## Holde skjermede prosjekter oppdatert

Listene på et skjermet prosjekt bygges fra porteføljeområdets innholdstyper når prosjektet settes
opp. Kommer det nye felt i innholdstypene, får prosjektet dem med **Kjør oppsettveiviser**. Versjon
1.16.0 oppgraderer ikke skjermede prosjekter.

## Begrensninger i 1.16.0

- Skjerming kan ikke fjernes.
- Tidslinjeelementer kan ikke registreres på skjermede prosjekter. Prosjekttidslinjen viser
  prosjektperioden.
- PP-assistenten støtter ikke skjermede prosjekter ennå. Den finner ingen publisert rapport på
  porteføljeområdet for dem og skriver ingenting.
- Prosjektinformasjonspanelet i porteføljen viser ikke statusrapporten.
- Et program som ikke er skjermet, lagrer navn og adresse til sine skjermede underprosjekter, som
  før.
- En nyhet fra et skjermet prosjekt knyttes til prosjektet, men får ingen av prosjektets
  egenskaper, fordi nyhetssiden ligger der flere kan lese den.
