## Opprettelse av en ny versjon

Versjonsnummeret følger [Semantic Versioning](https://semver.org/). En minor-versjon (`x.y.0`) samler ny funksjonalitet av interesse for brukerne og utvikles på sin egen branch, `releases/x.y`. En patch (`x.y.z`) har feilrettinger og små justeringer. Når en versjon er klar, avgjøres i teamet.

Stegene under er slik 1.14.0 ble laget. Ferdigheten [`pp365-release`](../../.claude/skills/pp365-release/SKILL.md) har dem som sjekkliste, i del 6.

### 1. Før versjonsnummeret økes

- Siste Playwright-kjøring mot testkanalen (`ci-channel-test.yml`) er grønn, og smoke-testen er gjennomført med lenke til den kjøringen; se [Smoke test-prosessen](smoketest.md).
- `CHANGELOG.md`: `## x.y.z - TBA` blir `## x.y.z - DD.MM.YYYY`. For en minor lenker innledningen øverst i fila til `./releasenotes/x.y.z.md`.
- `releasenotes/x.y.z.md` (bare minor-versjoner har en slik fil): `(TBA)` i tittelen blir måned og år, som i `# Prosjektportalen 365 - 1.14.0 (September 2026)`. Bildene for hver `<!-- TODO skjermbilde -->` legges under `releasenotes/assets/x.y/`.

### 2. Øke versjonsnummeret

På `releases/x.y`, med en ren arbeidskopi, i roten av repoet:

```bash
npm install
npm version minor --no-git-tag-version
```

Bruk `patch` i stedet for `minor` for en patch. `npm install` gir skriptene i `postversion` rotens egne avhengigheter, som Rush ikke installerer.

`npm version` setter versjonen i rotens `package.json` og `package-lock.json` og kjører så `postversion`:

- `generate-readme` bygger `README.md` og `.development-guide/README.md` på nytt (den henter `@appnest/readme` med `npx`); se [README-generering](../ci/readme-generering.md).
- `sync-version` (`.tasks/automatic-versioning.js`) setter versjonen i `package.json` i hvert prosjekt i `rush.json` (de seks løsningene, `Templates`, `SharePointFramework/.tasks`, `.eslint-config`, `.jest-config` og `e2e`), i hver løsnings `config/package-solution.json` (som `x.y.z.0`) og i hver `src/**/manifest.json`; se [Versjonering](versjonering.md).
- `generate-sbom` skriver `SBOM.md`; se [SBOM-generering](../ci/sbom.md).

Commit alt som én commit på release-branchen, og push. For 1.14.0 var det commiten `v1.14.0` på `releases/1.14`.

Hvorfor `--no-git-tag-version`: uten flagget committer og tagger npm før `postversion` kjører. Da havner filene fra `postversion` utenfor commiten, og taggen havner på release-branchen. Taggen skal på `main` (steg 4), så push ingen tagger fra release-branchen.

Kjør aldri `npm version` inne i en løsning; se [NPM](npm.md).

### 3. Release-PR og pakkene

- Opprett en PR fra `releases/x.y` til `main` med tittelen `v<versjon>`, labelen `release-pr` og milepælen for versjonen. For 1.14.0 var det #1769, slått sammen med «Squash and merge».
- Push til `main` starter `build-release.yml` («Build release (main)») når den endrer noe under `SharePointFramework/`, `Install/` eller `Templates/`, som versjonscommiten gjør. Den laster opp artefaktene `release-package` (hovedkanalen) og `release-package-test` (testkanalen), og `release-package-kurs` når emnelinjen har `[build-kurs]`. Den ruller ikke ut noe.
- Samme push starter `ci-releases.yml` og `ci-channel-test.yml`, som ruller squash-commiten ut til utviklingshuben og testtenanten og kjører e2e- og integrasjonstestene mot den. Vent til de er grønne før GitHub-utgivelsen.
- Arbeidsflyten leser bare emnelinjen, som de andre arbeidsflytene. Skal kurs-pakken bygges, legg `[build-kurs]` bakerst i emnelinjen i merge-dialogen. Til 14. oktober 2026 leste den hele meldingen, også punktlisten en squash-merge lager av alle commitene i versjonen.
- Artefaktene slettes etter 7 dager, som er det lengste repoet tillater.
- Testpakken fra `main` har versjonen `x.y.z.0`. Testtenanten har allerede fått `x.y.z.<kjørenummer>` fra `ci-channel-test.yml`.

### 4. GitHub-utgivelsen

- Opprett utgivelsen `v<versjon>` med `main` som mål; GitHub lager taggen der.
- Teksten lenker til release notes og gjentar endringsloggens seksjon for versjonen under overskriftene i `.github/RELEASE_TEMPLATE.md`.
- Legg ved installasjonspakkene som zip-filer. For 1.14.0 het de `pp365-1.14.0.zip` og `pp365-1.14.0-test.zip`. Ingen bygg gir disse navnene: pakk innholdet i artefaktene `release-package` og `release-package-test`, eller gi nytt navn til zip-filene et lokalt bygg på `main` lager: `release/pp365-<versjon>.<hash>.zip`, og `release/pp365-<versjon>.<hash>-test.zip` med `-Channel test` (se [Bygge en ny utgivelse](bygge-utgivelse.md)).
- Taggen starter `generate-sbom.yml`, som bare laster opp SBOM-en som artefaktet `sbom`; den committer ingenting. `SBOM.md` er allerede oppdatert av `postversion`.
- Malpakker som har ventet på versjonen, har taggen `kommende` i katalogen i [prosjektportalen-hosting](https://github.com/Puzzlepart/prosjektportalen-hosting). Ta bort taggen i manifestet, bygg pakkene på nytt og push til `main` der. Pushen publiserer med en gang. Regelen står i README-en der, under «Kommende pakker».

### 5. Neste versjon

- Opprett `releases/<neste>` og skriv branchnavnet inn i `on.push.branches` i `ci-releases.yml`, `ci-channel-test.yml` og `ci-build-debug.yml` i stedet for den forrige release-branchen (`main` blir stående), og der guiden nevner den gjeldende release-branchen: [Kom i gang](../kom-i-gang.md), [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md) og [testing.md](../spfx/testing.md).
- Opprett milepælen for neste versjon om den mangler, og legg `## <neste> - TBA` øverst i `CHANGELOG.md`.

### Patch-versjoner

Patcher har ikke fulgt ett fast løp: 1.12.1 ble slått sammen til `main` fra `releases/1.13` (#1689), mens versjonscommitene for 1.13.1 ligger rett på `main`, uten release-PR. Hvilken branch en patch lages fra, avtales i teamet. Ellers gjelder stegene over med `npm version patch`, uten release notes-fil.
