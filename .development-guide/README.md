<!-- ⚠️ This README has been generated from the file(s) ".development-guide/.README" ⚠️--><p align="center">
  <img src="../assets/pp365_logo.png" alt="Logo" width="119" height="119" />
</p> <p align="center">
  <b>Prosjektportalen er et prosjektstyringsverktøy for Microsoft 365 basert på Prosjektveiviseren.</b></br>
  <sub>Utviklerguide<sub>
</p>

<br />


<details>
<summary>📖 Innholdsfortegnelse</summary>
<br />

[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#table-of-contents)

## ➤ Table of Contents

	* [➤ Kom i gang med Prosjektportalen 365](#-kom-i-gang-med-prosjektportalen-365)
		* [1. Hva du jobber med](#1-hva-du-jobber-med)
		* [2. Første dag: oppsett](#2-frste-dag-oppsett)
		* [3. Kjøre en webdel lokalt](#3-kjre-en-webdel-lokalt)
		* [4. Kodekonvensjoner i korte trekk](#4-kodekonvensjoner-i-korte-trekk)
		* [5. Tester](#5-tester)
		* [6. Fra endring til merge](#6-fra-endring-til-merge)
		* [7. Jobbe med en AI-assistent](#7-jobbe-med-en-ai-assistent)
		* [8. Første oppgave og hvor du spør](#8-frste-oppgave-og-hvor-du-spr)
	* [➤ Branching-strategi og arbeidsflyt](#-branching-strategi-og-arbeidsflyt)
		* [Branching-strategi](#branching-strategi)
		* [Din branch](#din-branch)
		* [Pull request og merge](#pull-request-og-merge)
	* [➤ Commit-praksis](#-commit-praksis)
		* [Semantiske commit-meldinger](#semantiske-commit-meldinger)
		* [GitHub Actions og commit-triggere](#github-actions-og-commit-triggere)
	* [➤ Komponentoversikt](#-komponentoversikt)
* [➤ Kodemønstre i SPFx-løsningene](#-kodemnstre-i-spfx-lsningene)
	* [➤ Innhold](#-innhold)
	* [➤ Komponentstruktur (Barrel-eksport)](#-komponentstruktur-barrel-eksport)
		* [Mappestruktur](#mappestruktur)
		* [Barrel-filen (`index.ts`)](#barrel-filen-indexts)
		* [Ekte eksempel: `TemplateSelector`](#ekte-eksempel-templateselector)
		* [Ekte eksempel: `ProjectSetupDialog` (større komponent)](#ekte-eksempel-projectsetupdialog-strre-komponent)
	* [➤ Hook-mønsteret (`useKomponent`)](#-hook-mnsteret-usekomponent)
		* [Hvorfor?](#hvorfor)
		* [Mønster](#mnster)
		* [Standardverdier for props](#standardverdier-for-props)
		* [Ekte eksempel: `useProjectSetupDialog`](#ekte-eksempel-useprojectsetupdialog)
	* [➤ Context-mønsteret](#-context-mnsteret)
		* [Mønster](#mnster-1)
		* [Bruk i hovedkomponenten (Provider)](#bruk-i-hovedkomponenten-provider)
		* [Bruk i underkomponent (Consumer)](#bruk-i-underkomponent-consumer)
		* [Ekte eksempel](#ekte-eksempel)
	* [➤ Reducer-mønsteret](#-reducer-mnsteret)
		* [Mønster](#mnster-2)
	* [➤ Lokalisering (loc)](#-lokalisering-loc)
		* [Legge til en ny tekststreng](#legge-til-en-ny-tekststreng)
		* [Formateringsstrenger](#formateringsstrenger)
	* [➤ SCSS-moduler](#-scss-moduler)
		* [Mønster](#mnster-3)
		* [Konsistens](#konsistens)
	* [➤ Fluent UI v9](#-fluent-ui-v9)
		* [Vanlige v9-importer](#vanlige-v9-importer)
		* [Ikoner](#ikoner)
			* [Legge til et ikon i katalogen](#legge-til-et-ikon-i-katalogen)
		* [PnP-kontroller](#pnp-kontroller)
		* [FluentProvider og IdPrefixProvider](#fluentprovider-og-idprefixprovider)
		* [Render-funksjoner for slots](#render-funksjoner-for-slots)
	* [➤ Montering av React](#-montering-av-react)
	* [➤ Kommentarer](#-kommentarer)
	* [➤ Oppsummering](#-oppsummering)
	* [➤ SPFx-løsningene](#-spfx-lsningene)
		* [shared-library](#shared-library)
		* [PortfolioExtensions](#portfolioextensions)
		* [PortfolioWebParts](#portfoliowebparts)
		* [ProgramWebParts](#programwebparts)
		* [ProjectExtensions](#projectextensions)
		* [ProjectWebParts](#projectwebparts)
	* [➤ Rush og bygging](#-rush-og-bygging)
		* [Rush](#rush)
		* [Bygging for utvikling](#bygging-for-utvikling)
		* [Legge til en ny npm-pakke med Rush](#legge-til-en-ny-npm-pakke-med-rush)
		* [Oppdateringer til delt-bibliotek (shared-library)](#oppdateringer-til-delt-bibliotek-shared-library)
		* [Full tilbakestilling av Rush-tilstand](#full-tilbakestilling-av-rush-tilstand)
		* [Overvåk konfigurasjon og kanaler](#overvk-konfigurasjon-og-kanaler)
		* [Bygg bare spesifikke komponenter](#bygg-bare-spesifikke-komponenter)
		* [Oppgaver](#oppgaver)
	* [➤ npm-skript](#-npm-skript)
		* [Skript i roten (`package.json`)](#skript-i-roten-packagejson)
		* [Skript i SPFx-løsningene](#skript-i-spfx-lsningene)
		* [Skript i `SharePointFramework/shared-library`](#skript-i-sharepointframeworkshared-library)
		* [Skript i `SharePointFramework/.tasks`](#skript-i-sharepointframeworktasks)
		* [Skript i `SharePointFramework/.eslint-config` og `SharePointFramework/.jest-config`](#skript-i-sharepointframeworkeslint-config-og-sharepointframeworkjest-config)
		* [Skript i `e2e`](#skript-i-e2e)
		* [Skript i `integration`](#skript-i-integration)
		* [Skript i `Templates`](#skript-i-templates)
		* [Vanlige arbeidsflyter](#vanlige-arbeidsflyter)
	* [➤ Konfigurasjon av utviklingsmiljø](#-konfigurasjon-av-utviklingsmilj)
		* [Oppsett av miljøsystemet](#oppsett-av-miljsystemet)
			* [1. `.env.template` og `.env`](#1-envtemplate-og-env)
			* [2. Overvåkingsskript i `package.json`](#2-overvkingsskript-i-packagejson)
		* [Feilsøking i VS Code](#feilsking-i-vs-code)
		* [Hvordan det fungerer i praksis](#hvordan-det-fungerer-i-praksis)
		* [Fordeler med denne tilnærmingen](#fordeler-med-denne-tilnrmingen)
			* [3. `environments.json`](#3-environmentsjson)
		* [Windows og macOS](#windows-og-macos)
	* [➤ Testarkitektur](#-testarkitektur)
		* [Testlag og ansvar](#testlag-og-ansvar)
		* [Fra lokal endring til release](#fra-lokal-endring-til-release)
		* [Hva stopper en kjøring, og hva rapporteres bare?](#hva-stopper-en-kjring-og-hva-rapporteres-bare)
		* [UU: automatisk regresjonsvern og manuell verifisering](#uu-automatisk-regresjonsvern-og-manuell-verifisering)
		* [Kjøre tester og lese bevisene](#kjre-tester-og-lese-bevisene)
		* [Agent-skills og vedlikehold](#agent-skills-og-vedlikehold)
	* [➤ Testregime](#-testregime)
		* [Lagene](#lagene)
		* [Hvilken test skal jeg skrive?](#hvilken-test-skal-jeg-skrive)
		* [Hva skjer i et bygg](#hva-skjer-i-et-bygg)
		* [Delt oppsett: `pp365-jest-config`](#delt-oppsett-pp365-jest-config)
		* [Skrive enhetstester](#skrive-enhetstester)
		* [Skrive komponenttester](#skrive-komponenttester)
		* [Ende-til-ende med Playwright (`e2e/`)](#ende-til-ende-med-playwright-e2e)
			* [Finne og lese E2E-rapporten fra CI](#finne-og-lese-e2e-rapporten-fra-ci)
		* [Integrasjonstester (`integration/`)](#integrasjonstester-integration)
		* [Når en test feiler](#nr-en-test-feiler)
		* [Veikart](#veikart)
	* [➤ Testoversikt](#-testoversikt)
		* [Lagene](#lagene-1)
		* [Porteføljen (PortfolioWebParts)](#portefljen-portfoliowebparts)
		* [Program (ProgramWebParts)](#program-programwebparts)
		* [Prosjekt (ProjectWebParts)](#prosjekt-projectwebparts)
		* [Utvidelser (PortfolioExtensions og ProjectExtensions)](#utvidelser-portfolioextensions-og-projectextensions)
		* [Det delte biblioteket (shared-library)](#det-delte-biblioteket-shared-library)
		* [Integrasjonstestene](#integrasjonstestene)
		* [Hull verdt å kjenne til](#hull-verdt--kjenne-til)
	* [➤ Tilgjengelighet](#-tilgjengelighet)
		* [Slik leses tabellene](#slik-leses-tabellene)
		* [Grunnlagsmålingen](#grunnlagsmlingen)
		* [Nettlesertestene fra 19.10.2026](#nettlesertestene-fra-19102026)
		* [Håndrundene 12.–15.11.2026](#hndrundene-1215112026)
		* [shared-library](#shared-library-1)
		* [ProjectWebParts](#projectwebparts-1)
		* [ProjectExtensions](#projectextensions-1)
		* [PortfolioWebParts](#portfoliowebparts-1)
		* [PortfolioExtensions](#portfolioextensions-1)
		* [ProgramWebParts](#programwebparts-1)
	* [➤ Tilgjengelighet per WCAG-kriterium](#-tilgjengelighet-per-wcag-kriterium)
		* [Hva oversikten gjelder](#hva-oversikten-gjelder)
		* [Grunnlag og status](#grunnlag-og-status)
		* [Oppfattbar](#oppfattbar)
		* [Mulig å betjene](#mulig--betjene)
		* [Forståelig](#forstelig)
		* [Robust](#robust)
		* [Fra WCAG 2.2](#fra-wcag-22)
		* [Kjente avvik](#kjente-avvik)
	* [➤ Bruksstatistikk](#-bruksstatistikk)
		* [Nivåene og innstillingen](#nivene-og-innstillingen)
		* [Kontrakten](#kontrakten)
		* [Porten](#porten)
		* [Starte telemetri](#starte-telemetri)
		* [Telle en hendelse](#telle-en-hendelse)
		* [Telle en feil (nivå 3)](#telle-en-feil-niv-3)
		* [Legge til en hendelse](#legge-til-en-hendelse)
		* [Lagring og personvern i koden](#lagring-og-personvern-i-koden)
		* [Teste](#teste)
		* [Installasjon og oppgradering](#installasjon-og-oppgradering)
	* [➤ Skjermede prosjekter](#-skjermede-prosjekter)
		* [Hvordan et prosjekt blir skjermet](#hvordan-et-prosjekt-blir-skjermet)
		* [Oppsettet (ProjectExtensions)](#oppsettet-projectextensions)
		* [Et prosjekt som skjermes etter oppsettet](#et-prosjekt-som-skjermes-etter-oppsettet)
		* [Datalaget (shared-library)](#datalaget-shared-library)
		* [Webdelene på prosjektet](#webdelene-p-prosjektet)
		* [Porteføljen og programmene](#portefljen-og-programmene)
		* [Drift](#drift)
		* [Testing](#testing)
	* [➤ Maler](#-maler)
		* [Mappene](#mappene)
		* [Bygge og validere](#bygge-og-validere)
		* [Tekstene (`.resx`)](#tekstene-resx)
		* [Slik når innholdet huben](#slik-nr-innholdet-huben)
			* [Rettigheter på hubens lister](#rettigheter-p-hubens-lister)
		* [Slik når innholdet prosjektområdene](#slik-nr-innholdet-prosjektomrdene)
		* [Oppgraderingssteg](#oppgraderingssteg)
	* [➤ Prosjektmaler (JSON)](#-prosjektmaler-json)
		* [Kildene og de genererte malene](#kildene-og-de-genererte-malene)
		* [Parameters](#parameters)
		* [TermSetIds](#termsetids)
		* [Hva veiviseren gjør](#hva-veiviseren-gjr)
		* [Når veiviseren kjøres på nytt](#nr-veiviseren-kjres-p-nytt)
		* [Prøve en mal lokalt](#prve-en-mal-lokalt)
	* [➤ Site design og site scripts](#-site-design-og-site-scripts)
		* [Slik installeres de](#slik-installeres-de)
		* [Endringer](#endringer)
	* [➤ Installasjonskanaler](#-installasjonskanaler)
		* [Hvor ID-ene byttes](#hvor-id-ene-byttes)
		* [Bygge for en kanal](#bygge-for-en-kanal)
		* [Ny komponent eller ny kanal](#ny-komponent-eller-ny-kanal)
	* [➤ Versjonering](#-versjonering)
	* [➤ Smoke test-prosessen](#-smoke-test-prosessen)
		* [Hva er en smoke test?](#hva-er-en-smoke-test)
		* [Issue-maler for smoke test](#issue-maler-for-smoke-test)
		* [Slik gjennomføres smoke test](#slik-gjennomfres-smoke-test)
		* [Vedlikehold av malene](#vedlikehold-av-malene)
		* [Tips](#tips)
	* [➤ Opprettelse av en ny versjon](#-opprettelse-av-en-ny-versjon)
		* [1. Før versjonsnummeret økes](#1-fr-versjonsnummeret-kes)
		* [2. Øke versjonsnummeret](#2-ke-versjonsnummeret)
		* [3. Release-PR og pakkene](#3-release-pr-og-pakkene)
		* [4. GitHub-utgivelsen](#4-github-utgivelsen)
		* [5. Neste versjon](#5-neste-versjon)
		* [Patch-versjoner](#patch-versjoner)
	* [➤ Bygge en ny utgivelse](#-bygge-en-ny-utgivelse)
	* [➤ NPM](#-npm)
	* [➤ Kontinuerlig integrasjon](#-kontinuerlig-integrasjon)
		* [CI (releases/*)](#ci-releases)
		* [Bygg og installer (dev)](#bygg-og-installer-dev)
		* [CI-appen «Prosjektportalen CI»](#ci-appen-prosjektportalen-ci)
		* [CI (channels/test)](#ci-channelstest)
		* [Testrapportsiden](#testrapportsiden)
		* [CI (build debug)](#ci-build-debug)
		* [Bygg utgivelse (main)](#bygg-utgivelse-main)
		* [Felles for arbeidsflytene](#felles-for-arbeidsflytene)
		* [Aktive arbeidsflyter](#aktive-arbeidsflyter)
	* [➤ README-generering](#-readme-generering)
	* [➤ SBOM-generering](#-sbom-generering)
		* [Hva er SBOM?](#hva-er-sbom)
		* [Automatisk generering](#automatisk-generering)
		* [Manuell generering](#manuell-generering)
		* [Innhold i SBOM](#innhold-i-sbom)
		* [Filplassering](#filplassering)
		* [GitHub-arbeidsflyt](#github-arbeidsflyt)
		* [Skriptdetaljer](#skriptdetaljer)
		* [Oppdatering av avhengigheter](#oppdatering-av-avhengigheter)
		* [Sikkerhetshensyn](#sikkerhetshensyn)
</details>


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#kom-i-gang-med-prosjektportalen-365)

## ➤ Kom i gang med Prosjektportalen 365

Denne siden er en vei gjennom den første uka for nye utviklere. Den gjentar ikke resten av [utviklingsguiden](../README.md), som er den autoritative dokumentasjonen: er denne siden og resten av guiden uenige, gjelder de andre kapitlene, og denne siden bør rettes. Les seksjonene i rekkefølge og følg lenkene når du trenger detaljene.

### 1. Hva du jobber med

Prosjektportalen 365 er et prosjektstyringsverktøy for Microsoft 365, bygget av Puzzlepart (nå Crayon Consulting) og distribuert som åpen kildekode (MIT). Installasjonen setter opp et porteføljeområde (hub) med oversikt over prosjektene, og hvert prosjekt får et eget område (en Microsoft 365-gruppe) med lister, sider og logikk etter Prosjektveiviseren, Digitaliseringsdirektoratets prosjektmodell. Det finnes også et programnivå over prosjektene. Brukerne har en egen [brukermanual](https://puzzlepart.github.io/prosjektportalen-manual/).

Repoet er et Rush-monorepo (pnpm, Heft, SPFx 1.24):

| Mappe | Innhold |
|---|---|
| `SharePointFramework/shared-library` | Delt kode (`pp365-shared-library`) som de fem andre løsningene bygger på |
| `SharePointFramework/PortfolioExtensions`, `PortfolioWebParts`, `ProgramWebParts`, `ProjectExtensions`, `ProjectWebParts` | Webdeler og utvidelser for portefølje-, program- og prosjektnivå; se [løsningene](spfx/losninger.md) og [komponentoversikten](spfx/komponentoversikt.md) |
| `SharePointFramework/.tasks`, `.jest-config`, `.eslint-config` | Delte byggeoppgaver (watch, `validate-loc`, kanalbygg), Jest-oppsettet og ESLint-oppsettet |
| `Templates/` | Provisjoneringsmalene og `.resx`-lokaliseringen deres; se [maler](maler/maler.md) |
| `SiteScripts/` | Site scripts; se [site design og site scripts](maler/site-design-og-site-scripts.md) |
| `Install/` | `Build-Release.ps1` (utgivelsesbygget), `Install.ps1` og oppgraderingsskriptene |
| `channels/` | Installasjonskanalene `main`, `test`, `i18n` og `kurs`; se [kanaler](maler/kanaler.md) |
| `e2e/` | Playwright-tester i en ekte nettleser mot testtenanten: røyktester og brukerflyter (Rush-prosjektet `pp365-e2e`) |
| `integration/` | Integrasjonstester av bibliotekets datalag mot testtenanten, i Node (Rush-prosjektet `pp365-integration`) |
| `.development-guide/` | Utviklingsguiden, delt i `spfx/`, `maler/`, `git/`, `ci/` og `utgivelse/` |
| `docs/plans/` | Planer for større løft, f.eks. [Heft-overgangen](../docs/plans/spfx-1.23-heft-toolchain.md) og [fase 5](../docs/plans/dependency-upgrades-phase-5.md) |

Alle fem løsningene avhenger av `shared-library`. `PortfolioWebParts` bruker i tillegg komponenter fra `ProjectWebParts`, og `ProgramWebParts` bruker komponenter fra `PortfolioWebParts` (og tekster fra `ProjectWebParts`). `.development-guide/README.md` er generert (`npm run generate-readme`), så les og rediger enkeltfilene i undermappene.

### 2. Første dag: oppsett

Du trenger:

- **Node 26**, versjonen i `.nvmrc` (26.13.0, den første LTS-versjonen av 26). `rush.json` godtar bare `>=26.11.0 <27.0.0`, så en annen hovedversjon stopper bygget. Med nvm: `nvm install && nvm use` i repo-roten. Med nvm-windows: `nvm install 26.13.0` og `nvm use 26.13.0`, siden den ikke nødvendigvis leser `.nvmrc`.
- **PowerShell 7** (`pwsh`) når du skal bygge en utgivelse (`npm run build-release`), og på Windows også som terminal. Mer om Windows i [Windows og macOS](spfx/utviklingsmiljo.md#windows-og-macos).
- **VS Code**, og **Chrome** for feilsøkingsoppsettet.
- Gjerne Rush globalt (`npm i -g @microsoft/rush`), så kommandoer som `rush rebuild -o pp365-shared-library` virker direkte. Uten: `node common/scripts/install-run-rush.js <kommando>`.

```bash
git clone https://github.com/Puzzlepart/prosjektportalen365.git
cd prosjektportalen365
npm run rush:init   # rush update og rebuild av alle prosjektene; tar en stund
```

- **Kjør aldri `npm install`, `npm i`, `pnpm install` eller `pnpm add` inne i en løsning.** Det ødelegger `node_modules` som Rush styrer, og ser bort fra den felles låsefila. Endre `package.json` og kjør `npm run rush:update` fra roten; se [Rush og bygging](spfx/rush.md).
- Dør bygget med «Reached heap limit», sett `NODE_OPTIONS=--max-old-space-size=8192` først, slik CI gjør: `export NODE_OPTIONS=…` i bash og zsh, `$env:NODE_OPTIONS='…'` i PowerShell, `set NODE_OPTIONS=…` i cmd.
- Rare feil etter et branchbytte: se «Full tilbakestilling av Rush-tilstand» i [rush.md](spfx/rush.md).

Be om tilgang til repoet på GitHub (for å pushe brancher) og til testtenanten: porteføljehuben på testkanalen og minst ett prosjektområde der. Det er der du kjører koden din, og der CI ruller ut og kjører Playwright-testene.

Tilgangene gir Remi (@remi749) eller Tarjei (@tarjeieo): send en melding på Teams eller e-post.

### 3. Kjøre en webdel lokalt

Koden kjøres på en ekte SharePoint-side; den SharePoint-hostede workbenchen pensjoneres 1. desember 2026. Alt står i [utviklingsmiljo.md](spfx/utviklingsmiljo.md).

1. **Bygg avhengighetene først.** `watch` bygger bare sin egen pakke og tar `shared-library` og `ProjectWebParts` fra `lib/` slik de ligger. Har du hentet endringer, kjør for eksempel `rush build -T pp365-portfoliowebparts` fra roten (alt PortfolioWebParts avhenger av, uten pakken selv). En gammel `lib/` gir «Module not found», eller gammel kode uten feilmelding.
2. **Start dev-serveren** i løsningen: `cd SharePointFramework/PortfolioWebParts && npm run watch`. Første gang lager `prewatch` en `.env` fra `SharePointFramework/.tasks/.env.template`.
3. **Juster `.env`** og start `npm run watch` på nytt:
   - `SERVE_CHANNEL` må være kanalen siden er installert på, ellers ber siden aldri om bundlene dine og kjører de utrullede. Testtenantens hub og programområder er på `test`.
   - `SERVE_BUNDLE_REGEX` til bundlen du jobber med (f.eks. `portfolio-overview-web-part`) gjør bygget mye raskere. Bundlenavnene står som kommentarer i `.env`.
   - `.env` lages bare når den mangler. Mangler en variabel, sammenlign med malen.
4. **Åpne siden med feilsøkingsparameterne** og godta «Load debug scripts»:
   `?debug=true&noredir=true&debugManifestsFile=https://localhost:4321/temp/build/manifests.js`
   Første gang må du stole på dev-sertifikatet: `npx heft trust-dev-cert` i en av løsningene.
5. **Feilsøk fra VS Code** med hele repoet åpnet: kopier `.vscode/launch.sample.json` til `.vscode/launch.json`, kjør `npm run watch`, start «Debug a page against npm run watch» (F5), velg løsningen og lim inn sidens URL uten spørrestreng. Stoppunkter i `shared-library` og `ProjectWebParts` treffer også.

Endrer du `shared-library` underveis, start `npm run watch` i `shared-library` før løsningens `watch`. Da laster siden seg selv når du lagrer i biblioteket. Tekster (`loc/*.js`) krever at du starter løsningens `watch` på nytt. Navngitte miljøer (`environments.json`, `SERVE_ENVIRONMENT`, `npm run watch -- --serve-config <navn>`) står i samme kapittel.

### 4. Kodekonvensjoner i korte trekk

Detaljer og ekte eksempler står i [kodemonster.md](spfx/kodemonster.md), og et sammendrag i [AGENTS.md](../AGENTS.md).

- **Komponentmappe med barrel:** `KomponentNavn/` med `index.ts` (bare re-eksport, aldri `.tsx`), `KomponentNavn.tsx`, `KomponentNavn.module.scss`, `useKomponentNavn.ts`, `types.ts` og ved behov `context.ts`/`reducer.ts`.
- **Logikk i hooks:** state, effekter, handlere og beregninger ligger i `useKomponentNavn`; `.tsx`-fila er bare JSX. Delt tilstand mellom underkomponenter går via Context, kompleks tilstand via en Redux Toolkit-reducer.
- **Funksjonsstil:** hooks og hjelpefunksjoner med `function`, komponenter som `const X: FC<Props> = …`.
- **Fluent UI v9** (`@fluentui/react-components`) med det delte biblioteket: `getFluentIcon`/`getFluentIconWithFallback` for ikoner, og `Fluent`-komponenten (eller `IdPrefixProvider` + `FluentProvider` med `customLightTheme`) rundt dialoger og skuffer. PnP-kontroller importeres fra hver sin inngang, aldri fra pakkens rot.
- **Engelske navn i koden, norsk tekst for brukeren**, alltid via loc-filene. Hver løsning har `src/loc/nb-no.js` (standard), `en-us.js` og typefila `mystrings.d.ts` (`myStrings.d.ts` i `PortfolioExtensions` og `ProjectExtensions`). En ny nøkkel legges i alle tre. `npm run validate-loc` i løsningen skriver nøklene som mangler, til `localization-report.md`, men stopper ingenting: les rapporten. En nøkkel som mangler i `en-us.js`, bygger fint og vises som `undefined` på engelsk. Doble komma (`,,`) i `.js`-filene krasjer modulen. Tekster med verdier bruker `format(strings.Nøkkel, …)`.
- **Kommentarer:** JSDoc (`/** */`) på eksporterte funksjoner, hooks, komponenter og grensesnitt; `//` bare for et ikke-opplagt *hvorfor*.
- **Ikke rediger genererte filer:** Sass-typingene i `temp/sass-ts/` og `src/loc/shared/*` (generert fra `Templates/Portfolio/Resources.*.resx`).
- **PnPjs 4:** bruk `getAllItems` og `getTermStore` fra `pp365-shared-library`, ikke v3-mønstrene; se punktet om PnPjs under «Before you edit» i [AGENTS.md](../AGENTS.md).
- **CI kjører på Linux:** stier skiller mellom store og små bokstaver, også der macOS og Windows ikke gjør det.
- **Lint:** `npm run lint` i en løsning (Prettier og ESLint), eller `npm run rush:lint` fra roten.

### 5. Tester

Start med [Testarkitektur](spfx/testarkitektur.md) for oversikten over testlagene, CI og UU. Les deretter [Testregime](spfx/testing.md) før du skriver din første test; avsnittet «Hvilken test skal jeg skrive?» forklarer hvilket lag endringen trenger.

- **Jest i bygget.** `src/**/*.test.ts(x)` kjører i `heft test`, altså i `npm test`, `npm run build`, `rush build`/`rebuild` og CI, og en test som feiler, stopper bygget. `npm run watch` og kanalbyggene (`npm run build:<kanal>`) kjører ingen tester. Testen ligger ved siden av koden.
- **Kjør** `npm test` i en løsning (bygger først). Én fil: `npx heft test --test-path-pattern Header` (et regulært uttrykk over stien til testfilen). `shared-library` må være bygget først.
- **Komponenttester** bruker React Testing Library og `jest.mock` av hooken eller dataadapteren, og `jest.mock(...)` må stå over importene. Importer aldri `@pnp/*` i en test; harnessen `pp365-jest-config` stubber den.
- **Dekningsgulv:** hver løsnings `config/jest.config.json` har `coverageThreshold`. Lokalt melder Jest bare et gulv som ikke nås, mens utgivelsesbygget i CI stopper på det: se på dekningen før du pusher. Gulvene skal bare opp: løft dem når du legger til tester, senk dem aldri.
- **Playwright (`e2e/`):** røyktester (`tests/smoke`) og brukerreiser (`tests/flows`; fire av dem skriver til testtenanten og rydder etter seg) mot testtenanten. De kjører i CI etter hver utrulling til testkanalen (`ci-channel-test.yml`), og rapporten, som integrasjonsrapporten, åpnes på den private testrapportsiden fra lenken i jobbens sammendrag (artefaktet `playwright-report-test-channel` er reserven, uten sporinger). Lokalt i `e2e/`: `cp .env.example .env`, fyll inn, `npx playwright install chromium` og `npm test`.
- Den som åpner en PR, retter tester som feiler på grunn av den. Slett aldri en påstand bare for å få grønt.

### 6. Fra endring til merge

Se [branching og arbeidsflyt](git/branching-og-arbeidsflyt.md), [commit-praksis](git/commit-praksis.md) og [kontinuerlig integrasjon](ci/kontinuerlig-integrasjon.md).

1. **Branch.** `main` er siste utgivelse. Utviklingen skjer på release-branchen for neste minor, `releases/x.y` (nå `releases/1.16`). Lag din branch derfra, med navn etter typen arbeid: `feat/<emne>`, `fix/<emne>`, `chore/<emne>` eller `docs/<emne>`, eller `issues/<nr>` for et enkelt issue.
2. **Commit** på engelsk, semantisk: `<type>(<scope>): <subject>`, f.eks. `fix(projectwebparts): resolve timeline rendering issue`. Typene er `feat`, `fix`, `docs`, `style`, `refactor`, `chore`, `ci` og `install`.
3. **CI-tagger i emnelinjen.** Bare første linje leses, også i en squash-merge:
   - `[skip-ci]`: ingen bygg eller utrulling, f.eks. for dokumentasjon.
   - `[apps-only]`: bare SPFx-pakkene, ikke malene; bruk det når `Templates/` er urørt.
   - `[apps-only:X]`: bare de oppgitte løsningene, f.eks. `[apps-only:ProjectWebParts,PortfolioWebParts]`. `shared-library` er bundlet inn i løsningene som bruker den, så en endring der når sidene bare gjennom løsningene du lister.
   - `[skip-e2e]`: hopper over Playwright-testene etter utrullingen.
   - `[build-debug]`: bygger testkanalens pakke uten utrulling, for å prøve endringer i selve bygget.
4. **Hva CI gjør.** En push til `releases/1.16` bygger og oppgraderer utviklingsmiljøet (`ci-releases.yml`) og bygger testkanalen, ruller den ut til testtenanten og kjører Playwright mot den (`ci-channel-test.yml`). En push dit oppgraderer altså testtenanten. Det samme skjer ved en push til `main`, i tillegg til utgivelsesbygget i `build-release.yml`. En pull request mot release-branchen får et fullt bygg med alle testene (`ci-build-debug.yml`), som branch-beskyttelsen krever før merge. Den ruller ikke ut noe.
5. **Changelog.** Legg til en linje på norsk i [CHANGELOG.md](../CHANGELOG.md) under neste versjon (`Ny funksjonalitet`, `Forbedringer` eller `Feilrettinger`), skrevet for brukeren og med issue-nummer når det finnes.
6. **PR** mot release-branchen med [PR-malen](../.github/PULL_REQUEST_TEMPLATE.md): beskrivelse, før/etter-skjermbilder ved visuelle endringer, teststeg som en bruker uten kodekunnskap kan følge, milepæl, labels og deg selv som ansvarlig.
7. **Review.** [CODEOWNERS](../.github/CODEOWNERS) gjør @tarjeieo og @remi749 til standard-reviewere. De sjekker testpunktene, om endringen hører hjemme i release notes og om [brukermanualen](https://puzzlepart.github.io/prosjektportalen-manual/) må oppdateres.

### 7. Jobbe med en AI-assistent

- [AGENTS.md](../AGENTS.md) er en kort, engelsk indeks for agenter: repokartet, fellene som knekker bygget, konvensjonene og kommandoene.
- Ferdighetene (skills) ligger i [`.claude/skills/`](../.claude/skills/), som både Claude Code og GitHub Copilot leser. De som begynner på `pp365-`, er skrevet for dette repoet; `spfx` og `playwright-cli` er generelle. Assistenten henter en ferdighet selv når oppgaven passer, eller du ber om den ved navn (i Claude Code f.eks. `/pp365-testing`).

| Ferdighet | Brukes til |
|---|---|
| `pp365-toolchain` | Rush, pnpm og Heft i dette repoet: avhengigheter, bygg, kanalbygg, watch, serve og feilsøking, og fellene fra SPFx 1.23-overgangen |
| `pp365-testing` | Jest-harnessen, å skrive og rette enhets- og komponenttester, og Playwright-testene |
| `pp365-ui` | Komponenter og grensesnitt: de delte innpakningene i `shared-library`, Fluent UI v9, ikoner, stiler, tekster og tilgjengelighet |
| `pp365-templates` | Innhold som når områdene: felt, innholdstyper, lister og sider i malene, `.resx`-tekstene, kanaler og oppgraderingsskript |
| `pp365-release` | Fra endring til utgivelse: commit-tagger, hva CI kjører, kanaler og versjonsstempling, changelog, release notes, PR og feilede kjøringer |
| `spfx` | Generell SPFx: nye prosjekter, oppgraderinger, React-design og PnPjs. Der den og `pp365-toolchain` er uenige, gjelder `pp365-toolchain` |
| `playwright-cli` | Styre en nettleser, og planlegge, generere og reparere Playwright-tester |

- Ferdighetene skal bare ligge i `.claude/skills`. `npm run check-skills`, som `skills.yml` kjører i CI, feiler på en kopi i `.github/skills` eller `.agents/skills`.
- **Guiden er sannhetskilden.** AGENTS.md og ferdighetene er sammendrag. Endrer du en konvensjon, oppdater guiden først og så det som gjentar den. Personlige preferanser (hvem som kjører git, editoroppsett) hører hjemme i din egen agenthukommelse, ikke i repoet.
- Les det assistenten lager som kode fra en kollega: norsk tekst i loc-filene, tester for ny logikk og en changelog-linje.

### 8. Første oppgave og hvor du spør

Forslag til første uke:

1. Få `npm run rush:init` grønt og `npm run watch` i gang mot en side i testtenanten. Gjør en liten synlig endring og se den på siden, uten å committe den.
2. Skriv en komponenttest for en komponent som mangler en, helst i `PortfolioExtensions` eller `ProgramWebParts`, som har de laveste gulvene (37 og 38 % statements), og løft gulvet i `config/jest.config.json`. Det berører ingen brukere, men tar deg gjennom konvensjonene, harnessen og hele PR-løpet.
3. Ta så et lite issue fra [issue-lista](https://github.com/Puzzlepart/prosjektportalen365/issues) etter avtale med en reviewer.

Spør i den interne kanalen på Teams, eller i issuet eller PR-en det gjelder. Fadderen din som ny utvikler er Remi (@remi749); de faste reviewerne er Remi og Tarjei (@tarjeieo).



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#branching-strategi-og-arbeidsflyt)

## ➤ Branching-strategi og arbeidsflyt

### Branching-strategi

`main` er siste utgivelse. Hver minor-versjon utvikles på sin egen release-branch, `releases/x.y`:

- `releases/1.16`: gjeldende utviklings-branch
- `releases/1.14`, `releases/1.13`, …: tidligere utgivelser

Nye funksjoner og feilrettinger går mot gjeldende release-branch. Versjonene følger [Semantic Versioning](https://semver.org/spec/v2.0.0.html). En minor får sin egen branch. Hvilken branch en patch lages fra, avtales i teamet; se [Opprettelse av en ny versjon](../utgivelse/opprette-ny-versjon.md).

En push til `releases/1.16` eller `main` bygger og ruller ut til utviklingsmiljøet og testtenanten; se [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md).

### Din branch

Lag branchen fra gjeldende release-branch, og gi den navn etter typen arbeid, som commit-typene: `feat/<emne>`, `fix/<emne>`, `chore/<emne>` eller `docs/<emne>`. For et enkelt issue går også `issues/<issue-nummer>`.

```bash
git checkout releases/1.16
git pull
git checkout -b fix/tidslinje-zoom
```

Lag ikke en branch fra en annen langvarig branch (som `feat/dependency-upgrades-phase-5`): da følger alle dens commits med i pull requesten. `git log --oneline origin/releases/1.16..HEAD` skal bare vise dine egne.

### Pull request og merge

- Opprett pull requesten mot release-branchen, med milepælen for versjonen (`1.16.0`), og fyll ut `.github/PULL_REQUEST_TEMPLATE.md`. Referer til issuet i beskrivelsen.
- Slå sammen med **Squash and merge**. CI leser emnelinjen i squash-commiten, så legg en CI-tag som `[apps-only]` på slutten av emnelinjen i merge-dialogen, ikke i PR-tittelen. En vanlig merge-commit har ingen tag og starter alltid hele løpet. Se [Commit-praksis](commit-praksis.md) og taggene i [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md).
- Pull requester kjører ingen bygg, bare `skills.yml` når agentferdighetene er endret. Bygg og test lokalt før du ber om review.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#commit-praksis)

## ➤ Commit-praksis

### Semantiske commit-meldinger

Vi bruker semantiske commit-meldinger for å gjøre historikken mer lesbar og for å automatisere versjonering og changelog-generering.

**OBS: Alle commit-meldinger skal skrives på engelsk.**

**Format:** `<type>(<scope>): <subject>`

`<scope>` er valgfri

**Eksempel:**

```text
feat: add hat to cat
^--^  ^------------^
|     |
|     +-> Sammendrag i presens
|
+-------> Type: chore, docs, feat, fix, refactor, style, ci eller install
```

**Commit-typer:**

- `feat`: ny funksjonalitet for brukeren (ikke ny funksjonalitet for byggskript)
- `fix`: feilretting for brukeren (ikke retting av byggskript)
- `docs`: endringer i dokumentasjon og/eller markdown-filer (changelog, readme...)
- `style`: formatering, manglende semikolon osv.; ingen endring i produksjonskode
- `refactor`: refaktorering av produksjonskode, f.eks. omdøping av en variabel
- `chore`: oppdatering av grunt-oppgaver osv.; ingen endring i produksjonskode
- `ci`: endringer i kontinuerlig integrasjon-konfigurasjon og skript (f.eks. GitHub Actions)
- `install`: endringer i installasjonsskript

**Flere eksempler:**

```text
feat(portfoliowebparts): add new risk matrix component
fix(projectwebparts): resolve timeline rendering issue
docs: update installation guide
style(shared): fix indentation in utils
refactor(projectextensions): simplify project setup logic
chore: update dependencies
ci: improve build process
install: update installation scripts
```

**Referanser:**

- [Conventional Commits](https://www.conventionalcommits.org/)
- [Semantic Commit Messages](https://seesparkbox.com/foundry/semantic_commit_messages)
- [Karma Git Commit Msg](http://karma-runner.github.io/1.0/dev/git-commit-msg.html)

### GitHub Actions og commit-triggere

Prosjektportalen bruker GitHub Actions for kontinuerlig integrasjon og utrulling. Forskjellige commit-meldinger kan påvirke hvilke actions som kjøres:

Nøkkelordene leses bare fra emnelinjen (første linje) i commit-meldingen, også på `main`. Den fullstendige listen og hva hver arbeidsflyt gjør, står i [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md). De mest brukte:

- `[skip-ci]` – ingen bygging eller utrulling (unntatt `skills.yml`, som bare sjekker agentferdighetene)
- `[apps-only]` – bygger og ruller ut bare pakkene (appkatalogen), ikke malene. Brukes når ingenting i `Templates/` er endret.
- `[apps-only:<løsninger>]` – som `[apps-only]`, men pakker og ruller ut bare de oppgitte løsningene (alle seks bygges fortsatt)
- `[skip-e2e]` – hopper over Playwright-testene etter utrullingen til testkanalen
- `[build-debug]` – bygger pakken i feilsøkingsarbeidsflyten, uten utrulling

**Eksempler på bruk:**

```text
docs: update the development guide [skip-ci]
fix(PortfolioWebParts): long column names end in an ellipsis [apps-only:PortfolioWebParts,ProgramWebParts]
feat(shared-library): a new utility function [apps-only]
ci: try a change to the build [skip-ci] [build-debug]
```

**Tips:** Bruk `[skip-ci]` når endringen ikke påvirker det som bygges (for eksempel bare dokumentasjon), og `[apps-only]` når malene ikke er endret: en full kjøring oppgraderer testtenanten med maler og tar rundt 40 minutter. Kode under `SharePointFramework/` skal aldri merges med bare `[skip-ci]`: da bygger ingenting den, og en kompileringsfeil ligger på branchen til neste kjøring (slik `IItemAddResult` fra #1779 felte den fulle kjøringen 13. oktober 2026). Bruk `[apps-only]`, eller `[skip-ci] [build-debug]` når den ikke skal rulles ut.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#komponentoversikt)

## ➤ Komponentoversikt

| Navn                          | Løsning/Pakke       | Beskrivelse                                            | Id                                   |
| ----------------------------- | ------------------- | ------------------------------------------------------ | ------------------------------------ |
| Footer                        | PortfolioExtensions | Footer-utvidelse (legger seg i bunnen)                 | 84f27cec-ffde-4e00-a4cf-25c69f691054 |
| IdeaProcessing                | PortfolioExtensions | Listeutvidelse for Idébehandling                       | b28cba0d-922c-44e0-a035-e4ea57d80e6d |
| IdeaProjectData               | PortfolioExtensions | Listeutvidelse for Idé - Prosjektdata                  | 69a7f6eb-e7ce-40eb-81e1-6f172a802619 |
| IdeaRegistration              | PortfolioExtensions | Listeutvidelse for Idéregistrering                     | 5d26712e-bdad-4ebf-b33f-9c759042bef6 |
| TemplatePackageCatalog        | PortfolioExtensions | Listeutvidelse for Malpakkekatalog                     | 75f97492-8b9f-4af6-8c0e-6cc6ce354bdd |
| LatestProjectsWebPart         | PortfolioWebParts   | Siste prosjekter                                       | 941fd73c-b957-41c3-8d4f-082268407f10 |
| PortfolioAggregationWebPart   | PortfolioWebParts   | Portefølje aggregeringsoversikt (eks: Nytteoversikt) | 6c0e484d-f6da-40d4-81fc-ec1389ef29a8 |
| PortfolioOverviewWebPart      | PortfolioWebParts   | Porteføljeoversikt                                     | e58e3d32-057a-4418-97ce-172b92482ba2 |
| ProjectListWebPart            | PortfolioWebParts   | Prosjektutlisting (porteføljeforside)                  | 54fbeb7d-e463-4dcc-8873-50a3ab2f0f68 |
| PortfolioTimelineWebPart      | PortfolioWebParts   | Prosjekttidslinje (Porteføljenivå)                     | 7284c568-f66c-4218-bb2c-3734a3cfa581 |
| ResourceAllocationWebPart     | PortfolioWebParts   | Ressursallokering (tidslinje)                          | 2ef269b2-6370-4841-8b35-2185b7ccb22a |
| IdeaModuleWebPart             | PortfolioWebParts   | Idémodul-side for håndtering av idéer                  | 20f151a9-6891-4408-a6d6-77e749b9e3e7 |
| ProjectCardWebPart            | PortfolioWebParts   | Prosjektkort                                           | 92d23158-485a-4103-96bb-d3036b347412 |
| ProgramAdministrationWebpart  | ProgramWebParts     | Programadministrasjon                                  | 9570e369-21a6-4bf5-8198-13506499de52 |
| ProgramAggregationWebPart     | ProgramWebParts     | Program aggregeringsoversikt                           | 37c7e990-483d-4f70-b9b9-def1790817e7 |
| ProgramProjectOverviewWebPart | ProgramWebParts     | Programoversikt                                        | 01417142-67c8-498b-a6da-6e78003023dd |
| ProgramTimelineWebPart        | ProgramWebParts     | Prosjekttidslinje (Programnivå)                        | f97a38ab-78c2-400e-899f-b0d4cda76166 |
| ProjectSetup                  | ProjectExtensions   | Oppsett av prosjekt-dialog                             | ce34553d-ab47-4107-8dd1-e980d953996d |
| ProjectUpgrade                | ProjectExtensions   | Gjør ingenting på siden; oppgraderingen kjøres fra installasjonsskriptet | 453a6c1e-e1d0-4b12-a3fc-690a36da1f0c |
| TemplateSelectorCommand       | ProjectExtensions   | Dokumentmalvelger-dialog (Malbibliotek)                | c9080212-e63e-47cc-8278-00ad38c3f5a5 |
| RiskActionPlanner             | ProjectExtensions   | Planner-tiltak                                         | 1dd9fdb3-df0f-4248-a869-ca6f512e3d0f |
| OpportunityMatrixWebPart      | ProjectWebParts     | Mulighetsmatrise                                       | aff0baa2-9ab4-4c13-a062-d5fa5028121c |
| ProjectInformationWebPart     | ProjectWebParts     | Prosjektinformasjon                                    | b8bec0be-2354-443d-a3ca-24b36e8ea7dc |
| ProjectPhasesWebPart          | ProjectWebParts     | Fasevelger                                             | 4449d3dc-fa58-4982-b87c-5a893114e7b7 |
| ProjectStatusWebPart          | ProjectWebParts     | Prosjektstatus                                         | 681ad0dc-ddb5-4dba-a5d6-a42f6d1c90a6 |
| ProjectTimelineWebPart        | ProjectWebParts     | Prosjekttidslinje (Prosjektnivå)                       | d156652b-9121-47af-89ae-1fe8427c53da |
| RiskMatrixWebPart             | ProjectWebParts     | Risikomatrise                                          | e536ae15-0748-4d96-b160-3abb30f1b71e |
| ProjectNewsWebPart            | ProjectWebParts     | Prosjektnyheter                                        | a9097537-6860-4e05-99f3-4ee21782687f |
| DynamicListWebPart            | ProjectWebParts     | Dynamisk liste                                         | 2f66a372-7d6f-4d36-90b4-22b26465aa3c |
| SharedLibrary                 | SharedLibrary       | Pakke med delte komponenter                            | 0f65a874-dc9d-491d-b979-6ce1d943dd00 |

Hvilke tester som dekker hver komponent, står i [testoversikten](testoversikt.md). Status for universell utforming per komponent står i [Tilgjengelighet](tilgjengelighet.md).



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#kodemnstre-i-spfx-lsningene)

# ➤ Kodemønstre i SPFx-løsningene

Denne guiden forklarer de viktigste kodemønstrene vi bruker i SharePoint Framework-løsningene. Følg disse mønstrene når du lager nye komponenter eller endrer eksisterende.


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#innhold)

## ➤ Innhold

- [Komponentstruktur (Barrel-eksport)](#komponentstruktur-barrel-eksport)
- [Hook-mønsteret (useKomponent)](#hook-mønsteret-usekomponent)
- [Context-mønsteret](#context-mønsteret)
- [Reducer-mønsteret](#reducer-mønsteret)
- [Lokalisering (loc)](#lokalisering-loc)
- [SCSS-moduler](#scss-moduler)
- [Fluent UI v9](#fluent-ui-v9)
- [Montering av React](#montering-av-react)
- [Kommentarer](#kommentarer)

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#komponentstruktur-barrel-eksport)

## ➤ Komponentstruktur (Barrel-eksport)

Alle komponenter følger et konsekvent mappestruktur-mønster. En komponentmappe inneholder alltid en **barrel-fil** (`index.ts`) som re-eksporterer, en **navngitt komponentfil** og støttefiler.

### Mappestruktur

```
KomponentNavn/
├── index.ts                        # Barrel-eksport (kun re-eksport)
├── KomponentNavn.tsx                # Selve React-komponenten
├── KomponentNavn.module.scss        # CSS-moduler (styles); typene genereres til temp/sass-ts/ av Heft
├── useKomponentNavn.ts              # Hook med logikk (state, handlers)
├── types.ts                         # Props, state og andre typer
├── context.ts                       # React Context (valgfritt)
├── reducer.ts                       # Redux Toolkit-reducer (valgfritt)
└── UnderKomponent/                  # Underkomponenter (følger samme mønster)
    ├── index.ts
    ├── UnderKomponent.tsx
    └── ...
```

### Barrel-filen (`index.ts`)

Barrel-filen er alltid en `.ts`-fil (ikke `.tsx`) og inneholder **kun re-eksporter**. Den skal aldri inneholde logikk eller JSX.

```ts
// index.ts
export * from './KomponentNavn'
export * from './types'
```

> **Hvorfor?** 
> - Ryddig importsti: `import { KomponentNavn } from './KomponentNavn'` i stedet for `import { KomponentNavn } from './KomponentNavn/KomponentNavn'`
> - Kontrollert API: Du bestemmer hva som eksponeres ut av mappen
> - Konsistent mønster: Alle komponenter fungerer likt

### Ekte eksempel: `TemplateSelector`

```
TemplateSelector/
├── index.ts                          # export * from './TemplateSelector'
├── TemplateSelector.tsx              # React-komponent
├── TemplateSelector.module.scss      # Styles
├── useTemplateSelector.tsx           # All logikk (state, filtrering, handlers)
└── types.ts                          # TemplateSelectorMode type
```

**index.ts:**
```ts
export * from './TemplateSelector'
export * from './types'
```

**TemplateSelector.tsx** (forenklet):
```tsx
import { useTemplateSelector } from './useTemplateSelector'
import styles from './TemplateSelector.module.scss'

export const TemplateSelector: FC = () => {
  const { mode, matchingTemplates, onTemplateSelect, ... } = useTemplateSelector()

  return (
    <div className={styles.root}>
      {/* JSX her — kun presentasjon */}
    </div>
  )
}
```

### Ekte eksempel: `ProjectSetupDialog` (større komponent)

```
ProjectSetupDialog/
├── index.ts                              # Barrel
├── ProjectSetupDialog.tsx                # Hovedkomponent
├── ProjectSetupDialog.module.scss        # Styles
├── useProjectSetupDialog.ts              # Hook med reducer, submit, validering
├── types.ts                              # IProjectSetupDialogProps, IProjectSetupDialogState
├── context.ts                            # ProjectSetupDialogContext
├── reducer.ts                            # Redux Toolkit reducer
├── TemplateSelector/                     # Underkomponent (eget barrel-mønster)
│   ├── index.ts
│   └── ...
├── ExtensionsSection/                    # Underkomponent
│   ├── index.ts
│   └── ...
└── ContentConfigSection/                 # Underkomponent
    ├── index.ts
    └── ...
```

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#hook-mnsteret-usekomponent)

## ➤ Hook-mønsteret (`useKomponent`)

All komponentlogikk (state, side effects, event handlers, beregninger) plasseres i en **custom hook** med prefiks `use`. Komponenten selv skal kun inneholde JSX/presentasjon.

### Hvorfor?

- **Separasjon**: Logikk og presentasjon er adskilt
- **Testbarhet**: Hooken kan testes uavhengig av rendering
- **Lesbarhet**: Komponenten blir kort og lett å forstå

### Mønster

```ts
// useKomponentNavn.ts
export function useKomponentNavn(props?: IKomponentNavnProps) {
  // State
  const [value, setValue] = useState('')

  // Side effects
  useEffect(() => { /* ... */ }, [])

  // Handlers
  const onSomethingChanged = () => { /* ... */ }

  // Beregnede verdier
  const filteredItems = useMemo(() => { /* ... */ }, [items])

  // Returner alt komponenten trenger
  return {
    value,
    filteredItems,
    onSomethingChanged
  }
}
```

```tsx
// KomponentNavn.tsx
export const KomponentNavn: FC<IKomponentNavnProps> = (props) => {
  const { value, filteredItems, onSomethingChanged } = useKomponentNavn(props)

  return <div>{/* Bruk verdiene fra hooken */}</div>
}
```

### Standardverdier for props

Ikke `KomponentNavn.defaultProps`: React 18.3 advarer om den på funksjonskomponenter, og React 19 ignorerer den, så hver standardverdi ville forsvunnet stille ved neste React-hopp. Standardverdiene ligger i en konstant over komponenten og flettes inn øverst med `withDefaults` fra `pp365-shared-library` (i biblioteket fra `util`). Den gjør det React gjorde: en prop som er `undefined` får standardverdien, mens `null`, `false`, `0` og `''` beholdes. Flettingen skjer på selve objektet, slik at hooken, konteksten og `{...props}` ser de samme verdiene:

```tsx
const KOMPONENT_NAVN_DEFAULT_PROPS: Partial<IKomponentNavnProps> = {
  rowLimit: 6,
  showTitle: true
}

export const KomponentNavn: FC<IKomponentNavnProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, KOMPONENT_NAVN_DEFAULT_PROPS)
  const { value } = useKomponentNavn(props)
  …
}
```

Leses verdiene andre steder (webdelens egenskapsrute, en test), eksporteres konstanten; navnet har komponentens navn i seg, så barrelene ikke kolliderer. Trenger en modul som komponenten selv importerer, verdiene (som `fetchData` i statusrapportkolonnens `data.ts`), ligger konstanten i en egen `defaults.ts` i mappen, så de to modulene ikke importerer hverandre. En komponent som bare leser sine egne props, kan sette standardverdiene i destruktureringen (`({ rowLimit = 6 }) =>`), men ikke når `props` sendes videre. ESLint stopper `defaultProps` fra å komme tilbake.

### Ekte eksempel: `useProjectSetupDialog`

```ts
export function useProjectSetupDialog(props: IProjectSetupDialogProps) {
  const [state, dispatch] = useReducer(createReducer(props.data), initialState)

  useEffect(() => {
    dispatch(INIT())
  }, [])

  const onSubmit = () => {
    props.onSubmit(state)
  }

  const isConfigDisabled = (type: 'extensions' | 'contentConfig'): boolean => {
    // ... valideringslogikk
  }

  return { state, dispatch, onSubmit, isConfigDisabled }
}
```

> **Tips:** Hooken kan bruke andre hooks som `useContext`, `useReducer`, `useMemo` osv. Komponenten destrukturerer bare returverdien.

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#context-mnsteret)

## ➤ Context-mønsteret

Når en komponent har underkomponenter som trenger tilgang til felles state, bruker vi React Context. Dette unngår "prop drilling" (å sende props gjennom mange nivåer).

### Mønster

```ts
// context.ts
import { UnknownAction } from '@reduxjs/toolkit'
import { createContext, useContext } from 'react'

export interface IKomponentContext {
  props: IKomponentProps
  state: IKomponentState
  dispatch: React.Dispatch<UnknownAction>
}

export const KomponentContext = createContext<IKomponentContext>(null)

export function useKomponentContext() {
  return useContext(KomponentContext)
}
```

### Bruk i hovedkomponenten (Provider)

```tsx
// KomponentNavn.tsx
export const KomponentNavn: FC<IKomponentProps> = (props) => {
  const { state, dispatch } = useKomponentHook(props)

  return (
    <KomponentContext.Provider value={{ props, state, dispatch }}>
      <UnderKomponent />    {/* Har nå tilgang til context */}
      <AnnenKomponent />    {/* Har også tilgang */}
    </KomponentContext.Provider>
  )
}
```

### Bruk i underkomponent (Consumer)

```ts
// useUnderKomponent.ts
export function useUnderKomponent() {
  const context = useKomponentContext()
  // Bruk context.props, context.state, context.dispatch
}
```

### Ekte eksempel

`ProjectSetupDialog` bruker context slik at `TemplateSelector`, `ExtensionsSection` og `ContentConfigSection` alle har tilgang til valgt mal, state og dispatch uten å sende props manuelt.

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#reducer-mnsteret)

## ➤ Reducer-mønsteret

For komponenter med kompleks state bruker vi **Redux Toolkit** sin `createAction` og en reducer-funksjon med `useReducer`.

### Mønster

```ts
// reducer.ts
import { createAction, createReducer } from '@reduxjs/toolkit'

export const SOME_ACTION = createAction<PayloadType>('SOME_ACTION')
export const ANOTHER_ACTION = createAction('ANOTHER_ACTION')

export const initialState: IKomponentState = {
  // ... startverdier
}

export default (data: IData) =>
  createReducer(initialState, (builder) =>
    builder
      .addCase(SOME_ACTION, (state, { payload }) => {
        state.someField = payload
      })
      .addCase(ANOTHER_ACTION, (state) => {
        // ... oppdater state
      })
  )
```

Bruk byggeren (`builder.addCase`), som gir handlingen riktig type ut fra `createAction`. Objektnotasjonen (`{ [SOME_ACTION.type]: … }`) finnes ikke lenger i Redux Toolkit 2.

Brukes i hooken:
```ts
const [state, dispatch] = useReducer(createReducer(props.data), initialState)
dispatch(SOME_ACTION(payload))
```

Hver handler i reduceren har en test i `reducer.test.ts` ved siden av den, som `ProgramWebParts/src/components/ProgramAdministration/reducer.test.ts`.

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#lokalisering-loc)

## ➤ Lokalisering (loc)

Alle brukersynlige tekster skal lokaliseres. SPFx bruker en `loc/`-mappe med følgende filer:

```
loc/
├── mystrings.d.ts    # TypeScript-deklarasjon (interface med alle nøkler); myStrings.d.ts i utvidelsene
├── nb-no.js          # Norsk bokmål (standard)
└── en-us.js          # Engelsk
```

### Legge til en ny tekststreng

**Steg 1:** Legg til i TypeScript-deklarasjonen (`mystrings.d.ts`, eller `myStrings.d.ts` i PortfolioExtensions og ProjectExtensions; Linux skiller på store og små bokstaver):
```ts
declare interface IProjectExtensionsStrings {
  // ... eksisterende strenger
  MinNyeTekst: string
}
```

**Steg 2:** Legg til norsk oversettelse (`nb-no.js`):
```js
define([], function () {
  return {
    // ... eksisterende strenger
    MinNyeTekst: 'Min nye tekst på norsk',
  }
})
```

**Steg 3:** Legg til engelsk oversettelse (`en-us.js`):
```js
define([], function () {
  return {
    // ... eksisterende strenger
    MinNyeTekst: 'My new text in English',
  }
})
```

**Steg 4:** Bruk i koden:
```tsx
import * as strings from 'ProjectExtensionsStrings'

<Text>{strings.MinNyeTekst}</Text>
```

> **Viktig:** Pass på at det ikke kommer doble kommaer (`,,`) i `.js`-filene — dette vil føre til at modulen ikke laster og hele appen krasjer.

### Formateringsstrenger

For tekster med dynamiske verdier, bruk `format` fra `pp365-shared-library` (inne i biblioteket selv: fra `util`):
```tsx
import { format } from 'pp365-shared-library'

// I loc-fil: ProgressStepCountText: 'Steg {0} av {1}'
format(strings.ProgressStepCountText, currentStep, totalSteps)
```

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#scss-moduler)

## ➤ SCSS-moduler

Vi bruker CSS-moduler (`.module.scss`) for scoped styling. Klassene blir automatisk unike per komponent.

### Mønster

```scss
// KomponentNavn.module.scss
.root {
  width: 850px !important;
  max-width: 850px !important;
}

.content {
  min-height: auto;
  overflow: hidden;
}

.subText {
  margin-bottom: 12px;
  color: var(--colorNeutralForeground3);
  font-size: var(--fontSizeBase300);
  font-weight: var(--fontWeightRegular);
}
```

Bruk i komponenten:
```tsx
import styles from './KomponentNavn.module.scss'

<div className={styles.root}>
  <p className={styles.subText}>{subText}</p>
</div>
```

### Konsistens

Dialoger (`ProjectSetupDialog`, `ProgressDialog`, `ErrorDialog`) bruker samme bredde og subText-styling:

```scss
.root {
  width: 850px !important;
  max-width: 850px !important;
}

.subText {
  margin-bottom: 12px;
  color: var(--colorNeutralForeground3);
  font-size: var(--fontSizeBase300);
  font-weight: var(--fontWeightRegular);
}
```

Dialogene i ProjectExtensions bygger på `@BaseDialog`, som tar `subText` som prop og viser den under tittelen. Farger, størrelser og vekter tas fra Fluents tokens (`var(--colorNeutralForeground3)` osv.), som finnes under en `FluentProvider`; ikke hardkod farger som `#605e5c`.

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#fluent-ui-v9)

## ➤ Fluent UI v9

Vi bruker **Fluent UI v9** (`@fluentui/react-components`) for UI-komponenter. Fluent UI v8 (`@fluentui/react`) er bare igjen i ikonfallbacken i `shared-library/src/icons/index.tsx` og inne i PnP-kontrollene; ikke ta det inn i ny kode.

### Vanlige v9-importer

```tsx
import {
  Button,
  Tab,
  TabList,
  Badge,
  Combobox,
  Option,
  Text,
  Tooltip,
  Dialog,
  DialogSurface,
  DialogBody,
  DialogTitle,
  DialogContent,
  DialogActions,
  DataGrid,
  SearchBox,
  Radio,
  RadioGroup,
  Spinner,
  Divider,
  FluentProvider,
  IdPrefixProvider,
  useId
} from '@fluentui/react-components'
```

### Ikoner

```tsx
import { ChevronDownRegular, ChevronUpRegular } from '@fluentui/react-icons'

// Eller via shared-library helper:
import { getFluentIcon, getFluentIconWithFallback } from 'pp365-shared-library'
getFluentIcon('PuzzlePiece')
getFluentIconWithFallback(iconName, { color, size })
```

`getFluentIconWithFallback` tar et navn fra en liste (f.eks. `GtSecIcon`) og rendrer et bundlet Fluent-ikon (strek som fylles ved hover) dersom navnet finnes i ikonkatalogen, og et UI Fabric-fontikon (`<Icon iconName>`) ellers. Gamle UI Fabric-navn (`BarChart4`, `DateTime`, `CircleFill`, …) oversettes til Fluent-ikoner via `fabricIconAliases` i `shared-library/src/icons/fabricIconAliases.ts`. `resolveFluentIcon(name)` er det ene oppslaget (katalog → alias → `null`) som alle ikon-helpere bygger på — bruk den fremfor å slå opp i `iconCatalog` direkte. Trenger du en ikon*komponent* (f.eks. til `Tab` eller `MenuItem`) fremfor JSX, bruk `getIconComponentWithFallback(name)`.

#### Legge til et ikon i katalogen

Katalogen i `shared-library/src/icons/iconCatalog.ts` er bevisst kuratert: `pp365-shared-library` bundles inn i hvert eneste webdel-entrypoint, så `import * as Icons from '@fluentui/react-icons'` ville lagt ~3,6 MB på hver bundle (ESLint stopper dette). Slik legger du til et nytt ikon:

1. Verifiser at både Regular- og Filled-varianten finnes:

   ```sh
   grep -c "\bNavnRegular: " SharePointFramework/shared-library/node_modules/@fluentui/react-icons/lib/icons/chunk-*.d.ts
   grep -c "\bNavnFilled: " SharePointFramework/shared-library/node_modules/@fluentui/react-icons/lib/icons/chunk-*.d.ts
   ```

2. Legg til de to navngitte importene og en `Navn: { regular: NavnRegular, filled: NavnFilled }`-oppføring i `src/icons/iconCatalog.ts`. Aldri `import *`, og aldri fra `lib/sizedIcons`.
3. Erstatter ikonet et UI Fabric-navn som ligger som standardverdi i malene (`Statusseksjoner`, `Portefoljevisninger`, `Datakilder`)? Legg da til et alias i `fabricIconAliases.ts` (eksisterende tenanter beholder de gamle radverdiene for alltid) og oppdater de fire feltbeskrivelsene i `Templates/Portfolio/Resources.*.resx` (`SiteFields_GtSecIcon_Description`, `SiteFields_GtPortfolioFabricIcon_Description`, `SiteFields_GtIconName_Description`, `SiteFields_GtPortfolioColumnIconName_Description`).
4. Kostnad: ≈ 1,2 KB uminifisert per ikonpar per bundle-kopi — hold katalogen til ikoner som faktisk brukes.
5. Bygg shared-library på nytt før du bruker ikonet fra en løsning: `rush rebuild -o pp365-shared-library`.

### PnP-kontroller

Importer PnP-kontrollene fra hver sin inngang, aldri fra pakkens rot: `import { ModernTaxonomyPicker } from '@pnp/spfx-controls-react/lib/ModernTaxonomyPicker'` og `import { PropertyFieldMultiSelect } from '@pnp/spfx-property-controls/lib/PropertyFieldMultiSelect'`. Ingen av pakkene erklærer at de er fri for sideeffekter (`sideEffects`), så webpack kan ikke ta bort kontrollene en bundle ikke bruker: en import fra roten tar med alle kontrollene og Fluent v8-koden deres (liste, personvelger, callout) i bundelen. ESLint stopper rot-importene (`no-restricted-imports` i `SharePointFramework/.eslint-config/index.js`).

### FluentProvider og IdPrefixProvider

Alle dialoger wrappes i `FluentProvider` med prosjektets egne tema og `IdPrefixProvider` for å unngå ID-kollisjoner med SharePoint:

```tsx
import { customLightTheme } from 'pp365-shared-library'

<IdPrefixProvider value={fluentProviderId}>
  <FluentProvider theme={customLightTheme}>
    {/* ... */}
  </FluentProvider>
</IdPrefixProvider>
```

### Render-funksjoner for slots

En slot kan få en render-funksjon i stedet for innhold: `label={{ children: (Component, props) => ... }}`. Fluent kaller den med slotens elementtype og props, og i props ligger det Fluent har koblet sammen, som `id` og `for` som knytter en `Field`-etikett til kontrollen. En funksjon som overser argumentene, tegner bare sitt eget innhold, og koblingen forsvinner. `FieldContainer` gjorde det til fase 4: feltene med ikon hadde ingen etikett for skjermlesere. Send videre det slot-en trenger, slik `FieldContainer` nå gjør med etikettens `id` og `htmlFor`.

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#montering-av-react)

## ➤ Montering av React

Webdeler, utvidelser, dialoger og felt i egenskapsruten monterer React med `renderReact` og `unmountReact` fra `pp365-shared-library`, aldri med `render` fra `react-dom` direkte. Den ene filen, `shared-library/src/util/reactRoot.ts`, gir hver beholder en React 18-root (`createRoot`) ved første tegning og beholder den til avmonteringen. Tegningen skjer etter at kallet har returnert, så en test som monterer med `renderReact`, pakker kallet i `act`.

```ts
import { renderReact, unmountReact } from 'pp365-shared-library'

renderReact(createElement(Footer, footerProps), this._footerElement)
// …og når verten fjernes:
unmountReact(this._footerElement)
```

Det som tegner i sin egen beholder, fjerner komponenten når verten fjernes (basewebdelene gjør det i `onDispose`), og tegner på nytt i den samme beholderen i stedet for i en ny hver gang. Før 1.15 tegnet bunnteksten i en ny beholder ved hver navigering og la igjen en montert bunntekst for hver side.


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#kommentarer)

## ➤ Kommentarer

- **JSDoc (`/** */`)** på det som eksporteres og på hooks og komponenter: én kort linje om hva det er til, og `@param`/`@returns` bare når det ikke er åpenbart.
- **`//`-kommentarer** bare for det som ikke kan leses av koden: hvorfor noe er gjort slik (en begrensning, en felle, en omvei rundt et rammeverk), ikke hva neste linje gjør.
- Hold dem korte. En kommentar som gjentar koden, blir feil første gang koden endres.
- **`@param` og `@returns`** tas med når de sier noe navnet og typen ikke sier: hvem sin (`@param siteId The hub's site ID`), hvilken form (`@param id Content type ID, as on the hub`), hva et tomt svar betyr. En linje som gjentar navnet (`@param list List`), tas ikke med, så en blokk kan godt dokumentere én av fire parametere.
- **Grunnen, ikke historien.** Skriv det som gjelder koden slik den står, i presens. Hva som var feil før, og når det ble funnet, hører hjemme i commit-meldingen og `CHANGELOG.md`.
- **Les kommentaren på nytt når koden ved siden av endres.** En kommentar er en del av endringen.
- **I tester** sier testens navn hva som skal gjelde. En kommentar sier hvorfor tilfellet er med, eller hva en stand-in står for, ikke hva stegene gjør.
- Ingenting sjekker dette automatisk: ESLint har ingen regel for kommentarer. Les kommentarene i din egen diff før du committer.

```tsx
/**
 * Whether a click leaves the row's selection alone.
 */
function isOwnClick(event: MouseEvent<HTMLElement>) {
  // A dialog a cell opens is portalled outside the row, yet React passes its clicks up through it.
  if (!event.currentTarget.contains(event.target as Node)) return true
  ...
}
```

---


[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#oppsummering)

## ➤ Oppsummering

| Mønster | Fil | Formål |
|---------|-----|--------|
| Barrel-eksport | `index.ts` | Ryddig re-eksport, kontrollert API |
| Navngitt komponent | `KomponentNavn.tsx` | Kun JSX/presentasjon |
| Custom hook | `useKomponentNavn.ts` | All logikk, state, handlers |
| Types | `types.ts` | Props, state, og andre interfaces |
| Context | `context.ts` | Delt state mellom under-komponenter |
| Reducer | `reducer.ts` | Kompleks state-håndtering |
| SCSS-modul | `KomponentNavn.module.scss` | Scoped styles |
| Lokalisering | `loc/nb-no.js`, `en-us.js`, `mystrings.d.ts` (`myStrings.d.ts` i utvidelsene) | Flerspråklige tekster |



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#spfx-lsningene)

## ➤ SPFx-løsningene

_På grunn av antallet komponenter, besluttet vi å dele komponentene inn i 6 forskjellige løsninger._

### shared-library

Delt kode for SharePoint-rammeverksløsninger i Prosjektportalen 365.

_Publisert til **npm** som `pp365-shared-library`_

Se [shared-library README](../../SharePointFramework/shared-library/README.md) for mer informasjon.

### PortfolioExtensions

| Løsningsnavn             | ID                                               |
| ------------------------ | ------------------------------------------------ |
| `pp-portfolio-extensons` | a3bf3315-0710-41f9-8836-2b61396d032fc16e2f72fb5b |

Utvidelser for portalens `portefølje-nivå`.

Overvåk endringer med npm-skriptet `watch`.

_Publisert til **npm** som `pp365-portfolioextensions`_

### PortfolioWebParts

| Løsningsnavn             | ID                                   |
| ------------------------ | ------------------------------------ |
| `pp-portfolio-web-parts` | 00483367-68e2-4977-9cc3-6cf0de623daa |

Webdeler for portalens `portefølje-nivå`.

Overvåk endringer med npm-skriptet `watch`.

_Publisert til **npm** som `pp365-portfoliowebparts`_

### ProgramWebParts

| Løsningsnavn           | ID                                   |
| ---------------------- | ------------------------------------ |
| `pp-program-web-parts` | 8a9a0f4a-2e2f-4f13-aceb-867f82bd77eb |

Webdeler for portalens `program-nivå`.

Overvåk endringer med npm-skriptet `watch`.

_Publisert til **npm** som `pp365-programwebparts`_

### ProjectExtensions

| Løsningsnavn           | ID                                   |
| ---------------------- | ------------------------------------ |
| `pp-project-extensons` | fe723971-d5c2-4698-91e3-c16e2f72fb5b |

Utvidelser for portalens `prosjekt-nivå`.

Overvåk endringer med npm-skriptet `watch`.

_Publisert til **npm** som `pp365-projectextensions`_

### ProjectWebParts

| Løsningsnavn           | ID                                   |
| ---------------------- | ------------------------------------ |
| `pp-project-web-parts` | b69cb2f2-762d-425d-8e0b-d59c08918831 |

Webdeler for portalens `prosjekt-nivå`.

Overvåk endringer med npm-skriptet `watch`.

_Publisert til **npm** som `pp365-projectwebparts`_



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#rush-og-bygging)

## ➤ Rush og bygging

### Rush

Rush er et byggverktøy som brukes i Prosjektportalen for å administrere løsningene. Dette er spesielt nyttig da vi har et monorepo-oppsett hvor alle løsningene lagres i samme repo, og det lar oss administrere avhengigheter, byggprosesser og versjonering på tvers av alle løsninger på en konsistent måte.

I Prosjektportalen er Rush konfigurert via [`rush.json`](../../rush.json)-filen. Denne filen spesifiserer Rush-versjonen som skal brukes, løsningene inkludert i monorepoet, og ulike innstillinger relatert til versjonering og publisering.

Her er noen vanlige Rush-kommandoer vi ofte bruker når vi jobber med Prosjektportalen:

- `rush add -p [pakkenavn]`: Legger til en ny pakke i monorepoet. Den vil automatisk oppdatere `rush.json` og `package.json` for å inkludere den nye pakken.

- `rush update`: Installerer pakkens avhengigheter og sørger for at riktige versjoner brukes på tvers av alle løsninger. Du bør kjøre denne kommandoen hver gang du kloner repoet eller endrer noen pakkers avhengigheter.

- `rush build`: Bygger alle løsningene i Prosjektportalen. Den ordner byggprosessen intelligent basert på løsningsavhengigheter, slik at avhengige løsninger bygges i riktig rekkefølge.

- `rush rebuild`: Ligner på `rush build`, men tvinger en ren bygging av alle løsninger og ignorerer eventuell mellomlagret byggetilstand.

For mer detaljert informasjon om hvordan du bruker Rush, se den offisielle [Rush-dokumentasjonen](https://rushjs.io/).

### Bygging for utvikling

For å jobbe med de ulike løsningene, må du gjøre følgende:

1. Forsikre deg om at `npm` er installert.
2. Hvis du har `rush` installert, kjør `rush update && rush build` (eller bruk npm-skriptet `rush:init` i roten av prosjektet).

_For å installere `rush` globalt, kjør `npm i @microsoft/rush -g` i terminalen._

### Legge til en ny npm-pakke med Rush

Ikke bruk lenger `npm i [pakkenavn] -S`. Med Rush skal vi bruke `rush add -p [pakkenavn]`.

For å installere pakken for alle løsningene, legg til `--all` og legg til `-m` hvis du vil gjøre versjonen konsistent i alle løsningene.

Les mer om kommandoen `rush add` [her](https://rushjs.io/pages/commands/rush_add/).

### Oppdateringer til delt-bibliotek (shared-library)

Hvis du har utført endringer i `shared-library` som du vil skal ha effekt i en løsning som er avhengig av det, kan du bruke `rush rebuild`.

Kjør følgende for å bare bygge `pp365-shared-library` på nytt:

```pwsh
rush rebuild -o pp365-shared-library
```

_Det bør ikke ta mer enn 30 sekunder._

### Full tilbakestilling av Rush-tilstand

Når du støter på rare bygg- eller installasjonsfeil som ikke lar seg løse med `rush update` alene — typisk etter en branch-bytte som endrer mange `package.json`-filer, merge-konflikter i lockfilen, eller når `pp365-shared-library`-symlinker virker utdaterte — kan du gjøre en full tilbakestilling:

```pwsh
rush unlink && rush purge && rush update && rush rebuild
```

Hva de fire kommandoene gjør:

- `rush unlink`: Fjerner de lokale symlinkene Rush oppretter i hver løsnings `node_modules` mot andre prosjekter i monorepoet (f.eks. `pp365-shared-library`). Nyttig når symlinker har blitt utdaterte eller ødelagte.
- `rush purge`: Sletter Rush sin midlertidige tilstand under `common/temp` og alle `node_modules`-mapper i hver løsning. Den tyngste opprydningen.
- `rush update`: Reinstallerer alle avhengigheter på nytt fra lockfilen og kobler prosjektene sammen igjen.
- `rush rebuild`: Tvinger en ren bygging av alle løsningene og ignorerer mellomlagret byggetilstand.

Når dette er nyttig:

- Etter å ha byttet til en branch som endrer mange `package.json`-filer eller lockfilen
- Etter at en merge-konflikt i lockfilen er løst
- Når du ser «module not found», versjonskonflikter, eller at endringer i `shared-library` ikke slår igjennom selv etter `rush rebuild -o pp365-shared-library`
- Når du mistenker at mellomlagret tilstand i `common/temp` eller `node_modules` er problemet
- Etter en større dependency-oppgradering

Merk at hele sekvensen tar flere minutter — bruk den som «nullstilling» når mindre tiltak ikke holder, ikke som førstevalg.

### Overvåk konfigurasjon og kanaler

Hvis du vil overvåke endringer for en spesifikk kanal, kan du sette `SERVE_CHANNEL` i `.env`-filen til løsningen din.

Deretter kjører du `npm run watch` som vanlig.

### Bygg bare spesifikke komponenter

Hvis du vil gjøre overvåking/serving raskere, kan du sette `SERVE_BUNDLE_REGEX` for å filtrere komponentene du vil bygge.

**Eksempel:**

```text
SERVE_CHANNEL=test
SERVE_BUNDLE_REGEX=latest-projects-web-part
```

Bare komponenten `LatestProject` vil bli bygget. `config.json` vil automatisk bli tilbakestilt når du avbryter overvåkingsskriptet.

### Oppgaver

Se [Oppgaver](../../SharePointFramework/.tasks/README.md) for en oversikt over tilgjengelige oppgaveskript.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#npm-skript)

## ➤ npm-skript

Prosjektportalen 365 er et monorepo med flere `package.json`-filer. Hver fil eksponerer et sett med npm-skript som brukes i daglig utvikling, bygging, versjonering, lokalisering, generering og utgivelse. Denne oversikten samler alle skriptene på ett sted, gruppert etter pakke.

### Skript i roten (`package.json`)

Skriptene i roten styrer monorepoet som helhet: Rush-operasjoner, generering av maler, kanaler, README og SBOM, samt versjonssynkronisering og bygg av utgivelse.

| Skript                         | Kommando                                                                                                  | Hva det gjør / hvorfor                                                                                                                                                                         |
| ------------------------------ | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `sync-version`                 | `node ./.tasks/automatic-versioning.js`                                                                   | Synkroniserer versjonsnumrene på tvers av alle `package.json`-filer i monorepoet, slik at alle løsninger følger samme versjon. Kjøres også automatisk etter `npm version patch/minor`.          |
| `generate-readme`              | `npx @appnest/readme generate && npx @appnest/readme generate --config .development-guide/blueprint.json` | Regenererer hoved-`README.md` og utviklerguiden fra kildefilene i `.README` og `.development-guide/.README`. Se [README-generering](../ci/readme-generering.md).                                 |
| `generate-channel-config`      | `node ./.tasks/generate-channel-config.js`                                                                | Oppretter en ny installasjonskanal (f.eks. `test`, `i18n`). Bruk flagget `/update` for å oppdatere eksisterende. Se [Installasjonskanaler](../maler/kanaler.md).                                 |
| `generate-channel-replace-map` | `node ./.tasks/generate-channel-config.js --replace-map`                                                  | Genererer et _replace map_ for kanaler. Brukes av byggeprosessen til å bytte ut verdier (URL-er, feltnavn, m.m.) når en bestemt kanal bygges.                                                    |
| `generate-pnp-templates`       | `node ./.tasks/generate-pnp-templates.js`                                                                 | Bygger PnP-provisjoneringsmaler (porteføljemaler og taksonomi) fra kildefilene i `Templates/`-mappen. Se [Maler](../maler/maler.md).                                                             |
| `generate-site-scripts`        | `node ./.tasks/generate-site-scripts.js --silent`                                                         | Genererer site scripts fra kildefilene i `SiteScripts/src`-mappen til klar-til-bruk JSON. Se [Site Design / Site Scripts](../maler/site-design-og-site-scripts.md).                              |
| `generate-sbom`                | `node ./.tasks/generate-sbom.js`                                                                          | Genererer `SBOM.md` med komplett oversikt over avhengigheter i alle pakker. Se [SBOM-generering](../ci/sbom.md).                                                                                |
| `check-skills`                 | `node ./.tasks/check-skills.js`                                                                           | Sjekker at agentferdighetene (skills) bare ligger i `.claude/skills`: Claude Code leser bare den mappen, og GitHub Copilot leser den også. Feiler hvis `.github/skills` eller `.agents/skills` finnes, eller hvis en `SKILL.md` mangler `name` lik mappenavnet eller en `description` på 1–1024 tegn. Kjøres i CI av `skills.yml`. |
| `check-channel-ids` | `node ./.tasks/check-channel-ids.js` | Sjekker at løsningene har main-kanalens løsnings- og komponent-ID-er i `config/package-solution.json` og manifestene, slik `channels/main.json` har dem, og at oppgraderingssteget `EnsureFooterExtension.ps1` kjenner bunnteksten til hver kanal i `channels/`. Feiler og lister avvikene ellers. `Install/Build-Release.ps1` kjører den før bygget. |
| `test:tasks` | `node --test ".tasks/*.test.js"` | Kjører alle `.tasks/*.test.js`, testene for skriptene i `.tasks/` (i dag `check-channel-ids`, `modify-solution-files` og `publish-test-report`). Pull request-jobben i `ci-build-debug.yml` kjører dem. |
| `postversion`                  | `npm run generate-readme && npm run sync-version && npm run generate-sbom`                                | Kjøres automatisk av npm etter `npm version patch/minor`. Regenererer README, synkroniserer versjoner og oppdaterer SBOM i ett steg.                                                             |
| `rush:init`                    | `npm run rush:update && npm run rush:build`                                                               | Førstegangsoppsett av repoet. Kjører `rush:update` etterfulgt av `rush:build` slik at avhengigheter installeres og alle løsningene bygges i riktig rekkefølge. Se [Rush og bygging](./rush.md).  |
| `rush:update`                  | `node common/scripts/install-run-rush.js update`                                                          | Kjører `rush update` uten at Rush er installert globalt. Installerer avhengigheter og sikrer konsistente versjoner på tvers av løsningene.                                                       |
| `rush:build`                   | `node common/scripts/install-run-rush.js rebuild --verbose`                                               | Kjører `rush rebuild` med detaljerte logger. Bygger alle løsningene i monorepoet i riktig avhengighetsrekkefølge og kjører testene.                                                               |
| `rush:lint`                    | `node common/scripts/install-run-rush.js lint`                                                            | Kjører `lint`-skriptet i alle prosjektene via Rush. I SPFx-løsningene skriver det om filene (`prettier --write`, `eslint --fix`).                                                            |
| `build-release`                | `pwsh -File ./Install/Build-Release.ps1`                                                                  | Bygger en komplett utgivelsespakke ved å kjøre PowerShell-skriptet `Install/Build-Release.ps1`. Se [Bygge en ny utgivelse](../utgivelse/bygge-utgivelse.md).                                     |

### Skript i SPFx-løsningene

Hver SPFx-løsning under `SharePointFramework/` (`PortfolioExtensions`, `PortfolioWebParts`, `ProgramWebParts`, `ProjectExtensions`, `ProjectWebParts`) har samme sett med skript. Disse styrer daglig utvikling, bygging, linting og lokaliseringsvalidering for løsningen.

| Skript          | Kommando                                                                                                                         | Hva det gjør / hvorfor                                                                                                                                                                                            |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `watch`         | `heft start --nobrowser`                                                                                                         | Starter utviklingsserveren (webpack-dev-server) uten å åpne nettleseren. Hovedkommandoen for lokal utvikling; siden oppdateres automatisk ved endringer. Velg miljø med `npm run watch -- --serve-config <navn>`.   |
| `prewatch`      | `node ../.tasks/pre-watch.js`                                                                                                    | Kjøres automatisk før `watch`. Oppretter `.env`, `config/serve.json` (fra `environments.json` og `config/serve.sample.json`) og `.vscode/launch.json` fra maler, filtrerer bundler basert på `SERVE_BUNDLE_REGEX` og håndterer kanalbytte. Se [Utviklingsmiljø](./utviklingsmiljo.md). |
| `postwatch`     | `node ../.tasks/post-watch.js`                                                                                                   | Kjøres automatisk når `watch` avslutter uten feil. Tilbakestiller kanal-ID-ene i `config/package-solution.json` og manifestene, og bundle-filteret i `config/config.json`. Viser `git status` endrede `manifest.json` etter en `watch`, tilbakestill med `node ../.tasks/modifySolutionFiles.js --revert --force` og `node ../.tasks/setBundleConfig.js --revert`. Commit aldri kanal-ID-er. |
| `start`         | `heft start`                                                                                                                     | Som `watch`, men åpner nettleseren på `serveConfigurations.default` fra `config/serve.json`. Heft legger selv på `debug`, `noredir` og `debugManifestsFile`. Bruk `--locales nb-no` for å bygge kun ett språk.      |
| `build`         | `heft test --clean --production && heft package-solution --production`                                                          | Bygger løsningen, kjører Jest-testene og pakker den som en `.sppkg`-fil klar for distribusjon. `--production` gir optimalisert produksjonsbygg (tilsvarer det gamle `--ship`).                                                              |
| `clean`         | `heft clean`                                                                                                                     | Sletter byggeutdata (`lib`, `lib-commonjs`, `dist`, `temp`, `release`).                                                                                                                                            |
| `test`          | `heft test`                                                                                                                      | Bygger løsningen og kjører Jest-testene (`src/**/*.test.ts(x)`). Én fil: `npx heft test --test-path-pattern <navn>`. Se [Testing](testing.md). |
| `eject-webpack` | `heft eject-webpack`                                                                                                             | Skriver SPFx' webpack-oppsett ut i løsningen, og kan ikke angres. Ikke i bruk: tilpasninger går i `config/spfx-customize-webpack.js`. |
| `build:test`    | `node ../.tasks/build.js --channel test`                                                                                         | Bygger en kanalspesifikk `.sppkg` for `test`-kanalen i ett steg. Bytter inn ID-er fra `channels/test.json`, kjører `heft build --clean --production` og `heft package-solution --production` (uten Jest-testene), og tilbakestiller etterpå.                       |
| `build:i18n`    | `node ../.tasks/build.js --channel i18n`                                                                                         | Som `build:test`, men for `i18n`-kanalen.                                                                                                                                                                          |
| `build:kurs`    | `node ../.tasks/build.js --channel kurs`                                                                                         | Som `build:test`, men for `kurs`-kanalen.                                                                                                                                                                          |
| `postversion`   | `heft build --production && npm publish`                                                                                         | Rest fra da løsningene ble publisert til npm; publiseringen har stoppet. Kjør aldri `npm version` eller `npm publish` i en løsning; se [NPM](../utgivelse/npm.md). |
| `lint`          | `npm run prettier && eslint ./src --fix` | Formaterer med Prettier og kjører deretter ESLint 9 (flat config) med automatisk feilretting. Konfigurasjonen ligger i løsningens `eslint.config.js`, som videresender til Rush-prosjektet `SharePointFramework/.eslint-config` (pakken `pp365-eslint-config`). Merk at Heft også kjører ESLint som en del av `heft build` — der feiler bygget på errors, men ikke på warnings. |
| `prettier`      | `prettier "**/*.ts*" --write --log-level warn --config ../.prettierrc.yaml` | Formaterer alle `.ts`/`.tsx`-filer etter felles Prettier-konfigurasjon. Doble anførselstegn gjør at mønsteret også virker i Windows cmd/PowerShell. Kalles av `lint`. |
| `validate-loc`  | `node ../.tasks/validateLoc.js --path ./src/loc --interface I{Pakkenavn}Strings --dts mystrings.d.ts --output ./localization-report.md --summary` | Validerer lokaliseringsfiler (`.js`-ressurser) i `src/loc` mot typeinterfacet og genererer en rapport. Sikrer at alle språk har samme nøkler.                                                                     |

### Skript i `SharePointFramework/shared-library`

`shared-library` er biblioteket som de andre SPFx-løsningene deler kode med. Det bygges og publiseres uavhengig og har ingen dev-server, så det har ikke `start`-skript. `watch` holder bare `lib/` oppdatert mens en løsnings `watch` kjører.

| Skript         | Kommando                                                                                                                                  | Hva det gjør / hvorfor                                                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `build`        | `heft test --clean --production && npm run test:runtime && heft package-solution --production`                                                                   | Bygger biblioteket, kjører Jest-testene og kjøretidstestene (`test:runtime`) og pakker det. Kalles typisk via `rush rebuild -o pp365-shared-library` for å oppdatere biblioteket som andre løsninger avhenger av. |
| `watch`        | `heft build-watch --clean` | Bygger biblioteket på nytt hver gang du lagrer, uten tester og uten dev-server. En løsning som kjører `npm run watch` tar med endringen og laster siden på nytt. Start det før løsningens `watch`, og start løsningens `watch` på nytt etter endrede tekster. Se [Utviklingsmiljø](utviklingsmiljo.md). |
| `build:test`   | `node ../.tasks/build.js --channel test`                                                                                                  | Bygger en kanalspesifikk `.sppkg` for `test`-kanalen. Tilsvarende finnes for `build:i18n` og `build:kurs`.                                |
| `postversion`  | `heft build --production && npm publish`                                                                                                  | Rest fra da løsningene ble publisert til npm; publiseringen har stoppet. Kjør aldri `npm version` eller `npm publish` i en løsning; se [NPM](../utgivelse/npm.md). `pp365-shared-library` har aldri ligget på npm. |
| `lint`         | `npm run prettier && eslint ./src --fix` | Formaterer med Prettier og kjører deretter ESLint 9 (flat config) med automatisk feilretting. Konfigurasjonen ligger i løsningens `eslint.config.js`, som videresender til Rush-prosjektet `SharePointFramework/.eslint-config` (pakken `pp365-eslint-config`). Merk at Heft også kjører ESLint som en del av `heft build` — der feiler bygget på errors, men ikke på warnings. |
| `prettier`     | `prettier "**/*.ts*" --write --log-level warn --config ../.prettierrc.yaml` | Formaterer alle `.ts`/`.tsx`-filer etter felles Prettier-konfigurasjon. Doble anførselstegn gjør at mønsteret også virker i Windows cmd/PowerShell. Kalles av `lint`. |
| `validate-loc` | `node ../.tasks/validateLoc.js --path ./src/loc --interface ISharedLibraryStrings --dts mystrings.d.ts --output ./localization-report.md --summary` | Validerer lokaliseringsfiler i biblioteket mot `ISharedLibraryStrings`-interfacet.                                                         |
| `test`         | `heft test && npm run test:runtime` | Bygger biblioteket og kjører Jest-testene, deretter kjøretidstestene. |
| `test:runtime` | `node --test "test/runtime/*.test.mjs"` | Kjøretidstester mot ekte PnPjs 4 (ESM) med en falsk transport, for kode som setter sammen PnPjs-spørringer. Se [Testing](testing.md). |
| `clean`        | `heft clean` | Sletter byggeutdata. |

### Skript i `SharePointFramework/.tasks`

`.tasks`-pakken inneholder delte byggeoppgaver for alle SPFx-løsningene (pre-watch, post-watch, validate-loc m.m.). Den har bare et minimalt sett med egne skript.

| Skript         | Kommando                                                                                                                | Hva det gjør / hvorfor                                                                                                                                     |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build`        | `echo "No build for pp365-spfx-tasks; …"`                                                                              | Ingen bygg: skriptene i mappen kjøres direkte, f.eks. `node ../.tasks/build.js --channel <navn>` fra en løsning. Skriptet finnes fordi `rush build` krever det. |
| `lint`         | `echo "No linting configured"` | Ingen linting er satt opp for denne pakken; skriptet finnes bare fordi `rush lint` krever at alle prosjekter har det. |
| `validate-loc` | `echo "No localization in pp365-spfx-tasks"` | `.tasks` har ingen egen `src/loc`; skriptet er en plassholder slik at `rush validate-loc` kan kjøre over alle prosjekter. |

Se [Oppgaver](../../SharePointFramework/.tasks/README.md) for en full oversikt over oppgaveskriptene som ligger i denne mappen.

### Skript i `SharePointFramework/.eslint-config` og `SharePointFramework/.jest-config`

`.eslint-config` (`pp365-eslint-config`) er den felles ESLint-konfigurasjonen, og `.jest-config` (`pp365-jest-config`) er den felles Jest-harnessen; se [Testing](testing.md). Ingen av dem har noe å bygge.

| Skript         | Kommando | Hva det gjør / hvorfor |
| -------------- | -------- | ---------------------- |
| `build`        | `echo "No build for pp365-eslint-config"` / `node -e "require('./lib/resolver.js'); require('./lib/amdTransform.js'); …"` | I `.jest-config` sjekker det at harnessens resolver og AMD-transform lar seg laste. |
| `lint`, `validate-loc` | `echo …` | Plassholdere, fordi `rush lint` og `rush validate-loc` krever skriptene i alle prosjekter. |

### Skript i `e2e`

`e2e` (`pp365-e2e`) har Playwright-testene mot testtenanten. De trenger `e2e/.env` (kopiert fra `.env.example`) og `npx playwright install chromium` én gang; se [Testing](testing.md).

| Skript         | Kommando | Hva det gjør / hvorfor |
| -------------- | -------- | ---------------------- |
| `build`        | `tsc --noEmit -p tsconfig.json` | Typesjekker testene. Kjøres av `rush build`. |
| `test`         | `playwright test` | Kjører testene mot testtenanten. |
| `test:ui`      | `playwright test --ui` | Åpner Playwrights grensesnitt for å kjøre og feilsøke testene. |
| `test:headed`  | `playwright test --headed` | Kjører testene med synlig nettleser. |
| `report`       | `playwright show-report` | Åpner HTML-rapporten fra siste lokale kjøring. Rapporten fra CI ligger på testrapportsiden. |
| `lint`, `validate-loc` | `echo …` | Plassholdere for `rush lint` og `rush validate-loc`. |

### Skript i `integration`

`integration` (`pp365-integration`) har integrasjonstestene av bibliotekets datalag mot testtenanten. De trenger `integration/.env` (kopiert fra `.env.example`), e2e-brukerens økt eller CI-sertifikatet, og et bygget `shared-library`; se [Testing](testing.md).

| Skript         | Kommando | Hva det gjør / hvorfor |
| -------------- | -------- | ---------------------- |
| `build`        | `tsc --noEmit -p tsconfig.json` | Typesjekker harnessen og testene. Kjøres av `rush build`; testene kjører aldri der, siden de trenger en tenant. |
| `test`         | `node --test --test-concurrency=1 "tests/**/*.test.ts"` | Kjører testene mot testtenanten, én fil om gangen, med Nodes typestripping. |
| `test:ci`      | `node --test … --test-reporter=spec … --test-reporter=junit … --test-reporter=./src/reporters/html.ts …` | Som `test`, med spec-rapport i loggen, JUnit i `test-results/junit.xml` og HTML-rapporten i `test-results/index.html` (den testrapportsiden viser). Brukes av CI-jobben. |
| `lint`, `validate-loc` | `echo …` | Plassholdere for `rush lint` og `rush validate-loc`. |

### Skript i `Templates`

`Templates`-pakken genererer JSON-provisjoneringsmaler og `.resx`-basert lokalisering for malene.

| Skript                       | Kommando                                                                                                                                                                                   | Hva det gjør / hvorfor                                                                                                                                                                                                 |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `build`                      | `npm run generate-project-templates && npm run generate-resx-json`                                                                                                                         | Hovedkommandoen for å bygge alle prosjektmaler og regenerere ressursfiler. Kjøres som del av full utgivelsesbygging.                                                                                                   |
| `lint`                       | `echo "No linting configured"` | Ingen linting er satt opp for denne pakken; skriptet finnes bare fordi `rush lint` krever at alle prosjekter har det. |
| `generate-resx-json`         | `node ./.tasks/generate-resx-json.js`                                                                                                                                                      | Leser `.resx`-filene i `Templates/Portfolio` og genererer JSON-representasjon som brukes av `{{token}}`-substitusjon i JSON-malene.                                                                                    |
| `generate-resx-ts`           | `node ./.tasks/generate-resx-ts.js`                                                                                                                                                        | Genererer TypeScript-typer fra `.resx`-filene slik at oppslag på ressursnøkler typekontrolleres.                                                                                                                       |
| `generate-project-templates` | `npm run generate-resx-json && npm run generate-resx-ts && node ./.tasks/generate-project-templates.js`                                                                                    | Genererer JSON-prosjektmaler per språkkode (f.eks. `no-NB`, `en-US`) fra kildemalen `_JsonTemplate.json` med `.resx`-ressurser brukt som tokens. Se [JSON-provisjoneringsmal](../maler/js-provisjoneringsmal.md).       |
| `validate-project-template`  | `node ./.tasks/validate-project-template.js`                                                                                                                                               | Validerer at genererte prosjektmaler er gyldige og at alle refererte felter/tokens finnes.                                                                                                                              |
| `validate-loc`               | `node ../SharePointFramework/.tasks/validateLoc.js --path ../SharePointFramework/PortfolioWebParts/src/loc/shared --interface ISharedResources --dts shared.d.ts --output ./resx-ts-report.json && npm run validate-project-template` | Validerer at lokaliseringsfilene i `PortfolioWebParts/src/loc/shared` matcher `ISharedResources`-interfacet, og kjører deretter `validate-project-template`. Sørger for at delte ressurser brukt i malene er konsistente. |

### Vanlige arbeidsflyter

Oversikt over hvilke skript som brukes i typiske arbeidsflyter:

| Arbeidsflyt                                 | Skript                                                                          |
| ------------------------------------------- | ------------------------------------------------------------------------------- |
| Første gangs oppsett av repoet              | `npm run rush:init` i rot                                                       |
| Oppdater `shared-library` og bygg på nytt   | `rush rebuild -o pp365-shared-library`                                          |
| Endre `shared-library` mens `watch` kjører  | `npm run watch` i `shared-library`, deretter i løsningen                        |
| Daglig utvikling på en webdel/utvidelse     | `npm run watch` i den aktuelle SPFx-pakken                                      |
| Rett opp formatering og linting             | `npm run rush:lint` i rot, eller `npm run lint` i én pakke                      |
| Kjør testene i én løsning                   | `npm test` i løsningen                                                          |
| Kjør Playwright-testene                     | `npm test` i `e2e`                                                              |
| Generer ny kanal                            | `npm run generate-channel-config <kanalnavn>` i rot                             |
| Regenerer README-er                         | `npm run generate-readme` i rot                                                 |
| Ny patch-/minor-versjon                     | `npm version minor --no-git-tag-version` (eller `patch`) i rot; se [Opprettelse av en ny versjon](../utgivelse/opprette-ny-versjon.md) |
| Bygg utgivelsespakke lokalt                 | `npm run build-release` i rot                                                   |
| Oppdater SBOM manuelt                       | `npm run generate-sbom` i rot                                                   |



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#konfigurasjon-av-utviklingsmilj)

## ➤ Konfigurasjon av utviklingsmiljø

### Oppsett av miljøsystemet

Prosjektportalen 365 bruker et tilpasset miljøoppsett for å gjøre det enkelt å utvikle mot forskjellige SharePoint-miljøer. Systemet består av flere komponenter som samarbeider:

#### 1. `.env.template` og `.env`

En delt `.env.template`-fil finnes i `.tasks/`-mappen og definerer standardverdier for alle SPFx-pakker. Når du kjører `npm run watch` for første gang, oppretter `prewatch`-skriptet automatisk en `.env`-fil i pakken.

**Automatisk oppretting av `.env`:** Skriptet `.tasks/createEnvironmentFile.js` kjøres som en del av `prewatch`. Dersom `.env` ikke finnes, leses malen fra `.tasks/.env.template` og tilgjengelige bundlenavn hentes automatisk fra pakkens `config/config.json`. Resultatet skrives til `.env` med bundlenavnene som kommentarer.

`.env`-filen inneholder konfigurasjonsvariabler for utviklingsmiljøet ditt:

| Variabel | Beskrivelse | Standard |
|---|---|---|
| `SERVE_CHANNEL` | Hvilken kanal som brukes for `environments.json`-oppslag, og hvilke komponent-ID-er `watch` serverer. Siden du feilsøker på, må bruke samme kanal, ellers ber den aldri om bundlene dine og kjører de utrullede videre. Testmiljøets hub og programområder er på `test`. Tilgjengelige kanaler: `main`, `test`, `i18n`. | `main` |
| `SERVE_BUNDLE_REGEX` | Regulært uttrykk for å filtrere hvilke bundler som bygges under `watch`. Sett til et bundlenavn for raskere bygging. | _(tom – alle bundler bygges)_ |
| `SERVE_ENVIRONMENT` | Navn på miljøet fra `environments.json` som blir `default` i `config/serve.json`. Kan overstyres per kjøring med `npm run watch -- --serve-config <navn>`. | _(ikke satt)_ |
| `SPFX_SERVE_TENANT_DOMAIN` | Fyller ut `{tenantDomain}` i `config/serve.json` (f.eks. `contoso.sharepoint.com`). | _(ikke satt)_ |
| `LAUNCH_CONFIGURATIONS` | Sider å feilsøke på fra VS Code når pakkemappen er åpnet som arbeidsområde, som `<navn>,<side-URL>;<navn>,<side-URL>`. `prewatch` lager `.vscode/launch.json` av dem når den ikke finnes. Med repoet åpnet, se «Feilsøking i VS Code». | _(ikke satt)_ |

`createEnvironmentFile` lager `.env` bare når den mangler, så en eldre `.env` får ikke variabler som er lagt til malen senere. Sammenlign med `.tasks/.env.template` hvis en variabel mangler.

> **Bygg avhengighetene før `watch`.** `watch` bygger bare sin egen pakke og bundler `shared-library` og `ProjectWebParts` fra deres `lib/` slik den ligger. Har du hentet endringer i dem, bygg dem først, for eksempel fra repo-roten med `rush build -T pp365-portfoliowebparts` (alt PortfolioWebParts avhenger av, uten pakken selv), eller raskere uten tester med `npx heft build --clean` i hver av dem. En gammel `lib/` gir feil som `Module not found: Can't resolve '../Autocomplete'` eller, verre, gammel kode uten feilmelding.

> **Endre `shared-library` mens `watch` kjører.** Start `npm run watch` i `shared-library` først (`heft build-watch --clean`: ingen dev-server og ingen tester; første bygg tar et par minutter), deretter `npm run watch` i løsningen. Starter du biblioteket sist, tømmer `--clean` biblioteket sin `lib/`, og løsningen feiler til biblioteket er ferdig bygget. En lagret `.ts`/`.tsx` eller `.scss` i biblioteket er i `lib/` etter et sekund, løsningen bygger på nytt, og siden laster seg selv, rundt 20 sekunder etter at du lagret. Det virker fordi pnpm lenker `pp365-shared-library` til `SharePointFramework/shared-library`, og webpack overvåker den ekte stien. Unntaket er tekster: `watch` leser alle `loc/*.js` én gang når den starter, både løsningens egne og bibliotekets, så start løsningens `watch` på nytt når du har endret dem. Er `ProjectWebParts` en avhengighet (av `PortfolioWebParts` eller `ProgramWebParts`), kjør `npx heft build-watch` der, ikke `npm run watch`, som ville startet en dev-server til på samme port.

Eksempel `.env`:

```text
SERVE_CHANNEL=main
SERVE_BUNDLE_REGEX=portfolio-overview-web-part
SERVE_ENVIRONMENT=Porteføljeoversikt
```

> **Tips:** Sett `SERVE_BUNDLE_REGEX` til den spesifikke webdelen eller utvidelsen du jobber med for å redusere byggetiden betydelig. Se kommentarene i pakkens `.env.template` for tilgjengelige bundlenavn.

> **Merk:** `.env`-filen er gitignorert og skal ikke committes. Kun `.env.template` committes til repoet.

#### 2. Overvåkingsskript i `package.json`

Overvåkingsskriptene knytter alt sammen:

```json
"watch": "heft start --nobrowser",
"start": "heft start",
"prewatch": "node ../.tasks/pre-watch.js",
"postwatch": "node ../.tasks/post-watch.js",
```

- **prewatch**: Kjøres før hovedovervåkingsskriptet via skript i `.tasks/`-mappen:
  - Oppretter `.env` fra mal (med bundlenavn fra `config/config.json`)
  - Genererer `config/serve.json` fra `environments.json` (én `serveConfigurations`-oppføring per miljø) med `config/serve.sample.json` som grunnlag
  - Oppretter `.vscode/launch.json` fra konfigurasjon
  - Filtrerer bundler i `config/config.json` basert på `SERVE_BUNDLE_REGEX`
  - Håndterer kanalbytte for ikke-main-kanaler via `modifySolutionFiles`

- **watch**: Kjører utviklingsserveren (webpack-dev-server via Heft) med miljøkonfigurasjonen. Heft legger selv på feilsøkingsparametrene `debug`, `noredir` og `debugManifestsFile=https://localhost:4321/temp/build/manifests.js`, samt `loadSPFX`/`customActions` for utvidelser. Live-reload er innebygd, så `concurrently` og `livereload` er ikke lenger i bruk: siden laster seg selv på nytt når en endring er bygget. Hot module replacement er slått av i `config/spfx-customize-webpack.js`, fordi hver webdel og utvidelse på en SharePoint-side har sin egen webpack-runtime, og oppdateringen feilet («[HMR] Update failed») uten at siden ble lastet på nytt; endringen kom først etter F5.

> **Merk:** Den SharePoint-hostede workbenchen (`_layouts/workbench.aspx`) pensjoneres 1. desember 2026. Derfor peker miljøene mot ekte sider.

- **postwatch**: Rydder opp i midlertidige filer og konfigurasjoner

### Feilsøking i VS Code

Med repoet åpnet i VS Code (ikke en enkelt pakkemappe):

1. Kopier `.vscode/launch.sample.json` til `.vscode/launch.json` (gitignorert).
2. Stol på utviklingssertifikatet én gang: `npx heft trust-dev-cert` i en av pakkene.
3. Kjør `npm run watch` i pakken du jobber med, og vent til webpack er ferdig.
4. Start «Debug a page against npm run watch» (F5), velg pakken og lim inn siden du vil feilsøke på, uten spørrestreng. Konfigurasjonen legger selv på `debugManifestsFile`, `debug` og `noredir`.
5. Chrome åpnes med en egen profil i `.vscode/chrome-debug-user-data`, så du logger inn bare første gang. Godta at siden laster feilsøkingsskript («Load debug scripts»), og tillat tilgang til lokalt nettverk hvis Chrome spør (siden laster skript fra `localhost`).

Stoppunkter i pakkens egen `src/` og i `shared-library` og `ProjectWebParts` sin `src/` treffer, fordi kildekartene peker dit: webpack 5 navngir pakkens egne kilder `webpack:///.././src/...` og søsterpakkenes `webpack:///../../<pakke>/src/...`, og `sourceMapPathOverrides` i konfigurasjonen oversetter begge. Feilsøking i nettleserens DevTools virker uansett, siden kildekartene har kildeteksten med.

### Hvordan det fungerer i praksis

1. Opprett eller rediger `.env` for å sette `SERVE_ENVIRONMENT` til ønsket miljø
2. Kjør `npm run watch`
3. Prewatch-skriptet konfigurerer alt basert på miljøet du valgte
4. SPFx kobler seg til det angitte SharePoint-nettstedet og siden
5. Din webdelpakke lastes inn på den siden for utvikling og testing
6. Når du gjør endringer, oppdateres nettleseren automatisk

### Fordeler med denne tilnærmingen

- Definer flere utviklingsmiljøer på ett sted
- Bytt enkelt mellom miljøer ved å endre én variabel
- Konsistent konfigurasjon på tvers av utviklingsteamet
- Ingen behov for å manuelt redigere SPFx-konfigurasjonsfiler

Hvis du trenger å legge til et nytt miljø for utvikling, legg ganske enkelt til en ny oppføring i `environments.json`-filen.

#### 3. `environments.json`

Denne filen definerer flere SharePoint-miljøer du kan utvikle mot. En delt mal finnes i `.tasks/environments.sample.json`. Kopier den til rotmappen til SPFx-pakken du jobber med:

```bash
cp ../.tasks/environments.sample.json ./environments.json
```

Hvert miljø angir:

- `name`: Et beskrivende navn for miljøet (f.eks. «Porteføljeoversikt», «Forside»)
- `siteUrl`: SharePoint-nettadressen der webdelen din skal kjøres
- `page`: Den spesifikke siden på nettstedet som laster webdelen
- `bundle`: Hvilken SPFx-webdelpakke som brukes under utvikling

Eksempel:

```json
{
    "name": "Porteføljeoversikt",
    "siteUrl": "https://puzzlepart.sharepoint.com",
    "page": "SitePages/TestStdAln3.aspx",
    "bundle": "portfolio-overview-web-part"
}
```

### Windows og macOS

Alt i repoet skal virke likt på Windows og macOS, og i CI på Linux. Dette er verdt å vite på Windows:

- **Terminal:** bruk PowerShell 7 (`pwsh`) eller Git Bash. Windows PowerShell 5.1 kan ikke `&&`, som flere kommandoer i guiden bruker, og stopper `npm.ps1` med standard kjørepolicy (`Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` løser det). I `cmd.exe` er enkle anførselstegn ikke anførselstegn: bruk doble rundt et argument med mellomrom eller spesialtegn.
- **Node:** nvm-windows leser ikke nødvendigvis `.nvmrc`. Installer og velg versjonen med navn: `nvm install 26.13.0` og `nvm use 26.13.0`.
- **Linjeskift:** `.gitattributes` sjekker ut all tekst med LF på alle maskiner, uansett `core.autocrlf`, så lint, tester og utgivelsespakken bygger fra de samme bytene som på macOS og i CI. Prettiers `endOfLine: auto` er et sikkerhetsnett for en fil en editor lagrer med CRLF. En klone fra før `.gitattributes` kom inn, sjekkes ut på nytt én gang, etter at endringene er committet eller lagt til side: `git rm -r --cached -q . && git reset --hard`.
- **Lange stier:** pnpm-lageret gir stier på over 250 tegn. Slå på lange stier i Windows (`LongPathsEnabled`) og i git (`git config --global core.longpaths true`), og klon til en kort sti, for eksempel `C:\src\pp365`.
- **Miljøvariabler:** `VAR=verdi kommando` virker bare i bash og zsh. I PowerShell: `$env:NODE_OPTIONS='--max-old-space-size=8192'`; i cmd: `set NODE_OPTIONS=--max-old-space-size=8192`. Der det finnes en `.env`-fil, er den veien som virker overalt (`SERVE_CHANNEL` i løsningens `.env`, `E2E_LOCAL_BUNDLE` i `e2e/.env`).
- **Kopiering:** `cp` virker i PowerShell, der den er et alias for `Copy-Item`, og i Git Bash, men ikke i `cmd.exe`.




[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#testarkitektur)

## ➤ Testarkitektur

Dette er den tekniske oversikten over testingen i Prosjektportalen 365: testlagene, bygg og utrulling, universell utforming (UU), rapporter og agent-skills. Praktiske mønstre og feilsøking står i [Testregime](testing.md), og dekningen per komponent står i [Testoversikt](testoversikt.md).

> **Kortversjonen:** Jest tester logikk og komponenter under bygg. Runtime-tester sjekker bibliotekets kjøretidskontrakter uten tenant. Integrasjon tester datalaget mot ekte SharePoint. Playwright tester brukergrensesnittet etter utrulling til testkanalen, inkludert axe og fokus. Manuell smoke-test og UU-gjennomgang dekker det automatikken ikke kan bevise. Grønn CI betyr ikke at hele løsningen er WCAG-verifisert.

### Testlag og ansvar

| Lag | Hva kjøres mot | Hva laget beviser | Oppsett |
|---|---|---|---|
| Enhetstester | Jest, kompilert TypeScript, ingen tenant | Logikk, modeller, reducere, hjelpefunksjoner og datamapping med kjente inndata | Testfiler ved siden av koden i løsningenes `src/` |
| Komponenttester | Jest, React Testing Library og jsdom | Hva komponenten viser, og hvordan den reagerer på handlinger og tilstand | Samme testkjøring som enhetstestene; hooks eller dataadaptere mockes |
| Runtime-kontrakter | Node, ekte PnPjs med falsk nettverkstransport, og maskinens tidssoner | PnPjs-kjeder, URL-er og sidehenting fungerer i kjøretid; datoer vises riktig på tvers av tidssoner | [shared-library/test/runtime](../../SharePointFramework/shared-library/test/runtime/) |
| Integrasjon | Node, ekte tjenester og PnPjs mot testtenanten | Hva SharePoint faktisk lagrer og returnerer: felt, datoer, søk, termer, hubsynkronisering og maltilstand | [integration](../../integration/README.md) |
| Ende-til-ende (E2E) | Playwright og ekte Chromium mot testtenanten | Sider, bundles og riktig releasekanal, brukerreiser, layout, fokus og nettleser-axe | [e2e](../../e2e/README.md) |
| Bygg- og scriptkontroller | Releasebygget og egne Node-tester, uten tenant | Dekningsgrenser, ferske pakker, korrekt bundling, scripts og malreferanser | [Build-Release.ps1](../../Install/Build-Release.ps1), repoets `.tasks/` og `Templates/.tasks/` |
| Manuell kontroll | Mennesker i testmiljøet | Brukerflyter uten automatisk dekning og WCAG-forhold som krever menneskelig vurdering | [Smoke test](../utgivelse/smoketest.md) og [UU-status](tilgjengelighet.md) |

De seks SPFx-pakkene deler [Jest-harnessen](../../SharePointFramework/.jest-config/jest-shared.config.json). Den løser strengmoduler som SPFx gjør, normalt på norsk, og gir jsdom de nettleser-API-ene komponentene trenger. SPFx og PnPjs erstattes med stand-ins; et ekte PnP-kall i Jest avvises med en melding om at adapteren må mockes. Derfor trengs både runtime- og integrasjonslaget: en mock kan ikke bevise at PnPjs eller SharePoint svarer slik vi antar.

Velg det laveste laget som kan bevise endringen, og legg til flere når grensen mellom lagene er viktig. En datoretting kan for eksempel kreve både logikktest, tur-retur til SharePoint og kontroll av datoen brukeren ser i nettleseren.

### Fra lokal endring til release

**Lokalt:** `npm test` i en SPFx-pakke bygger og kjører Jest. Bibliotekets script kjører også runtime-testene. `npm run build` bygger, tester og pakker. `npm run rush:build` fra roten gjør dette i avhengighetsrekkefølge, men integrasjons- og E2E-prosjektenes bygg typesjekker bare: tenanttestene startes separat. `heft build`, `watch` og løsningenes `build:<kanal>` kjører ikke Jest.

**Pull request:** [CI (build debug)](../../.github/workflows/ci-build-debug.yml) bygger testkanalens releasepakke på pull requests mot release-grenene og `main`. Den kjører SPFx-testene og runtime-testene, håndhever dekningsgrenser og pakkekontroller og kjører `npm run test:tasks`. Den trenger ingen tenanttilgang og ruller ikke ut noe. Integrasjon og E2E er ikke del av dette PR-bygget.

**Testkanalen:** [CI (channels/test)](../../.github/workflows/ci-channel-test.yml) utløses av relevante push-endringer på grenene workflowen angir, eller startes manuelt. Hovedløpet er:

```text
Bygg, Jest, runtime, dekningsgrenser og pakkekontroller
                         |
              Oppgrader testkanalen
                         |
             +-----------+-----------+
             |                       |
       Integrasjon                  E2E
       Ekte datalag       Innlogging -> bundle-gate
             |            -> smoke, flows og UU
             +-----------+-----------+
                         |
              Rapporter og CI-resultat
                         |
       Manuell smoke-test og UU før release
```

Integrasjon og E2E kjører parallelt etter vellykket oppgradering. E2E logger inn som testbrukeren og venter opptil ti minutter på at SharePoint serverer de oppgraderte bundlene. Vanlig CI kjører `tests/smoke` og `tests/flows`; `tests/local` krever lokale debug-bundles og `E2E_LOCAL_BUNDLE=1`, mens `tests/diagnostics` er målinger av SharePoint-feil med `E2E_PLACEHOLDER_DIAGNOSTICS=1`. De to siste er ikke del av vanlig CI.

I testkanal-workflowen gjelder CI-taggene bare første linje i commit-meldingen:

- `[apps-only]` og `[apps-only:<løsninger>]` begrenser pakking og utrulling og hopper over malene, ikke SPFx-testene eller de etterfølgende tenanttestene. Integrasjonstestene av maloppgraderingen kjører bare etter full oppgradering.
- `[skip-e2e]` og `[skip-integration]` hopper over hver sin testjobb. `[skip-upgrade]` hopper over oppgraderingen og dermed begge tenanttestjobbene.
- `[skip-ci] [build-debug]` kan brukes for å prøve et bygg uten utrulling. Bruk aldri skip-tagger for å skjule en regresjon.

Utrullinger til samme testmiljø køes for å unngå at de overskriver hverandre. Feil etter utrulling gjør CI rød, men utløser ikke automatisk rollback. Før release må resultatene vurderes sammen med den manuelle smoke-testen. Grenfiltre, tagger og releaseprosessen er beskrevet i [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md) og [Smoke test](../utgivelse/smoketest.md).

### Hva stopper en kjøring, og hva rapporteres bare?

| Kontroll | Virkning |
|---|---|
| Kompilering, lint-feil eller feilende Jest-/runtime-påstand | SPFx-bygget feiler |
| Dekningsgrense (`coverageThreshold`) | Jest melder bruddet, men Heft kan fortsatt lykkes. Releasebygget leser loggene og feiler, også i PR-bygget |
| Manglende eller gammel `.sppkg`, delte pakker som kjøretidseksternaler, eller bestemte feilaktig hashende tredjeparts-CSS-klasser | Releasebygget feiler |
| Feilende integrasjons- eller E2E-påstand | Testjobben og CI-kjøringen feiler |
| Nettleser-axe for navn i `A11Y_BLOCKING` | `serious` eller `critical` gjør testen rød; øvrige funn rapporteres |
| Nettleser-axe for andre komponentnavn | Funn rapporteres uten automatisk blokkering |
| Visuelle UU-målinger | Målingene og bildene rapporteres; funnene gjør ikke automatisk testen rød |
| `validate-loc` i en SPFx-pakke | Rapporterer manglende strengnøkler, men kan avslutte med kode 0. Rapporten må leses |

Dekningsgrensene er per løsning og skal heves når dekningen øker, aldri senkes for å få grønt. Dekningen gjelder filene testene laster, ikke nødvendigvis hele kodebasen. Antall tester eller grønn CI sier derfor ikke alene hvor mye av produktet som er verifisert.

E2E bruker to arbeidere og ett nytt forsøk i CI; tester som bare består på nytt forsøk vises som ustabile («flaky»). Integrasjon kjører testfilene sekvensielt uten test-retries. Manglende sider, data eller rettigheter kan gi begrunnede skips. `INTEGRATION_STRICT=true` gjør manglende nødvendig konfigurasjon til feil i CI, men fjerner ikke alle rettighets- eller scenarioavhengige skips. Les også hva som ble hoppet over.

### UU: automatisk regresjonsvern og manuell verifisering

Målet er WCAG 2.1 nivå A og AA, med fire tilleggskriterier fra WCAG 2.2: fokus ikke skjult, alternativer til drabevegelser, målstørrelse og overflødig inntasting. Axe-reglene omfatter WCAG 2.1 A/AA og 2.2 AA. UU testes på flere måter:

- **I Jest:** [axeComponent](../../SharePointFramework/.jest-config/lib/axe.js) brukes i utvalgte komponenttester og feiler på rapporterte brudd. jsdom har ikke layout, så kontrastkontrollen er slått av. En test med en stand-in vurderer stand-in-en, ikke den ekte kontrollens nettlesermarkup. Skann komponenten tegnet alene, ikke som en del av en hel webdel: tiden øker med alt annet i dokumentet, og samme skanning av samme kort tok 4,1 sekunder i prosjektlistens tegning og 0,07 sekunder alene.
- **I nettleseren:** [scanAccessibility](../../e2e/tests/fixtures/a11y.ts) skanner PP365-webdeler og åpne dialoger, paneler, menyer og popovere. Skanningene avgrenser vår markup og venter på animasjoner. `A11Y_BLOCKING` er den konkrete listen over komponentnavn med automatisk regresjonsvern; den er ikke en liste over ferdige manuelle WCAG-godkjenninger.
- **Fokus og tastatur:** overflatetestene kontrollerer blant annet at Escape lukker og at fokus går tilbake til utløseren. Dette supplerer axe, men erstatter ikke en full tastaturgjennomgang.
- **Visuelt:** den visuelle nettlesertesten samler målinger av reflow ved 320 CSS-piksler og økt tekstavstand, samt bilder i kontrastmodus (`forced-colors`), som underlag for håndrunden.
- **Manuelt:** skjermleser (NVDA og VoiceOver), tastaturrekkefølge, synlig fokus, zoom, kontrast, skjemaer og forståelige status- og feilmeldinger må vurderes av mennesker og dokumenteres per komponent.

Den dokumenterte WCAG-statusen er foreløpig til håndrundene er gjort. PP365s egen markup, SharePoints grensesnitt rundt den, redaktørinnhold og PnP-kontrollenes internals må skilles fra hverandre i vurderingen. Se [Tilgjengelighet](tilgjengelighet.md) for komponentstatus og [Tilgjengelighet per WCAG-kriterium](tilgjengelighet-wcag.md) for omfang, kjente avvik og vurderingene kundene kan bruke. **Ingen axe-funn betyr ikke at komponenten er tilgjengelig.**

### Kjøre tester og lese bevisene

Bruk repoets Node-versjon og Rush-oppsett, se [Kom i gang](../kom-i-gang.md). Bygg avhengighetene før en løsnings tester; integrasjon krever oppdaterte bygg av både biblioteket og ProjectWebParts. Tenanttestene trenger konfigurasjonen beskrevet i sine README-er.

| Hvor | Kommando | Formål |
|---|---|---|
| Repo-roten | `npm run rush:build` | Fullt bygg i avhengighetsrekkefølge, med SPFx-testene og runtime |
| En SPFx-pakke | `npm test` | Bygg og løsningens tester |
| En SPFx-pakke | `npx heft test --test-path-pattern ProjectStatus/reducer` | En avgrenset testkjøring |
| `SharePointFramework/shared-library` | `npm run test:runtime` | Runtime-kontrakter mot bibliotekets eksisterende bygg |
| `integration` | `npm test` | Datalaget mot testtenanten, samt offline-testene av harnessen og reporteren |
| `e2e` | `npm test` eller `npm run test:ui` | Nettlesersuiten, eventuelt interaktivt |
| Repo-roten | `npm run test:tasks` | Repo-scriptenes tester; inngår også i PR-/debug-workflowen |
| `Templates` | `npm test` | Malreferansetestene; ikke automatisk kjørt av pakkens `build` |
| Repo-roten | `npm run check-skills` | Struktur og metadata for agent-skills |

Integrasjon bruker app-only-sertifikat i CI og normalt testbrukerens lagrede nettleserøkt lokalt. Skriving går bare til `INTEGRATION_PROJECT_URL`, prosjektet reservert for integrasjon, og hub-rader testene selv lager. Det er et annet prosjekt enn `E2E_PROJECT_URL`. Testene leser lagrede verdier tilbake og gjenoppretter i `finally`; E2E-flyter som skriver, rydder også etter seg.

Jest skriver JUnit og coverage under løsningens `jest-output/`. Integrasjon og E2E skriver JUnit og HTML; E2E legger også ved axe-funn, feilbilder, video og traces etter behov. CI-jobbenes sammendrag lenker til den private testrapportsiden, som viser kjøringer og resultater i sju dager. Artefaktene `integration-report-test-channel` og `playwright-report-test-channel` er reserven dersom rapportpubliseringen feiler.

Traces kan inneholde øktinformasjon og utelates derfor fra de offentlige E2E-artefaktene. Innloggingen traces ikke i vanlig CI, og hemmeligheter skal ikke skrives med Playwright-metoder som legger verdien i rapportens stegtittel. Rapportpubliseringen er ikke-blokkerende: en manglende rapport betyr ikke i seg selv at testene bestod eller feilet. Kommandoer for å hente rapportene og klassifisere feil står i [Testregime](testing.md).

### Agent-skills og vedlikehold

Skills er arbeidsoppskrifter for AI-assistenter, ikke egne testmotorer:

| Skill | Ansvar |
|---|---|
| [pp365-testing](../../.claude/skills/pp365-testing/SKILL.md) | Velge testlag, skrive og kjøre tester, mocks, rapporter og feilsøking |
| [pp365-a11y](../../.claude/skills/pp365-a11y/SKILL.md) | UU-regler, komponentgjennomgang, axe-gater og registrering av resultat |
| [playwright-cli](../../.claude/skills/playwright-cli/SKILL.md) | Utforske nettleseren og planlegge, generere og reparere E2E-tester |
| [pp365-ui](../../.claude/skills/pp365-ui/SKILL.md), [pp365-toolchain](../../.claude/skills/pp365-toolchain/SKILL.md) og [pp365-release](../../.claude/skills/pp365-release/SKILL.md) | Komponentmønstre, bygg og overgangen fra ferdig endring til release |

Skills ligger bare i `.claude/skills/`. [Check skills-workflowen](../../.github/workflows/skills.yml) kontrollerer plassering og frontmatter, ikke at instruksjonene er faglig riktige eller oppdaterte.

Ved en endring i testoppsettet oppdateres de berørte detaljkapitlene og skillene sammen med konfigurasjonen. Denne oversikten beskriver arkitekturen, ikke løpende testantall eller en bestemt grønn kjøring. Bruk testenes rapporter for utfallet, [Testoversikt](testoversikt.md) for komponentdekningen og UU-kapitlene for dokumentert tilgjengelighet. Dersom dokumentasjon og konfigurasjon er uenige, er workflows og testkonfigurasjonen fasiten, og dokumentasjonen må rettes.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#testregime)

## ➤ Testregime

Dette kapittelet beskriver hvordan Prosjektportalen testes automatisk, hva som kjører når, hvordan du skriver tester, og hva vi gjør når en test feiler. Målet er at den manuelle smoke-testen før hver utgivelse over tid erstattes av tester som kjører i hvert bygg og etter hver utrulling til testkanalen.

Les [Testarkitektur](testarkitektur.md) først for den tekniske oversikten over testlag, CI, UU-gater, rapporter og agent-skills.

### Lagene

| Lag | Hva testes | Verktøy | Kjører når | Trenger tenant? |
|---|---|---|---|---|
| Enhetstester | Ren logikk: modeller, hjelpefunksjoner, datamappere, reducere, tjenesteoperasjoner | Jest via Heft (`heft test`) | I hvert bygg av løsningen, lokalt og i CI | Nei |
| Komponenttester | React-komponenter rendret i jsdom: hva vises, hva skjer ved klikk | Jest + React Testing Library | I hvert bygg av løsningen | Nei |
| Kjøretidskontrakt | Kode som komponerer PnPjs-spørringer, kjørt mot det ekte PnPjs 4-biblioteket med falsk transport | `node --test` (`shared-library/test/runtime/*.test.mjs`, `npm run test:runtime`) | I byggeskriptet til shared-library, etter `heft test` | Nei |
| Pakkebevis | At hvert bygg faktisk produserer sin `.sppkg` og at det delte biblioteket er pakket inn (ikke en kjøretidsavhengighet) | `Install/Build-Release.ps1` | I hvert utgivelsesbygg | Nei |
| Integrasjon | Bibliotekets datalag (tjenestene, søk, termlageret) mot testtenanten: hva SharePoint returnerer og lagrer | `node --test` (`integration/`) | Etter utrulling til testkanalen i `ci-channel-test.yml`, ved siden av E2E; lokalt på sekunder | Ja |
| Ende-til-ende (E2E) | Hub, prosjekt- og programområde i en ekte nettleser: sidene laster, webdelene monteres og bundlene lastes (røyktester), og brukerreiser, også de som skriver til testtenanten og rydder etter seg (flyter) | Playwright (`e2e/`) | Etter utrulling til testkanalen i `ci-channel-test.yml` | Ja |
| Manuell smoke-test | Skriveflyter som ennå ikke er automatisert (prosjektoppsett, publisering av statusrapport, idéflyt) | Issue-maler, se «Smoke test-prosessen» | Før utgivelse, til E2E dekker flytene | Ja |


Kjøretidskontraktene finnes fordi Jest ikke kan laste `@pnp/*` (ESM-only under CommonJS-kjøreren) og stand-ins ikke fanger feil i selve PnPjs-koblingen: `getTermStore` kastet i SPFx fordi `spfi().using(SPFx(context))` holder URL-er relative til forespørselen sendes, noe stand-ins aldri viste. Node kan importere ESM-PnPjs, så disse testene kjører pipelinen med både relative (SPFx-stil) og absolutte (`spfi(url)`) URL-er. Legg flere slike tester her når kode kobler seg direkte på PnPjs-kjøringen.

### Hvilken test skal jeg skrive?

Lagene tester det samme produktet fra ulik avstand. Forskjellen er hva testen kjører mot:

- **Jest** kjører koden alene i Node, med SharePoint, PnPjs og SPFx byttet ut med stand-ins. Testene er raske og kjører i hvert bygg, men de ser bare hva koden gjør med svarene testen gir den, ikke hvordan SharePoint faktisk svarer.
- **Integrasjonstestene** kjører bibliotekets ekte datalag mot ekte SharePoint i testtenanten, uten nettleser. De viser hva SharePoint faktisk lagrer og returnerer: feltformater, datoer i andre tidssoner, søk, termer og synkroniseringen til huben.
- **E2E-testene** styrer en ekte nettleser på ekte sider etter utrulling til testkanalen. Røyktestene sjekker at sidene laster og webdelene monteres. Flytene går gjennom det en bruker gjør, også det som skriver til tenanten.

Jo lenger ned i listen, jo tregere og mer avhengig av testdata er testen, men jo nærmere det brukeren opplever. Velg derfor det laveste laget som kan vise det du vil sjekke:

| Du endrer eller retter | Skriv |
|---|---|
| Logikk: en hjelpefunksjon, en reducer, en modell, en mapping av data | Jest-enhetstest |
| Hva en komponent viser, og hva som skjer når brukeren klikker eller skriver | Jest-komponenttest med React Testing Library |
| Kode som setter sammen PnPjs-spørringer (URL-er, kjeder, behaviors) | Kjøretidskontrakt i `shared-library/test/runtime` |
| Hva SharePoint lagrer eller returnerer for en tjeneste i datalaget | Integrasjonstest |
| Det bare en nettleser viser: oppsett og CSS, at bundlene lastes, en reise over flere sider | E2E |

Skriv testen før rettingen og se den feile, så vet du at den fanger feilen. Mange endringer trenger mer enn ett lag. Datoene i områdets tidssone (1.15) har Jest-tester for overgangsreglene, en kjøretidstest og en integrasjonstest som kjører maskinen gjennom fem tidssoner, og en E2E-flyt fra en nettleser i Los Angeles.

### Hva skjer i et bygg

`npm run build` i en løsning kjører `heft test --clean --production && heft package-solution --production`. Heft kompilerer `src/**/*.ts(x)` til `lib-commonjs/`, kjører alle `*.test.ts`/`*.test.tsx` der, og stopper bygget hvis en test feiler. Det samme skjer i `rush build`/`rush rebuild` og dermed i alle CI-arbeidsflytene. Resultatet ligger i `jest-output/JUnit.xml` og dekningsrapporten i `jest-output/coverage/` (begge er ignorert av git).

Hver løsning har dekningsgrenser i `config/jest.config.json` (`coverageThreshold.global`: setninger, grener, funksjoner, linjer), målt i fase 4. De heves når dekningen øker og senkes aldri. Jest melder en grense som ikke nås, men Heft-testfasen lykkes likevel, så lokalt går bygget gjennom; det er `Install/Build-Release.ps1` som stopper på det, og dermed CI. Sletter du tester eller legger til kode uten tester, kan altså bygget gå lokalt og feile i CI. Dekningen regnes bare over filene testene laster: en ny test som importerer en stor modul uten tester, tar hele modulen med og kan senke en grense (funksjonsdekningen i ProgramWebParts falt fra 63 til 44 prosent da en test lastet `SPDataAdapter.ts`). Test logikken i en egen modul der avhengighetene sendes inn (`ProgramWebParts/src/data/childProjectRemoval.ts`), eller dekk modulen helt. Les `jest-output/coverage/coverage-summary.json` etter en full kjøring av løsningens tester før du pusher.

### Delt oppsett: `pp365-jest-config`

Alle løsningene peker på det samme Jest-oppsettet gjennom `config/jest.config.json` (`"extends": "pp365-jest-config/jest-shared.config.json"`). Pakken ligger i `SharePointFramework/.jest-config` og er et vanlig Rush-prosjekt, på samme måte som `pp365-eslint-config`. Den bygger på SPFx-riggens Jest-konfigurasjon (jsdom, `lib-commonjs`, dekning, JUnit) og legger til:

| Fil | Gjør |
|---|---|
| `lib/setup.js` | Registrerer `@testing-library/jest-dom`-matchere og polyfiller det Fluent UI trenger som jsdom mangler (`matchMedia`, `ResizeObserver`, `IntersectionObserver`, `scrollTo`). Gir også jsdoms cacher av kompilerte selektorer plass til alle selektorene (`unboundSelectorCaches`): selektormotoren nwsapi holder 1000, og Fluent UI legger flere enn det i dokumentet når en test rendrer mye av det. jsdom kjører alle for hver stil den regner ut (rollespørringer, tilgjengelige navn, `toBeVisible`), så over grensen ble hver selektor kompilert på nytt hver gang, og V8-dekningen holdt på hver kompilerte funksjon til testfilen var ferdig: testfilen til malkatalogen brukte 47 sekunder og 1,8 GB, med cachene 7 sekunder og 0,3 GB. Finner funksjonen ingenting å endre etter en oppgradering av jsdom eller nwsapi, står en advarsel i testutskriften. |
| `lib/resolver.js` | Løser SPFx-strengmoduler (`SharedLibraryStrings`, `SharedResources`, `<Løsning>Strings`) slik SPFx gjør det: via `localizedResources` i `config/config.json`, til `nb-no`-bunten. Sett `PP365_TEST_LOCALE=en-us` for å teste engelsk. |
| `lib/amdTransform.js` | Gjør AMD-strengbuntene (`define([], function () { ... })`) om til CommonJS. En syntaksfeil i en `.js`-strengfil (for eksempel `,,`) feiler dermed testkjøringen i stedet for å krasje i nettleseren. |
| `lib/spfxStub.js`, `lib/reactMarkdownStub.js`, `lib/noopPluginStub.js` | Erstatter `@microsoft/sp-*` (krever Microsoft-interne moduler i Node), `react-markdown` og `rehype-*`/`remark-*` (ESM-only). `@microsoft/sp-lodash-subset` peker på ekte `lodash`. `window.__themeState__` får standardpaletten SharePoint ellers leverer. |
| `lib/pnpStub.js` | Erstatter alle `@pnp/*`-moduler. Import og kjeding (`spfi().using(...)`) går fint; et `await` på et PnP-kall feiler med en tydelig melding om at adapteren må mockes. De rene hjelpefunksjonene i `@pnp/core` (`stringIsNullOrEmpty`, `dateAdd`, `getHashCode`, `getGUID`, `combine`, `isArray`, `isUrlAbsolute`, `PnPClientStorage` i minnet) er ekte, så kode som bruker dem på egne data oppfører seg som i nettleseren. |
| `moduleNameMapper` | Peker `pp365-shared-library`, `pp365-projectwebparts` og `pp365-portfoliowebparts` til `lib-commonjs/` (ESM i `lib/` kan ikke lastes av Jest). |

Konsekvens: en løsnings tester krever at det delte biblioteket er bygget først (`rush rebuild -o pp365-shared-library`), akkurat som selve bygget.

### Skrive enhetstester

- Legg testen ved siden av koden: `src/util/foo.ts` får `src/util/foo.test.ts`.
- Ikke importer `@pnp/*` i en test og ikke test kode som kaller PnPjs direkte. Test logikken mot strukturelle stand-ins i stedet, som `shared-library/src/services/EntityPortalService/pnpShapes.ts` og `operations.test.ts` viser, eller mock adapteren med `jest.mock`.
- Gode eksempler: `shared-library/src/taxonomy/*.test.ts` (paging, stier, etiketter), `shared-library/src/data/getAllItems.test.ts` (asynkron iterasjon med en falsk `IItems`).

### Skrive komponenttester

Komponenttester rendrer komponenten med React Testing Library og sjekker det brukeren ser. Data kommer alltid fra en hook eller en adapter, og den erstattes med `jest.mock`:

```tsx
import * as React from 'react'
import { render, screen } from '@testing-library/react'
import { Header } from './Header'

jest.mock('./useHeader', () => ({
  useHeader: jest.fn(() => ({ title: 'Prosjektstatus', description: 'Publisert' }))
}))

it('viser tittel og beskrivelse fra hooken', () => {
  render(<Header />)
  expect(screen.getByText('Prosjektstatus')).toBeInTheDocument()
})
```

Regler og fakta som gjelder:

- **`jest.mock(...)` må stå før import-linjene.** Heft kjører Jest på TypeScripts CommonJS-utdata uten Babel, så mock-kall heises ikke automatisk over importene; TypeScript beholder rekkefølgen i filen, og det er den som gjør at mocken er registrert før komponenten lastes.
- `@microsoft/sp-*` er stubbet (`lib/spfxStub.js`): importer går, og `DisplayMode`, `Guid`, `Log`, `Text`, `Version` (med sammenligningene til SPFx), `UrlQueryParameterCollection`, `Dialog.alert`/`prompt`, feltfabrikkene `PropertyPaneTextField`, `PropertyPaneToggle` og `PropertyPaneDropdown` (de gir `{ type, targetProperty, properties }` som i SPFx) og noen få enums har ekte verdier. Trenger testen mer, legg det til i `KNOWN` der. `react-markdown` og `rehype-*`/`remark-*` er også stubbet (rendrer teksten som den er).
- Utvidelser og web-deler testes som klasser. Stubben har små, ekte grunnklasser (`BaseApplicationCustomizer`, `BaseListViewCommandSet`, `BaseFieldCustomizer`, `BaseClientSideWebPart`, `BaseDialog`): lag instansen, sett `context` og `properties` (og `domElement` for en web-del) på den slik SharePoint gjør, og kall `onInit`. Grunnklassene er ES5-konstruktørfunksjoner, som SPFx sine egne, fordi løsningene kompileres til ES5 og en ES5-underklasse ikke kan kalle en ekte `class`-konstruktør («Class constructor ... cannot be invoked without 'new'»). `BaseDialog.show()` rendrer etter gjeldende oppgave og løses først når dialogen lukkes, og `onAfterClose` kjøres etter lukkingen, som i SPFx. Eksempler: `PortfolioExtensions/src/extensions/*/*.test.ts`, `ProjectExtensions/src/extensions/projectSetup/projectSetup.test.ts`, `ProgramWebParts/src/webparts/*/*.test.tsx`.
- Alle `@microsoft/sp-*`-pakker peker på samme stubfil, og alle `@pnp/*` på én annen, så en `jest.mock` av én av dem gjelder alle i den testfilen. Skal en test bytte ut én verdi, for eksempel at `spfi()` skal gi testens stand-in, pakker den stubben i en `Proxy` som bare erstatter den ene verdien; se `PortfolioExtensions/src/extensions/ideaProcessing/ideaProcessing.test.ts`.
- Verdier fra stubbene er kjedbare proxyer. Jest regner alt som har en `asymmetricMatch`-funksjon som en matcher, så stubbene svarer `undefined` på den egenskapen; ellers ville `expect.anything()` og enhver likhetssjekk med en stubverdi feile. `LogLevel` fra `@pnp/logging` har de ekte tallene.
- Kode som leser byggekonstanten `DEBUG` (SPFx erstatter den ved bygging) trenger `;(globalThis as any).DEBUG = false` i testfilen, over importene når modulen leser den mens den lastes.
- I en åpen Fluent-skuff (`BasePanel`) blir aldri inngangsanimasjonen ferdig under jsdom, så `toBeVisible()` feiler for alt i den. Sjekk attributtet som skjuler et element i stedet, for eksempel `element.closest('[hidden]')`. Rollespørringer hopper dessuten over skjulte elementer; `{ hidden: true }` tar dem med.
- Fluent v8-komponenter leser tasten fra `keyCode`/`which`, ikke fra `key`: `fireEvent.keyDown(element, { key: 'Escape', keyCode: 27, which: 27 })`.
- `new Image()` lastes aldri under jsdom. Kode som forhåndslaster et bilde, testes med en stand-in for `window.Image` som kaller `onload` eller `onerror`; se `shared-library/src/components/ProjectLogo/ProjectLogo.test.tsx`.
- jsdom kan ikke navigere. `location.reload()` og `location.href = ...` rapporteres som «Not implemented: navigation» via `console.error`, og koden fortsetter etter kallet, der nettleseren ville ha lastet siden på nytt. Svelg bare den meldingen (`ignoreNavigation` i `PortfolioExtensions/src/extensions/testFixtures.ts`), og sjekk det som ble skrevet før navigeringen.
- `*.module.scss` løses til klassenavnene sine (`styles.foo === 'foo'`), så du kan spørre på klassenavn.
- Strengmoduler gir de norske tekstene, så `screen.getByText(strings.Nøkkel)` fungerer.
- Fluent UI v8 og v9 rendrer under jsdom. Første innlasting av `@fluentui/react-components` i en testfil tar 15-45 sekunder; samle testene for én funksjon i én fil i stedet for én fil per lite delkomponent.
- En knapp inni et Fluent `Tooltip`: et klikk med user-event flytter pekeren over knappen, verktøytipset åpnes og plasseres, og det fikk en test til å henge over 30 sekunder i CI, selv om den besto lokalt (knappen som åpner alle grupper i `List.test.tsx`, 2026-10-19). Bruk `fireEvent.click` når det er selve klikket som testes.
- En test har 30 sekunder på seg (`testTimeout` i `pp365-jest-config`), ikke Jests 5. CI bygger to løsninger samtidig, og tester som tok 1-2 sekunder lokalt, feilet der tilfeldig på 5 sekunder, en ny test hver gang (2026-10-19). Gi ikke en test en lavere grense selv; en test som henger, feiler fortsatt. En test som åpner en ekte Fluent v9-meny, kan få en høyere grense som tredje argument til `it`: å åpne menyen tok rundt 24 sekunder under jsdom på en maskin under last, og CI gikk over 30 (`ProjectMenu.test.tsx`, 2026-11-10).
- En Jest-arbeider som holder mer enn 1 GB når en testfil er ferdig, byttes ut med en ny (`workerIdleMemoryLimit` i `pp365-jest-config`). En arbeider beholder rundt 120 MB for hver testfil den har kjørt (jsdom, Fluent UI og V8-dekning), uansett minnetak i Node. Minnebruken vokste derfor med hver nye testfil, til kjøreren i CI ble stoppet midt i bygget 30. november 2026 (se «Felles for arbeidsflytene» i [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md)). Grensen sjekkes bare mellom testfilene, så én tung fil kan ta en arbeider forbi den: testfilen til malkatalogen tok en arbeider til 4,7 GB, til selektorcachene i `lib/setup.js` fikk plass til alle selektorene. Grensen og cachene virker på hver sin vekst: med cachene og uten grensen endte arbeiderne til ProjectWebParts og PortfolioWebParts på 9,2 og 9,6 GB til sammen.
- Interaksjon: bruk `@testing-library/user-event` (`userEvent.setup()`), ikke `fireEvent`, for klikk og tasting. Unntak for Fluent v9-menyer: `user-event` sin pekersekvens på et menyelement stopper aldri under jsdom og lar Jest-arbeideren henge i minutter, så klikk menyelementer med `fireEvent.click`. En nestet v9-meny (undermeny) kan ikke åpnes under jsdom i det hele tatt; sjekk utløseren (`aria-haspopup="menu"`) og les valgene fra hooken som bygger dem. Hver åpen v9-meny koster dessuten titalls sekunder å rive ned under jsdom, og kostnaden vokser for hver meny en testfil har rendret: rendre menyen én gang per fil, og test valgene gjennom hooken.
- Rollespørringer (`getByRole`) regner ut tilgjengelighetstreet for hele dokumentet og tar sekunder per kall i et stort Fluent-tre, særlig på en maskin under last. Bruk `getByText`, `getByTitle` eller `getByLabelText` når treet er stort (en åpen popover eller dialog i tillegg til web-delen), og rollespørringer der treet er lite.
- Kombinasjonsboks-familien i Fluent v9 (`Combobox`, `Dropdown`, `TagPicker`) gikk i en endeløs render-løkke under jsdom på React 17 i det den åpnet. På React 18 åpner den og velger (prøvd 2026-10-07), men én åpning tok 40–60 sekunder på en belastet maskin, så testene står fortsatt inn for den. En test som skal velge noe, erstatter `Combobox` og `Option` med en vanlig `<select>` som holder Fluents kontrakt (`onOptionSelect` kalles med valgets verdi og tekst); se `PortfolioExtensions/src/components/IdeaApprovalDialog/IdeaApprovalDialog.test.tsx`. En test som skriver i en `TagPicker`, bruker harnessens stand-in: `jest.mock('@fluentui/react-components', () => jest.requireActual('pp365-jest-config/lib/tagPickerStandIn').withTagPickerStandIn())` (se `PeoplePicker.test.tsx`). Stand-inen sender bare videre det den er laget for: en prop komponenten setter på en del av pickeren, når fram i nettleseren, men ikke i testen før stand-inen sender den videre. `aria-describedby` på personens tagg feilet slik på main 17.11.2026 (`a55dad354`), og stand-inens `Tag` sender den videre fra `2ab3680ee`. I nettleseren fungerte familien også på React 17. En v9-komponent kan prøves i en ekte nettleser uten SharePoint ved å bunte den med webpack fra løsningens `node_modules` og kjøre den i Playwrights Chromium (slik personvelgeren ble prøvd i fase 4, slice 7).
- Feil som avhenger av layout, finnes ikke under jsdom. Et eksempel er en Fluent v9-drawer som beholder en `transform` etter at den har glidd inn, slik at elementet man drar i «Vis eller skjul kolonner» (med `position: fixed`) havnet utenfor skjermen. Slike feil fanges bare av en nettlesertest: `e2e/tests/flows/edit-view-columns-drag.spec.ts` starter en dra-operasjon, sjekker at elementet ligger under pekeren og avbryter med Escape, og `edit-view-columns-header.spec.ts` scroller panelet og sjekker at knappene i header-en står på linje med lukk-knappen og innenfor header-en.
- I en `TagPicker` har de valgte taggene også rollen `option`. En nettlesertest som skal velge et søkeresultat, finner det på noe bare resultatene viser, som e-postadressen (`e2e/tests/flows/people-picker.spec.ts`).
- En åpen Fluent v9-popover posisjoneres mot utløseren sin, og under jsdom kostet det 13 sekunder per test på en maskin under last og over ett minutt i CI. En test som skal åpne en popover, erstatter `Popover`, `PopoverTrigger` og `PopoverSurface` med en enkel utgave som holder Fluents kontrakt (utløseren veksler via `onOpenChange`, flaten vises mens den er åpen); se `ProjectWebParts/src/components/ProjectPhases/ProjectPhases.test.tsx`. Innholdet i popoveren kan også testes direkte, uten popoveren rundt.
- Feilen «The `document` global was defined when React was initialized, but is not defined anymore» betyr at en komponent fortsatt gjorde asynkront arbeid (posisjonering av popover, timere) etter at testen var ferdig, og den tar hele Jest-arbeideren ned. Rydd opp og la arbeidet bli ferdig i `afterEach`: `cleanup()` etterfulgt av `await act(() => new Promise((r) => setTimeout(r, 50)))`. Bruker filen `jest.useFakeTimers()`, kaller du `jest.useRealTimers()` først i `afterEach`: med falske timere blir ventingen på 50 ms aldri ferdig, og hooken går ut på tid (`StatusReportColumn.test.tsx`). En påstand i `afterEach` står sist, etter tilbakestillingene: en påstand som feiler, stopper resten av hooken.
- Hovedlisten i PortfolioWebParts (`List`) rendrer radene med Fluent v9 `Table` (`List/ListGrid`): markeringskolonnen gir en navnløs `columnheader` som må filtreres bort, og elementradene finnes på avkrysningsboksen sin (`strings.ListSelectRowLabel`), siden grupperader har sin egen; se `List.test.tsx`. `WebPartTitle` rendrer én `<h2>` med tittelen i en `span`, og en info-knapp som heter «Informasjon om <tittel>» (#1788): spør på `getByRole('heading', { level: 2, name })`, eller `getByText(tittel, { selector: 'span' })` i et stort tre.
- Trenger komponenten SPFx-kontekst (`WebPartContext`, `pageContext`), lag et minimalt objekt med akkurat feltene komponenten leser og send det inn via props eller context-provider. Ikke bygg en generell SPFx-mock.
- Matcherne fra jest-dom (`toBeInTheDocument`, `toHaveClass`, ...) er gjort kjent for kompilatoren gjennom `src/jest-dom.d.ts` i hver løsning.

Kjør testene i en løsning med `npm test` (`heft test`), eller bare bygg-og-test uten pakking. Én fil: `npx heft test --test-path-pattern Header`, et regulært uttrykk over stien til den kompilerte testfilen (for eksempel `ProjectStatus/reducer`). Med SPFx 1.23 (`@rushstack/heft-jest-plugin` 2.0.6) virket ikke dette: valget gikk videre under Jest 29-navnet, som Jest 30 overså, så alle filene kjørte. Fra SPFx 1.24 (2.0.19) sendes det som Jest 30s `testPathPatterns`.

### Ende-til-ende med Playwright (`e2e/`)

`e2e/` er Rush-prosjektet `pp365-e2e`, med fire mapper: `tests/smoke` (røyktester av sider og webdeler), `tests/flows` (brukerreiser; fem av dem skriver til testtenanten og rydder etter seg), `tests/local` (en løsnings lokale bundle via en utviklingsserver, bare med `E2E_LOCAL_BUNDLE=1`, aldri i CI) og `tests/diagnostics` (målinger til en feilrapport hos Microsoft, som bunntekstens plassholdere på listesider, bare med `E2E_PLACEHOLDER_DIAGNOSTICS=1`, aldri i CI; se `e2e/README.md`). Røyktestene logger inn som en dedikert testbruker, åpner hub-sidene og et prosjektområde, venter på at SPFx-lerretet rendrer, sjekker at forventede webdeler monteres, og feiler på nettleserfeil som betyr at en bundle er ødelagt («Cannot find module», «Failed to load component», «ChunkLoadError»). Det siste er nettopp symptomet på et delt bibliotek som ikke er pakket inn, og er det pakkebeviset i `Build-Release.ps1` sikrer på byggetidspunktet.

Kjøring i CI: jobben «End-to-end smoke (test channel)» i `ci-channel-test.yml` kjører etter en vellykket «Upgrade (test channel)», altså mot den pakken som nettopp ble rullet ut til `SP_URL_TEST`. Arbeidsflyten utløses av push til grenene i `on.push.branches` (i dag `releases/1.16` og `main`) når filer under `SharePointFramework/`, `Install/`, `Templates/`, `e2e/` eller `integration/`, publiseringsskriptet `.tasks/publish-test-report.js` eller arbeidsflytfilen selv er endret, og kan startes manuelt for en gren med `gh workflow run ci-channel-test.yml --ref <gren>` (`workflow_dispatch`). Actions-fanen har knappen «Run workflow» for det siden 1.15.0, fordi den leser `main`s kopi av arbeidsflyten. En manuell kjøring har ikke noe commit-emne og tar derfor hele løpet: grenens bygg, maler inkludert, ligger på testtenanten til neste kjøring erstatter det. Merk at en push til en av disse grenene oppgraderer testtenanten. E2E-jobben følger begge oppgraderingsløpene: den vanlige oppgraderingen og pakke-oppgraderingen som `[apps-only]`/`[apps-only:<løsninger>]` bruker. `[skip-e2e]` i commit-emnet hopper over E2E-jobben; `[skip-upgrade]` hopper over oppgraderingen og dermed også E2E.

#### Finne og lese E2E-rapporten fra CI

- **Rask oversikt**: jobbloggen lister hver test som bestått, feilet eller hoppet over, og skriver ut påstanden og lokatoren for hver feil (`github`-reporteren). Feil vises også som annotasjoner på kjøringens oppsummeringsside.
- **Full rapport, på testrapportsiden**: jobbens sammendrag på kjøringens side har lenken «Open the report» til kjøringens Playwright-rapport og «all runs» til forsiden. Forsiden lister testkanalens kjøringer de siste 7 dagene, nyeste først: kjøringen, commiten med branch og emnelinje, og en kolonne for E2E og en for integrasjon med utfall, antall og lenke til rapporten. Et nytt forsøk av en kjøring står på en egen rad. Rapporten åpnes rett i nettleseren, med skjermbilder, video og sporinger (traces), og sporingsvisningen virker der, fordi området serveres over HTTPS. Tittelen er `PP365 e2e · <branch> · run <nummer>` (`PLAYWRIGHT_HTML_TITLE` i teststeget). Området er privat: GitHub ber om innlogging, og alle med lesetilgang til rapportrepoet slipper inn. Rapporten kommer et minutt eller to etter at jobben er ferdig. Hvordan den er satt opp, står under «Testrapportsiden» i [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md).
- **Artefaktet, når testrapportsiden ikke har rapporten** (området er ikke satt opp, eller publiseringen feilet; steget viser da en advarsel): nederst på oppsummeringssiden, under «Artifacts», ligger `playwright-report-test-channel` (7 dager, det lengste repoet tillater). Zip-filen inneholder `playwright-report/` (HTML-rapporten) og `test-results/` (per feilet test: `error-context.md` med sidens tilgjengelighetssnapshot, skjermbilde og video), samt `test-results/junit.xml` og `test-results/results.json`. Sporingene er tatt ut (`playwright-report/data/*.zip`, `playwright-report/trace` og `test-results/**/trace.zip`), og det samme er innloggingens egne resultater (`test-results/auth.setup*`), fordi sidesnapshotet deres viser innloggingsskjemaet. Alt finnes på testrapportsiden. Fra `e2e/`:

  ```bash
  gh run download <run-id> -n playwright-report-test-channel -D ci-report
  npx playwright show-report ci-report/playwright-report   # åpner http://localhost:9323
  ```

  `index.html` kan også åpnes rett fra filsystemet.
- **Rapportene går bare til den private testrapportsiden.** De inneholder snapshot av sider i testtenanten, og sporingene inneholder e2e-brukerens øktinformasjonskapsler, `storageState` og forespørselshodene: Playwright 1.63 maskerer ingenting (sjekket 2026-10-14). Repoet er offentlig, så artefaktene kan lastes ned av alle som er logget inn på GitHub, og derfor er sporingene tatt ut av artefaktet. Testrapportsiden skal forbli privat, rapportene publiseres ikke noe annet sted, og tilgangen til artefaktene og rapportrepoet skal ikke utvides.
- **Aldri en hemmelighet i et steg.** `fill(verdi)` gir steget tittelen `Fill "<verdi>"`, og HTML-rapporten beholder hvert steg i hver test, også i dem som består. Til 14. oktober 2026 brukte `auth.setup.ts` `fill(password)`, så hver CI-rapport siden suiten kom, hadde e2e-brukerens passord i klartekst, i et artefakt alle innloggede GitHub-brukere kunne laste ned i 7 dager. Nå skriver `enterSecret()` i `auth.setup.ts` inn brukernavnet og passordet: `fill('')` tømmer feltet etter de samme kontrollene som før, og Chromiums `Input.insertText`, som `fill()` selv ender i, skriver verdien som ekte inndata. Et protokollkall blir ikke noe steg i rapporten (`type()`, `pressSequentially()` og `insertText()` har verdien i tittelen, de også). Bruk den for hver hemmelighet en test skriver inn. To ting til holder passordet ute: når en test feiler, skriver Playwright `error-context.md` med et tilgjengelighetssnapshot av siden, og der står verdien i hvert felt, også passordfelt. Derfor tømmer en `afterEach` i `auth.setup.ts` passordfeltene før snapshotet tas. I tillegg har oppsettsprosjektet `setup` `trace: 'off'` i CI, fordi en sporing beholder argumentene til hver handling og verdiene i feltene. Lokalt overstyrer `--trace on` og `npm run test:ui` dette, men `test-results/` er ikke i git. Har en hemmelighet havnet i en rapport, roteres den, testbrukerens økter tilbakekalles, og artefaktene med den slettes.

Variabler og hemmeligheter i GitHub:

| Navn | Type | Innhold |
|---|---|---|
| `SP_URL_TEST` | variabel (finnes) | Hub-URL for testkanalen |
| `E2E_PROJECT_URL` | variabel | Et eksisterende, ferdig oppsatt prosjektområde i huben, ikke huben selv (prosjekttestene hoppes over med melding hvis variabelen mangler eller peker på huben) |
| `E2E_SHIELDED_PROJECT_URL` | variabel | Et skjermet prosjekt i huben, satt opp med tillegget «Skjerming» og reservert for nettlesertestene (`tests/flows/shielded-project.spec.ts`; testene hoppes over uten variabelen) |
| `E2E_PROGRAM_URL` | variabel | Et eksisterende programområde i huben med minst ett underprosjekt (programtestene hoppes over med melding hvis variabelen mangler eller peker på huben) |
| `E2E_USERNAME` | hemmelighet | Testbrukerens UPN |
| `E2E_PASSWORD` | hemmelighet | Testbrukerens passord |

Publiseringen til testrapportsiden bruker `TEST_REPORTS_DEPLOY_KEY`, `TEST_REPORTS_REPOSITORY` og `TEST_REPORTS_URL`; de står under «Testrapportsiden» i [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md).

Krav til testbrukeren: en egen konto (for eksempel `pp365-e2e@<tenant>.onmicrosoft.com`) som er medlem av porteføljen og prosjektet, med minst mulig rettigheter ellers, ekskludert fra MFA gjennom en Conditional Access-policy som gjelder bare denne kontoen, og med passord som roteres og bare finnes som GitHub-hemmelighet. Ikke bruk en personlig konto, og ikke gjenbruk sertifikat-appen som utrullingen bruker: E2E trenger en brukersesjon i nettleseren.

Testene gjør mer enn å vente på at webdelene monteres: de prøveklikker (trial click) kontroller som må kunne nås (prosjektlenkene i tidslinjen, fasene i fasevelgeren), åpner filterpanel og informasjonspanel og lukker dem igjen, søker i porteføljeoversikten og sjekker resultattelleren, og feiler hvis en webdel viser feilgrensen «Noe gikk galt» eller nettleseren melder at en bundle ikke kunne lastes («Could not load … in require»). Layout som dekker kontroller (slik tidslinjen gjorde da tredjeparts-CSS ble hashet) feiler dermed på prøveklikket. Utgivelsesbygget sjekker i tillegg at ingen bundle inneholder hashede klassenavn fra tredjeparts stilark.

Sidenavn varierer mellom norsk og engelsk provisjonering og mellom tenanter. Hver test slår derfor opp siden i hubens eget SitePages-bibliotek (første eksisterende kandidat vinner, `E2E_PAGE_*` først) og hopper over med listen over sider som finnes når ingen kandidat passer. En hub-URL uten avsluttende skråstrek normaliseres, og en 404 rapporteres med URL-en som ble forsøkt. Testene venter på `[data-sp-web-part-id]`, som finnes både på lerretssider (Home.aspx) og på enkeltwebdel-appsider (Porteføljeoversikt, Prosjekttidslinje, Nytteoversikt). Verdien er webdelens komponent-id, og `openPage` feiler når en PP365-webdel på siden hører til en annen kanal enn den som testes (`E2E_CHANNEL`, standard `test`): siden kjører da den kanalens kode, og testen sier ingenting om bygget. Slik ble det oppdaget at tre av testhubens aggregerte oversikter, den dynamiske listen og prosjektets tidslinje brukte hovedkanalens webdeler (rettet på testmiljøet 2026-10-09).

SharePoint kan slutte å godta økten til e2e-brukeren midt i en kjøring. REST-kallene får da 401 eller 403, mens sidene fortsatt laster, fordi en side logger inn igjen av seg selv og fornyer informasjonskapselen. Det kan ikke et REST-kall. 20. oktober 2026 skjedde det fire minutter inn i en CI-kjøring, og 52 tester feilet. Fixturenes REST-kall (`listSitePages`, `restGet` og `restPost`) går derfor gjennom `withSessionRenewal` i `fixtures/pp365.ts`: får et kall 401 eller 403, lastes én side på området i en egen fane, og kallet sendes én gang til. Et kall brukeren virkelig ikke har lov til, avvises igjen. Fra 27. oktober 2026 varer økten bare omtrent ti minutter etter innloggingen, og SharePoint godtar ikke lenger rot-informasjonskapselen (`rtFa`) heller. Fornyelsen går da gjennom innloggingen i Entra ID, som fortsetter med skript og videresendinger etter at den første siden har lastet. Fanen venter derfor til den er tilbake på området, der den nye informasjonskapselen er satt. Da den ble lukket så snart `goto` returnerte, ble innloggingen avbrutt halvveis, og alle REST-kall etterpå ble avvist (kjøring 40533981903, 26 tester).

Lokalt: `cp e2e/.env.example e2e/.env`, fyll inn, `npx playwright install chromium`, så `npm test` eller `npm run test:ui` i `e2e/`. Nye tester planlegges, genereres og repareres med Playwright-CLI-ferdigheten i `.claude/skills/playwright-cli` (`references/test-generation.md`).

### Integrasjonstester (`integration/`)

`integration/` er Rush-prosjektet `pp365-integration`. Det kjører det delte bibliotekets datalag (`PortalDataService`, `ProjectDataService`, søk, termlageret) i Node mot testtenanten og sjekker hva SharePoint faktisk returnerer og lagrer. Laget fyller hullet mellom Jest, der SharePoint alltid er mocket, og Playwright, som bare ser SharePoint gjennom brukergrensesnittet. Fire feil i fase 5 lå nettopp der: `getTermStore` kastet under SPFx, søk returnerer tall som tekst, matrisene oversåg listenavnet og CAML-spørringen, og `CanvasContent1` er HTML i listefeltet men JSON i SitePages-API-et. Laget erstatter ikke E2E: sider, bunter, kanaler, layout og brukerreiser hører hjemme der. Plan og beslutninger: `docs/plans/integration-tests.md`; kortversjonen står i `integration/README.md`.

- `node --test` kjører `tests/**/*.test.ts` direkte med Nodes typestripping. Det finnes ikke noe byggesteg: bare TypeScript som kan viskes bort (ingen `enum`, navnerom eller parameteregenskaper; `import type` for typer), og importene navngir `.ts`-filen. `npm run build` typesjekker bare.
- Testene laster CommonJS-byggene (`lib-commonjs`) til biblioteket og til ProjectWebParts, hvis dataadapter de kjører, de samme byggene Jest kjører, så begge må være bygget. `src/loader.ts` løser det bare SPFx og webpack gir, slik Jest-oppsettet gjør: arbeidsområdepakkene og deres `lib/...`-stier til `lib-commonjs` (én kopi av biblioteket, så testenes innlogging når løsningens klienter), en løsnings korte importer av egne mapper (`types`, `data`) i dens `lib-commonjs`, strengmodulene hver pakke nevner i `config/config.json` til buntene i `INTEGRATION_LOCALE` (gjennom AMD-omformingen i `pp365-jest-config`), `@microsoft/sp-*` og PnP-kontrollene (ESM skrevet for webpack, som aldri tegnes her) til stand-ins fra `pp365-jest-config`, og stilark til klassenavn. `src/globals.ts` gir `DOMParser` og `XMLSerializer` fra jsdom og sidekonteksten SharePoint setter på en side (`_spPageContextInfo`), ikke mer.
- `src/sites.ts` kobler til et område og bygger SPFx-konteksten en webdel der ville fått (`src/context.ts`), ut fra det området selv svarer. Bibliotekets klienter kobler seg til gjennom `setSpfiFactory` i `shared-library/src/data/createSpfiInstance.ts`, med testenes innlogging. Uten en registrert fabrikk kobler de seg til gjennom SPFx, som før.

Innlogging (`src/auth.ts`):

| Modus | Når | Som |
|---|---|---|
| `certificate` | `CI_TENANT`, `CI_CLIENT_ID` og `CI_CERT_BASE64` er satt (CI) | CI-appen, app-only, med sertifikatet oppgraderingsjobbene bruker. PFX-en leses i minnet |
| `cookies` | Ellers, når `e2e/.auth/user.json` finnes (lokalt) | E2E-brukeren, med økten fra nettlesertestenes innlogging |

`INTEGRATION_AUTH=certificate|cookies` tvinger fram én av dem. Økten varer rundt to døgn; forny den med `npx playwright test --project=setup` i `e2e/`. App-only blir ingenting rettighetstrimmet, og bibliotekets bruker er `INTEGRATION_USER`. En test som trenger en ekte bruker (personlige visninger, `Author`), kjører derfor bare med informasjonskapsler og sier det når den hoppes over. Termlagerets v2.1-API avviser informasjonskapsler fra noe annet enn en nettleser («OAuth only flow is enabled …»), så kallene sender en `User-Agent` som begynner med `Mozilla/5.0`. App-only nekter termlageret CI-appen (403) til den har applikasjonsrettigheten `TermStore.Read.All` på SharePoint; testene som leser termlageret, hoppes da over med den begrunnelsen (`appOnlyDenied` i `src/sites.ts`) og kjører når rettigheten er gitt.

Lokalt: `cp .env.example .env` i `integration/`, forny økten ved behov, bygg biblioteket etter en endring i det (`npx heft build --clean` i `shared-library`), og kjør `npm test` i `integration/`. En test som mangler området eller innloggingen den trenger, hoppes over med en begrunnelse. Med `INTEGRATION_STRICT=true` (CI) feiler den i stedet, fordi en suite som hoppes over i sin helhet ellers går grønt uten å ha testet noe. Testene av malens tilstand etter en oppgradering (`tests/template.test.ts`, og gruppen i `tests/hub-minimum-read.test.ts`) kjører bare med `INTEGRATION_TEMPLATES_APPLIED=true`, som CI setter etter den fulle oppgraderingen (pakkeoppgraderingen med `[apps-only]` legger ikke på maler). I CI sjekker de også at den nyeste raden i hubens installasjonslogg er fra commiten som testes, slik at oppgraderingsjobben får en påstand og ikke bare en avslutningskode. `INTEGRATION_LOCALE` (standard `nb-no`) må være områdenes språk: biblioteket finner hubens lister på tittelen i strengenes språk, og harnessen stopper med den forklaringen når de to ikke stemmer.

Regler for testene:

- Skriv bare til `INTEGRATION_PROJECT_URL`, til `INTEGRATION_SHIELDED_PROJECT_URL` og til hub-rader testen selv har laget. `INTEGRATION_PROJECT_URL` er et prosjekt i testhuben som er reservert for disse testene, og `INTEGRATION_SHIELDED_PROJECT_URL` et skjermet prosjekt reservert for dem (`tests/shielded-project.test.ts`). Gjenopprett i `finally` fra det testen leste først. Pek aldri en variabel på prosjektene i `E2E_PROJECT_URL` og `E2E_SHIELDED_PROJECT_URL`, som nettlesertestene og håndtestingen bruker.
- Sjekk det SharePoint returnerte eller lagret, lest tilbake, ikke det koden sendte. Hold påstandene uavhengige av tidssone og av andre prosjekters data.
- Ingen hemmelighet havner i en logg, en rapport eller en fil: ingen token, informasjonskapsel eller sertifikat skrives ut.

I CI kjører jobben «Integration tests (test channel)» i `ci-channel-test.yml` etter den samme oppgraderingen som E2E (begge løpene), ved siden av E2E-jobben. Den installerer `--to pp365-integration --to pp365-templates`, genererer bibliotekets delte strenger fra `.resx`-filene (`npm run generate-resx-ts` i `Templates`; de ligger ikke i git), bygger biblioteket (`heft build --production`, uten Jest), kompilerer ProjectWebParts' `lib-commonjs` med TypeScript alene (`--noCheck`, med strengfilene kopiert ved siden av; bunting og typesjekk av løsningen gjør utgivelsesbygget) og kjører `npm run test:ci`. Spec-rapporten havner i loggen, JUnit-rapporten i `integration/test-results/junit.xml` og HTML-rapporten i `integration/test-results/index.html`. Mappen lastes opp som `integration-report-test-channel` (7 dager) og publiseres på testrapportsiden, som E2E-rapporten. `[skip-integration]` i commit-emnet hopper over jobben.

HTML-rapporten lages av `src/reporters/html.ts`, en egen rapportør for `node:test` (en asynkron generator, typestrippet TypeScript som testene) som `test:ci` kjører som tredje rapportør ved siden av spec og JUnit. Den viser et tre per fil med suiter og tester og status (bestått, feilet, avbrutt, hoppet over, `todo`), begrunnelsen for en test som ble hoppet over, linjene fra `t.diagnostic`, feilene (en krok som feilet, er navngitt, `cause`-kjeden er med, og stakken er uten repoets rot og Nodes interne rammer), det hver fil skrev til stdout og stderr, filer som feilet før testene kjørte, og totalene fra Nodes siste `test:summary`. Totalene bygges inn i HTML-filen som `<script type="application/json" id="report-summary">`, og testrapportsiden leser antallene derfra. Med tre rapportører skriver Node en `MaxListenersExceededWarning`; den er ufarlig. Rapportøren testes uten tenant i `tests/html-reporter.test.ts`, som kjører i `npm test` og i CI-jobben.

| Navn i GitHub | Type | Brukes som |
|---|---|---|
| `SP_URL_TEST` | variabel | `INTEGRATION_HUB_URL` |
| `E2E_PROGRAM_URL` | variabel | `INTEGRATION_PROGRAM_URL` |
| `INTEGRATION_PROJECT_URL` | variabel | Prosjektet testene skriver til, reservert for dem |
| `INTEGRATION_SHIELDED_PROJECT_URL` | variabel | Det skjermede prosjektet testene skriver til, reservert for dem (`tests/shielded-project.test.ts`) |
| `INTEGRATION_SECOND_HUB_URL` | variabel | En hub nummer to blant dem `AvailableProgramHubs` nevner; bare lesing (`tests/multi-hub.test.ts`) |
| `E2E_USERNAME` | hemmelighet | `INTEGRATION_USER`, brukeren biblioteket handler for app-only |
| `CI_CERT_BASE64`, `CI_CLIENT_ID`, `CI_TENANT` | hemmeligheter | Sertifikatinnloggingen, fra arbeidsflytens `env` |

### Når en test feiler

**Enhets- eller komponenttest feiler i bygget**

1. Bygget stopper; ingenting pakkes. Les hvilken test i loggen eller i `jest-output/JUnit.xml`.
2. Reproduser lokalt med `npm test` i løsningen. Avgjør om koden eller testen er feil. En test som var riktig og nå feiler er en regresjon: rett koden.
3. Er kravet endret med hensikt, oppdater testen i samme commit som koden. Slett aldri en påstand bare for å få grønt.
4. Endringer i `pp365-jest-config` skal kjøres mot minst `shared-library` og én forbruker før de sjekkes inn.

**E2E feiler etter utrulling til testkanalen**

1. Åpne rapporten på testrapportsiden fra lenken i jobbens sammendrag, eller artefaktet `playwright-report-test-channel` når testrapportsiden ikke har den (uten sporinger). Sporingen, som tas ved nytt forsøk, viser hvert steg, nettverkskall og konsoll.
2. Klassifiser:
   - *Miljø*: innlogging feilet (utløpt passord, MFA-krav, endret policy), siden finnes ikke, tenanten svarer ikke. Rett hemmelighet, policy eller variabel; kjør jobben på nytt.
   - *Utrulling*: rett etter en oppgradering kan SharePoint i noen minutter gi en side forrige versjons manifest for en komponent, og bunten det peker på har oppgraderingen fjernet («Could not load … in require»). Oppsettet `tests/deployment.setup.ts` venter derfor inntil ti minutter på at hubben og prosjektets forside laster alle bunter fra appkatalogen før testene starter. Feiler oppsettet, er en bunt fortsatt borte etter ti minutter, og utrullingen er ødelagt.
     - En nettleser kan få utdelt det gamle manifestet til en komponent lenge etter en oppgradering. Den får det gamle ved sin første forespørsel etter oppgraderingen, uansett hvor lenge siden den var (målt 27.11.2026: oppsettveiviseren, 18 timer etter), og det nye noen minutter senere, eller ikke på et kvarter (porteføljeoversikten samme dag). Svaret følger nettleseren, ikke brukeren: samme bruker fikk det nye manifestet i en annen nettleser i samme øyeblikk. Har en tekstfil endret seg, laster ikke komponenten («Could not load … SharedLibraryStrings», eller SharePoints egen «Noe gikk galt» med `[object Object]` som teknisk informasjon). Har ingen det, kjører forrige byggs bunt uten at noe viser det.
     - Før en komponent testene ikke laster, prøves for hånd etter en oppgradering (oppsettveiviseren på et nytt område): last en side med den, vent noen minutter og last på nytt. Blir det gamle stående, bruk en annen nettleser. Sjekk så at bunten siden henter, er den appkatalogen har. `POST /_api/web/GetClientSideComponents` med komponent-ID-en gir manifestet SharePoint deler ut; listen «Komponentmanifester for klientsiden» (`Lists/ComponentManifests`) i appkatalogen har det som ble rullet ut.
     - «Kjør oppsettveiviser» og «Gjør om til overordnet prosjekt» legger alltid på main-kanalens oppsettveiviser (`projectSetupComponentId.ts` i ProjectWebParts), også på testhuben. Der kjører dev-hubens bygg, ikke det som prøves. Testkanalens veiviser prøves på et område som er satt opp, ved å legge på den egendefinerte handlingen selv og laste siden på nytt: `POST <område>/_api/web/usercustomactions` med `Title` `ProjectSetup`, `Location` `ClientSideExtension.ApplicationCustomizer`, testkanalens `ProjectSetup`-ID fra `channels/test.json` og egenskapene `createProjectSetupCustomAction` lager (`RunProjectSetupDialog/ProjectSetupCustomAction.ts`). Er main-kanalens bygg eldre enn det som prøves, kan knappene gjøre skade: 7.12.2026 tok en main-kanal uten skjerming (#1806) et skjermet testprosjekt for et vanlig, registrerte det i hubens Prosjekter og ga innsynsgruppen lesetilgang til hele området.
     - Nettleseren melder en fil som er borte, som en CORS-feil: CDN-et svarer 404 uten CORS-hoder for en fil appkatalogen ikke har lenger, og konsollen viser `net::ERR_FAILED` og «blocked by CORS policy» for den. Les det virkelige svaret utenfra med sidens egne hoder: `curl -s -o /dev/null -D - -H 'Origin: https://<tenant>.sharepoint.com' -H 'Referer: https://<tenant>.sharepoint.com/' <filens adresse>`. Uten `Referer` svarer CDN-et med en omdirigering til `AccessOutsideSharePointIsNotAllowed` for alle filer.
     - Fra en innlogget side viser appkatalogen selv hva den har, og når hver fil ble lagt inn: `<appkatalog>/_api/web/GetFolderByServerRelativeUrl('<appkatalogens sti>/ClientSideAssets/<mappen i adressen til filen>')/Files?$select=Name,TimeLastModified`. Forrige byggs bunter ligger igjen ved siden av de nye (to opplastingstidspunkt). Tekstfilene det hadde endret, var borte 30.11.2026 og lå fortsatt der 1.12.2026: den dagen kjørte det gamle manifestet forrige byggs kode uten noen feil, i mer enn to minutter etter at siden først ble åpnet, mens bunnteksten allerede viste den nye versjonen. Sjekk derfor før en test for hånd at siden henter den nyeste `<bunt>_<hash>.js` i listen (`performance.getEntriesByType('resource')`). Er det nyeste tidspunktet et annet enn oppgraderingen i din kjøring, har en annen kjøring lagt sitt bygg over; se «CI (channels/test)» i [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md).
   - *Regresjon*: en webdel monteres ikke, eller det er en fatal nettleserfeil. Opprett et issue i dette repoet med lenke til kjøringen og sporingen, merk det `bug`, og stopp utgivelsen til det er rettet. Det manuelle smoke-test-issuet for utgivelsen lenker til E2E-kjøringen.
   - *Testfeil*: siden endret seg med hensikt (ny tittel, ny side). Rett testen med Playwright-CLI-ferdigheten («heal»), i egen commit.
3. Én ny prøve i CI er slått på. En test som bare passerer på andre forsøk rapporteres som «flaky» i rapporten; tre flaky kjøringer på rad kvalifiserer til `test.fixme` med et issue, ikke til å øke antall forsøk. SharePoints React-feil på listesider (sp-dev-docs#11068) tas i testen selv: `onListPage` i `e2e/tests/fixtures/pp365.ts` laster en liste- eller biblioteksvisning én gang til når feilen slår til, siden et nytt forsøk i CI starter med kald hurtigbuffer igjen, og testen får en merknad om det.

**Integrasjonstest feiler etter utrulling**

1. Jobbloggen viser hver test og påstanden som feilet. HTML-rapporten på testrapportsiden (lenken i jobbens sammendrag) viser feilen med stakk og det filen skrev til stdout og stderr. Mangler den der, hentes den med `gh run download <run-id> -n integration-report-test-channel`, og `index.html` åpnes rett fra filsystemet.
2. Klassifiser som for E2E: *miljø* (innloggingen, rettighetene til CI-appen, en variabel som mangler; med `INTEGRATION_STRICT` feiler det i stedet for å hoppes over), *regresjon* i datalaget (rett koden; testen peker på én funksjon), eller *endret svar fra SharePoint* (rett koden som leser svaret, og la testen dokumentere den nye formen).
3. `node:test` prøver ikke på nytt. En ustabil test rettes eller merkes `todo` med et issue; omprøving legges eventuelt bare rundt innloggingen og første kall (se planen).

**Eierskap**: den som åpner en PR fikser tester som feiler på grunn av PR-en. Den som lager en utgivelse sjekker at siste E2E-kjøring på testkanalen er grønn før smoke-test-issuene opprettes.

### Veikart

1. ~~Komponenttester for komponentene som konverteres fra Fluent UI v8 til v9.~~ Gjort i fase 3 og 4: hver webdel-rot, utvidelse og interaktiv komponent har tester.
2. Skriveflyter i E2E: kopi av dokumentmal, utkast til statusrapport, ny kolonne i porteføljeoversikten og underområde i et program er på plass og rydder etter seg. Gjenstår: prosjektoppsett, publisering av statusrapport og opprettelse av idé.
3. Integrasjonstester for datalaget (`integration/`, `docs/plans/integration-tests.md`): harness, CI-jobb, søk, termer, prosjektegenskaper tur-retur og hub-siden er på plass (skive 0–3). Malens tilstand etter en oppgradering er også på plass (skive 4). Statusrapportenes datavei (kladd, utfylling, sletting, i en egen rapportserie) og ProjectWebParts' dataadapter (synkronisering til huben, matrisens datakilde på et program; skive 5) er også på plass. Testene fant at sidene i et søk overlappet, at datoer ble forskjøvet én dag i en annen tidssone enn områdets, og at `Legg til kolonne` fjernet skjulte kolonner fra visningen; alt er rettet i 1.15. E2E-flyten for ny kolonne sjekker nå bare det brukeren ser; hva lagringen skriver, sjekker integrasjonstesten (I9). Prosjektoppsettets `SetupProjectInformation` er bevisst utelatt: kjernen går gjennom JSOM (`syncList`), og hubraden krever et nytt område per kjøring; den dekkes av den manuelle smoke-testen. Se også [testoversikten](testoversikt.md).
4. ~~Dekningsgrenser per løsning.~~ Gjort i fase 4 (se over).



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#testoversikt)

## ➤ Testoversikt

Hvilke automatiske tester som dekker hver komponent, lag for lag, med noen ord om hva de sjekker. Hvordan testene skrives og kjøres, og hva vi gjør når en feiler, står i [Testregime](testing.md). Tallene er telt 2026-10-13; radene for porteføljeoversikten, den delte listen, statusformene og datoene er telt på nytt i testfilene 16.11.2026, statusformene igjen 17.11.2026, og malpakkekatalogen 22.12.2026. Legger du til eller fjerner en testfil, oppdaterer du raden for komponenten.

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
| Jest | 192 | 1 268: PortfolioExtensions 101, PortfolioWebParts 240, ProgramWebParts 59, ProjectExtensions 118, ProjectWebParts 239, shared-library 511 |
| Kjøretidskontrakt | 2 | 6 |
| Integrasjon | 11 | 50: 20 uten tenant, 30 mot testtenanten |
| E2E | 27 spesifikasjoner | 59: smoke 22, flows 29 (de to i CI), local 8 |

I kolonnene under betyr «skriver» at testen skriver til testtenanten og rydder etter seg. «Indirekte» betyr at komponenten står på en side en E2E-test åpner. Testen sjekker da ikke komponenten selv, men `openPage` feiler fortsatt på feilgrensen «Noe gikk galt», på en webdel fra en annen kanal og på bunter som ikke lastes.

### Porteføljen (PortfolioWebParts)

| Komponent | Jest | E2E | Integrasjon | Ikke dekket / manuelt |
|---|---|---|---|---|
| Porteføljeoversikt | 21 filer, 141: reducer, filtrering, Excel-eksport, antall treff, kolonnemeny, kolonneskjema og visningsskjema, porteføljevelgeren og visningsvelgeren (sammenslått visning, egne visninger, programmer, hvem som kan lage og endre visninger), og datahentingen: kolonnene får visningens rader, og en kolonne som feiler, stopper ikke visningen, står uten data og telles som én feil (`useFetchData.test.tsx`). I datalaget dessuten: hver rad får id-en til den siste publiserte rapporten i sin rapportserie, ingen uten en lesbar id, og id-en går foran en prosjektegenskap med samme navn (`DataAdapter.test.ts`, 4 av filens 17); den sammenslåtte visningen, med hubens egne rader merket (`_isPrimaryHub`) og en hub som ikke kan leses, utelatt og navngitt (`mergedViewData.test.ts`, 9) | Smoke: listen, søk, filter, Excel-eksport. Flows: kolonnemeny på høyreklikk, dra kolonner, panelets topp, tittelknappen, typografi, verktøylinjen på én linje med søkefeltet som gir etter (og innenfor webdelen ved 320 px), navigasjon, ny kolonne (skriver). UU: statusrapporten åpnet med Enter, med fokus, Tab og Shift+Tab, fokus tilbake til stripen etter Escape og «Lukk», og forhåndsvisningen under pekeren, som skal la fokus være og lukkes med Escape (`a11y-surfaces`), og bilder av statusrapportkolonnen i kontrastmodus (`a11y-visual`); begge melder fra når visningen ikke har kolonnen eller rapporter | Prosjektkolonner; ny kolonne i en visning, også med skjulte kolonner (skriver); kolonnekonfigurasjon; standardvisningen og fargene for `Status muligheter` etter oppgradering; en hub nummer to lest som sammenslått visning leser den (`multi-hub`) | — |
| Delt liste (`List`, `ListGrid`, `Vis eller skjul kolonner`, statusrapportkolonnen) | 10 filer, 100. Statusrapportkolonnen (25): navn og beskrivelse, flisene og formene i statusseksjonenes rekkefølge og flisenes farger, «Ingen publisert rapport» (også for hubens egne rader i en sammenslått visning) og ingenting for en rapport uten seksjoner å vise, forhåndsvisningen (fokus, Escape, pekeren som går) og den festede dialogen (fokus, «Lukk»), én flate åpen om gangen uten at lukkede celler tegnes på nytt, og at en celle som forsvinner, gir flaten fra seg, innstillingen, minstebredden, forklaringen i kolonnetoppen og hentingen av rapportene på ID, bare for hubens egne rader og med verdienes egne ikoner, med jest-axe på cellen og dialogen (`StatusReportColumn.test.tsx`), og forkortelsene i forklaringen (`getSectionAbbreviations.test.ts`). Forklaringen utenfor toppknappen, knappen og fokuset som blir når forklaringen kommer eller går, og kolonnens minstebredde (`ListGrid.test.tsx`); forklaringen og minstebredden fra kolonnens datatype gjennom registeret (`List.test.tsx`) | Gjennom flytene for porteføljeoversikten | — | — |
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
| Dynamisk liste | 6 filer, 33 | Flows: typografi, verktøylinjen på én linje (hoppes over når siden mangler) | — | Skriving og egne handlinger |
| Skjermede prosjekter | `ShieldedProjectService`, skjermingssteget i oppsettet, datalagets ruting til prosjektområdet, meldingen når det er uavklart om prosjektet er skjermet, og at et prosjekt med en gammel rad på huben vises én gang (`util/shieldedProjects` og datalagene i PortfolioWebParts og ProgramWebParts) | Flows mot et eget skjermet prosjekt (`E2E_SHIELDED_PROJECT_URL`): statussiden er merket, og en kladd lagres på prosjektområdet og ingenting på huben (skriver); prosjektinformasjonen er merket, og huben har ingen rad for prosjektet; tidslinjen sier at et skjermet prosjekt ikke har egne tidslinjeelementer; porteføljeoversikten viser prosjektet (hoppes over det første døgnet etter en endring, til søket har fått det med) | `shielded-project` mot et eget skjermet prosjekt (skriver) | Hvem som ikke ser prosjektet, og oppsettet av et skjermet prosjekt |

### Utvidelser (PortfolioExtensions og ProjectExtensions)

| Komponent | Jest | E2E | Integrasjon | Ikke dekket / manuelt |
|---|---|---|---|---|
| Footer | 2 filer, 40: montering, assistenttilgang, hjelp, versjoner | Smoke: versjonen vises | — | Lenker, hjelp og assistent bare i Jest |
| Idébehandling, Idéregistrering, Idé – Prosjektdata | 13, 13 og 11, og delte dialoger (12) | — | — | Idéflyten er manuell |
| Malpakkekatalog | 9 filer, 120: kommandoen på `Maloppsett`, listen og detaljene, kompatibilitetssjekken, importen (`PackageInstaller`, også tillegg per språk og tillegg som skjermer prosjektdata), skymalene og tilleggene deres (`CloudProjectExtension` i shared-library) | — | — | Bare Jest |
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
| `shielded-project` | 6 (1 skriver) | Et skjermet prosjekt reservert for testene (`INTEGRATION_SHIELDED_PROJECT_URL`): datalaget finner listen for statusrapporter, de fire listene for prosjektdata har egne tilganger (områdets grupper og lesetilgang for Porteføljeinnsyn), ingenting i hublistene med data om alle prosjekter, egenskapene på eget element med områdets ID, en rapport med vedlegg skrevet, publisert, lest og slettet på prosjektområdet (skriver), og søket finner prosjektet slik porteføljen gjør (hoppes over det første døgnet etter en endring) |

### Hull verdt å kjenne til

- **Bare Jest**, uten E2E og integrasjon: Ressursallokering, Idémodul, Prosjektkort, idéutvidelsene, Malpakkekatalog, Oppsett av prosjekt og Oppgradering av prosjekt.
- **Integrasjon, men ingen E2E:** Program aggregeringsoversikt. Matrisene har E2E på statussiden bare der rapporten har usikkerheter, og som webdeler på en side testharnesset legger til (`add-matrix-page`), siden ingen malside har dem.
- **Bare indirekte i E2E:** Siste prosjekter og Prosjektnyheter.
- **Manuelt:** prosjektoppsett (også med en bruker uten skrivetilgang til porteføljeområdet), publisering av statusrapport, idéflyten og å endre fase.
- **Tilgjengelighet (#1788):** `tests/smoke/a11y-baseline.spec.ts` skanner med axe alle PP365-webdeler på sidene i `tests/fixtures/pages.ts`, som er sidene røyktestene åpner, pluss Dynamisk liste. `tests/smoke/a11y-surfaces.spec.ts` åpner panelene, dialogene, menyene og popoverne ingen annen test åpner. Den skanner dem og sjekker at fokus går tilbake når de lukkes med Escape. Statusrapporten i porteføljeoversikten åpnes med Enter, og testen sjekker også at dialogen tar fokus, at Tab går til «Lukk» og lenken og blir i dialogen, at Shift+Tab går rundt til siste kontroll, og at «Lukk» gir fokus tilbake til stripen; forhåndsvisningen under pekeren skal la fokus være og lukkes med Escape. Røyktestene for tiltaksfeltet og «Hent dokumentmal», og flytene for øyeblikksbildet, statusrapporten og programadministrasjonen, skanner flatene de åpner. `tests/smoke/a11y-visual.spec.ts` legger ved målinger og bilder for det visuelle steget: 320 px, tekstavstand og kontrastmodus, og bilder av en celle i statusrapportkolonnen og kolonnetoppen i kontrastmodus. Den feiler ingenting. Skanningene feiler bare for komponentene i `A11Y_BLOCKING`. Resultatet per komponent står i [Tilgjengelighet](tilgjengelighet.md). I Jest gir `pp365-jest-config/lib/axe` det samme for en komponent, brukt i `FieldContainer`, `LoadingSkeleton` og `WebPartTitle`.
- **Utenfor komponentene:** `.tasks/usage-statistics-level.test.js` (55 tester av de rene PowerShell-funksjonene for bruksstatistikk i `Install/Scripts/SharedFunctions.ps1`, kjørt med pwsh over en tabell av scenarier: startnivået ved oppgradering, nivået nettleserne leser, katalogens `telemetryUrl` og oppsummeringen; hoppes over der pwsh mangler), `.tasks/check-channel-ids.test.js` (7 tester, to av dem for at oppgraderingssteget `EnsureFooterExtension.ps1` kjenner bunnteksten til hver kanal i `channels/`), `.tasks/modify-solution-files.test.js` (5 tester: kanal-ID-ene, versjonsstempelet, at bare en kanal med egne ID-er skjuler webdelene, og at `--force` bytter uansett hva `SERVE_CHANNEL` er), installasjons- og oppgraderingsskriptene kjørt med pwsh over stedfortredere for PnP-kommandoene, der hver stedfortreder skriver ned kallet som ville endret et område (`.tasks/upgrade-all-sites.test.js`, 8 tester av `UpgradeAllSitesToLatest.ps1`: låste områder ligger urørt, et område eller et steg som feiler stopper ikke de andre, oppsummeringen og exit-koden, og hvem som får eiertilgang; `.tasks/ensure-stakeholder-groups.test.js`, 10 tester av steget for `Interessentgrupper`: hvilke områder det kjører på, at hver verdi kopieres én gang, og hva det gjør når SharePoint nekter en del av det; `.tasks/pre-install-upgrade.test.js`, 6 tester av termsettet som alt finnes i termlageret ved oppgradering fra før 1.8.2; `.tasks/cleanup-install.test.js`, 17 tester av `CleanupProsjektportalenInstall.ps1`; `.tasks/move-shielded-project-data.test.js`, 13 tester av `MoveShieldedProjectData.ps1` mot en hub og et prosjekt i minnet: hva en kjøring kopierer, at den neste fullfører en kjøring som stoppet ved en fil, og at ingenting fjernes fra huben når et bibliotek ikke kan leses eller ryddingen ikke er bekreftet; `.tasks/setup-ppassistant-budget.test.js`, 14 tester av budsjettvarselet i `Setup-PPAssistant.ps1`) og `.tasks/publish-test-report.test.js` (35 tester av testrapportsiden, mot lokale bare repoer: rapport og metadata, én rad per kjøring og forsøk, 7 dager, størrelsesbudsjettet, escaping, antallene, commit uten foreldre, ny runde når den andre jobben pushet først, lengre ventetid og en tydelig melding når rapportrepoet ikke kan nås, ingen publisering til et område som svarer uten innlogging, deploy-nøkkelen på disk, et annet repos mappe og linjen på forsiden, at hver publisering bare endrer og sletter sitt eget, også den første, før grenen finnes, og sammen med publiseringene slik de har vært på `releases/1.15`, i begge rekkefølger, jobbens sammendrag når publiseringen feiler, og at testene aldri venter på ekte), med `npm run test:tasks` (etter `npm run rush:update`: løsningsfilenes test trenger pakkene til `pp365-spfx-tasks`), som pull request-jobben i `ci-build-debug.yml` kjører etter byggingen.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#tilgjengelighet)

## ➤ Tilgjengelighet

Status for universell utforming per komponent, arbeidet i [#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788). Status per WCAG-kriterium, for kunder og anskaffelser, står i [Tilgjengelighet per WCAG-kriterium](tilgjengelighet-wcag.md). Målet er WCAG 2.1 nivå A og AA, og i tillegg fire kriterier fra WCAG 2.2: 2.4.11, 2.5.7, 2.5.8 og 3.3.7. Planen og rekkefølgen står i `docs/plans/universal-design-wcag.md`. Reglene for koden og fremgangsmåten står i skillen `pp365-a11y`.

### Slik leses tabellene

- **axe** er det axe fant i grunnlagsmålingen 14.10.2026: regelen og hvor mange elementer som brøt den. «Ingen» betyr at axe ikke fant noe. Det betyr ikke at komponenten er tilgjengelig, siden axe bare finner en del av det WCAG krever.
- **Gjennomgått** er datoen komponenten har vært gjennom alle sju stegene: axe, jest-axe, tastatur, skjermleser, visuelt, skjema og registrering.
- **Tastatur**, **Skjermleser**, **Visuelt** og **Skjema** fylles ut ved gjennomgangen: ✓ for bestått, ✗ for funn (se merknaden) og – når det ikke er relevant.
- **Merknad** sier hva som er rettet og hva som gjenstår, og hva jest-axe fant der komponenten har komponenttester.

### Grunnlagsmålingen

axe-core 4.13 gjennom `@axe-core/playwright` skannet hver PP365-webdel fra testkanalen på sidene røyktestene åpner, og flatene testene for tiltaksfeltet og «Hent dokumentmal» åpner. Reglene var WCAG 2.1 A og AA og WCAG 2.2 AA. Fluents fokusvakter (`i[data-tabster-dummy]`) er holdt utenfor. De flagges av `aria-hidden-focus`, men flytter fokus videre med en gang og er Fluents egne. Skanningen venter til Fluent er ferdig med å animere inn dialoger, paneler og menyer. Målt midt i animasjonen ga de kontrastfunn som ikke fantes, så flatene ble skannet på nytt samme dag.

Målingen er et øyeblikksbilde. Antallet varierer noe med hvor mye data som har lastet når skanningen går. Webdeler under folden, som Prosjektnyheter på prosjektets forside, monteres først når siden rulles og er ikke med. De skannes i sin egen gjennomgang.

Testene går i `e2e/tests/smoke/a11y-baseline.spec.ts`, `risk-action.spec.ts` og `document-template-dialog.spec.ts`. Hver skanning legger ved `axe-<komponent>.json` og en `a11y`-merknad i rapporten. En skanning feiler bare for komponenter som står i `A11Y_BLOCKING`.

### Nettlesertestene fra 19.10.2026

- **Blokkerende:** de 24 webdelene og flatene som var uten funn i CI-kjøringen 19.10.2026, og de 29 som var uten funn 21.10.2026, står i `A11Y_BLOCKING`. Et nytt alvorlig eller kritisk funn i dem stopper bygget, også før håndrunden er gjort.
- **Flatene:** `a11y-surfaces.spec.ts` åpner panelene, dialogene, menyene og popoverne ingen annen test åpner. Hver blir skannet, lukket med Escape, og testen sjekker at fokus går tilbake til det som åpnet den. Testen bare leser. Nettlesertestene for øyeblikksbildet, statusrapportens redigeringspanel, dialogen for å legge til underområder og detaljene i porteføljens tidslinje skanner også flatene de åpner.
- **Visuelt:** `a11y-visual.spec.ts` går gjennom de samme sidene som axe og legger ved målinger og bilder for håndrunden. Den feiler ingenting. Den måler
  - hva som blir bredere enn siden ved 320 px (datatabeller og tidslinjer er unntatt);
  - tekst som blir kuttet av med tekstavstanden fra 1.4.12;
  - og den tar bilder i kontrastmodus (`forced-colors`).
- **Sidene:** listen over sider ligger i `e2e/tests/fixtures/pages.ts`, og Dynamisk liste (`DynList.aspx` på huben) er med.

### Håndrundene 12.–15.11.2026

- **Slik ble det testet:** I Chrome på macOS mot testkanalen, runde for runde, uten skjermleser. Rundene og funnene står i testrepoet. Alt rundene fant, er rettet i 1.15.0 og kontrollert på nytt i nettleseren.
- **Tastatur, Visuelt og Skjema** er fylt ut fra rundene. ✓ betyr at runden ikke fant noe, eller at funnene er rettet og kontrollert på nytt.
- **Visuelt** dekker zoom 200 % (et vindu på 640 px), smal visning ved 320 px og tekstavstand. Kontrastmodus er vurdert ut fra bildene som nettlesertestene tar med `forced-colors`. Windows kontrasttemaer og fokusrammen der gjenstår.
- **Skjermleser** og **Gjennomgått** fylles ut når rundene med NVDA og VoiceOver er gjort. De pågår.
- **Ikke testet for hånd:**
  - Oppsett av prosjekt, som bare vises på et nytt område. Tastaturet i listene er rettet og testet i Jest.
  - Ressursallokering, fordi testmiljøet ikke har noen allokeringer.
  - Det som skriver til tenanten: kopiering av dokumentmaler, installasjon av malpakker, opplasting i Dynamisk liste og nye statusrapporter. Skjema er derfor ikke fylt ut for Prosjektstatus.
  - Det testdataene mangler: arkivstatus, trendikonene i gevinstoversikten, milepæler i tidslinjene og Planner-oppgaver i tiltakscellen. Statuskolonnen i porteføljeoversikten manglet data under håndrundene. Testhubens standardvisning har den fra 17.11.2026, og stripen er kontrollert i Chromium på dev-huben samme dag, men ikke i en full håndrunde (se raden for Porteføljeoversikt).

### shared-library

| Komponent | axe | Gjennomgått | Tastatur | Skjermleser | Visuelt | Skjema | Merknad |
|---|---|---|---|---|---|---|---|
| BasePanel | Ingen, i tiltakspanelet |  | ✓ |  | ✓ | – | jest-axe: ingen funn. Panelet heter det overskriften sier, også når toppen er skjult. Et panel som leses og ikke arbeides i, kan gjøre innholdet til en region som får fokus og kan rulles med tastaturet (`isBodyFocusable`); skjemapanelene har sine felt som stopp. Lukkes panelet med et klikk utenfor, går fokus tilbake til det som hadde fokus da panelet åpnet; før gikk det til toppen av siden (2.4.3, funnet på prosjektkortene 12.11.2026) |
| Toolbar | Ikke målt alene |  | ✓ |  | ✓ | – | jest-axe: ingen funn. En knapp uten tekst heter det beskrivelsen sier. Rettet: en deaktivert knapp kan fokuseres, så piltastene når den og beskrivelsen, som sier hvorfor, leses opp. Når et panel eller en dialog en knapp åpnet, lukkes, går fokus tilbake til knappen; et panel som åpnes fra tilstand, som filterpanelet, ga det før til toppen av siden. En knapp som åpner en meny, som visningsvelgeren, sa ikke at den åpner en meny eller om menyen er åpen, fordi attributtene havnet på boksen rundt knappen. Nå sier knappen det, og fokus går tilbake til den når et panel et menyvalg åpnet, lukkes, som visningsskjemaet (funnet av nettlesertesten for flatene, 19.10.2026). Når verktøylinjen smalner, er det søkefeltet som gir etter, og ingenting brytes. Først under 480 px, som ved 320 px, går knappene til neste linje. Før krympet knappene, og resten havnet utenfor webdelen (1.4.10, funnet av den visuelle nettlesertesten 20.10.2026). Nettlesertesten for listene sjekker at verktøylinjen holder seg på én linje ved 1440, 1024 og 768 px, og at ingenting går utenfor webdelen ved 320 px. En undermeny i en meny, som programmene i porteføljeoversiktens visningsmeny, åpnes nå fra et menyvalg. Utløseren var en verktøylinjeknapp inne i menyen, som axe fant som en meny uten de barna den skal ha (aria-required-children, kritisk, 21.10.2026). En verktøylinje uten søkefelt og uten visningsvelger brytes nå så snart knappene ikke får plass, ikke først under 480 px; statussidens gikk utenfor webdelen opp til om lag 1024 px (12.11.2026). |
| DataGridList | Se «Hent dokumentmal» |  | ✓ |  | ✓ | – | jest-axe: ingen funn, med sortering og avkrysning Funnet med NVDA (14.11.2026): Tab inn i listen landet på «Velg alle» i overskriften, neste Tab forlot listen, og radene ble bare nådd med piltastene. Nå går Tab inn i listen til første rad som kan endres (rader som står fast, `lockedItems`, hoppes over), og piltastene flytter mellom radene; ellers går Tab tilbake dit brukeren var (rettet i Jest med `pp365-jest-config/lib/tabsterLayout`). |
| FieldContainer og skjemafeltene | Ikke målt alene |  | ✓ |  | ✓ | ✓ | jest-axe: ingen funn, også med datovelgeren. Funnet i håndrunden på prosjektforsiden (12.11.2026): knappen som åpner en valgliste (`Combobox`), het «Open» på engelsk; nå «Vis alternativer» i alle valglistene (`getComboboxExpandIconProps`). Et klikk på etiketten til et taksonomifelt nådde ikke feltet, siden PnP-feltet hadde sin egen id; nå får feltet feltets id. Datofeltet var beskrevet av hjelpeteksten to ganger; nå én gang Funnet med NVDA (13.11.2026): et klikk på etiketten til et dato- eller valgfelt åpnet kalenderen eller listen, og kalenderen tok fokus. Nå gir etiketten bare fokus til feltet; avkrysningsbokser og brytere veksler som før (`focusWithoutOpening`). Taksonomifeltets knapp «Tag» (PnP) hadde ikke navn (button-name, kritisk); nå «Velg termer for …». Feltet var beskrevet bare av listen over valgte termer, ikke av hjelpeteksten; nå av begge (`useTaxonomyPickerAria`, en omvei rundt PnP). Knappen ved datofeltet som åpner kalenderen, het det samme som datoen som sto i feltet («15.10.2025»), og ingenting i et tomt felt, siden Fluent peker den på feltet; nå «Velg dato for …», og kalenderen heter «Kalender», ikke «Calendar» (14.11.2026). |
| CustomEditPanel | Ikke målt |  | ✓ |  | ✓ | ✓ | jest-axe: ingen funn. «Lagre» kan nås med tastaturet når påkrevde felt mangler, og grunnen leses opp. Før var knappen deaktivert, og grunnen stod bare i `title` |
| PeoplePicker | Ikke målt alene |  | ✓ |  | ✓ | ✓ | Rettet: bildet ved navnet er skjult for skjermlesere, så navnet leses én gang, ikke to. Fluent tegner en knapp som åpner forslagene, og ga den navn etter feltet på engelsk («Open …»). I et felt for én person som har én, uten felt å skrive i, fikk den ikke noe navn (aria-command-name, funnet av nettlesertesten i egenskapspanelet 19.10.2026). Nå heter den «Vis forslag», og i et fullt felt for én er den borte, siden den ikke har noe å vise (21.10.2026). Funnet med NVDA (13.11.2026): listen over valgte personer het bare «Valgte personer», og i et felt for én person som har én, var etiketten og hjelpeteksten ikke knyttet til noe. Nå heter listen etter feltet («Nytteeier, valgte personer») og beskrives av hjelpeteksten der feltet ikke har noe inndatafelt. |
| FilterPanel | Ikke målt |  | ✓ |  | ✓ | – | Rettet: seksjonstoppen er en knapp som sier om filteret er åpent |
| UserMessage | Ikke målt |  | ✓ |  | ✓ | – | Rettet: leses opp, siden hver React-rot nå har en `AriaLiveAnnouncer`. jest-axe: ingen funn |
| WebPartTitle | Ikke målt alene |  | ✓ |  | ✓ | – | Rettet: én overskrift, der det var to, og info-knappen heter «Informasjon om …» på norsk, der Fluent kalte den «information». En seksjon inne i en webdel får nivå 3 (`headingLevel={3}`) Overskriften hadde `title` lik teksten, så NVDA leste tittelen to ganger. Overskriften brytes og avkortes aldri, så `title` er fjernet (13.11.2026). |
| ConfirmDialog | Ikke målt |  | ✓ |  | ✓ | – | Rettet: dialogen beskrives av teksten sin, så spørsmålet leses opp når den åpnes, ikke bare tittelen. Fokus starter på svaret som ikke gjør noe («Avbryt»), ikke på «Slett» (3.3.4, 12.11.2026) Funnet med VoiceOver (14.11.2026): med fokus på første knapp leste skjermleseren «Avbryt, knapp» først, og spørsmålet bare ved å lese bakover. Nå åpner dialogen med fokus på seg selv, med synlig fokusramme: tittel og spørsmål leses først, Tab går til svarene, og Enter svarer ingenting (`useFocusContentOnOpen`). |
| OverflowTagMenu | Ikke målt |  | ✓ |  | ✓ | – | Rettet: taggene er en liste med tekst, der de var knapper som ikke gjorde noe, og `+n`-knappen sier hvor mange tagger den skjuler. En tagg som ikke får plass, slutter med «…» i stedet for å klippes; den ene taggen som alltid vises, ble klipt i en smal celle og med økt tekstavstand (1.4.12, 21.10.2026). Hele teksten står i `title` og leses av skjermlesere. Et verktøytips med hele teksten ble vurdert og valgt bort: «…» og `title` holder visningen lik den vi har. Funnet i håndrunden (12.11.2026): pil ned på `+n` åpnet ikke menyen, fordi taggruppens piltaster tok tastetrykket; nå åpner pil ned og pil opp menyen. Navnet begynner med det knappen viser: «+1 flere elementer» (2.5.3) |
| ItemColumn | Se porteføljeoversikten |  | ✓ |  | ✓ | – | Rettet: trendikonet har tekst, en lenke uten beskrivelse viser adressen (den var tom), filnavn er lenker, ikke knapper, og bildet ved et personnavn leses ikke opp i tillegg til navnet. Med aggregert oversikt: et trendikon med for svak farge (gull 1,25:1 og grønn 2,6:1 mot en markert rad, kravet er 3:1) får en kant i en mørkere tone av fargen (#a38a00 og #24a058), så fargen beholdes; rødt holder alene. Flere personer i én celle tar fokus, så verktøytipset med navnet vises for tastaturet også. Instrumentets måler har tekst («Siste måling 30, startverdi 10, målverdi 50»), og popoveren tar fokus når den åpnes, har navn etter indikatoren og leses opp med måling og enhet. Merket: målerens farger går fra rødt til grønt, med verdiene i tekst. Taggkolonnen holdt de siste 28 px av cellen fri, så en tagg som fikk plass i cellen rant ut av gruppen sin og kunne ikke få «…»; nå bruker taggene hele cellen (21.10.2026). |
| LoadingSkeleton | aria-progressbar-name 1, i ressursallokeringen |  | – |  | ✓ | – | Rettet: skjelettet heter «Laster...» |
| ProjectLogo og FileTypeIcon | Ikke målt alene |  | – |  | ✓ | – | jest-axe: ingen funn. Logoen og initialene har samme navn, og filtypeikonet er pynt (`alt=""`) ved filnavnet |
| Autocomplete og ColumnSearchPropertyField | Ikke målt |  | ✓ |  | ✓ | ✓ | Komponenttestene bruker en erstatning for Fluents kombinasjonsboks, så de skannes i nettleseren, med kolonneskjemaene |
| ProjectTimeline | Se tidslinjene |  | ✓ |  | ✓ | – | Rettet: elementene er knapper som åpnes med Enter eller mellomrom, milepælene har navn, og fokus går tilbake til elementet når detaljene lukkes med Escape. Rulleområdet kan nås med tastaturet og rulles med piltastene. Søylene fra tidslinjekonfigurasjonen tegnes i en lys tone av fargen, med kant i fargen (mørkere der den har under 3:1 mot de grå radene) og svart tekst, og milepælene får kant i en mørkere tone av sin egen farge. Standardfargene ga hvit tekst med 3,2–3,7:1, og standardgult hadde 1,6:1 mot hvitt. Ressursallokeringens søyler beholder fyllet sitt, med en kant i den fulle fargen (`edgeColor`), og teksten der er svart eller hvit etter kontrasten. Elementene blir litt mørkere under pekeren, ikke lysere. Selve tidslinjebiblioteket har ingen tastaturstøtte, så dette er lagt på der vi tegner elementene. Detaljene tar fokus når de åpnes og beskrives av innholdet; en milepæls eller fases detaljer har ingen lenker, så fokus ble på elementet bak, og en skjermleser hørte ikke at noe åpnet seg. Gjenstår: en liste som alternativ der tidslinjen ikke har en (egen sak). Dagens dato har etiketten «I dag» ved streken; før var den bare en farget strek (1.1.1, 1.4.1). Markøren for tidsforløp i prosjekttidslinjen er mørket til 3:1 mot de grå radene; den hadde 2,85:1 (1.4.11). Tidslinjens topp brytes først under 480 px, som ved 320 px. Funnet i håndrunden på prosjektets tidslinje (12.11.2026): Tab fra rulleområdet hoppet over elementene, og Shift+Tab gikk i ring mellom dem. Det er SharePoints egen Tab-håndtering (Tabster i sidens skript), som flytter fokus selv; nå tar tidslinjen Tab og Shift+Tab mellom rulleområdet og elementene, og fra det siste elementet videre til det som kommer etter (2.1.1, 2.4.3). «I dag» ble dekket av søylen til et prosjekt som pågår, og ligger nå over elementene. Månedene i toppen var engelske («May», «June»); nå skrives de på områdets språk (3.1.2) |

### ProjectWebParts

| Komponent | axe | Gjennomgått | Tastatur | Skjermleser | Visuelt | Skjema | Merknad |
|---|---|---|---|---|---|---|---|
| Prosjektinformasjon | Ingen |  | ✓ |  | ✓ | ✓ | Rettet: egenskapene er en beskrivelsesliste, så skjermleseren vet hvilken verdi som hører til hvilket navn, og en person leses én gang (bildet ved navnet leses ikke opp). Handlingene som går til en annen side (versjonshistorikk, administrer underområder) og de overordnede og underordnede prosjektene er lenker, ikke knapper, og prosjektene står i lister under overskrifter på nivå 3. Arkivstatusens popover holder fokus til den lukkes, og statusmerkene har ikke lenger oransje tekst (2:1). Lasteplassholderen og spinnerne i dialogene har navn. jest-axe: ingen funn. Funnet av nettlesertesten for flatene (19.10.2026): når panelet eller dialogen en handling åpnet, lukkes (alle egenskaper, rediger, gjør om til overordnet prosjekt, kjør oppsettveiviser), gikk fokus til toppen av siden. Nå går det tilbake til handlingen. Statusrapporten er en seksjon på nivå 3 under webdelens tittel; den var en overskrift på nivå 2. Arkivstatusens varselikon var CSS-oransje med 1,8:1 mot taggen. Statusen står som overskrift, men ikonet er nå Fluents oransje med 4,6:1 (1.4.11, gjennomgangen av faste farger 21.10.2026). Advarselen når porteføljeområdet ikke tar lagrede endringer, er en melding med årsaken, og den leses opp (4.1.3, #1794). Funnet i håndrunden på Windows (26.10.2026): ved 200 % zoom ble egenskapene i panelet for alle egenskaper høyere enn panelet, og de kunne bare rulles med mus, siden lukkeknappen var panelets eneste stopp (2.1.1). Panelet setter nå `isBodyFocusable`, som prosjektinformasjonspanelet: innholdet er et område med panelets tittel som navn, det tar fokus, og piltastene ruller det. Funnet i håndrunden på prosjektforsiden (12.11.2026): dialogene «Overordnet prosjekt» og «Kjør oppsettveiviser på nytt» ble ikke beskrevet av spørsmålet, så skjermleseren leste bare tittelen og «Avbryt», der fokus lander. Nå beskrives de av teksten sin, som bekreftelsesdialogen. «Gjør om til overordnet prosjekt» og «Kjør oppsettveiviser» åpner med fokus på dialogen, så tittel og spørsmål leses først, ikke «Avbryt» (14.11.2026). |
| Fasevelger | color-contrast 8–10, list 1 |  | ✓ |  | ✓ | ✓ | Rettet: fasene er en navngitt liste der hver fase er en knapp, og gjeldende fase er merket som gjeldende trinn. Popoveren holder fokus til den lukkes (Tab sendte fokus til toppen av siden og lot den stå åpen) og heter det fasen heter. Standardfasene er lyse med svart tekst, og gjeldende fase er mørk med hvit tekst, med minst 4,5:1 i ro og under pekeren (hvitt på de gamle fargene ga 1,7–2,7:1). Egne fasefarger (PhaseColor på termene) er kundens ansvar: koden velger svart eller hvit tekst etter kontrasten, men kan ikke gjøre en svak farge god nok. Knappen for å endre fase er fokuserbar også når den ikke kan brukes, så grunnen nås. I dialogen for faseskifte har kommentaren etikett, sjekkpunktene er trinn i stedet for faner uten funksjon, deaktiverte knapper kan nås med grunnen, Escape lukker, faseskiftet leses opp når det starter, og oppsummeringen har tekst for statusikonene og sier om en kommentar vises. Hjelpeteksten under kommentaren og grunnen på «Ikke relevant» og «Fortsatt åpen» sier hvor mange tegn kommentaren må ha; før sa de bare at den manglet, også når den var for kort (27.10.2026, #1792). Seksjonene i arkiveringen er knapper med fokusramme som sier hvilke elementer de viser; de var `div`-er som tok tastene selv (21.10.2026). jest-axe: ingen funn Advarselen når porteføljeområdet ikke tar en faseendring, er en melding med årsaken under fasene, og den leses opp (4.1.3, #1794). Funnet med NVDA og i Windows kontrasttema (13.11.2026): pilformene ble hvite eller svarte blokker, fasene hadde ingen kant, og gjeldende fase skilte seg bare ut med større tekst (1.4.1, 1.4.11). I kontrasttema har nå hver fase kant i temaets tekstfarge, pilene er borte, og gjeldende fase har temaets markeringsfarger. Faseskiftdialogen og fasens popover beskrives nå av undertittelen og bekreftelsesspørsmålet, og av fasens beskrivelse. Fasenavnet hadde `title` lik navnet, og undertittelen `title` lik teksten som ble vist, så NVDA leste dem to ganger; nå har bare en avkortet undertittel `title`, med hele teksten. Fasens popover åpnet med fokus på første lenke; nå med fokus på innholdet, så navnet og tekstene leses først, og faseskiftdialogen med fokus på seg selv (14.11.2026). |
| Prosjektstatus | Ingen |  | ✓ |  | ✓ |  | Rettet: hver seksjon har overskrift (nivå 3) under webdelens tittel, og rapportens tilstand («Publisert …») står som tekst ved tittelen i stedet for som en ekstra overskrift. Et statusikon som vises alene, heter seksjonen og statusen. Feltene i egenskapsseksjonen er en beskrivelsesliste, fanen for seksjoner uten plass heter «+n flere seksjoner», som begynner med det den viser, og det som får fokus i en seksjon holdes fri av de festede fanene. Deaktiverte knapper i verktøylinjen kan nås, så grunnen leses opp. Prosjektinformasjonens sammendrag viser ikoner som standard, som før: hvert ikon er navngitt med seksjon og status og har statusmerket, så valget oppfyller 1.4.1. Standarden ble snudd til full visning 16.10 og tilbake 21.10, da merket gjorde snuingen unødvendig. Hvert statusikon har et lite merke ved siden av, en hake, et varseltegn eller et kryss, så statusen ikke vises bare med farge (1.4.1, `StatusMark`, 20.10.2026). Egenskapsruten advarer derfor ikke lenger. Ikonene er 20 px i sammendraget og 40 px på statussiden, hele multipler av ikonenes rutenett, så de er skarpe også på vanlige skjermer. jest-axe: ingen funn. Kopier lenke i øyeblikksbildet er stedet fokus går tilbake til når kopi-dialogen lukkes; uten det gikk fokus til verktøylinjens knapp bak den åpne dialogen, og fullskjerm kunne ikke forlates (fanget av nettlesertestene i CI, 2026-10-19) Funnet av den visuelle nettlesertesten og rettet 21.10.2026: fanelisten var 64 px bredere enn webdelen i alle bredder, siden polstringen lå på listen Fluent måler, og «+n» havnet utenfor ved 320 px; sammendraget la statusikonene ved siden av prosjektinformasjonen også ved 320 px, så de fikk 16 px og havnet utenfor (1.4.10). Polstringen ligger nå rundt listen, og sammendraget stables under 480 px. Rammen rundt øyeblikksbildet ruller en høy rapport og kan nå nås med tastaturet, som et område med rapportens navn (2.1.1, axe-regelen scrollable-region-focusable). Funnet i håndrunden (12.11.2026): fra 481 til om lag 1024 px gikk rapportvelgeren og «Slett» utenfor webdelen, og under 480 px lå knappenes andre rad under fanene, siden kommandolinjen hadde fast høyde. Statusene i sammendraget sto ved siden av prosjektinformasjonen ned til 480 px, 124 px brede ved 640 px og 54 px ved 500 px, og ordene brakk bokstav for bokstav (1.4.10, 2.4.11). Nå brytes verktøylinjen så snart den ikke får plass, kommandolinjen vokser med den, og statusene legger seg under prosjektinformasjonen når de får mindre enn 400 px ved siden av. Kontrollert i nettleseren 13.11.2026: ved om lag 560 px sto statusene fortsatt i to kolonner på 205 px, og lange ord ble delt midt i («overskridels-er»). Nå står én status per linje der statusdelen er 520 px eller smalere, uansett vindu (en `@container`-regel), og lange ord deles med bindestrek etter sidens språk (`hyphens: auto`). |
| Prosjekttidslinje | color-contrast 2, scrollable-region-focusable 1 |  | ✓ |  | ✓ | – | Har en liste ved siden av, der en person nå leses én gang. Rettet i bibliotekets tidslinje: elementene kan åpnes med tastaturet, tidslinjen rulles med piltastene, og søylene, teksten og milepælene har nok kontrast |
| Risikomatrise | Ingen |  | ✓ |  | ✓ | – | Rettet: matrisen er en tabell for skjermlesere, med rad- og kolonneoverskrifter, så det høres hvor et element står. Elementene kan nås med tastaturet, som viser verktøytipset slik musen gjør, og har navn (nummer og tittel) og innholdet i verktøytipset som beskrivelse. Elementene for den visningen som ikke vises (før eller etter tiltak), er skjult og ikke bare gjennomsiktige, så skjermlesere leser ikke lenger begge. jest-axe: ingen funn. Funnet i håndrunden (12.11.2026): sonen til en celle ble vist bare med farge, og i kontrastmodus ble alle cellene hvite (1.4.1). Nå har hver celle sonen i tekst, som skjermleseren leser og verktøytipset viser: navnet konfigurasjonen gir cellen (`cellValue`), ellers «Nivå 2 av 4» etter fargens rekkefølge fra lav til høy sannsynlighet ganger konsekvens. Fargene beholdes i kontrastmodus. Kontrollert i nettleseren 13.11.2026: nivået ble fortsatt bare vist med farge, og cellene tar ikke fokus, så tastaturet nådde ikke verktøytipset. Nå viser hver celle nivået i øvre høyre hjørne («2», eller navnet konfigurasjonen gir), i svart eller hvitt etter fargen |
| Mulighetsmatrise | Ingen |  | ✓ |  | ✓ | – | Rettet: matrisen er en tabell for skjermlesere, med rad- og kolonneoverskrifter, så det høres hvor et element står. Elementene kan nås med tastaturet, som viser verktøytipset slik musen gjør, og har navn (nummer og tittel) og innholdet i verktøytipset som beskrivelse. Elementene for den visningen som ikke vises (før eller etter tiltak), er skjult og ikke bare gjennomsiktige, så skjermlesere leser ikke lenger begge. jest-axe: ingen funn. Funnet i håndrunden (12.11.2026): sonen til en celle ble vist bare med farge, og i kontrastmodus ble alle cellene hvite (1.4.1). Nå har hver celle sonen i tekst, som skjermleseren leser og verktøytipset viser: navnet konfigurasjonen gir cellen (`cellValue`), ellers «Nivå 2 av 4» etter fargens rekkefølge fra lav til høy sannsynlighet ganger konsekvens. Fargene beholdes i kontrastmodus. Kontrollert i nettleseren 13.11.2026: nivået ble fortsatt bare vist med farge, og cellene tar ikke fokus, så tastaturet nådde ikke verktøytipset. Nå viser hver celle nivået i øvre høyre hjørne («2», eller navnet konfigurasjonen gir), i svart eller hvitt etter fargen |
| Prosjektnyheter | Ikke målt |  | ✓ |  | ✓ | ✓ | Under folden. Rettet: nyhetene er en liste, «Vis flere» sier om flere vises og hvilken liste den åpner, og skillestreken mellom forfatter og dato leses ikke opp. Dialogen for ny nyhet sier fra når nyheten opprettes og når den er opprettet, og tittel og mal har ikke lenger faste id-er, så et klikk på etiketten flytter fokus til feltet og to webdeler på samme side ikke gir like id-er. jest-axe: ingen funn. Når dialogen lukkes, går fokus tilbake til «Opprett nyhetsartikkel»; før gikk det til toppen av siden (funnet av nettlesertesten for flatene, 19.10.2026). Funnet i håndrunden (12.11.2026): «Opprett» var deaktivert, så Tab hoppet over den, og den sa ikke hva den ventet på; nå kan den nås og sier om den venter på tittel, mal eller begge. Malfeltet viste feilmeldingen fra dialogen åpnet; nå først når feltet forlates uten mal |
| Dynamisk liste | Ikke målt |  | ✓ |  | ✓ | – | Siden er `DynList.aspx` på huben, og nettlesertestene skanner den fra 19.10.2026. Før det var axe bare kjørt i Jest. Rettet: fokus går til elementet som åpnes fra listen (overskriften) og til mappen som åpnes (gjeldende mappe i brødsmulestien), og tilbake til lenken man kom fra når man går tilbake; før falt fokus til toppen av siden. Verktøylinjen blir stående mens listen hentes på nytt, så fokus blir på oppdateringsknappen, og det leses opp når listen er oppdatert. Et søk eller filter leser opp hvor mange elementer som vises. Opplasting, nye dokumenter og sletting sier fra i en melding når de er gjort og når de feiler; før var de tause, og en feil havnet bare i konsollen. En feil ved henting vises som en melding på norsk («Feil»), ikke som «Error:». Eksportknappen heter «Eksporter 3 valgte elementer til Excel», ikke «3». Enkeltvisningen har elementets tittel som overskrift på nivå 3 (var nivå 1) og feltene som en beskrivelsesliste, og feltene får plass ved 320 px. Tittelens skjelett ved innlasting leses ikke opp to ganger, og ventesymbolet i dialogen for egne handlinger har navn. Kolonnetoppen har en meny som åpnes med høyreklikk, og med Shift+F10 eller menytasten fra tastaturet: «Sorter stigende», «Sorter synkende» og «Endre kolonnebredde», som lar piltastene endre bredden. Før stoppet høyreklikk nettleserens egen meny uten å åpne noe, menyen var halvferdig og tegnet ingen steder, og bredden kunne bare endres med mus (2.1.1, rettet 20.10.2026). Funnet i håndrunden (12.11.2026): kanten for kolonnebredde het «Resize column» og verdien «160 pixels», på engelsk; nå «Bredde på kolonnen …» og «… piksler», som i porteføljelistene (3.1.2, `nameColumnResizeHandle`) |
| Prosjektinformasjonspanel | Ikke målt |  | ✓ |  | ✓ | – | Åpnes fra prosjektkortene og porteføljelistene. Innholdet er Prosjektinformasjon i bibliotekets panel, og begge er gjennomgått; jest-axe finner ingenting i panelet, og nettlesertesten skanner det nå når et prosjektkort åpner det. Rettet: fokus går tilbake til knappen som åpnet panelet når det lukkes; før ble det liggende på toppen av siden, fordi panelet åpnes fra tilstand og Fluents skuff ikke hadde noe å gi fokus tilbake til. Knappen på kortet hadde samme tekst i `title` og i verktøytipset, så navnet ble lest to ganger; verktøytipset er navnet nå, og `title` er borte. Innholdet ruller, og uten noe som kan få fokus i det, kunne tastaturet ikke rulle det (axe: scrollable-region-focusable, i CI 2026-10-19); nå er innholdet en region med prosjektets navn som tar fokus |

### ProjectExtensions

| Komponent | axe | Gjennomgått | Tastatur | Skjermleser | Visuelt | Skjema | Merknad |
|---|---|---|---|---|---|---|---|
| Oppsett av prosjekt | Ikke målt |  |  |  |  |  | Vises bare på et nytt område, så axe er kjørt i Jest over dialogen, seksjonene, fremdriften og feildialogen. Rettet: valget mellom mal og ingen mal har navn; hver seksjon er fanepanelet til fanen sin, og en fane med tall sier hva tallet er («Prosjekttillegg, 2 valgt»); søkefeltene har navn, ikke bare plassholder, og et søk leser opp hvor mange som vises; antall valgte er en status som leses opp når det endres, ikke en deaktivert knapp; låsen på et tillegg som ikke kan velges bort, har navn. Det leses opp når en skymal hentes og når den er klar. Fremdriften leser opp hvert steg når det starter; knappen for avansert logg sier om loggen vises; hvert steg i loggen har navn med status («fullført», «feilet» …) og antall loggføringer, som før bare ikon og farge viste; hver loggføring har nivået sitt i ord, og loggen kan nås med tastaturet for å rulle. Statusikonene har Fluents farger (advarselen hadde 1,9:1), og «Venter» har 4,5:1 (hadde 3,5:1). En skjult melding ble lest opp likevel («Prosjektdata funnet» på alle oppsett, og stakken i feildialogen); de vises nå bare når de gjelder. En fane uten noe å velge (ingen tillegg eller standardinnhold) var deaktivert, med grunnen bare i et verktøytips tastaturet ikke nådde. Nå kan den velges, og panelet sier hvorfor det er tomt (rettet 20.10.2026) Advarselen om manglende skrivetilgang til porteføljeområdet står i dialogen, og den når oppsettet er ferdig, leses opp (4.1.3, #1794). Dialogene for oppsett, fremdrift og feil var 850 px brede også i et smalere vindu; nå er de aldri bredere enn vinduet (1.4.10, 12.11.2026). Funnet med NVDA (14.11.2026): i «Standardinnhold» nådde ikke Tab innholdet i listen; nå går Tab fra søkefeltet til første element som kan velges, forbi det malen krever, og piltastene går mellom elementene. Gjelder også «Prosjekttillegg». Bare testet i Jest, siden oppsettet krever et nytt område. |
| Oppgradering av prosjekt | Ingen grensesnitt |  | – | – | – | – | Utvidelsen gjør ingenting på siden (`onInit` returnerer med en gang); oppgraderingen kjøres fra installasjonsskriptet. Ingenting å gjennomgå |
| Hent dokumentmal | Velg maler: target-size 2. Målmappe: target-size 3 |  | ✓ |  | ✓ | ✓ | Rettet: mappenavnene i listene er minst 24 px høye (`target-size`: de var 16 px tekst ved siden av radens avkrysning), og mappestien har navn («Mappenavigasjon»). Åpnes en mappe, går fokus til mappen i stien; går man opp, går det til lenken for mappen man forlot; før falt fokus til toppen av siden. Overskriften på hver kopi er en knapp som sier om feltene vises (var et klikkbart `div` tastaturet ikke nådde), og et klikk på merkelappen «Filnavn» eller «Tittel» gir feltet fokus. Kopieringen leser opp hver fil når den kopieres. Å bytte bibliotek i målmappetrinnet gir fokus til biblioteket i stien, slik en åpnet mappe gjør. Det ble merket som en mangel 16.10, men en test 20.10 viste at det virker, og testen står nå som vern. Kjørt fra «Mer» i kommandolinjen åpnes dialogen først når menyen er lukket, så SharePoint ikke skjuler den for skjermlesere, og fokus går tilbake til kommandoen når den lukkes, som i Malpakkekatalog (rettet 21.10.2026). Funnet i håndrunden (12.11.2026): dialogen var 850 px bred også i et smalere vindu, og ved 640 px lå lukkeknappen og «Velg» utenfor, mens fokus startet på den skjulte «Lukk» (1.4.10). Nå er den aldri bredere enn vinduet. Et langt mappenavn ble kuttet midt i en bokstav med tekstavstanden i 1.4.12; nå slutter det med «…», og hele navnet står i `title` |
| Planner-tiltak | Ingen, i cellen, menyen, panelet og migreringsdialogen |  | ✓ |  | ✓ | ✓ | Rettet: en risiko uten tiltak viste en melding som ble lest opp i hver rad i listen; nå er det en knapp med samme utseende. Planner-oppgavene er en liste, og en fullført oppgave sier det i navnet (var bare gjennomstreket). Popoverne for tiltakene og for en oppgave holder fokus mens de er åpne, og har navn; personene i en oppgave leses én gang, egenskapene er en beskrivelsesliste, og «Åpne i Planner» er en lenke. Den skjulte meldingen om siste synkronisering ble lest opp; den vises nå bare når den gjelder. Synkronisering, nytt tiltak og migrering sier fra når de er gjort, og viser feilen når de ikke blir det (før var de tause, og en feil ble ikke fanget). Under migreringen blir knappene stående, så fokus blir der, og fremdriftslinjen har navn fra teksten under seg, én gang (som feltmelding var teksten også beskrivelsen, og ble lest to ganger; 21.10.2026). «Administrer» vises når tastaturet når den, og alltid på berøringsskjerm (var 0,2 i opasitet, 1,3:1). Funnet i håndrunden (12.11.2026): Enter på knappen i cellen åpnet SharePoints visningsskjema, og mellomrom merket raden, fordi tastetrykket gikk videre til listens rad; nå blir Enter og mellomrom i cellen (2.1.1). «Lagre» i «Legg til nytt tiltak» var deaktivert og sa ikke at den ventet på tittel; nå kan den nås og sier det Popoveren med tiltakene og forhåndsvisningen av en oppgave åpner med fokus på innholdet, ikke på første knapp eller lenke (14.11.2026). |

### PortfolioWebParts

| Komponent | axe | Gjennomgått | Tastatur | Skjermleser | Visuelt | Skjema | Merknad |
|---|---|---|---|---|---|---|---|
| Prosjektutlisting | aria-roles 36 (kritisk), link-name 5–7 |  | ✓ |  | ✓ | – | Rettet: avatarene fikk feltets interne navn som ARIA-rolle (`role="GtProjectManager"`, de 36 kritiske); nå er de bilder med navn og rolle («Prosjektleder: Kari Nordmann») på kortene, og skjult ved navnet i listevisningen. Lenken til prosjektet på kortet har navn (logoen er tom mens den lastes, de 5–7 `link-name`), og ved siden av tittellenken er den bare for musen. Fasemerket og prosjekttypen er bilder med navn (typen var en knapp som ikke gjorde noe, fasen bare en bokstav); knappen for prosjektinformasjon leses én gang. Hurtigmenyen var lenker inni menyvalg, som tastaturet ikke nådde; nå er menyvalgene lenkene. Fanen for flere utvalg heter «+3 flere utvalg», som begynner med det den viser (ikke bare «+3»), prosjektene er utvalgsfanens panel, visningsknappen heter «Kort, visningsmodus», og et søk leser opp hvor mange som vises. Kortene ble laget på nytt ved hver endring i listen, så fokus mistet knappen den kom fra (rettet med prosjektinformasjonspanelet). Personene, fasen og typen på kortet viste teksten bare i et verktøytips; de tar nå fokus, så tipset vises for tastaturet også (rettet med aggregert oversikt). Søkefeltet gir etter når listen smalner, og først under 480 px går verktøylinjen under det (1.4.10). Lange prosjektnavn på kortene ble kuttet med økt tekstavstand, og et navn med ett langt ord ble kuttet også uten (1.4.12, funnet av den visuelle nettlesertesten 20.10.2026). Rettet 21.10.2026: navnet står i et eget element i logofeltet, et langt ord brytes, og et langt navn slutter med «…» etter fire linjer. Hele navnet står i `title` |
| Siste prosjekter | Ingen |  | ✓ |  | ✓ | – | Rettet: prosjektene er en liste navngitt etter webdelens tittel, logoen ved lenken leses ikke opp (prosjektet ble lest to ganger), og «Vis flere» sier om flere vises |
| Porteføljeoversikt | Ingen |  | ✓ |  | ✓ | ✓ | Del 1 rettet: en kolonnetopp sier at den åpner en meny, og fokus går tilbake til den når menyen eller et panel den åpnet lukkes; en gruppe sier at den spenner over raden, og knappen for alle grupper leses én gang. Antall treff («Viser 10 av 42») leses opp når søk, filter eller lasting endrer det. I «Vis eller skjul kolonner» viser raden fokus, flytteknappene vises når fokus er i raden (før bare under musen, så tastaturet nådde dem ikke), heter etter kolonnen («Flytt Tittel opp»), er fokuserbare med grunnen når flyttet ikke kan gjøres, og leser opp hvor kolonnen havnet; dra med tastaturet har instruksjoner og kunngjøringer på norsk (biblioteket sa dem på engelsk). Del 2 rettet: visnings- og porteføljevelgeren heter etter hva de velger, ikke bare etter valget («Alle prosjekter, Porteføljevisninger»). Advarselen om at en standardvisning alt er satt, ble lest opp hver gang visningsskjemaet åpnet, også for en personlig visning, hvor feltet er skjult; nå vises den bare med feltet. Kolonneskjemaet: hvert felt har merkelapp og beskrivelse, de påkrevde er merket, og en lagringsfeil vises og leses opp; ingenting å rette. Funnet i CI-skanningen 2026-10-19: statusrapportkolonnen var en knapp uten navn i hver rad (aria-command-name 42, alvorlig), og en tom knapp for prosjekter uten rapport; den fikk så navn etter hver seksjons status, og en rad uten rapport viste ingenting (til 16.11.2026, se under). «Status rapportert» i popoveren var hardkodet. «Slett» i kolonneskjemaet er stedet fokus går tilbake til når bekreftelsen lukkes (ellers kolonnetoppen bak panelet). Visningsskjemaet gir fokus tilbake til visningsvelgeren (rettet i Toolbar). Statusikonene i cellen viste status bare med farge, og teksten kom først ved peker eller fokus (1.4.1). Fra 20.10 til 16.11.2026 hadde hvert ikon et lite merke ved siden av: en hake, et varseltegn eller et kryss etter fargen, eller statusverdiens eget ikon i Prosjektkolonnekonfigurasjon. «Lagre» i kolonne- og visningsskjemaet kan nås med tastaturet når skjemaet ikke er ferdig, og sier hva som mangler. Søkespørringen i visningsskjemaet er merket som påkrevd, slik lagringen krever. Feltene som ikke kan endres for en eksisterende kolonne, er skrivebeskyttet og sier hvorfor; de var deaktivert uten grunn (rettet 20.10.2026) Listetoppen her og i aggregert oversikt har søkefeltet ved siden av verktøylinjen, ikke i den. Søkefeltet gir nå etter også her, og under 480 px går verktøylinjen under det. Ved 320 px var verktøylinjen klemt til 14 px og gikk utenfor webdelen (1.4.10, funnet av nettlesertesten for listene etter utrullingen 21.10.2026). «Vis eller skjul kolonner»: hver rad var dra-håndtak og dermed en knapp, med avkrysningsboksen og flytteknappene inni seg (nested-interactive, alvorlig, 12 rader, CI 21.10.2026). Raden dras nå bare med mus, og tastaturet flytter med flytteknappene, som sier hvor kolonnen havnet. Dra med mellomrom og piltaster er dermed borte, sammen med instruksjonene for det. Kolonnebredden kunne bare endres ved å dra i kanten av kolonnetoppen (2.1.1): kolonnemenyen har nå «Endre kolonnebredde», som setter fokus på kanten, og piltastene endrer bredden; Enter eller Escape gir fokus tilbake til kolonnetoppen. Kanten het «Resize column» og verdien «… pixels», på engelsk; nå «Bredde på kolonnen …» og «… piksler» (rettet 12.11.2026). 2.5.7 (bør) gjenstår: bredden endres fortsatt bare ved å dra eller med tastaturet. Funnet i håndrunden (12.11.2026): søkefeltet i den kompakte listetoppen het «Søk...» mens det viste «Søk i Alle prosjekter...», og tømmeknappen het «clear»; nå heter feltet det det viser, og knappen «Tøm søket». «Vis eller skjul kolonner» het «BrukTilbakestill rekkefølge», siden knappene sto i overskriften, og tittelen var en overskrift nummer to i panelet; nå er tittelen panelets overskrift og knappene står under den (`headerActions` i BasePanel). En flytteknapp mistet fokus når raden ble flyttet, og fokus havnet bak panelet; nå beholder den fokus, eller den andre knappen der raden ikke kan flyttes lenger. Flere personer i en celle: navnet i verktøytipset ble skjult fordi cellen klipper innholdet; nå plasseres tipset uten den klippingen Tømmeknappen i «Visningsmodus» i kolonneskjemaet het «Clear selection», Fluents engelske navn; nå «Fjern valget», i alle våre nedtrekkslister (`getDropdownClearButtonProps`, 13.11.2026). Statusrapportkolonnen er bygd om (16.11.2026). Hver statusseksjon er en lys flis på fast plass i raden, i statusseksjonenes rekkefølge (`GtSortOrder`); «Overordnet status» er ingen flis, men står over seksjonene i detaljene. Forkortelser på to bokstaver i kolonnetoppen viser hvilken seksjon hver plass er. De er skjult for skjermlesere, som får seksjonsnavnene i knappens beskrivelse. Formen på flisen sier statusen, ikke fargen alene: statusverdiens eget ikon, ellers en hake, et varseltegn eller et kryss etter fargen, eller en nøytral form for andre farger. Verdier i samme farge deler form, med mindre en av dem har eget ikon. Ulike farger som kan leses, får ulik form i en seksjon så lenge en av fargetonens former eller de nøytrale formene er ledig; først når alle er tatt, deler en farge form med en annen. Et eget ikon brukes bare for én farge, fargen til den første verdien som har ikonet; en verdi i en annen farge med samme ikon tegnes etter fargen. Tegnes et eget ikon som et av ikonene formene tegnes med (som `Warning` eller `Checkmark`), også under et UI Fabric-navn som `Asterisk`, som tegnes som `Warning`, holder det av den formen, så ingen farge tegnes med den så lenge en annen form er ledig; et ikon fra UI Fabrics ikonfont som bare ligner en form (som `Cancel` eller `Accept`), holder ikke av noe. En verdi uten oppsett får «?», og det gjør også en verdi som tegnes etter fargen når fargen ikke kan leses, verken som hex, `rgb()` eller et fargenavn fra CSS (fra 17.11.2026; før ga også et fargenavn som `green` «?»). En tom verdi får en stiplet flis med en strek (1.4.1). En flis i farge har formen i en mørk tone av fargen med minst 4,5:1 mot flisen, uansett radens bakgrunn og områdets tema (1.4.11). Stripen er én knapp med dato og telling i navnet («Statusrapport 3. nov. 2026: 1 rød, 4 gule, 3 grønne»), beskrevet av hver seksjon med verdien, og den sier at den åpner en dialog, og at den er utvidet bare mens dialogen er åpen, ikke under forhåndsvisningen (4.1.2). Klikk, Enter eller mellomrom åpner rapporten som en dialog som tar fokus, holder det og gir det tilbake til stripen når den lukkes med Escape eller «Lukk» (2.4.3). Dialogen heter prosjektet og «Status rapportert …», og har overordnet status, seksjonene med kommentarene som en beskrivelsesliste og lenken «Åpne statusrapporten». Når pekeren har hvilt et halvt sekund på stripen, åpnes en forhåndsvisning. Den tar ikke fokus og holdes åpen under pekeren. Escape lukker den der fokus står, med mindre noe annet bruker tasten først: en åpen meny eller et panel lukkes da først (1.4.13). Innstillingen «Vis detaljer når pekeren hviler på stripen» på kolonnen slår den av. Fokusrammen ligger innenfor cellen (2.4.7), og stripen holdes fri av den festede kolonnetoppen (2.4.11). «Ingen publisert rapport» vises bare når kolonnens data er hentet og raden hører til huben, også i en sammenslått visning; ellers er cellen tom, og det er den også for en rapport uten seksjoner å vise, der stripen ville vært en tom knapp (2.5.8). Kolonnen viser den siste rapporten SharePoint-søket har indeksert, så en rapport som nettopp er publisert, også et prosjekts første, vises først etter neste indeksering; til da viser cellen forrige rapport eller «Ingen publisert rapport». Datoen er publiseringsdatoen i områdets tidssone og vises ved siden av stripen bare der den får plass hel, i alle skrifter og språk og også med tekstavstanden i 1.4.12, uansett hvor mange seksjoner stripen har. Regelen er prøvd i Chromium, først på en side som etterligner cellen (16.11.2026) og så på dev-huben (17.11.2026). Der ble en dato som ikke fikk plass, kuttet i stedet for skjult: cellen arver `white-space: nowrap` fra Fluents `TableCellLayout`, så linjen kunne ikke brytes før datoen. Datoboksen har nå `white-space: normal`, og med boksen smalnet til 60 px ble ingen dato kuttet, med og uten tekstavstanden. Med tekstavstanden tar «28. sep. 2025» 92 px i Segoe UI. Kontrollert i Chromium på dev-huben 17.11.2026 (visningen «Porteføljestatus», 44 rapporter): forkortelsene står midt over flisene, stripen er 24 px høy, og kolonnetoppen med forkortelsene er 39 px, under de 48 px avstanden regner med. Forhåndsvisningen lar fokus og `aria-expanded` være og lukkes med Escape. Dialogen tar fokus og holder Tab og Shift+Tab inne, også med SharePoints egen Tab-håndtering, og Escape og «Lukk» gir fokus tilbake til stripen med fokusrammen hel inne i cellen. Nettlesertesten for flatene åpner rapporten med Enter og sjekker fokus, Tab og Shift+Tab, at Escape og «Lukk» gir fokus tilbake til stripen, og at forhåndsvisningen lar fokus være og lukkes med Escape, men bare der visningen har kolonnen og rapporter. Testhubens standardvisning «Alle prosjekter» har hatt kolonnen siden 17.11.2026, og 13 av radene har en rapport. Gjenstår: rundene med NVDA og VoiceOver; om fokus går tilbake til stripen i Safari; datoen i Safari og Firefox (`1lh`); flaten (`StatusReportPopover`) inn i `A11Y_BLOCKING` etter en ren kjøring; og tittelcellen som radoverskrift (`rowheader`). |
| Aggregert oversikt | Ingen |  | ✓ |  | ✓ | ✓ | Rettet: visningsvelgeren heter etter hva den velger («Alle prosjekter, Porteføljevisninger»). Listen, kolonnetoppene, antall treff og «Vis eller skjul kolonner» deles med porteføljeoversikten og ble rettet der, cellene (trend, personer, instrument) under ItemColumn. Kolonne- og visningsskjemaet: hvert felt har merkelapp og beskrivelse, de påkrevde er merket, og en lagringsfeil leses opp; ingenting å rette. Kategori og nivå var deaktiverte felt, og «Slett» var deaktivert for tittelkolonnen uten at grunnen stod. Nå er kategori og nivå skrivebeskyttet og sier at de kommer fra datakilden, og «Slett» og «Lagre» kan nås med tastaturet og sier hvorfor de ikke kan brukes (rettet 20.10.2026). «Slett» i kolonneskjemaet er stedet fokus går tilbake til når bekreftelsen lukkes. Kolonnebredden kan endres med tastaturet fra kolonnemenyen, som i porteføljeoversikten (12.11.2026). |
| Prosjekttidslinje (portefølje) | color-contrast 8, scrollable-region-focusable 1 |  | ✓ |  | ✓ | – | Ingen liste ved siden av (egen sak). Rettet i bibliotekets tidslinje: elementene kan åpnes med tastaturet, tidslinjen rulles med piltastene, og søylene, teksten og milepælene har nok kontrast. Med porteføljetidslinjen: detaljene tar fokus når de åpnes, og filterknappen får fokus tilbake når filterpanelet lukkes (i biblioteket, så alle tidslinjene og verktøylinjene har det). Webdelen har ellers ingenting eget. Dagens dato har etiketten «I dag» (rettet 21.10.2026). Merket: prosjektnavnene viser to verktøytips under pekeren (`title` og Fluents) |
| Ressursallokering | aria-progressbar-name 1 |  |  |  |  | – | Ingen liste ved siden av (egen sak). Rettet i bibliotekets tidslinje: elementene kan åpnes med tastaturet, tidslinjen rulles med piltastene, og teksten har nok kontrast. Med PortfolioWebParts: søylene blekner med allokeringen (ved 30 % 1,3:1 mot de grå radene, kravet er 3:1) og har nå en kant i den fulle fargen, gjort mørkere der den står for svakt (standardgrønt og -blått holder alene), så hele søylen synes; fyllet viser fortsatt andelen, som også står i teksten. Skjelettet har navn (rettet i slice 1), og detaljene og filterpanelet tar og gir tilbake fokus som i porteføljetidslinjen |
| Idémodul | Ingen |  | ✓ |  | ✓ | – | Rettet: menyknappen het «NavigationMenu» og «Navigation» (hardkodet engelsk, to verktøytips i hverandre); nå heter den «Navigasjonsmeny», sier om menyen er åpen, og når menyen åpnes eller lukkes, går fokus til knappen som tar dens plass (før falt det til toppen av siden). Fasestolpen var faner som ikke gjorde noe, de andre fasene deaktiverte (1,9:1) og pilene mellom dem navnløse faner; nå er den en ordnet liste med gjeldende fase markert, de andre i lesbar grå (6,2:1), og tre fasenavn som var hardkodet, kommer fra tekstene. Idéens tittel er en h2 under sidens tittel (var h1), «Status» en h3 fra tekstene, og tittelen «Ingen idé funnet» kommer fra tekstene. Feltene er en beskrivelsesliste; en person leses én gang, og påloggingsnavnet ble ikke lenger id på personen. Oversikten er aggregert oversikt (rettet der) Ved 320 px tok menyen, 340 px, hele bredden, og listen over idéer fikk 0 px (1.4.10, funnet av den visuelle nettlesertesten). Under 480 px starter menyen lukket og lukkes når en idé eller oversikten velges, med fokus på menyknappen ved innholdet (21.10.2026). Menyen lukkes også når vinduet blir smalt etter at siden er lastet, som ved zoom; den visuelle testen fant den åpen ved 320 px etter å ha lastet siden bredt (21.10.2026). Funnet i håndrunden (12.11.2026): ved 320 px ble idéen 514 px bred i et område på 305 px, fordi feltene hadde kolonner på minst 450 px, og fasestolpen, tittelen og teksten måtte rulles sidelengs (1.4.10). Nå er idéen aldri bredere enn området, og en lang tittel brytes |
| Prosjektkort | Ikke målt |  | ✓ |  | ✓ | – | Samme kort som i Prosjektutlisting, rettet der: personene, fasen, prosjekttypen, knappen for prosjektinformasjon og hurtigmenyen. Fokus går tilbake til knappen når panelet lukkes, og personene, fasen og typen tar fokus, så verktøytipsene vises for tastaturet (rettet med aggregert oversikt). Webdelen har ellers ingenting eget. Den viste ingenting mens den lastet, og ingenting når hentingen feilet, fordi feilen ikke ble fanget. Nå viser den et skjelett med navn mens den laster, og en melding når hentingen feiler (rettet 20.10.2026) |

### PortfolioExtensions

| Komponent | axe | Gjennomgått | Tastatur | Skjermleser | Visuelt | Skjema | Merknad |
|---|---|---|---|---|---|---|---|
| Bunntekst | Ikke målt |  | ✓ |  | ✓ | – | Rettet: minimert var bunnteksten usynlig og 12 px høy også når tastaturet var i den; den vises nå når fokus er i den. Assistentens skuff hadde rollen «panel», som ikke finnes; nå er den en dialog med navn, knappene i toppen har navn (bare `title` før), innstillingene er en lenke for administratorer (en deaktivert knapp for andre, uten grunn), og fokus går tilbake til assistentknappen når skuffen lukkes. Områdeinnstillinger, områdeinnhold, konfigurasjonen, installasjonsloggen, GitHub-lenkene, de nyttige lenkene og hjelpens lenke åpnet sider med `window.open` fra knapper; nå er de lenker. Menyknappen i områdeinnstillinger het det samme som innstillingene; nå «Flere valg for området». Lenken til lenkelisten lå i et verktøytips tastaturet ikke nådde; nå er den nederst i menyen. Favorittprosjektene og installasjonen holder fokus mens de er åpne, og har navn. Hjelpen har tittel og lukkeknapp (dialogen hadde ingen navn), hver fane er knyttet til innholdet sitt, og hjelpeknappen kan fokuseres når det ikke finnes hjelp, så grunnen leses. Versjonsikonet for en eldre GitHub-versjon var oransje 2:1, nå 5,1:1, og nyhetene i versjonen er et navngitt område. «Nyttige lenker» åpnet på en spinner uten noe som kunne få fokus. Fokus ble derfor stående på knappen utenfor menyen: piltastene nådde ikke lenkene, og Escape lukket ikke menyen (funnet av nettlesertesten for flatene, 19.10.2026). Nå får den første lenken fokus når lenkene er lastet. På listesider ble bunnteksten som regel ikke vist. Den ble bare tegnet ved SharePoints navigasjonshendelse, og der definerer SharePoint ofte plassholderne først etter at bunnteksten har startet. Nå tegnes den når den har startet, når SharePoints plassholdere endres og ved hver navigasjon (rettet 20.10.2026) Ved 320 px var knappene i bunnteksten til sammen 750 px brede og havnet utenfor (1.4.10). Under 480 px brytes de over flere linjer, og bunnteksten ligger under siden i stedet for over den, så den ikke dekker slutten av innholdet (2.4.11). Lenkene i versjonsnotatene er understreket, ikke bare farget (1.4.1, axe-regelen link-in-text-block, 21.10.2026). Funnet i håndrunden (12.11.2026): fra 481 til om lag 950 px sto bunnteksten på én linje, og høyre del lå utenfor siden. Nå er den i sidens flyt og brytes så snart den ikke får plass; bare den minimerte bunnteksten ligger over siden. «Siste installasjon» ble 535 px bred i en flate på 400 px på grunn av en lang kommando i versjonsnotatene; nå holder innholdet seg innenfor, og GitHubs «[!NOTE]» vises ikke lenger som tekst. Holdt innenfor flaten rullet kodeblokken med kommandoen sideveis, og tastaturet nådde den ikke (axe-regelen scrollable-region-focusable, funnet av nettlesertesten for flatene, 13.11.2026). Nå brytes linjene i kodeblokken. Innstillingsikonet i assistenten var grått på fargeovergangen (2,8:1 og 1,6:1) og er nå hvitt (1.4.11). Ikke gjort: en mer kompakt bunntekst under 480 px |
| Idéregistrering | Ikke målt |  |  |  |  |  | Ikke gjennomgått: utvidelsen skal fases ut (avgjort 2026-10-19) |
| Idébehandling | Ikke målt |  |  |  |  |  | Ikke gjennomgått: utvidelsen skal fases ut (avgjort 2026-10-19) |
| Idé – prosjektdata | Ikke målt |  |  |  |  |  | Ikke gjennomgått: utvidelsen skal fases ut (avgjort 2026-10-19) |
| Malpakkekatalog | Ikke målt |  | ✓ |  | ✓ | – | Rettet: et pakkekort var et listeelement med `aria-selected` (ikke tillatt) som kunne velges; nå er cellen listeelementet og kortet en knapp med pakkens navn, den valgte markert som gjeldende. Søk og filtre var en verktøylinje (som lover ett stopp og piltaster) og er nå et søkeområde med navn; visningsknappene er en gruppe som heter «Visning» (het «Rutenett»). Fokus gikk til detaljrutens ramme, uten navn og uten fokusramme; nå går det til pakkenavnet, som er en overskrift. Handlingene kan fokuseres når de ikke kan brukes (grunnen leses) og mens de kjører. For en pakke som krever en nyere versjon, er grunnen importknappens beskrivelse; den sto bare i meldingen over knappene (21.10.2026). Installasjonen tar fokus når den erstatter detaljene, og gir det tilbake når den lukkes; fremdriftslinjen og hvert trinns status har navn, loggknappen sier om loggen er åpen, og hvert trinn leses opp når det starter. Meldingene går gjennom rotens kunngjører fra `renderReact`; en ekstra kunngjører lagt inn 19.10 er fjernet 21.10.2026, siden roten har én. Lukkeknappen het to ting; nå én. Når katalogen lukkes, går fokus tilbake til knappen i SharePoints kommandolinje. Åpnet fra «Mer» i kommandolinjen var katalogen skjult for skjermlesere. SharePoints egen fokusstyring (Tabster i listesidens kode) satte `aria-hidden="true"` på den mens menyen lukket seg, og tok det aldri bort. Fokus gikk også tilbake til menyvalget, som da var borte (funnet av nettlesertesten for flatene, 19.10.2026). Nå åpnes katalogen først når menyen er lukket, og fokus går tilbake til «Mer». Bekreftes av nettlesertesten etter utrulling. Forhåndsvisningen av en fil og listen over konflikter i kompatibilitetssjekken rulles i egne bokser uten noe som tar fokus, så tastaturet kunne ikke rulle dem (2.1.1, funnet 4.11.2026 da panelet for alle egenskaper i `Prosjektinformasjon` ble rettet). Nå tar boksene fokus: koden er et område med filens navn, og listen heter «Konflikter». Funnet i håndrunden (12.11.2026): under 720 px skulle katalogen ha én kolonne, men regelen tapte for kolonnene i den nestede regelen, og listen krympet til 75 px ved 560 px og 15 px ved 500 px ved siden av en tom kolonne på 420 px (1.4.10). Nå har listen hele bredden der Kompatibilitetssjekken åpner med fokus på dialogen, beskrevet av innledningen, ikke på «Avbryt» (14.11.2026). |

### ProgramWebParts

| Komponent | axe | Gjennomgått | Tastatur | Skjermleser | Visuelt | Skjema | Merknad |
|---|---|---|---|---|---|---|---|
| Administrasjon av underområder | Ingen |  | ✓ |  | ✓ | – | Rettet: søkefeltene (på siden og i dialogen) hadde bare plassholdertekst; nå har de navn. Logoen ved prosjektnavnet het «Logo for prosjekt: …», så prosjektet ble lest to ganger; den er skjult. Dialogen for å legge til hadde en overskrift inni tittelen, som selv er en overskrift. Listen er porteføljeoversiktens (rettet der), og kommandoene den delte verktøylinjen, som gir fokus tilbake fra dialogen. Tømmeknappen i søkefeltene het «clear» på engelsk (gjaldt alle søkefelt); nå «Tøm søket». En feil når prosjekter legges til, ble ikke fanget og ikke vist. Nå blir dialogen stående med feilen. «Legg til» kan nås med tastaturet før et prosjekt er valgt, og sier hva den trenger (rettet 20.10.2026) Søkefeltet holdt sine 420 px, og kommandoene gikk utenfor allerede ved 768 px. Nå gir søkefeltet etter, og under 480 px ligger det over kommandoene (1.4.10, funnet av den visuelle nettlesertesten, rettet 21.10.2026). |
| Innholdsaggregering for program | Ingen |  | ✓ |  | ✓ | – | Webdelen tegner porteføljens aggregering, og programmodusen endrer bare dataene: rettet med aggregert oversikt, ingenting eget |
| Oversikt over underområder | aria-command-name 24 |  | ✓ |  | ✓ | – | Kommandoer uten navn. Grunnlinjens 24 kommandoer uten navn finnes ikke i CI-skanningen 2026-10-19. Webdelen tegner porteføljeoversikten og har dens rettinger. Statusrapportkolonnen henter ingen data i programmet, så cellene i den er tomme |
| Tidslinje for underområder | color-contrast 4, scrollable-region-focusable 1 |  | ✓ |  | ✓ | – | Ingen liste ved siden av (egen sak). Rettet i bibliotekets tidslinje: elementene kan åpnes med tastaturet, tidslinjen rulles med piltastene, og søylene, teksten og milepælene har nok kontrast. Webdelen tegner bibliotekets tidslinje og har det samme som porteføljetidslinjen: detaljene tar fokus, og filterknappen får fokus tilbake. Ingen brudd i CI-skanningen 2026-10-19 |



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#tilgjengelighet-per-wcag-kriterium)

## ➤ Tilgjengelighet per WCAG-kriterium

Denne oversikten viser hvordan Prosjektportalen 365 versjon 1.15.0 står mot hvert suksesskriterium i WCAG 2.1 nivå A og AA. Den tar også med de fire kriteriene fra WCAG 2.2 som er tatt med i arbeidet ([#1788](https://github.com/Puzzlepart/prosjektportalen365/issues/1788)). Den er skrevet for virksomheter som skal vurdere eller anskaffe løsningen. Resultatet per webdel og utvidelse står i [Tilgjengelighet](tilgjengelighet.md).

### Hva oversikten gjelder

- Webdelene og utvidelsene i Prosjektportalen 365, slik de selv viser innhold.
- Ikke SharePoints eget grensesnitt, som sidetopp, navigasjon, listevisninger, kommandolinje og egenskapsruten. Det står som «SharePoint» i tabellen.
- Ikke innhold redaktørene lager, som nyheter, sidetekst, hjelpeinnhold og dokumentmaler.
- Ikke det indre av PnP-kontrollene, som taksonomivelgeren.
- Ikke idé-utvidelsene (idéregistrering, idébehandling og prosjektdata for idé). De skal fases ut.

### Grunnlag og status

- **Grunnlaget per 15.11.2026:**
  - Automatiske tester med axe i nettleseren mot testmiljøet, både på sidene og i panelene, dialogene og menyene.
  - jest-axe i komponenttestene.
  - Kontroll av tastatur og fokus i testene.
  - Gjennomgang av koden.
  - Håndrunder 12.–15.11.2026 i Chrome på macOS mot testmiljøet, uten skjermleser. De dekket tastatur, zoom 200 %, smal visning ned til 320 px, tekstavstand og skjemaene, på alle webdeler og flater. Kontrastmodus er vurdert ut fra bildene nettlesertestene tar med `forced-colors`. Alt håndrundene fant, er rettet i 1.15.0.
- **Dette gjenstår:**
  - Skjermleser: NVDA med Edge eller Chrome, og VoiceOver med Safari. Disse rundene pågår, og det de har funnet til nå, er rettet i 1.15.0.
  - Windows kontrasttemaer, også fokusrammen der.
  - Det som ikke kunne testes for hånd i testmiljøet: oppsett av prosjekt, som bare vises på et nytt område, og det som skriver til tenanten, som kopiering av dokumentmaler, installasjon av malpakker og opplasting i Dynamisk liste. Dette er dekket av komponenttestene.
  - Statusrapportkolonnen i porteføljeoversikten, som ble bygd om 16.–17.11.2026, etter håndrundene. Det som står om den under 1.4.1, 1.4.12, 1.4.13 og 2.5.8, bygger på koden, komponenttestene og en kontroll i Chromium på dev-huben 17.11.2026 av tastatur og fokus, forhåndsvisningen, tekstavstanden og målstørrelsen. Den har ikke hatt en full håndrunde eller en skjermleserrunde, og siden 17.11.2026, da standardvisningen i testmiljøet fikk kolonnen, åpner nettlesertestene den.
  - Til dette er gjort, er «Støttes» for kriteriene som må bekreftes med skjermleser, som 1.3.1, 4.1.2 og 4.1.3, en vurdering ut fra testene, koden og tilgjengelighetstreet. Statusen kan endre seg.
- **Statusene:**
  - **Støttes:** kriteriet er oppfylt i det PP365 selv viser.
  - **Delvis støttet:** oppfylt de fleste steder, med kjente unntak i merknaden.
  - **Støttes ikke:** ikke oppfylt.
  - **Ikke relevant:** PP365 har ikke innhold kriteriet gjelder.
  - **SharePoint:** kriteriet gjelder SharePoints side rundt webdelene.
- **Farger fra konfigurasjonen** er kundens valg. Det gjelder temaets primærfarge, fasefarger og farger i tidslinjekonfigurasjonen. Der vi tegner dem, velger koden lesbar tekstfarge og kanter med nok kontrast. Men den kan ikke gjøre en svak farge god nok som flate.

### Oppfattbar

| Kriterium | Nivå | Status | Merknad |
|---|---|---|---|
| 1.1.1 Ikke-tekstlig innhold | A | Støttes | Ikoner som bærer mening har tekst. Det gjelder trend, status, fase, prosjekttype og logo. Pynt er skjult for skjermlesere. |
| 1.2.1 Bare lyd og bare video (forhåndsinnspilt) | A | Ikke relevant | PP365 viser ikke egen lyd eller video. |
| 1.2.2 Teksting (forhåndsinnspilt) | A | Ikke relevant | Som over. |
| 1.2.3 Synstolking eller mediealternativ (forhåndsinnspilt) | A | Ikke relevant | Som over. |
| 1.2.4 Teksting (direkte) | AA | Ikke relevant | Som over. |
| 1.2.5 Synstolking (forhåndsinnspilt) | AA | Ikke relevant | Som over. |
| 1.3.1 Informasjon og relasjoner | A | Delvis støttet | Webdelene har en overskriftsstruktur under tittelen. Lister, navn og verdier er beskrivelseslister, og matrisene er tabeller. Tidslinjene i porteføljen, programmet og ressursallokeringen har ingen liste ved siden av, slik prosjekttidslinjen har ([#1789](https://github.com/Puzzlepart/prosjektportalen365/issues/1789)). |
| 1.3.2 Meningsfylt rekkefølge | A | Støttes | |
| 1.3.3 Sensoriske egenskaper | A | Støttes | Ingen instruksjoner bygger bare på form, plassering eller farge. |
| 1.3.4 Visningsretning | AA | Støttes | Ingen visning er låst til én retning. |
| 1.3.5 Identifiser formål med inndata | AA | Ikke relevant | Skjemaene samler prosjektdata, ikke opplysninger om brukeren selv. |
| 1.4.1 Bruk av farge | A | Støttes | Status, fase og trend vises også med tekst, navn eller form, og dagens dato i tidslinjene har etiketten «I dag». I statusrapportkolonnen i porteføljeoversikten vises siste statusrapport som en stripe med én flis per statusseksjon, og hver flis har en form: statusverdiens eget ikon, ellers en hake, et varseltegn eller et kryss etter fargen i Prosjektkolonnekonfigurasjon, eller en nøytral form for andre farger. Malens sirkel regnes ikke som eget ikon, og et ikon som verdier med ulik farge deler, beholdes bare for den første fargen. Ulike farger som kan leses, får ulik form i samme seksjon så lenge en form er ledig. En verdi uten oppsett får «?», og det gjør også en verdi uten eget ikon med en farge som ikke kan leses, verken som hex, `rgb()` eller et fargenavn fra CSS. En tom verdi får en stiplet flis med en strek. Statusikonene på statussiden og i sammendraget i Prosjektinformasjon, også med «Vis kun ikoner», har et lite merke ved siden av: en hake, et varseltegn eller et kryss etter fargen, eller statusverdiens eget ikon der den har et. Der gir en farge som verken er grønn, gul eller rød, ikke noe merke når verdien heller ikke har eget ikon. Hver celle i risiko- og mulighetsmatrisen viser nivået sitt i hjørnet, og skjermlesere leser nivået som navnet på cellen. |
| 1.4.2 Styring av lyd | A | Ikke relevant | |
| 1.4.3 Kontrast (minimum) | AA | Støttes | Fluents farger og våre egne er kontrollert. Konfigurerte farger får lesbar tekstfarge. Se avsnittet om farger over. |
| 1.4.4 Endring av tekststørrelse | AA | Støttes | Zoom 200 % er kontrollert i håndrunden. Det som gikk utenfor eller ble kuttet, er rettet: verktøylinjen og sammendraget på statussiden, bunnteksten med versjonspopoveren, og dialogene «Hent dokumentmal» og oppsett av prosjekt. |
| 1.4.5 Bilder av tekst | AA | Støttes | Øyeblikksbildet av en publisert statusrapport er et bilde av rapporten. Det samme innholdet vises som tekst når rapporten velges. |
| 1.4.10 Dynamisk tilpasning (Reflow) | AA | Støttes | På verktøylinjene er det søkefeltet som gir etter når bredden minker. Først under 480 px, som ved 320 px, går knappene til neste linje. Bunnteksten brytes også, statussidens faner og sammendrag tilpasses, og idémodulens meny starter lukket på smale skjermer. Datatabeller og tidslinjer trenger to dimensjoner og er unntatt etter kriteriet. Håndrunden fant og rettet fem steder: verktøylinjen og sammendraget på statussiden, der ordene ble brukket bokstav for bokstav; bunnteksten mellom 481 og 950 px; dialogene som var 850 px brede uansett vindu; pakkelisten i malpakkekatalogen under 720 px; og idéinnholdet i Idémodul ved 320 px. |
| 1.4.11 Kontrast for ikke-tekstlig innhold | AA | Støttes | Søyler, milepæler, markører og trendikoner har kanter med minst 3:1, og fokusrammen kommer fra Fluent. Tannhjulet i toppen av assistenten er hvitt, som lukkeknappen ved siden av; før hadde det 1,6:1 mot bakgrunnen. I kontrastmodus har hver fase i fasevelgeren kant, og gjeldende fase har sidens uthevingsfarge. |
| 1.4.12 Tekstavstand | AA | Delvis støttet | Lange prosjektnavn på prosjektkortene brytes og slutter med «…» etter fire linjer. Tagger i listecellene som ikke får plass, slutter med «…», og hele teksten står i `title` og leses av skjermlesere; de ble klipt uten «…». Titler i listene avkortes med «…» som før. Et verktøytips med hele teksten ved peker og fokus ble vurdert og valgt bort for å holde visningen lik den vi har. Håndrunden fant mappenavn i «Hent dokumentmal» som ble kuttet midt i en bokstav. De slutter nå med «…», og hele navnet står i `title`. Datoen ved siden av stripen i statusrapportkolonnen vises bare der den får plass hel, også med tekstavstanden, og ellers står den i stripens navn og i detaljene. |
| 1.4.13 Pekerfølsomt innhold eller innhold ved tastaturfokus | AA | Støttes | Verktøytips og popovere fra Fluent kan lukkes med Escape og holdes åpne under pekeren. Innhold som før bare fantes i verktøytips, kan nås med tastaturet. Når en listecelle har flere personer, vises navnet på personen både ved fokus og under pekeren. Før ble det aldri vist. Forhåndsvisningen av statusrapporten i porteføljeoversikten åpnes når pekeren har hvilt et halvt sekund på stripen, aldri ved fokus. Den tar ikke fokus, holdes åpen under pekeren og lukkes med Escape der fokus står; er en meny eller et panel åpent, lukker første Escape det, og neste Escape lukker forhåndsvisningen. Innstillingen «Vis detaljer når pekeren hviler på stripen» på kolonnen slår den av. |

### Mulig å betjene

| Kriterium | Nivå | Status | Merknad |
|---|---|---|---|
| 2.1.1 Tastatur | A | Støttes | Alt kan nås og brukes med tastatur. Det gjelder også elementene i tidslinjene og matrisene, flytting av kolonner uten å dra, og kolonnebredden i Dynamisk liste (fra kolonnemenyen). Unntak: det indre av PnP-kontrollene. Håndrunden fant og rettet fire steder: Tab hoppet over elementene i tidslinjene; «+n» på prosjektkortene åpnet ikke menyen med pil ned; Enter i tiltakscellen åpnet SharePoints skjema i stedet for tiltakene; og radene i listene i oppsett av prosjekt kunne bare nås med piltastene. |
| 2.1.2 Ingen tastaturfelle | A | Støttes | Dialoger, paneler og popovere holder fokus mens de er åpne og slipper det når de lukkes. |
| 2.1.4 Hurtigtaster | A | Ikke relevant | PP365 har ingen hurtigtaster med ett tegn. |
| 2.2.1 Justerbar hastighet | A | Ikke relevant | Ingen tidsgrenser. |
| 2.2.2 Pause, stopp, skjul | A | Ikke relevant | Ingen innhold beveger seg av seg selv, utenom innlastingsindikatorer. |
| 2.3.1 Terskelverdi på maksimalt tre glimt | A | Støttes | Ingenting blinker. |
| 2.4.1 Hoppe over blokker | A | SharePoint | SharePoint gir snarveien til hovedinnholdet. Webdelene har egne overskrifter. |
| 2.4.2 Sidetitler | A | SharePoint | |
| 2.4.3 Fokusrekkefølge | A | Støttes | Fokus går tilbake til det som åpnet et panel, en dialog, en meny eller en popover når den lukkes. Det gjelder også når et panel lukkes med et klikk utenfor. Nettlesertestene kontrollerer det. Flytteknappene i «Vis eller skjul kolonner» beholder fokus når raden flyttes. Dialoger og popovere med tekst foran handlingene åpner med fokus på innholdet, slik at teksten leses først, og Tab går videre til handlingene. |
| 2.4.4 Formål med lenker (i kontekst) | A | Støttes | |
| 2.4.5 Flere måter | AA | SharePoint | |
| 2.4.6 Overskrifter og ledetekster | AA | Støttes | |
| 2.4.7 Synlig fokus | AA | Støttes | |
| 2.5.1 Pekerbevegelser | A | Støttes | Ingen funksjon krever bevegelser med flere fingre eller i en bane. |
| 2.5.2 Pekeravbrytelse | A | Støttes | |
| 2.5.3 Ledetekst i navn | A | Støttes | Navnet på en knapp med tekst begynner med teksten, også på «+1 flere elementer» på prosjektkortene. |
| 2.5.4 Bevegelsesaktivering | A | Ikke relevant | |

### Forståelig

| Kriterium | Nivå | Status | Merknad |
|---|---|---|---|
| 3.1.1 Språk på siden | A | SharePoint | |
| 3.1.2 Språk på deler av innhold | AA | Støttes | Tekstene kommer fra språkfilene. Engelske standardnavn fra Fluent er erstattet med norske. Det gjelder «clear» i søkefeltene, «information» på info-knappen, «Open» på pilknappene, «Clear selection» i nedtrekkslistene, «Resize column» og «pixels» på kolonnebredden, og «Calendar» i datovelgeren. Månedsnavnene i tidslinjene skrives på sidens språk. |
| 3.2.1 Fokus | A | Støttes | |
| 3.2.2 Inndata | A | Støttes | |
| 3.2.3 Konsekvent navigering | AA | SharePoint | |
| 3.2.4 Konsekvent identifikasjon | AA | Støttes | |
| 3.3.1 Identifikasjon av feil | A | Støttes | Feil vises i tekst og leses opp, også når lagring, opplasting og henting feiler. |
| 3.3.2 Ledetekster eller instruksjoner | A | Støttes | Feltene har etiketter, og påkrevde felt er merket. En knapp som ikke kan brukes ennå, kan nås med tastaturet og sier hva den trenger. |
| 3.3.3 Forslag ved feil | AA | Støttes | For eksempel om formatet på en nettadresse og grensene for et beløp. |
| 3.3.4 Forhindre feil (juridiske feil, økonomiske feil, datafeil) | AA | Støttes | Sletting og faseskifte krever bekreftelse. |

### Robust

| Kriterium | Nivå | Status | Merknad |
|---|---|---|---|
| 4.1.1 Parsing | A | Støttes | Utgått i WCAG 2.2. |
| 4.1.2 Navn, rolle, verdi | A | Støttes | Unntak: det indre av PnP-kontrollene. Knappen uten navn i PnP sin taksonomivelger får navnet «Velg termer for …» fra oss. Håndrundene fant og rettet blant annet navnet på panelet «Vis eller skjul kolonner», på kalenderknappen i datofeltene og på listen over valgte personer i personfeltene. |
| 4.1.3 Statusbeskjeder | AA | Støttes | Søk, antall treff, lasting, lagring og fremdrift leses opp. |

### Fra WCAG 2.2

| Kriterium | Nivå | Status | Merknad |
|---|---|---|---|
| 2.4.11 Fokus ikke skjult (minimum) | AA | Støttes | Det som får fokus under de festede fanene på statussiden, holdes fritt, og det gjør også stripen i statusrapportkolonnen under den festede kolonnetoppen i porteføljeoversikten. |
| 2.5.7 Drabevegelser | AA | Støttes | Kolonner flyttes også med knapper og tastatur. |
| 2.5.8 Målstørrelse (minimum) | AA | Støttes | Foreløpig. Mappenavnene i «Hent dokumentmal» ble gjort minst 24 px høye. Stripen i statusrapportkolonnen er minst 24 × 24 px, og en rapport uten seksjoner å vise gir ingen knapp. Resten er ikke målt ennå. |
| 3.3.7 Overflødig inntasting | A | Støttes | Ingen skjemaer ber om det samme to ganger. |

### Kjente avvik

- **Tidslinjene i porteføljen, programmet og ressursallokeringen** har ingen liste ved siden av (1.3.1). Listen er planlagt til 1.16.0, se [#1789](https://github.com/Puzzlepart/prosjektportalen365/issues/1789).
- **Utvidelsene på listesider:** når nettleseren ikke har SharePoints skript i hurtigbufferen, som ved første besøk eller i et privat vindu, starter SharePoint ofte listevisningen sin to ganger. Bunnteksten og «Hent dokumentmal» får da en annen React-instans enn den som tegner dem, og vises ikke. Bunnteksten kan også utebli fordi SharePoint ikke definerer plassholderen den skal tegnes i. Begge feilene ligger i SharePoint og er meldt til Microsoft ([SharePoint/sp-dev-docs#11068](https://github.com/SharePoint/sp-dev-docs/issues/11068)). Med bufrede skript er de sjeldne, og en ny lasting av siden virker.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#bruksstatistikk)

## ➤ Bruksstatistikk

Prosjektportalen teller fra 1.15.0 hvilke deler av løsningen som brukes, og sender tallene fra nettleserne til Prosjektportalen-teamet i Prosjektportalen Assist. Vi teller bruk, ikke personer: ingenting om brukerne, innholdet eller adressene til prosjektområdene sendes, og ingenting lagres i nettleseren. Dette kapittelet er for deg som legger til eller endrer en hendelse, starter telemetri i en ny webdel eller utvidelse, eller tester den. Begrunnelsene for valgene står i planen, `docs/plans/usage-logging.md`, med beslutningene P1–P25 og en slice-logg over det som er bygget.

### Nivåene og innstillingen

Hubens rad `UsageStatisticsLevel` i listen Globale innstillinger bestemmer hva nettleserne sender. Malen legger inn raden med verdien `3`.

| Nivå | Sendes |
|---|---|
| 0, av | Ingenting |
| 1, grunnleggende | En heartbeat med versjon, kanal, språk og antall prosjekter, programmer og overordnede prosjekter. Bare fra en bruker som kan administrere huben, og bare på en side på huben |
| 2, standard | I tillegg hvilke webdeler, utvidelser og funksjoner som brukes, og hvor mange ulike områder, som antall per dag. Et område telles med en kode som regnes ut av områdets ID og byttes hver måned |
| 3, utvidet | I tillegg feilkoder og lastetider, for feilsøking |

- `CatalogTelemetryEnabled` = `0` stopper all bruksstatistikk, ikke bare malpakkekatalogens. Hendelser fra katalogen sendes bare på nivå 2 og 3 og bare når raden er `1`.
- En deaktivert rad og en rad som mangler, betyr begge av. Det finnes ingen standardverdi i koden.
- En endring gjelder innen to timer: appen holder innstillingene i 60 minutter, og en åpen fane leser dem på nytt når beslutningen er en time gammel.
- Nettleserens Global Privacy Control og Do Not Track slår av, og det samme gjør flagget `PP_DISABLE_TELEMETRY` = `1` i session storage, som testerne og e2e-testene bruker.
- En DEBUG-build sender aldri bruksstatistikk. Den skriver hver batch til konsollen («(pp365) Usage statistics batch, not sent from a DEBUG build»). Hendelser fra malpakkekatalogen sendes fra en DEBUG-build som før.

### Kontrakten

Alt som kan sendes, står i `SharePointFramework/shared-library/src/telemetry/contract.ts`: komponentene (webdelenes og utvidelsenes alias fra manifestet), hendelsene med variantene sine og versjonen de kom i (`TELEMETRY_EVENTS`), feilkodene, tidsmålene og feltnavnene i en batch (`TELEMETRY_FIELDS`). Filen har ingen importer, med vilje.

Kontrakten finnes flere steder som må endres sammen, i samme endring:

- Assist har en ordrett kopi (`src/lib/pp-usage-contract.ts` i prosjektportalen-assist, hentet med `scripts/sync-pp-usage-contract.mjs <ref>`). Assist svarer 400 på et ukjent feltnavn og forkaster komponenter, hendelser og varianter det ikke kjenner. Assist rulles derfor ut først.
- Gullfiksturen `shared-library/src/telemetry/__fixtures__/usage-batch-v1.json` er byte-lik i begge repoene.
- E2E-spesifikasjonen `e2e/tests/smoke/usage-statistics.spec.ts` har sin egen kopi av feltnavnene, slik at et nytt felt ikke glir ut ubemerket.
- Wikisiden Bruksstatistikk lister hvert felt og det som aldri sendes, og kundetekstene kopierer den.

### Porten

Alle avsendere går gjennom den samme porten, også malpakkekatalogen: `resolveTelemetryGate` avgjør nivået, og `getTelemetryGate()` gir avgjørelsen som gjelder nå. Ingen avsender tester innstillingene selv. Porten leser nivået gjennom `getGlobalSettings()` på ankeret, som er hubens egen `PortalDataService`, festet med `attachTelemetryPortal(portal, settings?)`. En portal for en annen hub enn sidens egen blir ikke anker. Porteføljeoversikten som er satt opp med en portefølje, fester derfor ingen portal.

### Starte telemetri

- Basisklassene `BaseProjectWebPart`, `BasePortfolioWebPart` og `BaseProgramWebPart` starter telemetri i `onInit` når adapteren er satt opp, teller `loaded` og oppsettstiden (`init`), og pakker det de rendrer inn i `TelemetryProvider` med webdelens alias. En ny webdel på en av dem får dette uten egen kode, men aliaset må stå i kontrakten.
- Utvidelser starter selv: `startTelemetry(telemetryInitFromContext(this.context, { isDebug: DEBUG }))`, deretter `attachTelemetryPortal` når de har hubens `PortalDataService`. Kommandosettene i PortfolioExtensions bruker `helpers/commandSetTelemetry.ts`.
- Footer teller sidevisningen (`trackPageView('Footer')`) og ber om heartbeaten (`requestHeartbeat`), på hver side og etter hver navigasjon i SharePoint.
- Områdetypen (`hub`, `project`, `program`, `parent`, `other`) kommer fra en resolver per område: `registerSiteTypeResolver(siteId, () => portal.getSiteKind(siteId))`, eller `setSiteType` når koden vet den selv, som prosjektoppsettet etter at malen er brukt.

### Telle en hendelse

- I en komponent: `const telemetry = useTelemetry()` og `telemetry.track('view.switched')`, `telemetry.trackError(error)` eller `telemetry.trackTiming('init', ms)`. Komponenten teller for webdelen den står i, ut fra `TelemetryProvider` over den. Komponenter i det delte biblioteket teller derfor for den webdelen som bruker dem.
- I en klasse uten React: `trackUsage(alias, event, variant?)`, `trackError(alias, error)` og `trackTiming(alias, metric, ms)`.
- Tell én gang, i handleren der handlingen gikk gjennom, aldri i `render`, som kjører mange ganger. Et valg av det som allerede vises, er ikke et bytte. En lagring telles når listen har tatt den, ikke når knappen trykkes.
- Rett før koden laster siden på nytt eller forlater den: `flushTelemetry({ urgent: true })`. Ellers sendes tallene når fanen skjules eller lukkes.

### Telle en feil (nivå 3)

- Tell en last- eller lagringsfeil som komponenten selv håndterer og viser, én gang, i `catch`-blokken som håndterer den: `telemetry.trackError(error)`.
- Feilen telles på koden sin (`errorCodeFrom`) og HTTP-statusen, aldri på meldingen. En melding kan inneholde navn og adresser, og den forlater aldri tenanten.
- Kaster koden en ny feil med en generell tekst, skal den ta med den opprinnelige: `errorWithCause(tekst, error)`, eller `errorWithStatus(tekst, status)` når bare statusen er kjent. `errorCodeFrom` følger `cause`.
- Tell ikke validering, avbrutte dialoger, feil som svelges fordi funksjonen er valgfri, eller et avslag som er villet. Et eksempel på det siste: en bruker i «Minimum lesetilganger på hub» får ikke lese Prosjekter.

### Legge til en hendelse

1. Legg hendelsen i `TELEMETRY_EVENTS` med komponentene som kan telle den, variantene og `since` lik versjonen den kommer i. Varianter er faste nøkler, aldri tekst fra brukerne eller visningsnavn.
2. Oppdater Assists kopi og rull ut Assist først (se Kontrakten).
3. Oppdater hendelseslisten på wikisiden Bruksstatistikk.
4. Tell hendelsen der handlingen gikk gjennom, og skriv en test som viser at den telles én gang og ikke telles når handlingen feiler.

Et nytt felt i batchen er en større endring. Det må inn i begge kontraktene, gullfiksturen, e2e-spesifikasjonens feltliste og wikisiden, og må godkjennes på samme måte som kundetekstene.

### Lagring og personvern i koden

- Telemetri skriver ingenting til cookies, localStorage, sessionStorage, IndexedDB eller Cache API, og lagrer ingen identifikator. Den leser bare flagget `PP_DISABLE_TELEMETRY`. Tellerne ligger i minnet, på `window.__pp365UsageV1`, som alle buntene deler.
- Batchen sendes med `fetch` som `text/plain`, med `keepalive`, `credentials: 'omit'` og `referrerPolicy: 'no-referrer'`, aldri med `sendBeacon`.

### Teste

- Jest: hjelperne i `pp365-shared-library/lib/telemetry/__fixtures__/testFixtures`. `startTestTelemetry()` i `beforeEach` gir en side med porten åpen. `countedTelemetry()` gir det som er talt, med nøklene `'<komponent> <hendelse> <variant>'` for bruk og `'<komponent> <kode> <http>'` for feil. `telemetryTestBed()` fanger det som sendes, og `hubPortal`, `settingsMap` og `spfxTestContext` gir ankeret og konteksten. `pp365-jest-config` setter `DEBUG` til `false`.
- E2E: hver test holder bruksstatistikken i nettleseren (`guardTelemetry` i `e2e/tests/fixtures/pp365.ts`). Bare `smoke/usage-statistics.spec.ts` slår vakten av og sjekker batchen på hubens nivå. Se [Testing](testing.md).
- Installasjon: `.tasks/usage-statistics-level.test.js` kjører de rene PowerShell-funksjonene i `Install/Scripts/SharedFunctions.ps1` med pwsh, over scenariene i `.tasks/fixtures/usage-statistics-level.json` (`npm run test:tasks`).
- Integrasjon: `integration/tests/template.test.ts` leser nivåraden på testhuben.
- For hånd: filtrer på `telemetry` i nettleserens nettverksfane, eller kjør en lokal watch (DEBUG) og les batchene i konsollen.

### Installasjon og oppgradering

- Malen legger inn raden med verdien 3 (`Objects/Lists/Globale innstillinger.xml`, `GtSettingsId` `{b4d62fcd-26ac-4bc3-aeb8-c7d5e4503248}`).
- En oppgradering legger inn en manglende rad før appene og malen (`Initialize-UsageStatisticsSetting` til slutt i `PreInstallUpgrade.ps1`), også med `-SkipTemplate`. Et tidligere avslag på katalogstatistikken følger med som 0, ellers får huben 3, og en rad som finnes, endres aldri.
- `Install.ps1 -UsageStatisticsLevel Off|Basic|Standard|Extended` skriver et valgt nivå rett etter Portfolio-malen. Uten parameteren skriver ingen kjøring nivået. Til slutt skriver skriptet en oppsummering av nivået huben faktisk har.
- `$UsageStatisticsLevelSinceVersion` i `SharedFunctions.ps1` må være versjonen som først gir raden: en hub på den versjonen eller nyere som mangler raden, regnes som at raden er slettet, og får 0.
- Installasjonsmeldingen er en egen flyt med sin egen bryter, `-SkipPingback`, og nivået påvirker den ikke.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#skjermede-prosjekter)

## ➤ Skjermede prosjekter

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



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#maler)

## ➤ Maler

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

- `Skip` (de fleste listene, f.eks. `Prosjektkolonner` med nøkkel `GtInternalName` og `Globale innstillinger` med `GtSettingsId`) legger til rader der nøkkelen mangler, og endrer aldri en rad som finnes.
- `Overwrite` (`Maloppsett`, `Hjelpeinnhold`, `Prosjektadministrasjonstilganger`, `Idekonfigurasjon` og `Tillatelseskonfigurasjon`) skriver radene sine på nytt ved hver oppgradering.
- På en ny hub er ID-en til en startrad plasseringen dens i `DataRows`, og oppslag mellom startrader bruker de ID-ene. Legg derfor nye rader sist; flytt eller sett aldri inn rader foran andre.

Hubens sider har `Overwrite="false"`, unntatt `Idemodul.xml` og `Konfigurasjon.xml`, så andre sider som finnes, blir stående. Navigasjonen hoppes over ved oppgradering; nye noder legges til i `PostInstallUpgrade.ps1`.

#### Rettigheter på hubens lister

En ny liste på huben får én av disse:

- **`Security/MinimumReadSecurity.xml`:** oppsett prosjektene leser (`Globale innstillinger`, `Prosjektkolonner`, `Maloppsett` og de andre listene som inkluderer filen). Eiere har full kontroll, medlemmer og besøkende kan lese, og gruppen `Minimum lesetilganger på hub` kan lese.
- **`Security/MinimumReadCopySecurity.xml`:** oppsett prosjektene leser, på en liste som arvet hubens rettigheter før 1.15.0 (`Lenker`, `Tidslinjekonfigurasjon`). Rettighetene kopieres når arven brytes, så ingen mister tilgangen de hadde gjennom huben, heller ikke kundenes egne grupper, og gruppen kan lese.
- **`Security/DefaultSecurity.xml`:** oppsett som bare brukes på huben (`Porteføljevisninger`, `Installasjonslogg`). Samme rettigheter som `MinimumReadSecurity.xml`, uten gruppen. `Installasjonslogg` deles ikke med gruppen, fordi radene har kommandolinjen og sporingsloggen fra installasjonen.
- **`Security/LogSecurity.xml`** (bare `Logg`): rettighetene kopieres fra huben, og gruppen kan bidra. Listen har «bare egne elementer» for lesing og redigering (`ReadSecurity` og `WriteSecurity` lik 2) og er tatt ut av søket (`NoCrawl`). Bare de som kan administrere lister på huben (eiere, og medlemmer med redigeringstilgang), ser alle radene. `PostInstall.ps1` setter innstillingene også på huber som har listen fra før.
- **Ingen:** lister brukerne skriver til eller som har data om alle prosjekter (`Prosjekter`, `Prosjektstatus`, `Tidslinjeinnhold`, `Arkiveringslogg`). De arver fra huben. `Arkiveringslogg` får ikke «bare egne elementer», fordi prosjektet skal se hva andre har arkivert.

Gruppen har ingen rettigheter på selve huben. Den får aldri en liste med data om alle prosjekter som standard. Mappen `SiteAssets/Konfigurasjon` (matrisene) får gruppen fra `PostInstall.ps1`, fordi innholdsmalen bare legges på med `Files` ved oppgradering. En sikkerhetsfil uten kopi (`MinimumReadSecurity.xml`, `DefaultSecurity.xml`) på en liste som arver, bryter arven uten å kopiere rettighetene ved neste oppgradering, så kundenes egne tilganger på den listen faller bort. Bruk `MinimumReadCopySecurity.xml` for en slik liste. Skriv i endringsloggen under `### Merk` at listen ikke lenger arver.

### Slik når innholdet prosjektområdene

Et prosjektområde får malen én gang, når oppsettveiviseren kjører: se [Prosjektmaler (JSON)](js-provisjoneringsmal.md). Malinnholdet på eksisterende prosjekter endres etterpå bare på tre måter:

- en administrator kjører veiviseren på nytt fra `Prosjektinformasjon` («Kjør oppsettveiviser»);
- egenskapslisten får nye felter fra hubens innholdstype når noen lagrer egenskapspanelet i `Prosjektinformasjon` (ikke når webdelen har `skipSyncToHub`);
- `Install/Scripts/UpgradeAllSitesToLatest.ps1 -Url <hub>` kjører hvert skript i `Install/Scripts/UpgradeAllSitesToLatest/` på alle gruppeområder i huben som har egenskapslisten (`Prosjektegenskaper`, på engelsk `ProjectProperties`). CI kjører det bare med `[upgrade-all-sites-to-latest]` i emnelinjen. Låste områder (`LockState` ulik `Unlock`, typisk arkiverte prosjekter) hoppes over og ligger urørt. Hvert område og hvert steg kjøres for seg: feiler ett, går kjøringen videre med områdets øvrige steg og med de neste områdene. Til slutt skriver skriptet hvor mange områder som ble oppgradert, og hvilke som ble hoppet over eller feilet, med årsak. I CI gir et område som feilet, exit-kode 1 etter kjøringen; et område som ble hoppet over, gjør det ikke.

Et prosjekt som skjermes etter at det ble satt opp (et tillegg med `GtShieldsProjectData`), får kolonnene egenskapslisten har på listen, byttet med områdekolonner av veiviseren, med verdiene (`ShieldedProjectService.replaceListColumns`): søket gir bare verdiene fra et felt som er lagt til fra en områdekolonne, og porteføljen og programmet finner et skjermet prosjekt i søket. Det prosjektet har på huben, flytter veiviseren ikke. `Install/Scripts/MoveShieldedProjectData.ps1`, som en administrator kjører fra pakken, kopierer statusrapporter, vedlegg og arkiveringslogg til prosjektområdet og kan rydde dem og raden i `Prosjekter` bort fra huben. Se [løsningsforslaget](../../docs/plans/skjermede-prosjekter-losningsforslag.md), avsnitt 20.

### Oppgraderingssteg

Stegene i `PreInstallUpgrade.ps1` og `PostInstallUpgrade.ps1` sjekker `$PreviousVersion -lt [version]"x.y.z"`, der `$PreviousVersion` er den nyeste versjonen i hubens `Installasjonslogg`. Skriptene i `UpgradeAllSitesToLatest/` sjekker `$global:__PreviousVersion`, den nest nyeste versjonen i loggen, altså den huben hadde før siste oppgradering.

- Bruk den åpne versjonen i `CHANGELOG.md` (`## x.y.z - TBA`) som `x.y.z`. Versjonen i `package.json` er forrige utgivelse helt til versjonen økes, og et steg som sjekker mot den, hopper over huber som er oppgradert fra den utgivelsen.
- Hver installasjon logger versjonen fra `package.json`. Fram til versjonen økes, kjører et steg for neste versjon derfor på nytt ved hver oppgradering, også ved hver CI-kjøring mot testkanalen. Hvert steg må tåle det, og ingen steg skal endre kundens egne rader eller navn.
- Hent lokaliserte navn med `Get-Resource -Name <Nøkkel>`. En ukjent nøkkel gir `Write-Error`, som stopper skriptet.
- Et steg i `UpgradeAllSitesToLatest/` med en billig sjekk av om området allerede er riktig, trenger ingen versjonssperre: uten sperre retter neste oppgradering også et område en tidligere oppgradering hoppet over (ikke i huben ennå, eller uten tilgang). `EnsureFooterExtension.ps1`, `EnsureProjectAdminRolesField.ps1` og `EnsureProgramProjectLogProductLookup.ps1` kjører slik.
- Et steg skriver minst én linje for hvert område det gjelder, også når området allerede er riktig eller blir stående med en advarsel. Et steg som ikke fikk gjort jobben sin, kaster en feil etter å ha gjort det det kan (tell elementene som feilet, gå videre med resten, og kast til slutt): hovedskriptet fanger feilen for hvert steg, kjører områdets øvrige steg og fører området opp som feilet. Det ingen kjøring kan endre, er en advarsel og ikke en feil, ellers feiler hver kjøring: listefeltet `GtStakeholderGroup` på prosjektområder fra tidlig i 2022 har `CanToggleHidden="FALSE"` og kan ikke skjules. Det som markerer området som ferdig, gjøres sist i steget, så en feil før det blir tatt opp igjen ved neste kjøring. Et steg sletter aldri verdier. SharePoint beholder element-ID-ene når et oppslag pekes mot en annen liste, så de viser da til andre elementer; et steg som peker om et oppslag, gjør det bare når ingen elementer har en verdi i kolonnen.
- `EnsureProgramProjectLogProductLookup.ps1` gir `Prosjektlogg` på programområder (`GtIsProgram` på egenskapselementet) oppslagskolonnen `Prosjektloggprodukt` (`GtProjectLogProductLookup`) mot programmets `Programleveranser`. Fram til 1.15.0 pekte `Programmal` den på `Prosjektleveranser`, som programområder ikke har. `sp-js-provisioning` sendte `{listid:...}` uoppløst, SharePoint avviste kolonnen og motoren logget det bare som informasjon, så programområder fra før 1.15.0 mangler den (alle fem på testkanalen 2026-11-06). Steget legger den til når den mangler, og peker den om når den slår opp i en liste området ikke har eller i `Prosjektleveranser`, så lenge ingen elementer har en verdi i den. En kolonne med verdier, en kolonne mot en annen liste og et program uten `Programleveranser` blir stående, med en linje i loggen.

Flere regler og eksempler står i `pp365-templates`, «Writing upgrade steps».



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#prosjektmaler-json)

## ➤ Prosjektmaler (JSON)

Nye prosjektområder settes opp av oppsettveiviseren, `ProjectSetup`-utvidelsen i `ProjectExtensions`. Site scriptet `002000 - Setup extension.txt` knytter den til området (se [Site design og site scripts](site-design-og-site-scripts.md)). Veiviseren legger på en JSON-mal med motoren [sp-js-provisioning](https://github.com/Puzzlepart/sp-js-provisioning), som er låst til versjon `1.6.2` i `ProjectExtensions` og `PortfolioExtensions`.

### Kildene og de genererte malene

| Kilde i `Templates/JsonTemplates/` | Norsk mal | Engelsk mal |
|---|---|---|
| `_JsonTemplateProject.json` | `Standardmal` | `DefaultTemplate` |
| `_JsonTemplateProgram.json` | `Programmal` | `ProgramTemplate` |
| `_JsonTemplateParent.json` | `Overordnet` | `ParentTemplate` |

`npm run generate-project-templates` i `Templates/` (også en del av `npm run build` der) skriver hver mal til `Templates/Content/Portfolio_content.<språk>/ProjectTemplates/<navn>.txt`. Innholdsmalen laster filene opp til hubens bibliotek `Prosjektmaler`, og hver rad i listen `Maloppsett` peker på én fil. Filnavnene står i `templateNames` i `Templates/.tasks/generate-project-templates.js`, som bare kjenner `Project`, `Program` og `Parent`.

Tokens i kildene:

| Token | Byttes med |
|---|---|
| `{{Nøkkel}}` | Teksten for nøkkelen i språkets `.resx`-fil, f.eks. `"Name": "{{ContentTypes_Uncertainty_Name}}"` |
| `{{ControlId_<alias>}}` | ID-en til SPFx-komponenten med det aliaset, fra kanalfila; se [Installasjonskanaler](kanaler.md) |
| `{version}` | Versjonen i rotens `package.json` |

Rediger kildene, ikke `.txt`-filene: de er genererte og står i `.gitignore`.

### Parameters

Hver mal har et `Parameters`-objekt. I alle tre kildene ser det slik ut:

```json
{
  "Parameters": {
    "ProvisionSiteFields": "{{SiteFields_Project_Group}}",
    "CustomSiteFields": "{{SiteFields_CustomFields_Group}}",
    "ProjectContentTypeId": "0x0100805E9E4FEAAB4F0EABAB2600D30DB70C",
    "ProjectStatusContentTypeId": "0x010022252E35737A413FB56A1BA53862F6D5"
  }
}
```

Veiviseren leser malfila som raden brukeren velger i `Maloppsett`, peker på (kolonnen `Mal`). En verdi i raden går foran verdien i fila (`ProjectTemplate.getSchema()` i `shared-library`).

| Parameter | Brukes til | Kolonnen i `Maloppsett` som overstyrer |
|---|---|---|
| `ProvisionSiteFields` | Hubens nettstedskolonner i denne gruppen («Kolonner for Prosjektportalen (Prosjekt)») kopieres til prosjektområdet. Beregnede kolonner og kolonner som finnes fra før, hoppes over | `Prosjektkolonner` (`GtProjectColumns`) |
| `CustomSiteFields` | Kolonner i denne gruppen («Egendefinerte kolonner for Prosjektportalen») synkroniseres med huben, selv om navnet ikke begynner med `Gt` | `Kundespesifikke kolonner` (`GtProjectCustomColumns`) |
| `ProjectContentTypeId` | Innholdstypen på huben som egenskapslisten (`Prosjektegenskaper`) bygges fra | `Prosjekt innholdstype` (`GtProjectContentType`) |
| `ProjectStatusContentTypeId` | Innholdstypen for statusrapportene i `Prosjektstatus` | `Prosjektstatus innholdstype` (`GtProjectStatusContentType`) |
| `TimelineContentTypeId` | Innholdstypen for tidslinjeelementer. Uten den hopper veiviseren over oppsettet av tidslinjen. Finnes ikke i kildefilene | `Tidslinje innholdstype` (`GtTimelineContentType`) |
| `TermSetIds` | Termsett per felt (under) | `Prosjektfase Termsett ID` (`GtProjectPhaseTermId`), for `GtProjectPhase` |

Parameterne lagres som JSON i det skjulte feltet `TemplateParameters` i prosjektets egenskapsliste, og `Prosjektstatus` henter `ProjectStatusContentTypeId` derfra. Når veiviseren kjøres på nytt fra `Prosjektinformasjon`, beholdes de lagrede parameterne. Et skjermet prosjekt får også `ShieldedProject: true` der, bare til informasjon. Kjøres veiviseren på nytt uten mal, henter `ShieldProjectData` innholdstypene til listene derfra.

### TermSetIds

`TermSetIds` er et kart fra internt feltnavn til termsett-ID:

```json
{
  "Parameters": {
    "TermSetIds": {
      "<internt feltnavn>": "<termsett-ID>"
    }
  }
}
```

- Veiviseren bygger kartet fra `Parameters.TermSetIds` i fila, med `GtProjectPhase` fra kolonnen `Prosjektfase Termsett ID` i `Maloppsett`. Kolonnen har standardverdien `abcfc9d9-a263-4abb-8234-be973c46258a` (termsettet `Fase`); raden for programmalen bruker `54f92279-2602-4d70-95b5-e6113f27666e` (`Fase (Program)`). Kildefilene har ingen `TermSetIds`.
- Oppgaven `SetTaxonomyFields` kobler hvert felt i kartet til termsettet i standard termlager. Feltet må finnes på prosjektområdet.
- Utvidelsens egenskap `termSetIds`, som site scriptet setter, brukes bare når skjemaet mangler `Parameters.TermSetIds`. For vanlige maler lager veiviseren alltid kartet, så standardverdiene i site scriptet gjelder i praksis bare sentrale malpakker som har egne `Parameters` uten `TermSetIds`.

### Hva veiviseren gjør

Oppgavene kjører i denne rekkefølgen (`ProjectExtensions/src/extensions/projectSetup/tasks/index.ts`):

1. `PreTask` henter malen og parameterne. For en vanlig mal sjekker den at hver parameterverdi med `0x` er en innholdstype på huben, og at termsettet for `GtProjectPhase` finnes; ellers stopper veiviseren. Sjekken hoppes over når utvidelsens egenskap `forceTemplate` er satt. En mal fra malpakkekatalogen (`Malpakketype` = `Importert` eller `Sentral` i `Maloppsett`) peker på `Standardmal`, og pakkens egen prosjektmal legges oppå den (`packageTemplate.ts`). En importert pakkes mal hentes fra `Malbibliotek/pp-packages/<PpPkgId>/template.json`, der importen lagret den, og en sentral pakkes (skymal) fra `.pppkg`-fila raden peker på. Pakkens `Parameters` går foran Standardmals, termsettene nøkkel for nøkkel. En skymal sjekkes ikke mot huben. Til og med 1.15.0 ble en importert pakkes egen mal aldri lagt på, og en skymal med `Parameters` ble lagt på alene, uten innholdstypene Standardmal lager og pakkenes lister binder.
2. `SitePermissions`.
3. `SetupProjectInformation` lager egenskapslisten fra innholdstypen i `ProjectContentTypeId` og legger prosjektet til i hublisten `Prosjekter`. For et skjermet prosjekt lager den først den lokale statuslisten, og prosjektet legges ikke til i `Prosjekter` (se [Skjermede prosjekter](../spfx/skjermede-prosjekter.md)).
4. `ProvisionSiteFields` kopierer kolonnene i gruppen `ProvisionSiteFields`.
5. `ApplyTemplate` legger på malen med sp-js-provisioning, for en mal fra katalogen pakkens egen mal oppå den, og deretter hvert valgt prosjekttillegg (`Prosjekttillegg`) uten `Hooks`. Har et senere lag (pakkens mal eller et valgt tillegg) sin egen `QuickLaunch` eller `TopNavigationBar` i `Navigation`, legges det forrige laget på uten den menyen, så den siste menyen blir den prosjektet får. Motorens advarsler og feil kommer i den avanserte loggen under steget.
6. `ShieldProjectData`, bare for et skjermet prosjekt: lager og fullfører listene for prosjektdata på prosjektområdet med hubens innholdstyper, og gir innsynsgruppen lesetilgang til dem.
7. `SetTaxonomyFields` kobler feltene i `TermSetIds`.
8. `CopyListData` kopierer det valgte listeinnholdet (`Listeinnhold`), også Planner-oppgaver og tidslinjeelementer.
9. `CustomActions` og `Hooks` (malens, pakkemalens og tilleggenes).

Veiviseren kjører bare når området settes opp, eller når en administrator kjører den på nytt. Hvordan eksisterende prosjekter ellers får endringer, står i [Maler](maler.md), «Slik når innholdet prosjektområdene».

### Når veiviseren kjøres på nytt

`Kjør oppsettveiviser` og `Gjør om til overordnet prosjekt` i `Prosjektinformasjon` legger en mal og tillegg på et område som allerede har innhold. Fra sp-js-provisioning 1.5.1 gjelder dette:

- En listekolonne i `Fields` som finnes, oppdateres der den står og beholder verdiene. Før 1.5.0 ble den slettet og laget på nytt, så en ny kjøring tømte blant annet oppslagskolonnene i standardmalene. En utvidende typeendring (tekst til flere linjer tekst, oppslag til flervalgsoppslag, person til flere personer) tas i bruk. En annen typeendring logges som advarsel, og kolonnen beholder typen sin. Et oppslag eller termsett som peker et annet sted enn kolonnen gjør, følger malen bare når listen ble laget i samme kjøring; ellers logges det som advarsel, og kolonnen beholder målet sitt. Programområder fra før 1.15.0 mangler `Prosjektloggprodukt` (`GtProjectLogProductLookup`) i `Prosjektlogg`: malen pekte den på `Prosjektleveranser`, som programområder ikke har, og SharePoint avviste kolonnen. Nye programområder slår opp i programmets egen `Programleveranser`. På eksisterende programområder legger oppgraderingssteget `EnsureProgramProjectLogProductLookup.ps1` den til (se [Oppgraderingssteg](maler.md#oppgraderingssteg)), og en ny kjøring av veiviseren gjør det samme, siden kolonnen mangler.
- En liste som finnes, får bare innstillingene malen angir. `RemoveExistingContentTypes` og `RemoveExistingViews` virker bare på lister som ble laget i denne kjøringen, tilleggene medregnet, og gjør ingenting med en liste som fantes fra før.
- Områdekolonner (`SiteFields`) flettes inn i det kolonnen har, og skrives bare når noe endres; det malen ikke nevner, for eksempel en indeks eller en formatering, beholdes. Et underelement malen angir (`CHOICES`, `Default`, `Formula`), erstatter fortsatt det lagrede. Endringen når ikke kopiene av kolonnen i listene.
- Menyen (`Navigation`) avstemmes på tittel, nivå for nivå. Et menypunkt med samme tittel beholder id, adresse og målgrupper, og ingenting skrives for det; mangler et punkt, legges det til, og motoren sletter punktene malen ikke har, også lenker eiere har lagt til (veiviseren legger dem tilbake, se under). Skal malen endre adressen til et punkt som finnes, trenger punktet `IgnoreExisting`. Titlene sammenlignes på språket til den som kjører veiviseren: SharePoints egne `Hjem` og `Dokumenter` kjennes bare igjen for en bruker med norsk språk, ellers legges malens punkt til og SharePoints slettes.
- Har et valgt prosjekttillegg sin egen `QuickLaunch` eller `TopNavigationBar`, legger `ApplyTemplate` malen på uten den menyen (`_omitNavigationOfExtensions`), og tillegget avstemmer menyen alene. Ellers la malen ved hver kjøring til punktene tillegget så slettet, og stoppet på et av malens punkter som pekte på noe som var slettet.
- Eiernes lenker legges tilbake etter oppsettet. `Prosjektinformasjon` lagrer menyen (`getMenuState`) med områdets adresse i nettleserens lokale lagring (`pp_navigationNodes`, `saveNavigationNodes.ts` i `ProjectWebParts`) før siden lastes på nytt. Kan menyen ikke leses eller lagres, fjernes en tidligere lagring, og dialogen sier fra og lar brukeren avbryte eller fortsette uten at eiernes lenker legges tilbake. Når oppgavene er ferdige, legger veiviseren hvert lagret punkt som menyen mangler på sitt nivå (på tittel), tilbake sist på nivået, med ny id og uten målgrupper, med mindre punktet er malens eget. Det er det når malen (slik skjemaet har den, også menyen et tillegg tok over) eller et valgt tillegg har et punkt med samme tittel på samme nivå eller med samme adresse, eller når punktet har en tittel malen hadde før en omdøping og nivået har den nye (`Gevinstoversikt` der nivået har `Nytteoversikt`). Det gjelder også de norske titlene de engelske malene hadde til og med 1.11, fordi skriptet som laget malene bare byttet ut `{{tokens}}` (`Hjem` der nivået har `Home`, `Programinnhold` der det har `Program Content`). Listen står per mal og nivå i `projectSetup/templateQuickLaunch.ts`, med de nye titlene fra `SharedResources`, som er på områdets språk når veiviseren har slått av områdets alternative språk. Et slikt punkt legges ikke tilbake, og heller ikke punktene under det, eiernes lenker der medregnet, så et tillegg med egen meny kan forenkle menyen. Eiernes lenker under et punkt med en tidligere tittel, som `Gevinstarbeid`, og på et engelsk prosjekt fra 1.11 eller eldre også `Programinnhold` og `Underordnet innhold`, kommer derfor ikke tilbake der nivået har den nye tittelen. Under et punkt menyen har, legges eiernes underpunkter tilbake etter samme regel. Et punkt SharePoint avviser, logges og hoppes over. `Gjør om til overordnet prosjekt` gjør det samme; malen `Overordnet` har bare `Underordnet innhold`, så resten av prosjektets meny kommer tilbake.
- En områdekolonne SharePoint avviser, en listekolonne, visningsfeltene, en innholdstype på en liste eller en rad i `DataRows` som feiler, logges som feil med navnet på det som feilet, og malen fortsetter. Et menypunkt SharePoint avviser (en adresse til en side eller liste som ikke finnes), stopper fortsatt malen, men menyen blir stående som den var, og feilen navngir punktet og adressen.
- Veiviseren legger motorens advarsler og feil i den avanserte loggen, under steget de kom fra. Et steg som logget feil, vises som «fullført med advarsler», den siste dialogen advarer med antallet («Oppsettet er fullført med feil»), og loggen på porteføljeområdet får feilene i stedet for «Prosjektet ... ble provisjonert uten feil». Elementer `CopyListData` ikke kunne kopiere, telles på samme måte. I `Malpakkekatalog` avsluttes en import eller oppdatering med en advarsel når provisjoneringen av porteføljeområdet logget feil, og tilgjengeliggjøring som skymal lister feilene.
- Med «Ikke legg på mal på området» legger veiviseren bare på tilleggene. Prosjektet beholder `GtProjectTemplate`, `GtIsProgram` og `GtIsParentProject`, og de nye tilleggene legges til dem som står i `GtProjectExtensions` (`templateRecord.ts`), slik listeinnholdet legges til i `GtProjectListContent`. Til og med 1.15.0 fikk prosjektet «Ingen mal» og bare de nye tilleggene, så forsiden mistet malens feltoppsett, og et program eller overordnet prosjekt mistet statusen sin lokalt.
- Fra 1.6.1 skrives en liste, en feltlenke, en visning, et visningsfelt eller en områdeinnstilling (`WebSettings`) bare når den er ulik malen, så en ny kjøring av en uendret mal skriver ingenting av dette. En side malen har, som bare finnes som kladd (et oppsett som stoppet før siden ble publisert), får malens tittel og innhold og publiseres, så `Navigation` kan lenke til den og en ny kjøring kan fullføre oppsettet. En publisert side står som den er. En GET SharePoint svarer 406 på (under last, rett etter `publish`), prøves igjen inntil tre ganger. En taksonomikolonne i en liste som ble laget i samme kjøring, pekes på termsettet malen angir og leses tilbake. Peker den fortsatt et annet sted, eller lagrer SharePoint ikke en rads term, logges det som feil.
- Fra 1.6.2 kan en funksjon (feature) i `Features` ha `"scope": "site"`. Den aktiveres da på områdesamlingen, og det krever at den som kjører oppsettet, er områdesamlingsadministrator. En funksjon SharePoint avviser, uansett omfang, står som feil i loggen med ID-en sin, og malen går videre. Før stoppet oppsettet på `Features`. Eldre versjoner av motoren leser ikke `scope`, så en malpakke med en slik funksjon må ha `minPPVersion` 1.15.1.

### Prøve en mal lokalt

sp-js-provisioning er et eget repo. I en klone av det legger `npm run provision -- --package <mappe|.pppkg|template.json>` en mal på et ekte område fra Node. Påloggingen og området står i `.env` der (fra `.env.example`): lokalt logger den på med øktinformasjonskapslene (cookies) etter Playwright-påloggingen til e2e-brukeren i dette repoet (`e2e/.auth/user.json`, fornyes med `npx playwright test --project=setup` i `e2e/`; `INTEGRATION_COOKIES_FILE` finner den uten videre når klonen ligger ved siden av `prosjektportalen365`), i CI med et appsertifikat. Uten `--site` brukes `INTEGRATION_SITE_URL`, og et annet område må ligge under det, med mindre `--allow-site` gjentar adressen. `--twice` legger malen på to ganger og viser hva en ny kjøring gjør, `--strict` gir exit 1 når en håndterer har logget en feil og fortsatt, og `--dry-run` viser bare planen. Kjøringen etterligner hubimporten av malpakker (`--mode cloud`: tilgjengeliggjøring som skymal), ikke veiviseren, og hopper over håndtererne som ikke virker i Node (taksonomi og innholdstyper, som bruker JSOM, samt `Files` og `PropertyBagEntries`) med mindre `--handlers` tvinger dem. Feilsøk taksonomi og innholdstyper i nettleseren. Flaggene og loggen står i `debug/README.md` og ferdigheten `spjs-provision` i det repoet.

Designet for malpakker (`.pppkg`) og malpakkekatalogen står i [`docs/plans/template-catalog.md`](../../docs/plans/template-catalog.md).



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#site-design-og-site-scripts)

## ➤ Site design og site scripts

Kildene til site scriptene ligger i `SiteScripts/src`, én JSON-fil med endelsen `.txt` per script:

| Fil | Gjør |
|---|---|
| `001000 - Regionale innstillinger.txt` | Setter de regionale innstillingene (`setRegionalSettings`): `locale` 1044 (norsk), `timeZone` 4 og 24-timersklokke |
| `002000 - Setup extension.txt` | Knytter oppsettveiviseren (`ProjectSetup`-utvidelsen i `ProjectExtensions`) til området, med standardverdier for `termSetIds` (`GtProjectPhase` og `GtResourceRole`); se [Prosjektmaler (JSON)](js-provisjoneringsmal.md) |

### Slik installeres de

- `Install/Build-Release.ps1` kopierer `*.txt` til `SiteScripts/` i utgivelsespakken. Et kanalbygg kopierer i stedet kopiene `npm run generate-site-scripts` lager i `.dist/SiteScripts`, med kanalens komponent-ID-er; se [Installasjonskanaler](kanaler.md).
- `Install/Install.ps1` oppretter eller oppdaterer ett site script per fil. Tittelen er filnavnet uten de ni første tegnene (`001000 - `), og for en annen kanal enn `main` med ` - <kanal>` bakerst.
- Scriptene samles i site designet `Prosjektområde` (`Project Site` ved `-Language English`, med ` [<kanal>]` bakerst for en annen kanal enn `main`), og det blir hubens standard site design (`Set-PnPHubSite -SiteDesignId`). SharePoint kjører det på områder som knyttes til huben.
- Steget kjører både ved ny installasjon og ved `-Upgrade`, også med `-SkipTemplate` (`[apps-only]`). `-SkipSiteDesign` hopper over scriptene og designet, og `-SkipDefaultSiteDesignAssociation` over koblingen til huben.
- De samme filene brukes for begge språk, så også en engelsk installasjon får de regionale innstillingene over.

### Endringer

- Et endret site script når bare områder som knyttes til huben etterpå. For å kjøre designet på ett eksisterende område: `Invoke-PnPSiteDesign`, som vist i [`SiteScripts/src/README.md`](../../SiteScripts/src/README.md).
- `SiteScripts/` er ikke med i stifiltrene til arbeidsflytene i `.github/workflows/`. En push som bare endrer site scripts, ruller derfor ikke ut noe; endringen går ut med neste bygg som kjører.
- Komponent-ID-er i scriptene skrives med `main`-ID-ene; kanalbygget bytter dem.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#installasjonskanaler)

## ➤ Installasjonskanaler

En installasjonskanal gir løsningene og komponentene egne ID-er, slik at flere installasjoner av _Prosjektportalen 365_ kan ligge side om side i én tenant. Kanalene ligger i `channels/`:

| Fil | Kanal |
|---|---|
| `main.json` | Utgivelsen. ID-ene er de som står i kildekoden. `ci-releases.yml` bygger med den (`-Channel main`) for å få kjørenummeret i versjonen |
| `test.json` | Testkanalen, som `ci-channel-test.yml` bygger og ruller ut til testtenanten |
| `kurs.json` | Bygges på `main` når commit-meldingen har `[build-kurs]` |
| `i18n.json` | Ingen arbeidsflyt bygger den; `Build-Release.ps1 -Channel i18n` eller `npm run build:i18n` i en løsning bygger den lokalt |

Hver fil gir hver SPFx-løsning egen `id`, `name` og `zippedPackage` (f.eks. `solution/pp-portfolio-web-parts-test.sppkg`) og hver komponent egen ID, oppslått på komponentens alias. Formatet står i `channels/$schema.json`, et JSON Schema i draft-07. `Build-Release.ps1 -Channel` sjekker kanalfila mot det med `Test-Json` og skriver en advarsel med årsaken når den ikke passer, men bygger videre. Til 13.11.2026 var skjemaet i draft-04, som `Test-Json` fra PowerShell 7.4 ikke kan lese, så hver kanalbygging advarte uten grunn.

### Hvor ID-ene byttes

SPFx-manifestene, porteføljemalen og site scriptene har `main`-ID-ene, og JSON-prosjektmalene bruker `{{ControlId_<alias>}}`. `Install/Build-Release.ps1 -Channel <kanal>` skriver kanalfila til `.current-channel-config.json` i roten og bytter ID-ene på fire steder:

- **SPFx-løsningene:** `config/package-solution.json` og hver `manifest.json` (`SharePointFramework/.tasks/modifySolutionFiles.js`). Webdelene får `hiddenFromToolbox` når kanalen har egne ID-er, så verktøykassen ikke viser dem to ganger; med `main` beholder de plassen sin i verktøykassen. Filene tilbakestilles etter pakkingen.
- **Porteføljemalen:** `npm run generate-pnp-templates` kopierer `Templates/Portfolio` til `.dist/Templates/Portfolio` og bytter `main`-ID-ene der.
- **Site scriptene:** `npm run generate-site-scripts` kopierer `SiteScripts/src` til `.dist/SiteScripts` og bytter ID-ene der.
- **JSON-prosjektmalene:** `{{ControlId_<alias>}}` fylles fra `.current-channel-config.json`, eller fra `channels/main.json` når den fila ikke finnes.

`Install.ps1` i pakken vet hvilken kanal den hører til. Den gir site designet og site scriptene kanalnavnet i tittelen, logger kanalen i `Installasjonslogg`, og `-Upgrade` stopper når huben er installert med en annen kanal eller et annet språk.

`Scripts/UpgradeAllSitesToLatest.ps1` i pakken leser kanalen fra `.current-channel-config.json` i pakkens rot, der `Build-Release.ps1 -Channel` legger den. Uten fila oppgraderer skriptet alle områdene med `main`-ID-ene, og sier det i loggen. Fila begynner med punktum, og `actions/upload-artifact` tar ikke med slike filer uten `include-hidden-files: true`. Før 5. november 2026 manglet den i alle pakkene fra CI, så oppgraderingen av alle områdene i testhuben la `main`-kanalens bunntekst ved siden av testkanalens. Steget for bunnteksten (`EnsureFooterExtension.ps1`) fjerner nå en annen kanals bunntekst bare når pakken har kanalfila.

Komponent-ID-er som står i TypeScript, byttes ikke. `PROJECT_SETUP_COMPONENT_ID` i `SharePointFramework/ProjectWebParts/src/components/ProjectInformation/projectSetupComponentId.ts` er `main`-ID-en til `ProjectSetup`, og `Kjør oppsettveiviser` og `Gjør om til overordnet prosjekt` legger den inn som handling på områder på alle språk. På en annen kanal enn `main` starter de derfor `main`-kanalens veiviser, eller ingen når `main` ikke er installert i tenanten.

### Bygge for en kanal

- Hele utgivelsespakken: `./Install/Build-Release.ps1 -Channel test` i PowerShell 7. `-Channel` tar navnet på en fil i `channels/`: `main`, `test`, `kurs` eller `i18n`. Pakken havner i `release/` med kanalnavnet bakerst; se [Bygge en ny utgivelse](../utgivelse/bygge-utgivelse.md).
- Én løsning: `npm run build:test` (eller `build:kurs`, `build:i18n`) i løsningen. Det lager bare den løsningens `.sppkg` og kjører ingen tester.
- I CI setter `ci-releases.yml`, `ci-channel-test.yml` og `ci-build-debug.yml` `PP365_BUILD_NUMBER` til kjørenummeret, og løsningen og funksjonene får versjonen `x.y.z.<kjørenummer>`. Andre bygg har `x.y.z.0`.

Avbrytes et kanalbygg, blir filene liggende. En gjenglemt `.current-channel-config.json` får lokale genereringer til å bruke kanalens ID-er: slett den. Tilbakestill løsningene med `node ../.tasks/modifySolutionFiles.js --revert --force` og `node ../.tasks/setBundleConfig.js --revert` i hver av dem. Commit aldri kanal-ID-er i manifestene.

### Ny komponent eller ny kanal

Skriptene i roten trenger rotens egne avhengigheter, så kjør `npm install` i roten først.

- **Ny SPFx-komponent:** `npm run generate-channel-config` uten kanalnavn oppdaterer `channels/main.json` fra manifestene. Kjør deretter `npm run generate-channel-config <kanal> /update` for `test`, `kurs` og `i18n`. Med `/update` beholdes ID-ene som finnes, og nye komponenter får nye.
- **Uten `/update`** lages alle ID-ene i kanalen på nytt, som for en ny kanal. Gjør aldri det for en kanal som er installert et sted.
- **Ny kanal:** `npm run generate-channel-config <kanal>` skriver `channels/<kanal>.json`. Kanalen må også inn i `ValidateSet` for `-Channel` i `Install/Build-Release.ps1`, og trenger et `build:<kanal>`-skript i løsningene om den skal bygges der.
- `channels/` er ikke med i stifiltrene til arbeidsflytene, så en push som bare endrer kanalfilene, ruller ikke ut noe.

Hvordan CI bruker testkanalen, står i [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md).



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#versjonering)

## ➤ Versjonering

Alle prosjektene i monorepoet har samme versjon som roten, og den settes bare der. Endre aldri versjonen i en enkelt løsning, og kjør aldri `npm version` inne i en løsning (se [NPM](npm.md)).

`npm version minor` (eller `patch`) i roten setter versjonen i rotens `package.json` og kjører `postversion`. Der skriver `sync-version` (`.tasks/automatic-versioning.js`) versjonen videre til:

- `package.json` i hvert prosjekt i `rush.json`: de seks SPFx-løsningene, `Templates`, `SharePointFramework/.tasks`, `.eslint-config`, `.jest-config` og `e2e`. Prosjektene leses fra `rush.json`, så et nytt prosjekt kommer med uten at skriptet endres.
- `config/package-solution.json` i hver løsning, som `x.y.z.0`.
- hver `src/**/manifest.json` i løsningene.

Skriptet kan også kjøres alene, og `--dry-run` viser hva det ville endret uten å skrive noe:

```bash
npm run sync-version
npm run sync-version -- --dry-run
```

Det trenger rotens egne avhengigheter (`glob`), som Rush ikke installerer, så kjør `npm install` i roten først. Løsningene henter hverandre med `workspace:*`, så ingen avhengighet må oppdateres for hånd. Hele løpet for en ny versjon står i [Opprettelse av en ny versjon](opprette-ny-versjon.md).

Pakkene som `ci-releases.yml`, `ci-channel-test.yml` og `ci-build-debug.yml` bygger, får kjørenummeret som fjerde ledd (`x.y.z.<kjørenummer>`), slik at SharePoint henter manifestene på nytt. Pakker fra `main` og lokale bygg har `x.y.z.0`. Se [Installasjonskanaler](../maler/kanaler.md).



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#smoke-test-prosessen)

## ➤ Smoke test-prosessen

> Automatiske tester tar over stadig mer av dette: enhets- og komponenttester kjører i hvert bygg, og Playwright-røyktester kjører mot testkanalen etter hver utrulling. Se kapittelet «Testregime». Den manuelle smoke-testen dekker skriveflytene som ennå ikke er automatisert, og skal alltid lenke til siste E2E-kjøring.

Denne siden forklarer hvordan smoke test gjennomføres for Prosjektportalen før hver release. Smoke test sikrer at alle hovedfunksjoner virker etter oppgradering eller ny installasjon.

### Hva er en smoke test?
En smoke test er en overfladisk, men bred test av alle sentrale funksjoner. Målet er å avdekke kritiske feil raskt, slik at man kan stoppe en release før den går videre til produksjon hvis noe vesentlig er ødelagt.

### Issue-maler for smoke test
Det finnes 8 maler for smoke test:

| Malnavn | Dekker |
|---|---|
| smoketest.md | Oppsummeringsissue for hele testen |
| smoketest-portfolioextensions.yml | PortfolioExtensions (footer, idémodul) |
| smoketest-portfoliowebparts.yml | PortfolioWebParts (porteføljeoversikt, prosjektliste, idémodul m.m.) |
| smoketest-programwebparts.yml | ProgramWebParts (programadministrasjon, aggregering, prosjektoversikt, tidslinje, status) |
| smoketest-projectextensions.yml | ProjectExtensions (oppsettveiviser, dokumentmalvelger, usikkerhetstiltak) |
| smoketest-projectwebparts.yml | ProjectWebParts (prosjektinformasjon, faser, status, tidslinje, matriser, nytteoversikt, dynamisk liste, nyheter) |
| smoketest-sharepoint-sider.yml | SharePoint-sider (porteføljehjem, konfigurasjon, navigasjon, konfigurasjonslister) |
| smoketest-dokumentasjon.yml | Dokumentasjon og hjelpeinnhold |

### Slik gjennomføres smoke test

1. **Opprett oppsummeringsissue**
   - Bruk `smoketest.md`-malen for å opprette et hoved-issue for releasen.
   - Fyll inn versjon, miljø, tenant-URL og dato.
2. **Opprett per-pakke issues**
   - Opprett ett issue for hver av de 7 pakkene fra de respektive YAML-malene.
   - Lenke til disse fra oppsummerings-issue.
3. **Tilordne testere**
   - Fyll ut tabellen for tester-tilordning i oppsummerings-issue.
4. **Gjennomfør testing**
   - Hver tester går gjennom sjekkpunktene i sitt tildelte issue.
   - Kryss av for hvert punkt som er bestått.
   - Ved feil: legg igjen kommentar med beskrivelse og skjermbilde.
5. **Oppdater status**
   - Oppsummerings-issue oppdateres med statusikoner for hver pakke etter hvert som testing fullføres.

### Vedlikehold av malene

- Smoke test-maler må holdes oppdatert når det skjer endringer i kodebasen (f.eks. nye webdeler, endrede felter, fjernede funksjoner).
- Malene ligger i `.github/ISSUE_TEMPLATE/` i det private repoet [prosjektportalen365-testing](https://github.com/Puzzlepart/prosjektportalen365-testing) (issue-skjemaer), og bør revideres ved større endringer i funksjonalitet. Nytt issue: «New issue» i det repoet og velg malen, eller åpne `https://github.com/Puzzlepart/prosjektportalen365-testing/issues/new?template=<malnavn>.yml`.
- Se også kommentarer i YAML-filene for detaljer om hvert testpunkt.

### Tips
- Smoke test bør alltid kjøres på både ny installasjon og oppgradering.
- Dokumentasjon og hjelpeinnhold testes separat i `smoketest-dokumentasjon.yml`.
- Oppsummerings-issue gir oversikt over fremdrift og ansvar.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#opprettelse-av-en-ny-versjon)

## ➤ Opprettelse av en ny versjon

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



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#bygge-en-ny-utgivelse)

## ➤ Bygge en ny utgivelse

`Install/Build-Release.ps1` bygger installasjonspakken. Det kjører en full `rush rebuild` med testene, pakker hver løsning som `.sppkg`, bygger PnP-malene og site scripts og legger alt sammen med installasjonsskriptene og PnP.PowerShell i `release/`. Skriptet trenger Node 26 og PowerShell 7 (`pwsh`), og stopper på en annen hovedversjon av Node.

Fra roten:

```bash
npm run build-release
```

Lokalt havner pakken i `release/pp365-<versjon>.<hash>/` og som zip-fil ved siden av, `release/pp365-<versjon>.<hash>.zip`. Med `-Channel` får navnet kanalen på slutten (`-test`).

```powershell
./Install/Build-Release.ps1 -Channel test                               # testkanalens pakke
./Install/Build-Release.ps1 -Solutions ProjectWebParts,PortfolioWebParts # pakk bare disse løsningene
```

| Parameter | Hva den gjør |
| --- | --- |
| `-Channel main\|test\|kurs\|i18n` | Bytter inn kanalens løsnings- og komponent-ID-er fra `channels/<kanal>.json` før bygget (se [Installasjonskanaler](../maler/kanaler.md)). `main` har ID-ene fra kildekoden, så løsningene blir de samme som uten `-Channel`. Med en kanal og `PP365_BUILD_NUMBER` satt får versjonen kjørenummeret som fjerde ledd, slik `ci-releases.yml` bygger. |
| `-Solutions <navn,...>` | Pakker bare de oppgitte løsningene. Bygget er likevel en full `rush rebuild`, så `shared-library` kommer med i løsningene som bundler den. Navnene matches uten hensyn til store bokstaver og bindestrek. |
| `-SkipBuildPnPTemplates` | Hopper over PnP-malene. |
| `-SkipPnPPowerShell` | Installerer, importerer og sjekker ikke PnP.PowerShell, som bare malene trenger. Krever `-SkipBuildPnPTemplates`. |
| `-SkipBundle` | Legger ikke PnP.PowerShell-modulen i pakken. |
| `-RushTimeline` | Skriver byggetiden per prosjekt i loggen (og i jobbens sammendrag i CI). |
| `-CI` | CI-modus: installerer PnP.PowerShell og legger pakken rett i `release/`, uten zip-fil. |
| `-Force` | Sletter `node_modules` i løsningene før bygget. |

Skriptet stopper på feil som `npm run build` slipper gjennom:

- løsnings- eller komponent-ID-er fra en annen kanal i kildekoden, for eksempel fra en `npm run watch` som ikke ble avsluttet før en commit, eller et oppgraderingssteg for bunnteksten (`EnsureFooterExtension.ps1`) som ikke kjenner bunnteksten til hver kanal i `channels/` (`npm run check-channel-ids` sjekker det samme alene)
- en løsning som etter kanalbyttet ikke har kanalens løsnings-ID, eller som i CI mangler kjørenummeret i versjonen (`modifySolutionFiles.js` skriver ingenting i loggen)
- en dekningsgrense i en løsnings `config/jest.config.json` som ikke er nådd (Jest melder det, men Heft feiler ikke)
- en løsning som ikke fikk en ny `.sppkg`
- en `pp365-*`-pakke som er ekstern i en bundle i stedet for bundlet inn
- tredjeparts-CSS med hashede klassenavn

CI kjører det samme skriptet. `build-release.yml` på `main` lager utgivelsespakken og testkanalens pakke, og kanal-arbeidsflytene bygger testkanalen før de ruller den ut; se [Kontinuerlig integrasjon](../ci/kontinuerlig-integrasjon.md). Hvordan en versjon lages og publiseres, står i [Opprettelse av en ny versjon](opprette-ny-versjon.md).



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#npm)

## ➤ NPM

SPFx-løsningene publiseres ikke lenger til npm. Siste versjon der er 1.8.4, fra august 2023, av `pp365-portfoliowebparts`, `pp365-portfolioextensions`, `pp365-programwebparts`, `pp365-projectwebparts` og `pp365-projectextensions`. `pp365-shared-library` finnes ikke på npm.

I repoet henter løsningene hverandre som Rush-prosjekter (`"pp365-shared-library": "workspace:*"`), så ingen bygg trenger pakkene fra npm.

Hver løsning har likevel `postversion`-skriptet `heft build --production && npm publish`. Kjør derfor aldri `npm version` eller `npm publish` inne i en løsning. Versjonen settes fra roten; se [Opprettelse av en ny versjon](opprette-ny-versjon.md).



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#kontinuerlig-integrasjon)

## ➤ Kontinuerlig integrasjon

Vi har satt opp kontinuerlig integrasjon (CI) ved hjelp av GitHub Actions.

### CI (releases/*)

[![CI (releases)](https://github.com/Puzzlepart/prosjektportalen365/actions/workflows/ci-releases.yml/badge.svg)](https://github.com/Puzzlepart/prosjektportalen365/actions/workflows/ci-releases.yml)

Nøkkelord kan brukes i commit-meldingen for å unngå (eller tvinge) at CI kjører noen av jobbene.

- `[skip-ci]` for å unngå at alle CI-prosesser starter. Unntak: `skills.yml`, som bare sjekker agentferdighetene og tar sekunder, og `build-release.yml` på `main`, som ikke leser taggen.
- `[skip-upgrade]` for å unngå at oppgraderingen starter, også pakkeoppgraderingen etter `[apps-only]`. Jobbene som følger den, hoppes da også over: «Installer», røyktestene og integrasjonstestene.
- `[fresh-install]` (bare `ci-releases.yml`) installerer et nytt hubområde, `<huben>_<commit>`, etter oppgraderingen, for å prøve en installasjon fra bunnen. Jobben kjørte før på hver push uten `[skip-install]`, og ingenting sletter områdene: 14. oktober 2026 lå det 354 slike på tenanten.
- `[skip-main-ci]` (bare `main`) hopper over utgivelsespakken og kurs-pakken i `build-release.yml`. Testkanalens pakke bygges likevel.
- `[skip-test-ci]` (bare `main`) hopper over testkanalens pakke i `build-release.yml`. Uten taggen bygges den også når hovedpakken hoppes over (`[skip-main-ci]`) eller feiler; jobbens `if:` er `!cancelled() && …` (til 2026-10-09 `always() || …`, som alltid var sant, så taggen virket ikke).
- `[build-kurs]` (bare `main`) bygger også kurs-kanalens pakke i `build-release.yml`.
- `[apps-only]` for å bygge kun pakker (appkatalog), hopper over utrulling av maler. Brukes bare når ingenting i `Templates/` er endret: også `.resx`-tekster, JSON-maler og innhold går bare ut med en full kjøring.
- `[apps-only:<løsninger>]` som `[apps-only]`, men pakker og ruller ut **kun de oppgitte SPFx-løsningene** (kommaseparert) i stedet for alle, f.eks. `[apps-only:ProjectWebParts,PortfolioWebParts]`. Navnene matches uten hensyn til store/små bokstaver og bindestrek (`portfoliowebparts` er `PortfolioWebParts`). Gyldige navn: `shared-library`, `PortfolioExtensions`, `PortfolioWebParts`, `ProgramWebParts`, `ProjectExtensions`, `ProjectWebParts`. Bygget er likevel en full `rush rebuild`. `shared-library` er bundlet inn i hver løsning som bruker den, og `ProjectWebParts` og `PortfolioWebParts` i løsningene som henter komponenter fra dem, så en endring der når sidene bare gjennom løsningene du lister. Å liste `shared-library` alene ruller ikke ut noe som sidene bruker.
- `[upgrade-all-sites-to-latest]` for å kjøre skriptet `UpgradeAllSitesToLatest.ps1` i CI-modus etter en full oppgradering (ikke etter `[apps-only]`, siden jobben trenger det fulle bygget). Skriptet logger inn med sertifikatet og gir seg derfor ikke eiertilgang til områdene. Et område som feiler, gjør jobben rød etter at de øvrige områdene er oppgradert; låste områder hoppes over uten å gjøre den rød, og loggen avslutter med en oppsummering. Loggen sier hvilken kanal det oppgraderer med, fra pakkens `.current-channel-config.json` (se [Installasjonskanaler](../maler/kanaler.md)).
- `[skip-e2e]` for å hoppe over Playwright-røyktestene som kjører etter oppgraderingen av testkanalen, også etter en `[apps-only]`-oppgradering (se «Testregime»). `[skip-upgrade]` hopper over dem indirekte.
- `[skip-integration]` for å hoppe over integrasjonstestene i `integration/`, som kjører ved siden av røyktestene (se «Testregime»). `[skip-upgrade]` hopper over dem indirekte.
- `[build-debug]` for å bygge utgivelsespakken i feilsøkingsarbeidsflyten, uten utrulling (se «CI (build debug)»). Sammen med `[skip-ci]` i samme emnelinje bygger bare den.

Bare emnelinjen (første linje) i commit-meldingen leses, også på `main`, slik at punktene i en squash-merge ikke styrer jobbene. Til 14. oktober 2026 leste `build-release.yml` hele meldingen, så én `[skip-test-ci]` eller `[build-kurs]` i en hvilken som helst commit i en versjon slo inn. Legg taggen bakerst i emnelinjen i merge-dialogen.

### Bygg og installer (dev)

[ci-releases](../../.github/workflows/ci-releases.yml) kjører ved _push_ til `releases/1.16` eller `main` som endrer noe under `SharePointFramework/`, `Install/` eller `Templates/`. Den bygger utgivelsespakken med [Build-Release.ps1](../../Install/Build-Release.ps1) `-CI -Channel main`, med kjørenummeret som fjerde ledd i versjonen slik testkanalen får det, og oppgraderer utviklingshuben `https://puzzlepart.sharepoint.com/sites/pp365` (variabelen `SP_URL`) med [Install.ps1](../../Install/Install.ps1) `-Upgrade`. Med `[fresh-install]` installerer den også et nytt område, `<huben>_<commit>`, for å prøve en ny installasjon. Kjøringene deler én `concurrency`-gruppe (`ci-releases`), så to push rett etter hverandre ikke oppgraderer huben samtidig. Innloggingen skjer som CI-appen «Prosjektportalen CI» (se under), fra hemmelighetene `CI_TENANT`, `CI_CLIENT_ID` og `CI_CERT_BASE64`.

En full kjøring tar rundt 40 minutter (bygg ~13, oppgradering ~28), og rundt 46 minutter til med `[fresh-install]`. Med `[apps-only]` bygges bare pakkene, og huben oppgraderes uten maler, på rundt 14 minutter.

### CI-appen «Prosjektportalen CI»

Jobbene som rører en tenant, logger inn som appregistreringen **Prosjektportalen CI** i Entra ID, app-only med et sertifikat. Den brukes av oppgraderingen og den nye installasjonen i `ci-releases.yml`, av oppgraderingene og `UpgradeAllSitesToLatest.ps1` i `ci-channel-test.yml` (`Install.ps1 -CI -Tenant … -CertificateBase64Encoded … -ClientId …`) og av integrasjonstestene i `integration/` (MSAL i Node). Playwright-testene bruker den ikke: de logger inn som e2e-brukeren (se «Testregime»).

| Hemmelighet | Innhold |
|---|---|
| `CI_CLIENT_ID` | Appens «Application (client) ID» |
| `CI_TENANT` | Tenanten appen logger inn i |
| `CI_CERT_BASE64` | Sertifikatet med privat nøkkel: en PFX uten passord, base64-kodet |

- Det er ikke flerleietaker-appen «Prosjektportalen» (`da6c31a6-b557-4ac3-9994-7315da06ea3a`), som `Install.ps1` bruker til interaktiv innlogging når `-ClientId` ikke er oppgitt. Gi aldri den appen rettigheter for CI: rettighetene på en flerleietaker-app blir bedt om fra alle kunder som godkjenner den.
- Rettighetene er applikasjonsrettigheter på SharePoint og må godkjennes av en administrator («Grant admin consent»); en rettighet som er lagt til uten godkjenning, virker ikke. `TermStore.Read.All` ble lagt til 2026-10-12 for integrasjonstestene, som leser termlageret: uten den svarer termlageret 403, og de testene hoppes over med den begrunnelsen. Resten står under «API permissions» på appen.
- App-only trimmes ingenting etter en brukers tilgang. Det en bruker bare får se med tilgang, prøves derfor av e2e-brukeren.
- Appen finnes i Entra admin center under App registrations. Hvilken app en kjøring brukte, viser Sign-in logs, fanen «Service principal sign-ins», ved kjøringens tidspunkt (ressursen «Office 365 SharePoint Online»).
- Sertifikatet har en utløpsdato, som står under «Certificates & secrets» på appen. Ved fornyelse lastes den offentlige delen opp der, og `CI_CERT_BASE64` byttes ut med den nye PFX-en i base64 i repoets hemmeligheter. Integrasjonstestene leser en PFX med tomt passord eller helt uten passord.

### CI (channels/test)

[ci-channel-test](../../.github/workflows/ci-channel-test.yml) bygger en pakke for kanalen [test](../../channels/test.json), distribuerer den til URL-en som er spesifisert i `SP_URL_TEST`, og kjører deretter Playwright-røyktestene i `e2e/` mot den (jobben «End-to-end smoke (test channel)») og, ved siden av dem, integrasjonstestene i `integration/` (jobben «Integration tests (test channel)», rapport i artefaktet `integration-report-test-channel`). Pakkejobben (`[apps-only]`) skriver tiden per prosjekt i jobbens sammendrag og installerer ikke PnP.PowerShell, som bare malene trenger. Rapporten lastes opp som artefaktet `playwright-report-test-channel`, uten sporingene og uten innloggingens egne resultater; hvordan den leses står under «Testregime». Siste steg i begge testjobbene, «Publish the report to the test report site», legger rapporten på testrapportsiden (se under) og lenken i jobbens sammendrag. Arbeidsflyten kan også startes manuelt for en gren, med `gh workflow run ci-channel-test.yml --ref <gren>` eller knappen «Run workflow» i Actions-fanen. Fanen leser `main`s kopi av arbeidsflyten, som har utløseren siden 1.15.0.

Alle kjøringene oppgraderer den samme testhuben og appkatalogen, uansett branch, så de deler én `concurrency`-gruppe (`ci-channel-test`): en kjøring venter mens en annen kjører, i stedet for at to deployer samtidig og overskriver hverandres pakker. GitHub holder bare den nyeste ventende kjøringen i gruppen og avbryter en eldre som venter. På samme branch inneholder den nyeste commiten endringene fra den eldre, men malene fra en avbrutt full kjøring blir ikke lagt på. Push derfor commiten som trenger full kjøring sist, eller vent til den er ferdig.

Bygget fra en manuelt startet kjøring for en gren blir liggende på testhuben bare til neste kjøring, og et push til release-branchen er en slik kjøring. Før noe prøves for hånd på testhuben, sjekk derfor hvilket bygg som ligger der: `gh run list --workflow ci-channel-test.yml --limit 3` viser gren og commit for den nyeste grønne kjøringen, og bunnteksten på huben viser versjonen med commiten. 30. november 2026 la et push til `releases/1.16` sine pakker over en grens bygg to timer etter grenens kjøring, og første side som ble åpnet, feilet på det gamle manifestet («E2E feiler etter utrulling til testkanalen» i [Testregime](../spfx/testing.md)). En manuelt startet kjøring på feil commit kan avbrytes mens den er i byggejobben (`gh run cancel <kjøring>`): ingenting når tenanten før oppgraderingsjobben starter.

### Testrapportsiden

Testrapportsiden viser Playwright-rapporten og integrasjonsrapporten fra hver kjøring av `ci-channel-test.yml` i nettleseren, så ingen trenger å laste ned et artefakt eller kjøre `show-report`. Det er et privat GitHub Pages-område på branchen `gh-pages` i et eget, privat repo (variabelen `TEST_REPORTS_REPOSITORY`, for eksempel `Puzzlepart/prosjektportalen365-test-reports`). Adressen er tilfeldig, `https://<ord>.pages.github.io/`, og endres ikke så lenge Pages er slått på. Lenken står i jobbens sammendrag. Forsiden lister kjøringene de siste 7 dagene, nyeste først; hvordan rapportene leses, står i «Testregime». Siden viser også enhetstestene til [sp-js-provisioning](https://github.com/Puzzlepart/sp-js-provisioning), på en egen side i mappen `sp-js-provisioning/` som forsiden lenker til; se «Andre repoer på siden» under.

**Hvorfor privat, og hvorfor i et annet repo.** `Puzzlepart/prosjektportalen365` er offentlig: artefaktene kan lastes ned av alle som er logget inn på GitHub, og et Pages-område fra repoet ville vært offentlig. Rapportene inneholder snapshot av sider i testtenanten, og Playwrights sporinger inneholder e2e-brukerens øktinformasjonskapsler, `storageState` og forespørselshodene; Playwright 1.63 maskerer ingenting (sjekket 2026-10-14). Pages med tilgangskontroll finnes bare for private og interne repoer på GitHub Enterprise Cloud. Puzzlepart-organisasjonen er på Enterprise Cloud (ikke EMU), med `members_can_create_private_pages=true`. Uten EMU er et Pages-område offentlig som standard, også fra et privat repo, så synligheten må settes til privat med en gang Pages er slått på, før CI publiserer noe. Området kan åpnes av alle med lesetilgang til rapportrepoet. Organisasjonens basisrettighet er skriv, så det er alle organisasjonens 40 medlemmer (14. oktober 2026): de samme som allerede har skrivetilgang til det offentlige repoet og gjennom en arbeidsflyt kunne lest hemmelighetene der.

**Slik virker det.** Siste steg i E2E-jobben og i integrasjonsjobben, «Publish the report to the test report site» (`if: !cancelled()`, `continue-on-error: true`, `timeout-minutes: 10`), kjører `.tasks/publish-test-report.js` (CommonJS, uten avhengigheter):

1. Sjekker at området er privat, og publiserer ingenting ellers: rapportrepoet er ikke offentlig (jobbens `GITHUB_TOKEN` ser ingen andre private repoer, så API-et svarer 404), repoets offentlige Pages-adresse (`https://puzzlepart.github.io/<repo>/`) viser ingenting uten innlogging (hos et privat område sender den videre til områdets egen adresse og derfra til innloggingen på GitHub, en side som svarer 200, så det er hvor videresendingene ender som avgjør), og `TEST_REPORTS_URL` svarer ikke på en anonym forespørsel med innhold (et privat område sender videre til innloggingen på GitHub). Sjekken kjøres ved hver publisering, fordi alle administratorer av rapportrepoet kan sette synligheten tilbake til offentlig. 14. oktober 2026 var alle private Puzzlepart-repoer med Pages offentlige.
2. Henter `gh-pages` i rapportrepoet over SSH med deploy-nøkkelen. GitHubs vertsnøkler leses fra `https://api.github.com/meta`, så den første tilkoblingen sjekkes i stedet for å stoles på.
3. Kopierer rapporten til `runs/<kjørings-id>-<forsøk>/<suite>/`: `e2e/playwright-report` for `e2e` og `integration/test-results` for `integration`. Ved siden av skrives `runs/<kjørings-id>-<forsøk>/<suite>.json` med utfallet av teststeget, antallene (fra Playwrights `test-results/results.json` når steget gir `--results`, ellers fra sammendraget HTML-rapporten bygger inn i sin `index.html`), kjøringen og repoet, commiten, branchen, emnelinjen (`COMMIT_SUBJECT`, ved en manuell kjøring fra `git log`) og `publishedAt`. Et nytt forsøk av en kjøring får dermed en egen rad.
4. Sletter kjøringer eldre enn 7 dager, like lenge som artefaktene (organisasjonen holder artefakter og logger i høyst 7 dager), og deretter de eldste kjøringene så lenge kjøringene til sammen er over 800 MB, siden Pages publiserer høyst 1 GB. Kjøringen som publiseres, slettes aldri. En fil over 95 MiB utelates med en advarsel, siden git avviser filer over 100 MiB. Bare kjøringene under `runs/` telles og slettes: et annet repos mappe på siden røres ikke.
5. Skriver `.nojekyll`, så Pages publiserer filene som de er, uten Jekyll, og `index.html`, forsiden (på engelsk): kjøring, commit og en kolonne for E2E og en for integrasjon med utfall, antall og lenke, og under innledningen linjen «Also on this site» med en lenke til siden til hvert annet repo som publiserer hit (mappene med en `project.json` som navngir dem). Forsiden og hver rapports side får merket «Internal only» nederst til høyre, også rapportene som lå der fra før.
6. Pusher én commit uten foreldre med `--force-with-lease`, så branchen aldri samler historikk med gamle rapporter. E2E- og integrasjonsjobben kjører samtidig og pusher begge. Pushen lykkes bare om branchen står der den sto da den ble hentet; en push som taper fordi den andre jobben kom først, begynner på nytt fra steg 2, opptil fem forsøk. Avviser GitHub deploy-nøkkelen eller svarer ikke (`Permission denied (publickey)`, `Could not read from remote repository`, et kall som når tidsgrensen), venter skriptet lenger før neste forsøk (10, 20, 30 og 40 sekunder), og loggen sier at rapportrepoet ikke kunne nås, ikke at en annen jobb kom først. Et git-kall som henger, avbrytes etter 5 minutter, og SSH-tilkoblingen har egne tidsgrenser. Før pushen sjekker skriptet at commiten bare endrer det publiseringen eier (`runs/`, `index.html` og `.nojekyll`). Endrer den noe annet, pusher skriptet ingenting og prøver ikke på nytt.

Til slutt skriver skriptet lenken til rapporten og til forsiden i jobbens sammendrag (`$GITHUB_STEP_SUMMARY`). Pages publiserer endringen et minutt eller to etter steget, med arbeidsflyten `pages-build-deployment` i rapportrepoet. En feil i publiseringen, også et offentlig område eller et steg som når tidsgrensen, gjør ikke jobben rød, men vises som en advarsel og som en linje i jobbens sammendrag («Not published to the test report site: …»): jobbens resultat er testenes. Skriptets tester ligger i `.tasks/publish-test-report.test.js` og kjører mot et lokalt bart repo (`TEST_REPORTS_REMOTE`) med `npm run test:tasks`, som pull request-jobben i `ci-build-debug.yml` kjører. Skriptet og testene er like byte for byte i sp-js-provisioning: en endring gjøres i det ene repoet og kopieres til det andre.

**Når publiseringen feiler.** Advarselen «Test report site» sier hvorfor. Står det «could not reach the site repository», sjekk [githubstatus.com](https://www.githubstatus.com) først: 4. november 2026 feilet alle pushene i kjøring #1404 med `Permission denied (publickey)` under en hendelse hos GitHub (Git Operations), mens nøkkelen var i orden, og neste kjøring publiserte som vanlig. Er GitHub frisk, sjekk at nøkkelen finnes i rapportrepoet med skrivetilgang (`gh repo deploy-key list --repo Puzzlepart/prosjektportalen365-test-reports`) og når hemmeligheten sist ble satt (`gh secret list --repo Puzzlepart/prosjektportalen365`). Mangler en av dem, lag en ny nøkkel etter steg 4 i engangsoppsettet nedenfor, og slett den gamle med `gh repo deploy-key delete <id> --repo Puzzlepart/prosjektportalen365-test-reports`. Rapportene fra en kjøring som ikke ble publisert, ligger i artefaktene.

| Navn | Type | Innhold |
|---|---|---|
| `TEST_REPORTS_DEPLOY_KEY` | hemmelighet | Den private delen av en SSH-deploy-nøkkel med skrivetilgang til rapportrepoet |
| `TEST_REPORTS_REPOSITORY` | variabel | Rapportrepoet, `eier/navn` |
| `TEST_REPORTS_URL` | variabel | Områdets adresse, for lenkene i jobbens sammendrag og sjekken av at området er privat |

Uten `TEST_REPORTS_REPOSITORY`, `TEST_REPORTS_URL` eller `TEST_REPORTS_DEPLOY_KEY` skriver steget bare en `::notice` om at testrapportsiden ikke er satt opp, og avslutter med 0, så CI virker før området finnes. Rapportene ligger da bare i artefaktene.

Området ble satt opp 26. oktober 2026 etter stegene under: rapportrepoet er `Puzzlepart/prosjektportalen365-test-reports`, og adressen står i variabelen `TEST_REPORTS_URL`.

**Engangsoppsett.** En med administratortilgang i organisasjonen gjør det én gang, i denne rekkefølgen. CI oppretter ingenting selv.

> **Viktig:** Pages er offentlig som standard, også fra et privat repo. Gjør området privat (steg 3) før hemmeligheten og variablene settes (steg 4 og 5): fra da publiserer hver kjøring rapportene, med sporingene.

1. Opprett et privat repo bare for rapportene, uten hemmeligheter og uten issues:

   ```bash
   gh repo create Puzzlepart/prosjektportalen365-test-reports --private --add-readme --description "CI test reports for prosjektportalen365 (private GitHub Pages)"
   ```

2. Lag branchen `gh-pages` fra `main`:

   ```bash
   gh api repos/Puzzlepart/prosjektportalen365-test-reports/git/refs -f ref=refs/heads/gh-pages -f sha=$(gh api repos/Puzzlepart/prosjektportalen365-test-reports/git/ref/heads/main --jq .object.sha)
   ```

3. Slå på Pages fra den branchen, og gjør området privat med en gang:

   ```bash
   gh api -X POST repos/Puzzlepart/prosjektportalen365-test-reports/pages -f 'source[branch]=gh-pages' -f 'source[path]=/'
   ```

   ```bash
   gh api -X PUT repos/Puzzlepart/prosjektportalen365-test-reports/pages -F public=false
   ```

   Det samme i nettleseren: Settings > Pages, Source «Deploy from a branch», `gh-pages`, `/ (root)`, og «GitHub Pages visibility» Private. Sjekk i et privat nettleservindu at adressen ber om innlogging på GitHub. Adressen er tilfeldig:

   ```bash
   gh api repos/Puzzlepart/prosjektportalen365-test-reports/pages --jq .html_url
   ```

   Actions må være slått på i rapportrepoet, fordi Pages bygger området med arbeidsflyten `pages-build-deployment` der.

4. Lag deploy-nøkkelen, legg den offentlige delen i rapportrepoet med skrivetilgang og den private som hemmelighet i dette repoet, og slett begge filene etterpå:

   ```bash
   ssh-keygen -t ed25519 -N "" -C "prosjektportalen365 CI test reports" -f pp365-test-reports
   ```

   ```bash
   gh repo deploy-key add pp365-test-reports.pub --repo Puzzlepart/prosjektportalen365-test-reports --allow-write --title "prosjektportalen365 CI"
   ```

   ```bash
   gh secret set TEST_REPORTS_DEPLOY_KEY --repo Puzzlepart/prosjektportalen365 < pp365-test-reports
   ```

   ```bash
   rm pp365-test-reports pp365-test-reports.pub
   ```

5. Sett variablene, med adressen fra steg 3:

   ```bash
   gh variable set TEST_REPORTS_REPOSITORY --repo Puzzlepart/prosjektportalen365 --body Puzzlepart/prosjektportalen365-test-reports
   ```

   ```bash
   gh variable set TEST_REPORTS_URL --repo Puzzlepart/prosjektportalen365 --body https://<ord>.pages.github.io/
   ```

Neste kjøring av `ci-channel-test.yml` publiserer. Valgfri herding: et regelsett (ruleset) i rapportrepoet som beskytter `main` mot deploy-nøkkelen, som ellers kan pushe til alle brancher der. Sett aldri Pages-synligheten tilbake til offentlig.

**Andre repoer på siden.** sp-js-provisioning publiserer enhetstestene sine til det samme området, med det samme skriptet: `.tasks/publish-test-report.js` og testene er like byte for byte i begge repoene, og `git hash-object .tasks/publish-test-report.js` gir samme ID i begge. Et annet repo kaller skriptet med `--project <navn>` (sp-js-provisioning: `--project sp-js-provisioning --suite unit --title Unit`, fra jobben «Publish the unit report to the test report site» i sin `ci.yml`, ved push til `main`) og skriver da bare i mappen `<navn>/`: kjøringene i `<navn>/runs/<kjørings-id>-<forsøk>/<suite>/`, en egen side `<navn>/index.html` med en kolonne per testsett, og `<navn>/project.json`. Det skriver aldri forsiden eller `.nojekyll`: linjen «Also on this site» lages av denne publiseringen (uten `--project`) fra `<navn>/project.json`. Hvert repo sletter bare sine egne kjøringer: sp-js-provisioning dem eldre enn 7 dager og de eldste over 100 MB, så de to budsjettene til sammen holder seg under Pages' 1 GB.

Sjekken før pushen gjør at en eldre eller nyere kopi av skriptet i det ene repoet ikke kan slette eller endre det andre repoets rapporter. Testene kjører publiseringen slik den har vært på `releases/1.15` (`.tasks/fixtures/`: blob `b37ae3bb3` til `3f0389819`, og `5a0af8e8`, uendret) og den nye mot hverandre, i begge rekkefølger, så en branch som ennå har en gammel kopi, kan publisere ved siden av. En gammel kopi kjenner ikke linjen og lager forsiden uten den.

Hvert repo har sin egen deploy-nøkkel med skrivetilgang på rapportrepoet (GitHub godtar en offentlig nøkkel som deploy-nøkkel på bare ett repo), og sin egen hemmelighet `TEST_REPORTS_DEPLOY_KEY` og variablene `TEST_REPORTS_REPOSITORY` og `TEST_REPORTS_URL`, satt som i steg 4 og 5 over med repoets navn. For sp-js-provisioning står oppsettet i [spesifikasjonen for testrapportene](https://github.com/Puzzlepart/sp-js-provisioning/blob/main/docs/specs/test-report-site.md).

### CI (build debug)

[ci-build-debug](../../.github/workflows/ci-build-debug.yml) bygger testkanalens utgivelsespakke slik pakkejobben i `ci-channel-test` gjør, men ruller den ikke ut og trenger ingen hemmeligheter. Den er til å prøve og måle endringer i selve bygget (nye brytere i `Build-Release.ps1`, oppsettet av Rush og Heft) før de levende arbeidsflytene tar dem i bruk. Den kjører ved _push_ når emnelinjen inneholder `[build-debug]`, med samme argumenter som pakkejobben i `ci-channel-test`: `-RushTimeline` (tiden per prosjekt skrives i loggen og i jobbens sammendrag) og `-SkipPnPPowerShell` (bare PnP-malene, som jobben hopper over, trenger modulen). En endring i bygget legges inn her først, som en ny bryter i `Build-Release.ps1`, og flyttes til de levende arbeidsflytene når den er bevist. Pakken og Rush-loggene lastes opp som `release-package-debug` og `rush-logs-debug`.

Den kjører også på hver pull request mot en release-branch (`releases/**`), uten tag og uten stifilter. Der er den bygget branch-beskyttelsen krever før merge, jobben «Build release package (pull request)»: full `rush rebuild` med Jest, dekningsgulvene, pakkebevisene og, etter bygget, skriptenes tester (`npm run test:tasks`), uten utrulling og uten hemmeligheter. En ny push til samme pull request avbryter bygget som kjører.

To ting å vite når du måler: løperne varierer mye (samme bygg har tatt 506 og 711 sekunder), så bare tider fra samme kjøring kan sammenlignes. Og `package-solution` lager ny GUID for «Client Side Assets»-funksjonen og nye relasjons-ID-er (`Id="r5"`) ved hver kjøring, så to `.sppkg` fra samme kode er bare like når disse er maskert. Et faseinndelt bygg (build og test som egne Rush-faser) er prøvd og var tregere på GitHubs firekjerners løpere; resultatet står i `docs/plans/dependency-upgrades-phase-5.md`, slice 1c.

### Bygg utgivelse (main)

[build-release](../../.github/workflows/build-release.yml) kjører ved _push_ til `main` som endrer noe under `SharePointFramework/`, `Install/` eller `Templates/`. Den bygger utgivelsespakken og testkanalens pakke, og kurs-pakken med `[build-kurs]`, og laster dem opp som artefaktene `release-package`, `release-package-test` og `release-package-kurs`. Den ruller ikke ut noe, og tar rundt 25 minutter. Hvordan pakkene brukes i en utgivelse, står i [Opprettelse av en ny versjon](../utgivelse/opprette-ny-versjon.md).

### Felles for arbeidsflytene

- **Tidsgrenser.** Hver jobb har `timeout-minutes`: bygg 45, full oppgradering 60, pakkeoppgradering 20, E2E 30, integrasjonstester 20 og `UpgradeAllSitesToLatest.ps1` 120. Publiseringsstegene til testrapportsiden har sin egen grense på 10 minutter, så et steg som henger, ikke tar testjobben med seg. GitHubs standard er seks timer, og når kjøringene venter på hverandre (`concurrency`), holder en jobb som henger, alle senere like lenge.
- **Minne.** Kjøreren har 16 GB. `NODE_OPTIONS=--max-old-space-size=8192` er et tak per prosess og begrenser ikke kjørerens minne: testene til hver løsning kjører i tre Jest-arbeidere i tillegg, og to løsninger bygger samtidig (`RUSH_PARALLELISM=2`). En arbeider beholder rundt 120 MB for hver testfil den har kjørt, så `pp365-jest-config` bytter ut en arbeider som holder mer enn 1 GB når en testfil er ferdig (`workerIdleMemoryLimit`). 30. november 2026 ble to bygg stoppet utenfra tolv minutter inn i `rush rebuild`, med «The runner has received a shutdown signal» og exit 143 i jobbens fulle logg, ingen `[ERROR]` fra byggeskriptet og alle senere steg hoppet over, også opplastingen av Rush-loggene. Minneloggen fra et bygg uten grensen (debug-kjøring 46614159994, 1. desember) viste 15,4 av 16 GB i bruk og 2 av 3 GB vekselminne ti minutter inn i bygget, idet testene til ProjectWebParts gikk mot slutten mens ProjectExtensions bygget; arbeiderne til ProjectWebParts holdt da 7,5 GB til sammen. GitHub dokumenterer ingen årsak til meldingen; de som vedlikeholder kjørerbildene, har gjenskapt den ved å bruke opp minne og vekselminne. `Build-Release.ps1` skriver derfor i CI en `[memory]`-linje hvert halve minutt under bygget, med minne i bruk, vekselminne og de fire største prosessene. Les dem når et bygg blir stoppet, og før parallelliteten økes eller testene får flere arbeidere. Med grensen var toppen 14,3 GB og ikke noe vekselminne (debug-kjøring 46617557663). Den toppen var én testfil i PortfolioExtensions, malkatalogens, der jsdoms selektorcache ikke rakk til; det er rettet i `lib/setup.js` i `pp365-jest-config` (se [Testregime](../spfx/testing.md)).
- **Rettigheter.** `permissions: contents: read` for `GITHUB_TOKEN`; bare SBOM-jobben skriver, siden den committer `SBOM.md` ved manuell kjøring. Publiseringsstegene i `ci-channel-test.yml` pusher til et annet repo, rapportrepoet bak testrapportsiden, med deploy-nøkkelen `TEST_REPORTS_DEPLOY_KEY` over SSH, ikke med `GITHUB_TOKEN`.
- **Rush-loggene** lastes opp som artefakt (`rush-logs-…`, 7 dager) når et bygg feiler. `Build-Release.ps1` skriver bare de siste 200 linjene i jobbloggen.
- **Hemmelighetene** sendes til skriptene som `$env:CI_CERT_BASE64`, `$env:CI_TENANT` og `$env:CI_CLIENT_ID`, som PowerShell leser når steget kjører. De skrives dermed aldri inn i stegets skript på runneren.
- **PnP.PowerShell** installeres i CI med `Install-ModuleWithRetry` fra `Install/Scripts/SharedFunctions.ps1`: tre forsøk med 30 sekunder imellom, siden runneren av og til ikke når PowerShell Gallery (kjøring 38522211703).
- **Versjoner av actions:** `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-artifact@v7` og `actions/download-artifact@v8`, som alle kjører på Node 24.
- **Versjonsstempling:** `ci-releases.yml`, `ci-channel-test.yml` og `ci-build-debug.yml` setter `PP365_BUILD_NUMBER` (se [Installasjonskanaler](../maler/kanaler.md)).

### Aktive arbeidsflyter

GitHub kjører bare arbeidsflytfilene som ligger rett i `.github/workflows/`. Mappen `unused/` med `automatic_chores.yml`, `ci-channel-i18n.yml` og `pr-package-spfx-dev.yml` ble slettet 14. oktober 2026. Den påkrevde sjekken «Rush Install and Rebuild» i branch-beskyttelsen kom fra den siste og kunne aldri kjøre; branch-beskyttelsen skal kreve «Build release package (pull request)» i stedet. PR-jobben har et eget navn fordi en push til samme commit uten `[build-debug]` gir en hoppet-over jobb, og GitHub regner en hoppet-over jobb som bestått for en påkrevd sjekk. En hoppet-over jobb får det uevaluerte uttrykket i `name:` som navn (`github.event_name == 'pull_request' && …`), og listen over sjekker i branch-beskyttelsen viser den teksten også. Velg «Build release package (pull request)», som listen viser når en pull request har kjørt bygget den siste uka. Legg kravet i en regel for det eksakte navnet på release-branchen (nå `releases/1.16`): den går foran jokertegnregelen `releases/1.1*`, og branchene til og med `releases/1.14` har ingen arbeidsflyt som kjører på pull requests. Hver ny release-branch trenger sin egen regel. Uten den gjelder jokertegnregelen, som bare krever `task-list-completed`, og et rødt bygg stopper ikke en merge.

| Arbeidsflytfil        | Beskrivelse                                                                  | Utløser                                                                                  |
| --------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `ci-releases.yml`     | Bygg og oppgrader utviklingsmiljøet; ny installasjon med `[fresh-install]`   | Push til `releases/1.16` eller `main` (stier: SPFx, Install, Templates)                  |
| `ci-channel-test.yml` | Bygg og distribuer testkanalen, og kjør Playwright- og integrasjonstestene mot den | Push til `releases/1.16` eller `main` (stier: SPFx, Install, Templates, e2e, integration, `.tasks/publish-test-report.js` og arbeidsflytfilen) |
| `ci-build-debug.yml`  | Bygg testkanalens pakke uten utrulling: for å prøve endringer i bygget, og som påkrevd bygg på pull requests | Push til `releases/1.16` eller en `feat/**`-branch med `[build-debug]` i emnelinjen, og hver pull request mot `releases/**` eller `main` |
| `build-release.yml`   | Bygg utgivelsespakke og test/kurs-kanalpakker                                | Push til `main` (stier: SPFx, Install, Templates)                                        |
| `generate-sbom.yml`   | Generer SBOM.md som artefakt; committer den bare ved manuell kjøring fra en branch | Tag-push `v*` eller manuell utløsning                                              |
| `skills.yml`          | Sjekk at agentferdighetene bare ligger i `.claude/skills` (`npm run check-skills`) | Push og pull request som endrer `.claude/skills`, `.github/skills` eller `.agents/skills` |

**`main`.** Fra 11. november 2026 kjører `ci-releases.yml` og `ci-channel-test.yml` også ved push til `main`, ved siden av `build-release.yml`. Det som når `main`, enten squash-commiten fra en release-PR eller en endring gjort rett på `main`, rulles da ut og testes som på release-branchen. Før det ble ingenting på `main` rullet ut eller testet mot en tenant. `main` og release-branchen deler utviklingshuben og testhuben, og `main`s bygg ligger der til neste push til release-branchen legger dens bygg tilbake. `[skip-ci]` hopper over utrullingen og testene på `main` som ellers, men ikke `build-release.yml`. En pull request mot `main` får det samme bygget som en mot release-branchen, «Build release package (pull request)».

Hvilke brancher en arbeidsflyt kjører på, leses fra arbeidsflytfilen i commiten som pushes. En branch kan derfor få CI ved å legge seg selv til i sin egen kopi av filen, slik fase 5 gjorde i `ci-channel-test.yml`.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#readme-generering)

## ➤ README-generering

README er automatisk generert ved hjelp av [@appnest/readme](https://github.com/andreasbm/readme). Hoved-README er generert fra [.README](../../.README), mens denne utviklerguiden er generert fra [.README](../.README). Generering konfigureres med `blueprint.json`-filene.

For hoved-[.README](../../.README)-generering er de forskjellige delene inkludert fra [readme](../../readme)-mappen på rotnivå.

For å kjøre generering manuelt:

```powershell
npm run generate-readme
```

Generering kjøres også automatisk som del av `postversion`-hooken.



[![-----------------------------------------------------](https://raw.githubusercontent.com/andreasbm/readme/master/assets/lines/cut.png)](#sbom-generering)

## ➤ SBOM-generering

### Hva er SBOM?

SBOM (Software Bill of Materials) er en liste over programvarekomponentene, bibliotekene og avhengighetene som brukes i Prosjektportalen 365. Vår SBOM lister de direkte avhengighetene slik `package.json` i hvert prosjekt oppgir dem (spesifikatoren, f.eks. `~9.74.8`), ikke de løste versjonene i lockfila eller de transitive avhengighetene. Den gir innsyn i hvilke åpen kildekode- og tredjepartskomponenter som er inkludert i prosjektet, noe som er viktig for:

- **Sikkerhet**: Identifisering av sårbare avhengigheter
- **Etterlevelse**: Oppfyllelse av regulatoriske krav
- **Lisenshåndtering**: Forståelse av lisensforpliktelser
- **Åpenhet**: Gi interessenter innsikt i prosjektets komponenter

### Automatisk generering

SBOM-en genereres automatisk når:

1. **Versjonsoppdateringer**: Når du kjører `npm version patch` eller `npm version minor`, regenererer `postversion`-hooken automatisk SBOM-en
2. **GitHub-utgivelser**: Når en versjons-tag (f.eks. `v1.12.0`) pushes til GitHub, genererer arbeidsflyten SBOM-en og laster den opp som byggartefakt. Den committer ingenting: en tag kan ikke få en ny commit, og `SBOM.md` fulgte allerede med `postversion`
3. **Manuell utløsning**: GitHub-arbeidsflyten kan utløses manuelt fra fanen «Actions». Kjørt fra en gren committer den også en endret SBOM til grenen

### Manuell generering

For å generere SBOM-en manuelt:

```bash
npm run generate-sbom
```

Dette vil:
- Lese `package.json` i roten og i hvert prosjekt i `rush.json`
- Samle alle avhengigheter (både produksjons- og utviklingsavhengigheter)
- Generere en omfattende SBOM.md-fil i roten av repoet
- Inkludere metadata som versjoner og hvilke prosjekter som bruker hver avhengighet

### Innhold i SBOM

Den genererte SBOM-en inkluderer:

- **Prosjektoversikt**: Totalt antall avhengigheter og prosjekter
- **Prosjekter i monorepoet**: Liste over alle pakker med antall avhengigheter
- **Alle avhengigheter**: Konsolidert liste over alle unike avhengigheter
  - Produksjonsavhengigheter
  - Utviklingsavhengigheter
  - Versjonsinformasjon
  - Bruksinformasjon (hvilke prosjekter som bruker hver avhengighet)
- **Detaljert oversikt**: Prosjektspesifikke avhengighetslister
- **Dokumentasjon**: Hvordan oppdatere SBOM-en og etterlevelsesformasjon

### Filplassering

SBOM-en genereres som `SBOM.md` i roten av repoet og committes til versjonskontroll.

### GitHub-arbeidsflyt

Arbeidsflyten for SBOM-generering (`.github/workflows/generate-sbom.yml`) kjøres automatisk når versjons-tagger pushes. Den kan også utløses manuelt via GitHub Actions.

Arbeidsflyten:
1. Installerer avhengigheter
2. Genererer SBOM-en
3. Laster opp SBOM-en som byggartefaktet `sbom`
4. Bare ved manuell kjøring fra en gren: committer og pusher SBOM-en til grenen hvis avhengighetene er endret (tidsstempelet «Generated» alene teller ikke)

### Skriptdetaljer

Skriptet for SBOM-generering ligger i `.tasks/generate-sbom.js` og følger disse beste praksisene:

- **CycloneDX-inspirert format**: Basert på industristandarder
- **Fullstendig dekning**: Leser prosjektene fra `rush.json`, så et nytt prosjekt kommer med uten endring i skriptet
- **Lesbart format**: Generert som Markdown for enkel visning
- **Rik på metadata**: Inkluderer versjonsnumre og avhengighetsrelasjoner
- **Automatisert**: Integreres med eksisterende bygge- og versjoneringsprosesser

### Oppdatering av avhengigheter

Når du oppdaterer avhengigheter:

1. Oppdater de relevante `package.json`-filene
2. Kjør `npm run rush:update` i roten (aldri `npm install` i en løsning)
3. Kjør `npm run generate-sbom` for å oppdatere SBOM-en
4. Commit både endringene i package.json og den oppdaterte SBOM.md

Merk: SBOM-en vil bli automatisk regenerert under versjonsoppdateringer, men det er god praksis å oppdatere den når du gjør betydelige avhengighetsendringer.

### Sikkerhetshensyn

SBOM-en kan brukes med sikkerhetsanalyseverktøy for å:
- Identifisere kjente sårbarheter i avhengigheter
- Sjekke for utdaterte pakker
- Verifisere lisensoverensstemmelse
- Overvåke sikkerhetsadvarsler

Anbefalte verktøy:
- `node common/scripts/install-run-rush-pnpm.js audit` - pnpms sikkerhetsskanner over hele Rush-lockfila (`--prod` for bare produksjonsavhengighetene). `npm audit` i roten ser bare rotens egne avhengigheter
- GitHub Dependabot - varsler om sårbare avhengigheter (de automatiske sikkerhetsoppdateringene er slått av i repoet)
- Snyk - Kontinuerlig sikkerhetsovervåking
- OWASP Dependency-Check - Sårbarhetsdeteksjon

`xlsx` (Excel-eksporten i `shared-library`) hentes fra SheetJS' egen CDN (`https://cdn.sheetjs.com/xlsx-<versjon>/xlsx-<versjon>.tgz`), ikke fra npm, så GitHubs avhengighetsgraf og Dependabot ser den ikke, og npm-registerets sikkerhetsmeldinger dekker bare versjonene som ligger der. Sjekk [SheetJS' sikkerhetsmeldinger](https://cdn.sheetjs.com/advisories/) ved hver utgivelse.
