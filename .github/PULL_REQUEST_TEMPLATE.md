# Pull request (PR)

Sørg for at du ber om PR for din branch (høyre side). Sørg for at du gjør en PR mot riktig release-branch (venstre side). Sjekk commits og alle commit-meldingene.

## Sjekklisten din

Alle sjekkpunktene under må være sjekket av og godkjent for at vi skal kunne merge branchen din mot release-branch.

- [ ] Legg ved beskrivelse i [CHANGELOG](https://github.com/Puzzlepart/prosjektportalen365/blob/dev/CHANGELOG.md), markert med **ID av issue** (dersom relevant) knyttet til PR-en
- [ ] Angi korrekt `Milestone` på PR-en og issuet, samt tilegn deg selv PR-en og legg til `labels`
- [ ] Får oppgraderingsskriptene et nytt versjonssteg, eller sletter, endrer navn på eller skriver over et steg noe på huben, har det en regel i `Install/Kartlegging/Rules/` (se [planen](https://github.com/Puzzlepart/prosjektportalen365/blob/main/docs/plans/kartlegging-av-kundetilpasninger.md))

### Beskrivelse

Vennligst beskriv PR-en din i detalj.

Hvis du har gjort noen visuelle endringer, vennligst legg til før/etter skjermbilder dersom mulig. I hvert fall et skjermbilde av den visuelle endringen.

| Før      | Etter      |
| -------- | ---------- |
| Førbilde | Etterbilde |

| Bilde beskrivelse |
| ----------------- |
| Bilde             |

### Hvordan teste

Vennligst beskriv hvordan noen andre (en vanlig bruker uten kodeferdigheter) kan teste denne PR-en. Følg eksempelet under, punktene du legger ved vil bli brukt når vi tester neste versjon av Prosjektportalen

1. **Gjør følgende...** - Følgende er forventet
2. **Deretter dette...** - Her forventes dette...
3. **Deretter utfør...** - Her skal...

### Relevante issues (hvis aktuelt)

-

## Sjekkliste for godkjenner

Alle sjekkpunktene under må være sjekket av og godkjent av reviewers for at vi skal kunne merge branchen din mot dev.

- [ ] Sjekk at det er fylt ut testpunkter
- [ ] Sjekk om det er nødvendig å nevne denne PR i release notes
- [ ] Sjekk om det er nødvendig å oppdatere dokumentasjon for hjelpeinnhold
  - Ta en titt på [Brukermanual for Prosjektportalen 365](https://puzzlepart.github.io/prosjektportalen-manual/) og vurder behovet for oppdateringer.
