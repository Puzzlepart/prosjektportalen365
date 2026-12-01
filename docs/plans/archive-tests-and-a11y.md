# The archive: tests, end to end and universal design, as the rest of PP365

Status: decided with the user, 2026-11-17 to 2026-12-01 (D1, D3 to D6 and F8's handling; D2 waits
with the dashboard, which the user set aside on 2026-11-18); slice 0 done on `feat/archive` but for
the dashboard's share, slice 1 on 2026-12-01 but for its tenant tests in slice 3 and what it
left of F6, and slice 2 on 2026-12-01 but for the dashboard's share (the slice log).
`feat/archive` lives on as a branch until after a pilot and
test period at a customer in 2027 (D1): rebased on `origin/main` e8397b018 on 2026-11-18 (23
commits, tip ee999e7f4), and from then on kept current on the open release branch.
`feat/archive-dashboard` (15 commits on the archive's tip of 2026-11-16, 016ed0941) is untouched
since. The plan belongs on `feat/archive`; slices branch off it, or are committed on it, as the
user prefers.

## Goal and non-goals

Goal: the archive work gets the layers the rest of the portal has before the pilot and the merge
(D1). That is manual archiving and the phase change's archive step (ProjectWebParts), the archive
status in Prosjektinformasjon, the hub's archive log, and the hub dashboard Arkivoversikt
(PortfolioWebParts; it waits on its branch, set aside on 2026-11-18). The layers: Jest unit and
component tests with jest-axe in every build; integration tests of the data layer, and Playwright
smoke, flows and axe scans, on the arkiv hub after its upgrade (D5); the pp365-a11y audit with a
hand round; its rows in `.development-guide/spfx/testoversikt.md` and `tilgjengelighet.md`; and
the coverage floors held.

Non-goals: the external flows that do the archiving from the log (Power Automate or Logic Apps,
the customer's); SharePoint's own views of `Arkiveringslogg`; new archive features. Usage
statistics for the archive come before the pilot (D6, slice 7).

## Where the branches stand (2026-11-16)

### The rebase

`feat/archive` was rebased on `origin/main`, then `feat/archive-dashboard` on it, both with rename
detection off (`-X no-renames`): no file the archive touches was moved on `main`, and with it on,
git paired the archive's new `ArchiveSelection` with `main`'s changed `ArchiveView`. Each result
was checked against a single three-way merge (`git merge-tree`): they differ only in the files
resolved by hand. Conflict markers: none. Loc triads balanced: ProjectWebParts 531 keys and
PortfolioWebParts 434, no duplicates, no `,,`. Resolutions that change what either side wrote:

1. **The archive webhook is gone**, as the branch intends: `runArchiveHook`, `hookArchiveUrl` and
   `hookArchiveAuth` (web part properties, manifest, property pane). `main`'s later fix to it
   (`void fetch`, the hook running when the log was not written) went with it. Breaking for
   customers whose flows hang on the webhook: «Fjernet» in the changelog, and the trigger on the
   list (`docs/fasebytte-og-arkivering.md`, D) in the release notes.
2. **The archive log keeps `main`'s error handling.** `main` moved `logArchiveOperations` to
   `ChangePhaseDialog/Actions/logArchiveOperations.ts` (with a test): it returns the hub's first
   error and stops on denied access. The archive's `spItemId`, `operation` and new import path
   were carried into it; its own copy in `Actions.tsx` (a `Logger` warning) was dropped.
   `SPDataAdapter` keeps `main`'s `Promise<Error | null>` and `isAvailable` check, with the
   archive's `itemId` and `operation` parameters and fields.
3. **One `FileTypeIcon`.** Both sides added one to shared-library; `main`'s (`FileTypeIcon.tsx`,
   tested, no Fluent v8) stays, the archive's `FileTypeIcon/index.tsx` went (beside `main`'s
   `index.ts` both would have emitted `index.js`). Its callers still pass a file name where `main`'s
   takes an extension (slice 0).
4. **The change-phase dialog stays a `dialog`.** The archive's `modalType='alert'` was dropped:
   Fluent ignores Escape on an alert dialog (pp365-a11y), `main` closes it on Escape and ignores a
   backdrop click itself, and `main`'s tests find it as `dialog`. `main`'s `aria-describedby` and
   focus on the content were kept, the archive's width and summary added.
5. **`main`'s accessibility fixes in components the archive deleted** did not survive: the old
   `ArchiveView` (section headers as buttons with `aria-expanded` and `aria-controls`, a
   `:focus-visible` ring) and `ArchiveStatusPopover` (status text no longer in the warning's orange,
   which read 2:1). Their equivalents in the new components are slice 5's.
6. **Lint:** the archive's `no-console` allow-list lived in `SharePointFramework/.eslintrc.yaml`,
   which `main` replaced with the ESLint 9 flat config; it was not carried over, and `main`'s
   `eslint-disable no-console` lines stay in the files outside the archive. The archive's stray
   `useState` import in the footer's `Assistant.tsx` was dropped (an error under
   `unused-imports`).
7. **Channels and build:** `arkiv` joined `-Channel`'s set in `Install/Build-Release.ps1` and
   `build:arkiv` the two solutions' scripts; `main`'s Node 26 guard replaced the archive's nvm
   switch (written for SPFx 1.17.4 on Node 16). The archive's `$env:SERVE_CHANNEL` lines stayed;
   `main`'s `modifySolutionFiles.js --force` makes them redundant.
8. **Docs:** «docs: dev guide channels» became empty, since `main`'s `maler/kanaler.md` covers the
   same ground, and was dropped; the generated `.development-guide/README.md` is `main`'s until
   `npm run generate-readme`.
9. **Dashboard:** `PortfolioWebParts/package.json` takes the dashboard's four dependencies on
   `main`'s list; `common/config/rush/pnpm-lock.yaml` is `main`'s and lacks them (D2, slice 0).

### What does not build or pass yet

Nothing has been built since the rebase. A read of the code on 2026-11-16 finds:

- **Compile errors.** `format` from `@fluentui/react` (no longer a dependency of the solutions;
  `main` takes it from `pp365-shared-library`): `ArchiveDialog.tsx`, `ArchiveSelection.tsx`,
  `SelectionSummary.tsx`, `ArchiveOverview.tsx`, `useArchiveData.ts`. `IColumn` from
  `@fluentui/react` in `useArchiveOverview.ts`. PnPjs 3's `getAll()` and
  `@pnp/sp/items/get-all` in `useArchiveData.ts` (`getAllItems` in shared-library replaces it). The
  dashboard's filter panels pass `isOpen` and `onDismiss`, which `main`'s `BasePanel` calls `open`
  and `onClose`.
- **`main`'s tests of what the archive replaced:**
  - `ArchiveStatus.test.tsx` reads `ARCHIVE_STATUS_COLORS` (gone: a compile error), mocks the old
    hook's return, and expects the section's `h3` (now in `ArchiveSection`) and the popover's tags;
  - `ChangePhaseDialog.test.tsx` mocks `./Views/ArchiveView/useArchiveView` (gone: the suite fails
    to load), and its WCAG 4.1.2 test reads the old section buttons;
  - `ProjectPhases.test.tsx` passes `hookArchiveUrl` and `hookArchiveAuth` (a compile error);
  - `useProjectPhasesDataFetch.test.tsx`'s adapter has no `getArchiveHistoryForItems`;
  - `useProjectInformationDataFetch.test.tsx` passes no `useArchive`, so the status it expects
    is no longer fetched;
  - the `usePhaseHooks` mocks still return a pair (harmless).
- **Lint and format** (errors fail the build): `ArchiveOverview`'s `defaultProps`, unused imports
  (`ArchiveOverview.tsx`, `LogStatusBadge.tsx`, `ArchiveSelection.tsx`), and Prettier throughout
  the dashboard (aligned columns, trailing commas, lines over 100) and in places in the dialog.
- **Dependencies:** `@fluentui/react-charting` 5.13.11 is Fluent v8 and brings `@fluentui/react` 8
  into PortfolioWebParts, which AGENTS.md rules out; `react-dropzone`, `@fluentui/react-motion` and
  `@fluentui/react-motion-preview` are imported nowhere. The lockfile has none of them, so
  `rush install` fails until `rush update` (after D2).
- **Coverage:** some 5,200 lines of TypeScript arrive without a test (`ArchiveDialog` 1,933,
  `ArchiveStatus` 611, `ArchiveOverview` 2,147). ProjectInformation's and the change-phase
  dialog's tests load the archive components, so ProjectWebParts' floors (60/72/58/60) will very
  likely be missed; PortfolioWebParts' (67/78/56/67) as soon as a test loads the dashboard. Only
  `Build-Release.ps1` fails on a floor.
- **CI:** `ci-channel-arkiv.yml` runs on every push to both branches. It sets up Node from
  `vars.NODE_VERSION`, which is 16.18.0, so the build stops at `main`'s Node 26 guard and deploys
  nothing; a push is red until D3, which modernizes it on `feat/archive` (2026-11-17). The test
  channel's workflows do not run on these branches.

## Inventory (from the code, 2026-11-16)

| Surface | Code (on the branch) | Reached by | Tests today |
|---|---|---|---|
| Archive section in Prosjektinformasjon: title, «Start arkivering», status | `ProjectInformation/ArchiveSection` | Prosjektinformasjon's `useArchive` (off by default; replaces `hideArchiveStatus`) | None |
| Archive status: message bar, popover with `ArchiveStatusDetails` (summary, segmented bar, filter chips, sortable operations table, refresh) | `ProjectInformation/ArchiveStatus` | The section, when the log has rows for the project | `main`'s test of the old popover (broken) |
| Manual archive dialog: selection, summary, progress, done; refresh; close confirmation | `ArchiveDialog/ArchiveDialog.tsx`, `useArchiveDialog.ts`, `useArchiveDialogData.ts`, `ArchiveProgress` | «Start arkivering» (`OPEN_DIALOG('ArchiveDialog')`, `ArchiveDialogContainer`) | None |
| Selection, shared: info card, documents table (search, filter menu, select all, «previously archived» and «modified after» stamps), lists table | `ArchiveDialog/ArchiveSelection` | The dialog and the phase change's archive step | None |
| Phase change's archive step: current phase's and phase-less documents; confirmation with summary, «Tilbake», close button | `ProjectPhases/ChangePhaseDialog` (`Views/ArchiveView`, `Actions`) | Fasevelger's `useArchive`, after the checkpoints | `logArchiveOperations.test.ts`; `ChangePhaseDialog.test.tsx` (broken) |
| Archive log on the hub: writes and reads | `ProjectWebParts/src/data/SPDataAdapter` (`getDocumentsForArchive`, `getListsForArchive`, `writeToArchiveLog`, `logDocumentArchive`, `logListArchive`, `getArchiveStatus`, `getArchiveHistoryForItems`); `shared-library` `DefaultCachingRefresh`, `getDocumentTypes(refreshCache)` | All of the above | None |
| Arkivoversikt on the hub: nav (Oversikt, Prosjekter, Dokumenter, Lister, Arkivlogg; Innstillinger a placeholder), day range, refresh, cards, line and donut charts, quick stats, four tables with search, Excel export, filter panel, sorting, column resize | `PortfolioWebParts/src/components/ArchiveOverview`, `webparts/archiveOverview` | The hub page `Arkivoversikt` (`Templates/Portfolio/Objects/ClientSidePages/Arkivoversikt.xml`) | None |
| Templates | `Arkiveringslogg` with the new `GtLog*` fields, `Arkiveringsloggelement`, the Arkivoversikt page, resx | The upgrade | `integration/tests/template.test.ts` knows none of them |

## Findings the plan acts on

Read from the code, not yet seen in a browser. Each gets a failing test before its fix.

- **F1. A manual archive always reports success.** `runArchive` in `useArchiveDialog.ts` counts
  only what `logDocumentArchive` and `logListArchive` throw, and both return the hub's error
  instead (`main`'s contract). An unreachable hub or a denied write reads as done, and «Prøv igjen»
  writes every row again. The phase change reads the returned error (`logArchiveOperations`).
- **F2. Reads stop at 100.** The documents (`getDocumentsForArchive`) and the log
  (`getArchiveStatus`, `getArchiveHistoryForItems`) are read without `$top`, so the selector shows
  the first 100 documents and the status and stamps count the newest 100 rows. `GtLogWebUrl` has
  no index, so a log past 5,000 rows fails, and the failure is swallowed.
- **F3. Values are stored as the user's language.** Status, operation and scope are written from
  the UI's strings (`Til arkiv` or `To archive`, `Dokument` or `Document`). The dashboard compares
  Norwegian scope literals, the English dashboard expects `Failed` where the project writes
  `Error`, and the documented external flow triggers on `Til arkiv`.
- **F4.** `GtLogBatchId`, `GtLogCaseId`, `GtLogCaseResponsibleEmail`, `GtLogFromPhase`,
  `GtLogToPhase` and `GtLogJournalPostId` are provisioned but never written. Decided 2026-12-01:
  the fields stay, the project fills those it can, and an archive solution with access to the list
  fills the rest on the item. Slice 1 writes `GtLogBatchId` (one id per archive run) and, on a
  phase change, `GtLogFromPhase` and `GtLogToPhase`; `GtLogCaseId`, `GtLogJournalPostId`,
  `GtLogCaseResponsibleEmail` and `GtLogArchiveUrl` are the archive solution's (the case
  responsible's email by the agent's reading, for the user to confirm before the pilot).
- **F5. The dashboard reads everything at once.** All of `Arkiveringslogg` and `Prosjekter`
  (titles hard-coded), on every load, with no cancellation. Projects match by `/sites/<name>`,
  never `/teams/`. No table pages.
- **F6.** Failed reads become empty results (documents, lists, terms, status, history), so a 403
  shows «nothing to archive» and the dialog's error state is out of reach. The phase change's
  archive step reads cached documents (60 minutes) with no refresh.
- **F7. Accessibility**, against pp365-a11y's rules (slice 5 confirms each in the browser):
  - clickable `div`s and `th`s with no `aria-sort` (the dashboard's cards, quick stats and sort
    headers);
  - column resize by mouse only (`useColumnResize`; the dialog's tables have no keyboard mode);
  - unnamed controls: selection checks, progress bars, icon-only sort headers, the dashboard's
    search boxes;
  - a tooltip and an `aria-label` both naming the same thing, and tooltips out of the keyboard's
    reach;
  - hex colours, `#b27a00` text at about 3.7:1, and status by colour alone (the segmented bar,
    the failed count);
  - nothing announced for loading, search counts, refresh or the day range, and the status bar
    announced on every page load;
  - no `useRestoreFocusTarget` on «Start arkivering» (fixed in slice 2), and each step of the
    dialog removes the focused button;
  - `modalType='alert'` on the archive dialog and its close confirmation, so Escape does nothing;
  - nested `FluentProvider`s inside wrappers that have one;
  - `ArchiveSection` without `headingLevel={3}`, and no headings at all on the dashboard;
  - unnamed tables and a chart without a text alternative;
  - text not from the loc triad (`'nb-NO'`, `'(ukjent)'`, `'#'`, `'Archive'`), and inline
    styles.
- **F8. The archive status's switch changed meaning.** `useArchive` replaced Prosjektinformasjon's
  `hideArchiveStatus`, with no upgrade step: a page where the status was turned on
  (`hideArchiveStatus: false`) shows none after the upgrade until `useArchive` is turned on. Release
  notes (slice 6), or an upgrade step that carries the setting over (pp365-templates). Decided
  2026-12-01: the code reads the old setting (Decisions, «F8's handling»).
- **F9. `DefaultCachingRefresh`** (shared-library `data/cache.ts`) puts an `on.pre` of its own
  before PnPjs' `Caching` and deletes the cached entry under `LocalCaching`'s key. That it runs
  first, and that the key is the one `Caching` stores under, only real PnPjs shows: a runtime
  contract test in `shared-library/test/runtime` (pp365-testing), slice 2.

## Decisions

Taken with the user one at a time, 2026-11-17 to 2026-12-01; D2 waits with the dashboard.

- **D1. The branch and its merge (decided 2026-11-18).** `feat/archive` lives on as a branch
  until after a pilot and test period at a customer in 2027; when and how it is merged is decided
  after the pilot. Until then:
  - It is kept current by rebasing on the open release branch (`releases/1.16` since 2026-11-18:
    work starts from it, and `main` holds the releases,
    `.development-guide/git/branching-og-arbeidsflyt.md`), at least after each release and
    whenever the release branch changes the archive's files. Each rebase is checked with
    `git range-diff` and the arkiv run (D3).
  - #1806 (shielded projects, `feat/skjermede-prosjekter`, 1.16.0) goes first. The rebase that
    brings it routes the archive log's three lookups in `SPDataAdapter` (`writeToArchiveLog`,
    `getArchiveStatus` and the archive's own `getArchiveHistoryForItems`) through
    `getProjectDataWeb()`, as #1806 does for the first two. The templates need nothing more: the
    shielded setup copies `Arkiveringsloggelement` with its fields, which hold the archive's
    `GtLog*` fields already.
  - Which channel and package the pilot gets is decided before the pilot.
  - The dashboard's branch and its order wait with D2.
- **D2. The dashboard's charts** (open: the dashboard is set aside, 2026-11-18) use Fluent v9
  (`@fluentui/react-charts`), or bars of our own with their numbers in text, not
  `@fluentui/react-charting` (Fluent v8). Either way each chart has its
  numbers beside it in text or a table (1.1.1, 1.3.1), and the three unused dependencies go. Then
  `npm run rush:update`, and the lockfile in the same commit as `package.json`.
- **D3. CI for the archive branches (decided 2026-11-17: keep the arkiv workflow, modernized;
  widened by D5 on 2026-11-18).**
  `ci-channel-arkiv.yml` builds the arkiv channel and upgrades a hub of its own,
  `sites/pp365-arkiv`, so the archive can be tried on the tenant while 1.15's release holds the
  shared test hub until 19.11. It is rewritten from `ci-channel-test.yml`'s build and upgrade jobs
  (pp365-release): Node from `.nvmrc`, `ubuntu-latest`, actions v7 and v8, tags from the subject
  with `[apps-only:<names>]`, the run number stamped into the versions, the package uploaded with
  its `.current-channel-config.json`, the secrets as `$env:` references, `permissions`, a
  `concurrency` group, a timeout on every job (the full upgrade 90 minutes, 36 to 62 measured on
  macOS), the Rush logs on a failure, and `workflow_dispatch`. Once slices 3 and 4 have added
  them, it runs the archive's integration and e2e tests on the arkiv hub after the upgrade (D5).
  The full suites run on the test channel by dispatch before the merge (`gh workflow run
  ci-channel-test.yml --ref feat/archive`: no commit, the full path; the branch's build stays on
  the shared test hub until the next run there). The dashboard branch's copy differs only by its
  trigger (`feat/archive-dashboard`); it stays red until that branch is rebased on this, and keeps
  that one line then. The file belongs
  to the branches: the pull request's last commit deletes it, and whether `channels/arkiv.json`
  and its footer id in `EnsureFooterExtension.ps1` go with it is decided then.
- **D4. One stored vocabulary (decided 2026-11-18: fixed Norwegian values).** Status, operation
  and scope are written as fixed values, the same in every UI language: status `Til arkiv`,
  `Arkivert`, `Feil` and `Advarsel`; scope `Dokument` and `Liste`; operation `Faseovergang` and
  `Manuell arkivering`. The UI shows each value's text from the strings. Reads also accept the
  English values written so far (`To archive`, `Archived`, `Error`, `Warning`, `Document`, `List`,
  `Phase Transition`, `Manual archive`), which 1.12 to 1.15 wrote on English sites. The values are
  the contract with the pilot's flow, which picks up `Til arkiv` and writes back the result, so
  slice 1 settles them before the pilot: a change after it means migrating the customer's rows and
  flow.
- **D5. Test data on the tenant (decided 2026-11-18: on the arkiv hub).**
  - Project sites on `sites/pp365-arkiv` with a page `Arkiv.aspx` holding Prosjektinformasjon and
    Fasevelger, both with `useArchive` on, added by `npm run add-archive-page -- <project url>` in
    `integration/`, as `add-matrix-page`; the specs skip with the reason until it exists. The e2e
    user is a member. The sites' addresses go in repository variables, shown to the user before
    they are set (a write to GitHub).
  - `ci-channel-arkiv.yml` gets two jobs after the upgrade that run only the archive's integration
    tests and specs, against `SP_URL_ARKIV` with `E2E_CHANNEL=arkiv`, and its header says so. The
    shared test hub is left alone.
  - Integration writes only rows it creates in the hub's log and files in its own project, never
    on the e2e project; the e2e flows write rows and files on theirs. Both delete what they wrote
    in `finally`, finding the rows by `GtLogItemId`, since the add discards its result.
  - Before the first write: confirm no flow on the arkiv hub acts on `Til arkiv`. A flow set up
    there to stand in for the pilot's archive system is one the specs then account for.
  - The hub's `Arkivoversikt` page waits with the dashboard.
- **D6. Usage statistics (decided 2026-11-18: before the pilot).** The archive gets events of its
  own before the pilot, chosen when the work starts from what the pilot's evaluation needs; a first
  proposal is `archive.completed` and `archive.failed` with the variants `manual` and `phase`, as
  `setup.completed` and `setup.failed`. The contract changes on the open release branch and in
  Assist together (both copies, the golden fixture, the e2e spec's field list, the wiki page
  Bruksstatistikk), and Assist deploys first, since it drops what it does not know and answers 400
  to an unknown field. The branch then sends them through `getTelemetryGate`: counted once, never
  for a failed action, an error by its code only (`.development-guide/spfx/bruksstatistikk.md`).
  Slice 7.
- **F8's handling (decided 2026-12-01: the code reads the old setting).** A Prosjektinformasjon
  whose properties hold `hideArchiveStatus: false` and no `useArchive` shows the archive status,
  without «Start arkivering», until an editor sets «Bruk arkivfunksjonalitet»; from then that
  setting alone decides. What a page shows today it shows after the upgrade, and no page gets a
  button nobody asked for. No upgrade step; a line in the release notes. Slice 1, in
  `ArchiveSection` and in `useProjectInformationDataFetch` (which reads the status only with
  `useArchive` today), each behind a failing test.

## Slices and order

| # | Slice | Scope | Exit |
|---|---|---|---|
| 0 | Build on 1.15 | The compile errors and `main`'s tests above; `FileTypeIcon`'s callers pass the extension; `npm run lint` in the three solutions; `npm run validate-loc` (read its report); D2's dependencies and `rush:update`; `channels/arkiv.json` against `main`'s components (`npm run generate-channel-config arkiv /update`, then `npm run check-channel-ids`); D3 (`ci-channel-arkiv.yml` modernized) | `rush rebuild` green; both branches pushed (`--force-with-lease`); `ci-channel-arkiv.yml` green on `feat/archive`, and the test channel's dispatch after 19.11; coverage read, floors probably missed until slice 2 |
| 1 | Correctness | F1, F2 (`getAllItems`; an index on `GtLogWebUrl` in the template, with its upgrade step), F3 per D4 (the fixed values written, both languages read), F8's handling, F6's surfaced errors and the archive step's refresh, F4 per its finding; F5's fetch (paged, cancelled, `/teams/`) with the dashboard | Each fix behind a failing Jest or integration test |
| 2 | Jest | Unit: the log's grouping and the history's keys (`GtLogItemId`, then `GtLogReference`, then `Title`), moved to modules of their own with their inputs passed in (as `ProgramWebParts/src/data/childProjectRemoval.ts`); `useArchiveDialog`'s runner (progress, failures counted, retry of the failed only); `useArchiveSelection` and `useArchiveTable` (search, filters, select all, disabled rows); `useArchiveStatus` (counts, intent); `useArchiveData` and `useArchiveOverview` (status mapping, day range, filters); `useColumnResize`. Components with RTL and `axeComponent`: `ArchiveSelection`, `SelectionSummary`, `ArchiveProgress`, `ArchiveDialog`'s steps, `ArchiveSection` (h3, the button, focus back), `ArchiveStatus` with `ArchiveStatusDetails` (popover stand-in), the archive step and confirmation in `ChangePhaseDialog`, and `ArchiveOverview` (charts stubbed, D2). Runtime: `DefaultCachingRefresh` against real PnPjs (F9) | Floors held and raised where the new tests lift them |
| 3 | Integration | On the arkiv hub (D5), with its job in `ci-channel-arkiv.yml`: `integration/tests/archive-log.test.ts` through `projectWebPartsAdapter()`: a document's and a list's rows written with every field, read back by `getArchiveStatus` and `getArchiveHistoryForItems`; the history still matched after a rename (a file in `INTEGRATION_PROJECT_URL`); more than 100 documents and log rows (F2); `getListsForArchive` without system lists; a denied write returns its error. `template.test.ts`: the new fields and the index after the full upgrade (the Arkivoversikt page with the dashboard) | Green in the arkiv workflow's integration job; `[apps-only]` runs skip the template part as today |
| 4 | E2E | On the arkiv hub (D5): `npm run add-archive-page`, and the e2e job in `ci-channel-arkiv.yml`. `tests/smoke/archive.spec.ts`, reading only: the section (h3, button), the dialog (search, filter, select all, back, refresh, close confirmation; Escape and the focus back on «Start arkivering»), the status popover, the phase change through Skip to the archive step and the confirmation, never «Ja»; the hub's Arkivoversikt (nav, day range, tables, export download) with the dashboard. `tests/flows/archive.spec.ts`, writing: one uploaded document and one list archived by hand, their rows in the log, the stamps on reopening, then deleted. Each surface scanned with `scanAccessibility` under its own name: `ArchiveSection`, `ArchiveDialog`, `ArchiveStatusDetails`, `ChangePhaseDialog-archive`; `ArchiveOverviewWebPart` with the dashboard | Green in the arkiv workflow's e2e job; the scans in report mode |
| 5 | Universal design | F7 fixed per surface by pp365-a11y's audit: axe, jest-axe, keyboard, NVDA with Edge or Chrome and VoiceOver with Safari on the Norwegian test hub, 200 % zoom and reflow at 320 px, contrast and forced colours, forms. `main`'s lost fixes (rebase item 5) carried to the new components | Each surface's row in `tilgjengelighet.md`, its box in #1788, its scan in `A11Y_BLOCKING` |
| 6 | Docs and release | Before the pilot: `testoversikt.md` rows (Prosjektinformasjon's archive, Fasevelger's archive step, the archive log; Arkivoversikt with the dashboard); `docs/fasebytte-og-arkivering.md` brought up to date (the `Views/ArchiveView` path, `main`'s error handling, D4's values, the fields written); notes for the pilot (the switch and F8's handling, D4's values for the customer's flow). At the merge: `CHANGELOG.md` (Ny funksjonalitet; Fjernet: the webhook); release notes (with F8); `tilgjengelighet-wcag.md` if a criterion's state changes; the manual smoke test lists only what CI does not cover, each with its reason (the external flow, a real phase change with archive, the hand round) | The pilot's part before the pilot; the rest with the merge (D1) |
| 7 | Usage statistics | D6: the events chosen with the user from what the pilot's evaluation needs; the contract on the open release branch and in Assist first; the branch sends them through `getTelemetryGate`, each counted once and nothing for a failed action, asserted in Jest | Before the pilot, Assist deployed first |

Slices 1 to 5 and 7, and slice 6's part for the pilot, go on `feat/archive` before the pilot (D1);
the dashboard's share waits on `feat/archive-dashboard`, set aside on 2026-11-18. Slices 2 to 5 go
surface by surface, each a commit with its tests and its row,
as the universal design plan did. A finding that needs a product decision (a chart alternative,
the dashboard's pagination) is split out with an issue rather than holding a surface.

## Rules for the executing agent

- Read `AGENTS.md`, pp365-testing, pp365-a11y, pp365-ui, pp365-toolchain, pp365-templates and
  pp365-release first, and this plan's findings.
- Tests first: a bug or a missing name gets a failing test before its fix. Never delete or loosen
  an assertion from `main` to go green; rewrite it against the new component, keeping what it
  checked (the section's `h3`, a dialog found as `dialog`, `trapFocus`, the colours' 3:1).
- Never import `@pnp/*` in Jest; mock the adapter (`jest.mock` above the imports). Fluent's
  popovers and comboboxes get the stand-ins pp365-testing names; a Fluent v9 load costs 15 to 45 s
  per file, so a surface's tests share a file.
- The scans of the archive's surfaces carry their own component names. `ProjectInformationWebPart`
  and `ChangePhaseDialog` are blocking already: `Arkiv.aspx` stays out of `e2e/tests/fixtures/pages.ts`,
  and its scans stay in the archive specs, until they are clean.
- Integration writes only to `INTEGRATION_PROJECT_URL` and to hub rows it created; e2e flows clean
  up after themselves; nothing writes to the e2e project from an integration test.
- Every user-facing text from the loc triad, `validate-loc` read after each loc change; `format`
  from `pp365-shared-library`; no Fluent v8 in a solution.
- Never the developer's git; each batch ends with a commit message, its CI tag per pp365-release.
  The branches change `Templates/` (the log's fields, the Arkivoversikt page) and slice 1 may
  again (the index), so those pushes and the merges take the full path, not `[apps-only]`.

## Risks

- **A long-lived branch.** A year beside the release line means conflicts where both change the
  same files (ProjectWebParts' loc triad, `SPDataAdapter`, the change-phase dialog, the log's
  templates). Rebase often (D1), and check each with `git range-diff` and the arkiv run.
- **#1806's routing must survive the rebase that brings it.** Resolving `SPDataAdapter` by the
  archive's side would send a shielded project's archive rows to the hub, which shielding exists
  to prevent (D1).
- **The shared test hub.** The dispatch before the merge leaves the branch's build on `pp365-test`
  until the next run there. The archive's own tests write on the arkiv hub (D5); the flows delete
  by `GtLogItemId`, and the spec lists what it left.
- **A flow on `Til arkiv`.** One listening on the arkiv hub would archive the tests' files (D5).
- **The blocking scans.** An archive surface scanned under a blocking name before it is clean turns
  CI red for work not begun (the rule above).
- **Coverage.** The floors fail only in `Build-Release.ps1`; read Jest's summary on every slice.
- **The charts.** Fluent's charts are SVG with their own semantics; the text or table beside them
  carries the information either way (D2).
- **D4 touches stored data.** Norwegian rows and flows go on as before; rows written in English
  are read, and new rows are Norwegian whatever the language. The release notes say so.
- **The webhook's removal** breaks a customer whose flow listens on it.

## Definition of done

**Ready for the pilot:** slices 1 to 5 and 7 met on `feat/archive`, and slice 6's part for the
pilot: `rush rebuild` and the release build green with the floors held; the archive's integration
and e2e tests green on the arkiv hub; every archive surface audited, recorded in
`tilgjengelighet.md` and blocking in the browser suite; D6's events in the contract, with Assist
deployed; the pilot's channel and package decided (D1).

**Done:** merged as decided after the pilot, with the full suites green on the test channel by
dispatch first, and the rest of slice 6: the changelog, the release notes and the manual smoke
test. The dashboard's share as D2 and its branch decide.

## Slice log

### The rebase (2026-11-16)

`feat/archive` from bec84468b to 2fbf493c3 on `origin/main` 9ca538a0c (18 of 19 commits; «docs:
dev guide channels» became empty), `feat/archive-dashboard` from 3f0485c97 to 016ed0941 (15
commits). Resolutions as in «The rebase» above; one was corrected the same day (`modalType='alert'`
kept with `main`'s Escape handling in commit «feat: revamp look and feel of archive dialog», then
dropped there and the later commits replayed). Not built. Pushing needs `--force-with-lease`.

### Slice 0 on `feat/archive` (2026-11-16)

Both branches pushed first, each with `--force-with-lease` against its old tip. The push ran
`ci-channel-arkiv.yml` on both: the build stopped after 25 s (run 43965851529: Node 16 against
`main`'s guard), the upgrades were skipped, nothing was deployed. Then, in a worktree on
`feat/archive` with its own `rush install` (Node 26.13.0):

- **Compile and Sass.** `format` from `pp365-shared-library` in `ArchiveDialog.tsx`,
  `ArchiveSelection.tsx` and `SelectionSummary.tsx`. `ArchiveSelection.module.scss` imported Fluent
  v8's `References.scss`, used for nothing, and the Sass build failed on it (`@fluentui/react` is no
  dependency of the solution). `ChangePhaseDialog.tsx` imported `DISMISS_CHANGE_PHASE_DIALOG`
  twice, a leftover of the rebase's resolution.
- **File type icons.** `getFileExtension` (with a test) gives `FileTypeIcon` the extension: with
  the whole name, every document had the generic icon.
- **`main`'s tests**, rewritten against the new components:
  - `ArchiveStatus.test.tsx` renders `ArchiveSection` and keeps each assertion: the section's `h3`
    (`ArchiveSection` gets the `headingLevel={3}` `main`'s status had), the details as a dialog
    named by them that holds the focus, and the status colours. The colours carried one of
    `main`'s lost fixes (rebase item 5) into `ArchiveStatusDetails` ahead of slice 5: the status
    tag's icon takes the status's colour (`ARCHIVE_STATUS_COLORS`, `main`'s values, 3:1 against a
    hovered row) and its text none (the warning's `#b27a00` text read 3.7:1). The summary's counts
    and the segmented bar keep the archive's hex colours (F7).
  - `ChangePhaseDialog.test.tsx`: the archive step's sections no longer fold, so its WCAG 4.1.2
    test finds each section's table by its name, and a check that follows the selection. The
    checks have no name yet (F7).
  - `ProjectPhases.test.tsx` lost the webhook's props, and the `usePhaseHooks` mocks return the
    one hook (three files). `useProjectPhasesDataFetch.test.tsx` asserts the history and the
    document types' names. `useProjectInformationDataFetch.test.tsx` passes `useArchive`, with a
    new case that reads no status without it.
- **Lint.** `npm run lint` fixed Prettier in four files and dropped an unused `mergeClasses`;
  `FilterChip` moved above its first use (`no-use-before-define`, an error).
- **Channels.** `npm run check-channel-ids` failed: `EnsureFooterExtension.ps1` did not list the
  arkiv channel's footer, and `Build-Release.ps1` runs the check before every build, whichever the
  channel. It lists it now. `npm run generate-channel-config arkiv /update` dropped
  `ProjectProvisionWebPart`, gone from `main` since 1.14.
- **Results.** ProjectWebParts' `heft test --clean`: 75 suites and 474 tests, none failed;
  coverage 71.77, 73.40, 66.12 and 71.77 % (statements, branches, functions, lines) against the
  floors 60, 72, 58 and 60, branches the closest. Lint: no errors (73 warnings). `validate-loc`:
  531 keys, none missing. `npm run test:tasks`: 102 of 102. Templates' tests: 8 of 8 after its
  build; their `validate-loc`: 1,495 keys, none missing. `check-channel-ids`: clean. `rush
  rebuild` (NODE_OPTIONS at 8 GB, as CI): green in 9 min 42 s, 12 operations (6 with warnings),
  every solution above its floors (ProjectWebParts' branches the closest: 73.40 against 72).
- **D3 (2026-11-17).** The user chose to keep the arkiv workflow, and `ci-channel-arkiv.yml` is
  rewritten as D3 says. A diff against `ci-channel-test.yml`'s build and upgrade jobs, with the
  channel's names swapped, leaves the triggers, the hub's address, the full upgrade's timeout and
  the comments. Checked locally: the YAML parses (js-yaml), every job has a timeout and runs on
  `ubuntu-latest`, every `needs` names a job, no `if` reads the whole message, no script holds a
  secret, both package uploads take the dotfiles, and both builds stamp the run number. For Linux:
  the 51 TypeScript files the branch changes resolve their 168 relative and `baseUrl` imports
  with the exact case, and the templates' 421 file references do too, but for two on `main`
  (below).
- **First run (2026-11-17).** Pushed as `2c130c006`, `69f823422` and `6233df574`. Run
  44044750128 was green on `ubuntu-latest`: the build took 15 min (every solution 1.15.0.15, six
  `*-arkiv.sppkg`), the full upgrade of `sites/pp365-arkiv` 33 min ("Channel: arkiv"). The
  project sites under the hub were not upgraded (no `[upgrade-all-sites-to-latest]`). A project
  shows the archive only once «Bruk arkivfunksjonalitet» (`useArchive`, off in both manifests and
  set by no template) is on in Prosjektinformasjon and in Prosjektfaser (F8).
- **Test channel (2026-11-17).** At the user's word, dispatched on `feat/archive` (`3101a38a2`)
  once the channel's queue was empty, so no waiting run of `main` was cancelled: run
  44075698809. The build took 16 min and the full upgrade of the test hub 36; the integration
  tests were green. E2E: 121 passed, 1 skipped, 2 flaky (`a11y-baseline`'s benefit overview,
  `a11y-visual`'s program home at 320 px) and 1 failed: `usage-statistics.spec.ts:263` (a
  project's home counts its web parts), where the page's first web part is SharePoint's News,
  hidden, so `expectCanvasRendered` times out. `main`'s run 44070091853 fails that test the same
  way, so it is not the archive's. The test hub runs `feat/archive` until `main`'s next run there.
- **Not done.** The dashboard's share of the slice (after its rebase on this).
- **Found.** F8 and F9. On `main`, `Templates/Portfolio/Objects/Lists/@.xml` includes
  `FasesjekklisteV6.xml` and `PlanneroppgaverV6.xml`, where the files are `Fasesjekklistev6.xml`
  and `Planneroppgaverv6.xml`; `main`'s Linux builds pass with them. Left for `main`.

### Rebase on `main` (2026-11-18)

At the user's word, `feat/archive` from 0e38ca78e to ee999e7f4 on `origin/main` e8397b018 (24 new
commits there). No conflicts, and `git range-diff` shows the 23 commits unchanged. The only file
both sides changed was ProjectWebParts' loc triad (`main`'s `SelectNamedRow`, kept; no `,,`), and
the shared-library changes the archive's code meets are additive (`DataGridList`'s and
`ItemColumn`'s optional props, `formatDayMonth`). `main`'s lockfile brings sp-js-provisioning
1.6.1, so a local build needs `rush install` first. Pushed with `--force-with-lease`; run
44315687106 green: the build 19 min (every solution 1.15.0.16), the full upgrade of
`sites/pp365-arkiv` 31 min. The rebase brought `main`'s fix of `usage-statistics.spec.ts:263`
(8062fd5a2, 13a0e3125).

### The decisions (2026-11-18 to 2026-12-01)

D1, D4, D5, D6 and F8's handling were taken with the user one at a time; the dashboard was set
aside, so D2 and its share of slice 0 wait. Found on the way:

- **#1806** (`feat/skjermede-prosjekter`, tip 0d4632689 of 2026-11-30 with `releases/1.16` merged
  in: 29 commits of its own) shares 8 files with the archive: `SPDataAdapter` (a shielded
  project's log on its own site), ProjectWebParts' loc triad, `ProjectDataService.ts`,
  `SiteFields/@.xml` and both resx files. The shielded setup (`ShieldProjectData`,
  `ShieldedProjectService`) makes the project's log from `Arkiveringsloggelement` with its fields.
  The warning when the log is not written (`ArchiveLogNotWrittenText`), counted as #1806's on
  2026-11-18, reached `main` with 1.15.0 and is on this branch. D1 says what the rebase onto #1806
  does.
- **`main`'s findings:** the usage spec is fixed (above). The case mismatch in
  `Templates/Portfolio/Objects/Lists/@.xml` is still on `main` and `releases/1.16` (2026-12-01);
  it passes because `Convert-PnPFolderToSiteTemplate` packs the folder as an OPC package, whose
  part names compare without regard to case. At the user's word it is fixed on this branch only
  for now, not on `releases/1.16` (2026-12-01). A check of every `xi:include` and `pnp:File`
  reference in the seven folders the release build packs, by the names in each folder, found these
  two and no others (445 on this branch, 438 on `releases/1.16`; the six to the project templates
  the build writes not counted).
- **The release line moved:** `releases/1.16` has been open since 2026-11-18 (8359bc7f7), and
  D1's rebases go on it.

### Slice 1 on `feat/archive` (2026-12-01)

In this worktree, on the branch's tip 94be40a79. `rush install` stopped on the pnpm store's path
(the worktree's install had used the main checkout's store); ProjectWebParts' dependencies were
unchanged by the rebase, so the tests ran on the installed packages, with shared-library rebuilt
(`rush build -t pp365-shared-library`). Each fix's test was run against the old code first and
failed there (the red runs: 5 of the 6 new tests in `useArchiveDialog` and
`logArchiveOperations`, the sixth being a run the hub takes whole, then the 2 for F8), then passed
with the fix.

- **D4 (F3).** `src/data/archiveLog.ts` holds the stored values (`ARCHIVE_LOG_STATUS`,
  `ARCHIVE_LOG_SCOPE`, `ARCHIVE_LOG_OPERATION`), reads the English values of 1.12 to 1.15 as them
  (`normalizeArchiveLogValue`), and gives the page's text for each (`archiveLogText`). The log's
  summary and history moved there from the adapter (`summarizeArchiveLog`,
  `archiveHistoryByKey`), with their inputs passed in, as slice 2 planned. Both writers store the
  fixed values whatever the page's language, the status and the selection compare stored values,
  and the operation, status and earlier-archive texts come from the strings. The tests write on an
  English page (the strings stood in for) and read English rows with Norwegian ones.
- **F1.** `writeToArchiveLog` takes one entry object, and `logDocumentArchive` and
  `logListArchive` are gone. The manual archive counts an entry the hub answers with an error as
  failed, and «Prøv igjen» writes only the failed entries again.
- **F4.** As decided above: `GtLogBatchId` on every entry of a run (`getGUID`), the phases on a
  phase change (`archiveLogItem`).
- **F2.** The documents and the log are read with `getAllItems`; the documents without the
  `FSObjType` filter (folders are left out after the read), the log newest first by `ID`, both
  of which a list past 5,000 items allows. `Install/Scripts/PostInstall.ps1` indexes `GtLogWebUrl`
  on the hub's archive log on every install and upgrade, with or without the template
  (idempotent; parsed with PowerShell's parser). Its tests are slice 3's (more than 100 documents
  and log rows on the arkiv hub): a Jest test cannot page PnPjs.
- **F6.** The documents, the lists and the history throw when they cannot be read, rather than
  giving none. The manual dialog's error with «Prøv igjen» was there and now shows. The phase
  change's archive step reads its documents, lists, types and history itself, past the cache,
  each time it opens (`ChangePhaseDialog/Views/ArchiveView/fetchArchiveData.ts`,
  `useArchiveView.ts`), and shows a failed read with «Prøv igjen»; the phase selector no longer
  reads them when it loads, only the archive status for its popover. Found on the way: a new empty
  list on every render while the step loaded made the selection report its configuration in a
  loop (fixed with one empty list). That the adapter throws is slice 3's to test against the
  tenant.
- **F8.** `archiveMode` (`components/ProjectInformation/archiveMode.ts`): `useArchive` shows all
  of the archive; a page that never set it and has `hideArchiveStatus: false` shows the status
  without «Start arkivering»; otherwise none. `useArchive` has no default any more, so such a page
  can be told apart. The data fetch reads the status in both cases.
- **Left in F6.** The manual dialog still reads a failed term read (phases, document types) as
  none. A failed read of the document types then lifts the restriction to archiveable types,
  where the phase step shows the error. And a failed read of the archive status still hides the
  status in Prosjektinformasjon and the phases' popover.
- **Found.** The manual dialog lets every document be chosen when no document type is marked
  archiveable, while the phase step lets none be. Unchanged, for the user to decide before the
  pilot.
- **Results.** ProjectWebParts' `heft test --clean`: 78 suites and 499 tests, none failed, in
  109 s; coverage 72.80, 74.63, 67.72 and 72.80 % (statements, branches, functions, lines), up
  from slice 0's 71.77, 73.40, 66.12 and 71.77 against the floors 60, 72, 58 and 60, which slice 2
  raises. Lint: no errors, 72 warnings (73 before); those in the slice's files are `null` in the
  adapter's existing signatures and two from before.
- **The arkiv run.** Run 46629448627 on eeaa14226 (`[apps-only]`) was green: the packages built
  from 10:43 to 11:03 UTC and were on the arkiv hub by 11:07, every solution at 1.15.0.18, and
  `PostInstall.ps1` logged `[SUCCESS] Indexed [GtLogWebUrl] on [Arkiveringslogg]`. CI measured
  ProjectWebParts at 72.81, 74.63, 67.72 and 72.81 %, the local run within 0.01.

### Slice 2 on `feat/archive` (2026-12-01)

On slice 1's tip eeaa14226, in this worktree. The tests hold what the code does now; where one
found a fault, it failed first and the fix followed (the focus, below). The dashboard's share
waits with it: `useArchiveData`, `useArchiveOverview`, `ArchiveOverview`, and `useColumnResize`,
which only the dashboard has (the dialog's tables size their columns with Fluent's
`useTableColumnSizing_unstable` through `useArchiveTable`, which the selection's tests run).

- **F9.** `shared-library/test/runtime/cache.runtime.test.mjs` runs `DefaultCaching` and
  `DefaultCachingRefresh` on real PnPjs 4, with a transport that counts what it sends and a local
  storage the test reads, both with SPFx's relative URLs and with an absolute `spfi(url)`: a
  refresh reads past an entry that has not expired and stores the fresh answer under the same key,
  for a plain read and for every page of `getAllItems`. Run against three broken copies of the
  compiled refresh (its handler after `Caching`'s, its key not lowercased, its handler ahead of
  SPFx's URL), it failed 4, 4 and 2 of its 5 tests.
- **The selection** (`ArchiveSelection/useArchiveSelection.test.ts`, 9 tests): the phase's
  documents and those without a phase; the history found by id, then URL, then title; a choice
  made and undone, a row that cannot be archived left; the search by title or type, and the
  filters by type and by whether a document can be archived; a chosen document the search hides
  still reported; the header choosing the shown rows that can be archived, and undoing them; the
  types offered; the choice given back when the step mounts again.
- **The dialog's reads** (`useArchiveDialogData.test.ts`, 6 tests): nothing while closed; the
  names of the phases and types, the archiveable types and the lists with items; the cache when
  the dialog opens, past it on «Oppdater» (`clearCache`, then each read with `refreshCache`), and
  through it when the dialog opens next; a failed read shown as an error and read again; an answer
  after closing dropped. A failed term read still reads as none (F6, left in slice 1), and no test
  holds that.
- **The dialog and the selection** (`ArchiveDialog.test.tsx`, 16 tests in one file, for one Fluent
  load): the steps from the choice through the confirmation to the result, the choice kept on
  «Tilbake»; the progress while it writes, with no way out; a failed entry, and «Prøv igjen»
  writing it alone; a failed read, and a project with nothing to archive; «Oppdater»; the
  question before a choice is thrown away. The selection on its own: sorted by name and turned
  from the header (`aria-sort`); the header's check and the count; the search and its empty text;
  the last archiving's stamp and a change since; the indicators; the type column; the
  information; the skeleton. `SelectionSummary` and `ArchiveProgress`.
- **Prosjektinformasjon** (`ArchiveStatus.test.tsx`, 8 more): the real `useArchiveStatus` (counts
  by status, the intent, when the status hides, F8's page among them, «Oppdater», open and shut)
  and `ArchiveStatusDetails` (newest first, the order turned, the status filters, a failure by its
  error or warning, the empty text, the sum and its bar, «Oppdater»).
- **The phase change** (`ChangePhaseDialog.test.tsx`, 2 more): the confirmation with what goes to
  the archive, the choice kept on «Tilbake», the entry written on «Ja» with both phases; nothing
  written when nothing was chosen.
- **F7, the focus back.** «Start arkivering» opens the dialog from state, so Fluent had nothing to
  give the focus back to when it closed. Its test failed, then the button got
  `useRestoreFocusTarget` (`ArchiveSection`), as Prosjektinformasjon's actions have. That the focus
  lands there is the browser's to show (slice 4's Escape, slice 5).
- **axe.** Each surface runs `axeComponent`. Clean: the confirmation (the dialog's and the phase
  change's), the question before closing, `SelectionSummary`. The others list what axe finds
  today, so that a new violation fails, and slice 5 turns each list into `toHaveNoViolations()`:
  the selection, in both flows (`label`, its checks have no name; `aria-command-name`, the
  indicator column's header is an empty sort button); `ArchiveProgress` (`aria-progressbar-name`);
  `ArchiveStatusDetails` (`aria-command-name`, the counts' headers hold an icon alone;
  `aria-progressbar-name`, the split bar).
- **Found.** After «Tilbake» in the question before closing, Fluent's modalizer left `aria-hidden`
  on the dialog in jsdom on a loaded machine (two full runs; never in the file's own run). The test
  checks the choice past it (`hidden: true`); slice 5 checks in the browser that the dialog reads
  again.
- **Results.** ProjectWebParts' `heft test --clean`: 81 suites and 540 tests, none failed (the
  test phase 41 s); coverage 74.64, 78.18, 72.94 and 74.64 %, up from 72.80, 74.63, 67.72 and
  72.80. The floors rise from 60, 72, 58 and 60 to 73, 77, 71 and 73, rounded down and one point
  under as `config/jest.config.json` says. The dialog, its reads, the selection and its hooks, the
  summary and the progress have 97.5 to 100 % of their statements covered, the status and its
  details 97.8 to 100 %. shared-library's `test:runtime`: 20 tests, none failed. Lint: no errors,
  and no warning from the slice's lines.
