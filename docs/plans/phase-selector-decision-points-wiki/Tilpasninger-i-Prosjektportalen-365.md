> **Utkast, ikke publisert.** Nytt avsnitt til wikisiden «Tilpasninger», sist på siden. Det
> publiseres når 1.16.0 er ute og malpakken ligger i katalogen; sett da inn malpakkens navn der det
> står [malpakkens navn]. Fjern denne boksen før avsnittet legges inn i wikien.

## Faser og beslutningspunkter

Fasene i `Fasevelger` kommer fra et termsett i termlageret, i gruppen **Prosjektportalen**. Fra
versjon 1.16.0 kan et steg i termsettet være et beslutningspunkt. Det vises som en liten pil mellom
fasene, og prosjektet kan stå i det og gå til og fra det med vanlig faseendring.

### Termsettene som følger med

| Termsett | Steg |
|---|---|
| `Fase` | Idé, Konsept, Planlegge, Gjennomføre, Avslutte, Realisere |
| `Fase og beslutningspunkt` | De samme fasene med Prosjektveiviserens beslutningspunkter BP1–BP6 mellom seg |
| `Fase (Program)` | Identifisere, Definere, Gjennomføre, Avslutte |

`Fase og beslutningspunkt` følger med nye installasjoner fra 1.16.0, og en oppgradering til 1.16.0
legger det til. Det har egne termer og deler ingen med `Fase`, så det du endrer i det ene, påvirker
ikke det andre. Idé og BP1 er skjult i fasevelgeren, slik Idé er det i `Fase`.

### Egenskaper på termene

Hvordan et steg vises, styres av lokale egendefinerte egenskaper på termen i termlageret:

| Egenskap | Virkning |
|---|---|
| `DecisionPoint` | `true` gjør steget til et beslutningspunkt. Termer uten egenskapen er faser |
| `PhaseSubText` | Underteksten under navnet i fasevelgeren |
| `PhaseDescription` | Beskrivelsen i stegets popover |
| `PhaseColor` | Egen farge på steget. Uten den får en fase fargen til nivået sitt og et beslutningspunkt turkis |
| `PhaseLetter` | Bokstaven som står for steget der navnet ikke får plass |
| `ShowOnFrontpage` | `false` skjuler steget i fasevelgeren |

`PhaseSubText`, `PhaseDescription` og `PhaseLetter` kan også ha en engelsk tekst, i en egenskap med
`_en-us` etter navnet (`PhaseSubText_en-us`).

### Egne beslutningspunkter

Har du et eget fasetermsett, legger du til `DecisionPoint` med verdien `true` på termene som skal
være beslutningspunkter. Ingenting annet må settes opp. Sjekkpunkter knytter du til et
beslutningspunkt i `Fasesjekkliste` på samme måte som til en fase.

### Vise beslutningspunktene som faser

Webdelen `Fasevelger` har egenskapen `Vis beslutningspunkter`, som er på som standard. Slår du den
av, vises de merkede termene som vanlige faser.

### Bytte til `Fase og beslutningspunkt`

Et prosjekt får termsettet som står på maloppsettet det settes opp med, og beholder det. Et bytte
gjelder derfor prosjekter som settes opp etterpå.

- Installer [malpakkens navn] fra `Malpakkekatalog`. Den gir et maloppsett på termsettet, en egen
  fasesjekkliste og egne Planner-oppgaver, med én oppgave for hvert beslutningspunkt
- Eller sett `Prosjektfase Termsett ID` på en rad i `Maloppsett` til
  `34e78f98-10fe-48f2-9534-cd2cd0552f22`. Standardradene i `Fasesjekkliste` er knyttet til termene
  i `Fase` og vises ikke under fasene i det nye termsettet, så sjekkpunktene må du da knytte til de
  nye termene selv

### Sortering i porteføljeoversikten

Fasekolonnen i `Porteføljeoversikt` har den egendefinerte sorteringen «Logisk rekkefølge», som
sorterer prosjektene etter hvor langt de er kommet. Fra 1.16.0 står beslutningspunktene i den, og
er listen gruppert på fase, kommer gruppene i samme rekkefølge.

Rekkefølgen står i feltet `Egendefinerte sorteringsrekkefølger` på raden `Fase` i listen
`Prosjektkolonner`:

```
Logisk rekkefølge(AllApps):BP1,Konsept,BP2,Planlegge,BP3,Gjennomføre,BP4,Avslutte,BP5,Realisere,BP6
```

En oppgradering oppdaterer den bare der den er slik den ble levert. Har du endret den, eller har du
egne steg, skriver du navnene inn selv, i den rekkefølgen de skal sorteres. Et steg som ikke står i
rekkefølgen, sorteres foran dem som gjør det. Et navn kan ha bokstaver, tall og mellomrom.
