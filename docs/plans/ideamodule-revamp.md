# Idea module revamp: one idea list, the whole flow in the module, a start page and scoring

Status: proposed and decided 2026-12-07; building since 2026-12-08. The user stated the
requirements R1 to R7 and confirmed the decisions D1 to D21 on 2026-12-07, D14 to D21 in a round
on the open points. R7 (one list foundation for every list) came last and changes D14 for the
dynamic list. On 2026-12-08 the user chose the order (D22, which settles O10). P1 to P22 are the
design proposed on top of them. P2 and P9 became D17 and D16; P10, P18 and P19 are what D22
builds first; and before slice 3 the user confirmed P1, P3, P4, P7 and P8 (D23 to D27), chose
the built-in «Bidra» over P17 (D28), and settled the Konfigurasjon page, the access to «Ideer»,
how slice 3 is tried and Prosjektdata's description (D29 to D32). The others are not confirmed.
On 2026-12-10 the user took the old flow's three list commands out already in 1.16 (D33), which
changes D8 and P16 and settles O9 and slice 3's two findings, and before slice 5 confirmed P6,
P11 with the menu, and P5 (D34 to D36), and before slice 6 the fields of «Rediger» and where the
receipt shows (D37, D38). Before slice 7, on 2026-12-14, the user had project data open in the
module's panel (D39) and set a project set up from an idea aside until the rest is done (D40),
and before slice 8 confirmed P12 (D41), and before slice 9 P13 (D42) and what the settings edit
(D43), and before slice 10 P14 with a resumed run (D44), the values on both old rows (D45), P15
(D46) and the guide on the wiki (D47), before slice 11 the e2e flow's own process (D48), the
local trial (D49) and the manual's draft (D50), and before slice 13 the tables moved one by
one (D51, which changes P19), the timeline list on the shell (D52, P20) and the pickers'
keyboard (D53), and after it the front page's project list on the shared header with its views
at the web part's width (D54), and before slice 14 the column menu and the two panels in the
shared library (D55, which changes P21), «Vis/skjul kolonner» in both overviews' column menus
(D56), empty cells blank in every list (D57, with P22) and one export function (D58), and after
it made a project from an idea the very last, built only when the user asks (D59); no point is
open. V1 was tried on the test tenant on
2026-12-08. The Slice log says what is built.
Branch: `feat/ideamodule-revamp`, cut from `releases/1.16` (`2a6f5efe1`). Target: 1.16.0. The old
flow's list commands leave in 1.16 (D33, which changes D8).

Today an idea is registered, recommended, decided and turned into project data in two SharePoint
lists, through three list command sets. The Idémodul web part only shows the result: it has no
actions, loads slowly, lists every idea by title in its navigation and hides the scoring. Its
configuration is spread over a hidden list with JSON, two other lists, web part properties that
have no effect and formulas written by the install script.

This plan does five things:
- replaces Idéregistrering and Idébehandling with one idea list per idea process (D1, D5);
- moves registration, recommendation, decision, project data and scoring into the module (R3, R5);
- gives the module a start page with the choices that fit the user (R4), an overview that reads
  the list directly, an idea page with a scoring section, and a settings view (R1);
- gives every list in the solutions one foundation in the shared library: one table, one list
  shell, one set of search, filter, sort, group and export helpers, and one form for creating and
  editing (R6, R7). The dynamic list, the portfolio overview, the aggregated overview and the idea
  module build on it;
- gives existing installations a script that moves their ideas when the customer is ready (D2).

No new SharePoint field is added. The work adds one content type and one list.

## Goal and non-goals

Goal: from 1.16.0 a fresh installation has one idea list and no idea list commands, and every
step of the idea flow is done in the Idémodul: register, edit, recommend, score, decide and create
project data. An upgraded installation keeps its ideas in the old lists, without the list commands
(D33), until an administrator runs the move script, and after it works like a fresh one.

Non-goals:
- per-processor scores and averages (D9);
- weighting of the scoring criteria (all five count the same today);
- editing the priority limits or names in the settings (D11, D13);
- recording who scored and when, beyond SharePoint's version history;
- creating a further idea list from the module or by script (D6);
- moving ideas automatically during an upgrade (D2);
- new SharePoint fields.

## Inventory (2026-12-07)

### The flow today

1. A user adds an item to **Idéregistrering** (content type Prosjektidé,
   `0x0100AAE66CFF1A3F488D843FF7CF96E41DD9`).
2. An idea processor selects the row and runs «Sett anbefaling» (`IdeaRegistration` command set).
   The dialog stores `GtIdeaRecommendation` and `GtIdeaRecommendationComment`. On approval it also
   creates a row in **Idébehandling** (content type Idébehandling,
   `0x01000E7513A76B934F449CDB9B25FC172F44`) with the fields that
   Prosjektinnholdskolonner flags `GtIdeaCopyToProcess` and that exist in both lists, a lookup
   back (`GtRegistratedIdea`) and a link to the module (`GtIdeaUrl`).
3. The processor fills in the processing fields and the scoring in the list's edit form.
4. The processor runs the decision command (`IdeaProcessing`), which stores `GtIdeaDecision` and
   `GtIdeaDecisionComment`.
5. For an approved idea the processor runs «Opprett prosjektdata» (`IdeaProjectData`), which adds
   a row to **Prosjektdata** (the project content type), links it through `GtIdeaProjectData` and
   opens its edit form.
6. When a project site with that URL is set up, `PortalDataService.getProjectData()` reads the
   Prosjektdata row and `updateIdeaData()` sets `GtIdeaDecision` to «Godkjent og synkronisert».

Who is a processor: membership in the site group Idébehandlere
(`PortfolioExtensions/src/helpers/isUserAuthorized.ts`). Both lists inherit the hub's permissions,
so by default hub members can add and edit ideas and visitors can only read.

### The module today

`SharePointFramework/PortfolioWebParts/src/components/IdeaModule` and
`src/webparts/ideaModule/index.tsx`.

- **No actions.** `Commands/` scaffolds a toolbar with new, edit, approve and delete (91 lines);
  `useCreateNewIdea`, `useDecision` and `useDelete` are empty, and `IdeaModule.tsx` never renders
  the toolbar.
- **Slow and capped load.** `DataAdapter.getIdeasData` reads each list with `list.items()` and no
  `$top`, so it gets the first 100 rows, and then calls `getItemFieldValues` per row in each list.
- **Navigation.** A `NavDrawer` lists every idea by title in two groups, without search, filter or
  status.
- **Two data paths.** The overview is `PortfolioAggregation` on search data sources, so it lags
  the crawl; the navigation and the idea page read the lists.
- **Phase.** `useIdeaModule` sets Registration, Processing or ApprovedForConcept. `Provisioned` is
  never set, and an idea with «Godkjent og synkronisert» falls back to Processing.
- **Scoring hidden.** All scoring fields are in the default `hiddenProcFields`.
- **Dead configuration.** The page template (`ClientSidePages/Idemodul.xml`) sets `configuration`
  and `configurationList`; the component reads `ideaConfiguration` and `ideaConfigurationList`.
  The property pane's «configuration» field is overwritten by the web part's own aggregation
  configuration, and the two hidden-field fields are disabled.
  `IIdeaModuleState.isUserInIdeaManagerGroup` is declared and never set.
- **Own field rendering.** `IdeaField/useIdeaField.tsx` (224 lines) repeats what the shared column
  renderers do.

### The list command sets

`PortfolioExtensions/src/extensions/{ideaRegistration,ideaProcessing,ideaProjectData}`.

- `CustomActions.xml` registers all three with `RegistrationId="100"`, so they load on every
  generic list on the hub, and each reads Idékonfigurasjon on every list view state change.
- A recommendation or decision reloads the page.
- They find their configuration by comparing the list's title with `GtIdeaRegistrationList` or
  `GtIdeaProcessingList` in Idékonfigurasjon.

### Configuration today

- **Idékonfigurasjon** (hidden list, seed row «Standard», `UpdateBehavior="Overwrite"`): the two
  list titles, the dialog texts as JSON in `GtDescription`, and the choices of each step as JSON in
  `GtIdeaRegistrationChoices` and `GtIdeaProcessingChoices`. A customer can add rows for further
  list pairs. Every upgrade rewrites the «Standard» row.
- **Prosjektinnholdskolonner**: 28 rows in category Idémodul give the overview's columns, and
  `GtIdeaCopyToProcess` on those rows and on the Title row is the copy flag.
- **Datakilder**: three search data sources (registered, in processing, all), by content type id.
- **Security.xml**: the group Idébehandlere, with no role of its own.

### Scoring today

- Five criteria, each a choice field with five levels whose text starts with the number
  («4=Prosjektets leveranser gir målbare resultater …»): `GtIdeaStrategicValue`,
  `GtIdeaQualityBenefit`, `GtIdeaEconomicBenefit`, `GtIdeaOperationalNeed`, `GtIdeaRisk`. Risk is
  worded the other way round (5 is low risk), so a high number is always good.
- Five calculated fields (`GtIdea…Number`) read the first character:
  `=IF(ISBLANK([field]),0,LEFT([field],1))`.
- `GtIdeaManualScore` (a free number, default 0) and `GtIdeaManualComment` (text).
- `GtIdeaScore` is the sum of the five numbers and the adjustment: at most 25 without one.
- `GtIdeaPriority` (calculated text): over 22 «Må ha», over 16 «Bør ha», over 8 «Kan ha», 0 «Ikke
  satt», otherwise «Skal ikke ha». Each name starts with a Unicode space that gives the sort
  order.
- The templates ship the formulas as placeholders, and `Install/Scripts/PostInstall.ps1` writes
  the real ones with `Set-PnPField -UpdateExistingLists` on every install and upgrade. The
  priority names are hard-coded in Norwegian there.
- The user scores in the edit form of Idébehandling, in dropdowns with level texts of up to about
  250 characters. The list's «Kort» view groups the ideas by priority.
- Flaws: a partly scored idea gets its priority from the partial sum (one criterion at 5 gives
  «Skal ikke ha»); and the «Strategisk verdi» row in Prosjektinnholdskolonner names the managed
  property of the decision comment (`GtIdeaDecisionCommentOWSMTXT`), so the search-based overview
  shows the wrong field in that column.

### The dynamic list and the three tables

`SharePointFramework/ProjectWebParts/src/components/DynamicList`.

| Part | Lines | Generic? |
|---|---|---|
| `data/fetchListData.ts` (`fetchListData`, `fetchSingleItem`): fields, views, all rows with person fields expanded in chunks, taxonomy labels, columns enriched from Prosjektinnholdskolonner | 681 | Yes, but tied to the ProjectWebParts `SPDataAdapter` singleton in 7 places; no unit test |
| `useFilteredData.ts` (`filterListItems`) and `data/generateFilters.ts` | 174 | Yes, pure |
| `views/SingleItemView/SingleItemView.tsx` | 71 | Yes, two context lookups |
| `hooks/useListPermissions.ts`, `useAnnouncements.ts`, `useNavigationFocus.ts`, `hooks/useNotify.tsx`, `hooks/useExcelExport.tsx` | 287 | Yes, context to arguments |
| New, edit and delete with `CustomEditPanel`, inside `useToolbarItems.tsx` | part of 791 | Yes, once separated from document and custom actions |
| `views/ListView/ListView.tsx` | 350 | The third table, see below |
| Document library view, upload, project folder, `GtSiteId` stamping, custom actions, view selector, property pane | the rest | No |

Three tables exist: `DataGridList` in the shared library (nine consumers, flat),
`PortfolioWebParts/src/components/List/ListGrid` (groups, pinned header, column menu) and the
dynamic list's `ListView`. `docs/plans/technical-backlog-after-phase-5.md` row 8 already plans
«`ListGrid` to the library» when a third consumer exists, estimated at 2 days.

PortfolioWebParts already imports `ProjectInformationPanel` from `pp365-projectwebparts`, so
importing the dynamic list as it is would be possible. It does not fit: it knows one list, builds
its own toolbar, locks a row click to its own item view, and expects the project base web part to
have configured its data adapter.

### List components across the solutions (review 2026-12-07)

Three tables, twelve call sites:

| Table | Where | Lines (no tests) | Has | Used by |
|---|---|---|---|---|
| `ListGrid` | PortfolioWebParts `components/List/ListGrid` | 890 | Groups with collapse, multiselect, column resize and fit, header menu, pinned header, compact, loading, one tab stop with arrow keys; sorting is the consumer's | The portfolio `List` (below) and the program administration's project list |
| `DataGridList` | shared-library | 396, and `createDataGridColumns` 71 | Its own sorting, single and multi selection by row id, locked rows, row double click, sizes, empty content, fit to container | Nine: the project list's list mode, the two screens of the document template dialog, two sections of the project setup dialog, two sections of the status report, the timeline list, `DialogColumn` |
| `ListView` | ProjectWebParts `DynamicList/views/ListView` | 350, and `useColumns` 85 | Multiselect by index, sorting, column resize with a keyboard menu, a link in the first column, announcements | The dynamic list |

The list shell (title, search box, toolbar, filter panel, the grid and its states):

- PortfolioWebParts `components/List` (`List.tsx`, `useList.ts`, `ListHeader`): used by
  `PortfolioOverview` and `PortfolioAggregation`, and through them by the web parts
  portfolioOverview, portfolioAggregation, ideaModule, programAggregation and
  programProjectOverview.
- The dynamic list builds its own (`DynamicList.tsx` 278 lines, `useToolbarItems.tsx` 791).
- The timeline list in ProjectWebParts builds its own (`TimelineList`, 345 lines) on
  `DataGridList`, the shared `Toolbar` and `CustomEditPanel`.

ProgramWebParts reaches into PortfolioWebParts for this by deep import:
`lib/components/List/ListGrid`, `List/types`, `List/sortItems`, `PortfolioAggregation` and
`PortfolioOverview`.

Cells: the shared `ItemColumn` registry with `useOnRenderItemColumn`; a second
`useOnRenderItemColumn` in the portfolio `List` (79 lines) with the portfolio's own cells (status
report, title, project information, hub, configuration); the dynamic list's `useColumns`; and
`createDataGridColumns` for `DataGridList`.

Search, filter, sort and group: `PortfolioOverview/hooks/useFilteredData.ts`,
`PortfolioAggregation` (`createGroups.ts`, `usePortfolioAggregationFilteredItems.ts`,
`search.ts`), the dynamic list (`useFilteredData.ts`, `data/generateFilters.ts`) and the portfolio
`List/sortItems.ts`. Excel export: three hooks over the one shared service (51, 86 and 70 lines).

`PortfolioOverview` (3 263 lines) and `PortfolioAggregation` (2 771) hold parallel copies of the
same parts. Counting distinct lines the two files have in common:

| Part | Overview | Aggregation | In common |
|---|---|---|---|
| `ColumnContextMenu/useColumnContextMenu.ts` | 175 | 166 | 92 |
| `ColumnContextMenu/ColumnContextMenu.tsx` | 42 | 43 | 39 |
| `ColumnFormPanel/useColumnFormPanel.ts` | 275 | 194 | 106 |
| `ColumnFormPanel/useEditableColumn.ts` | 87 | 80 | 48 |
| `ColumnFormPanel/ColumnFormPanelFooter` | 84 | 76 | 48 |
| `ViewFormPanel/useViewFormPanel.ts` | 145 | 114 | 44 |
| `ViewFormPanel/ViewFormPanelFooter` | 37 | 37 | 30 |
| Folder totals: column menu, column panel, view panel | 1 350 | 1 119 | |

Forms for creating and editing:

- `CustomEditPanel` in the shared library (1 593 lines) renders any list item's fields. Four
  consumers: the dynamic list, the project information's edit panel, the status report's edit
  panel and the project timeline.
- Built by hand on `BasePanel` and `FieldContainer`: the column panel and the view panel, twice
  each (above), `EditViewColumnsPanel` (one copy, 187 lines) and `NewRiskActionPanel`.
- SharePoint's own form is still opened for the idea's project data
  (`ideaProjectData/index.tsx`).

Regression nets: the e2e flows `column-header-menu`, `edit-view-columns-drag`,
`edit-view-columns-header`, `list-columns`, `list-layout`, `portfolio-overview-column`,
`portfolio-overview-title-button`, `program-administration`, `document-template-copy` and
`status-report`, the smoke specs `timeline-list`, `document-template-dialog`, `portfolio`,
`program` and `project`, and the axe baseline.

### Tests today

`.development-guide/spfx/testoversikt.md`: the module has Jest only (2 files, 4 tests), the three
command sets have Jest (13, 13 and 11, and 12 for the shared dialogs), and the idea flow is
manual. The dynamic list has 6 Jest files with 33 tests, the e2e spec
`e2e/tests/flows/list-layout.spec.ts` and an axe baseline; writing and custom actions are not
covered by e2e.

Coverage floors (statements, branches, functions, lines): shared-library 78/82/61/78,
ProjectWebParts 60/72/58/60, PortfolioWebParts 67/78/56/67, PortfolioExtensions 61/80/79/61.

## Decisions

### Requirements from the user (2026-12-07)

- **R1.** The module gets its own configuration page.
- **R2.** Better UX and usability throughout.
- **R3.** Ideas are registered and approved directly in the module.
- **R4.** Opening the module lands on a start page that can be toggled, showing the relevant
  choices the user can make. The inspiration is the first screen of Bestillingsportalen's ordering
  web part: a header with the user's own orders and admin-only settings, one heading, one
  sentence, and large choice cards filtered by who the user is; no table.
- **R5.** Scoring is done in a dialog or drawer, is its own section on the idea page, and is
  visible in the list.
- **R6.** The dynamic list's list experience and item view are generalized so they can be reused,
  with what fits moved to the shared library.
- **R7.** As much as possible is reused. The dynamic list, the portfolio overview, the aggregated
  overview and whatever else shows a list use the same base table grid, with grouping and the
  rest, so the list experience is consistent and unnecessary code can go. The same holds for the
  form for creating and editing. What else can be shared is to be mapped. The dynamic list web
  part is affected and is part of this plan.

### Confirmed by the user on 2026-12-07

- **D1. One idea list.** One list replaces Idéregistrering and Idébehandling. It takes over for
  the old lists, and the old lists are gone from fresh installations.
- **D2. Existing installations move by hand.** The upgrade does not touch the ideas. An
  administrator starts the move with a script when the customer is ready. Until then the module
  is empty for that process.
- **D3. Two steps stay.** Recommendation, then decision, as two fields on the same row.
- **D4. Everyone with hub access can register.** The new list gets its own permissions: visitors
  and members add ideas and edit their own; idea processors and owners edit all.
- **D5. Several idea lists on one hub are supported.** Each idea process has its own list.
- **D6. A further idea list is made by hand,** as today, after a guide. Not from the settings and
  not by script.
- **D7. The user picks the idea process in the module,** on the start page, and the choice is
  remembered. With one process there is no picker. Changed by D93: a dropdown on the start page.
- **D8. The old flow ships through 1.16** and is removed in the next version: the old lists and
  the three list command sets keep working on upgraded hubs until the ideas are moved. Changed by
  D33 on 2026-12-10: the command sets leave in 1.16.
- **D9. One shared score per idea,** as today.
- **D10. Everyone who sees the idea sees its score and priority.**
- **D11. The priority limits stay fixed** (over 22, 16 and 8). They are not editable in the
  settings in this round. The module reads them from the list and shows what SharePoint computes.
- **D12. A partly scored idea shows «Ikke satt»** until all five criteria are set. The formula in
  the list changes, so partly scored ideas at customers change priority on upgrade.
- **D13. The priority names stay Norwegian** on English installations too.

### Confirmed by the user on 2026-12-07, the round on the open points

- **D14. The overview builds on `ListGrid`, moved to the shared library** (was O1). As asked,
  the dynamic list kept its own `ListView`; R7 changed that the same day, and the dynamic list
  moves to `ListGrid` too.
- **D15. The start page is each user's choice** (was O2): the user chooses to open straight in
  the overview, and the choice is remembered in the browser, per device. It is not a setting per
  process.
- **D16. The settings are a view inside the module,** shown to site administrators (was O3 and
  P9). No new page or web part.
- **D17. The list is named «Ideer»,** at `Lists/Ideer`; en-US «Ideas», `Lists/Ideas` (was O7 and
  P2). The plural has no accent in the dictionary; several of the product's texts write «idéer»
  today.
- **D18. Processors get a permission level of their own** (was O4), if the test tenant confirms
  that only Design and Full Control let a user edit every row under «edit own only» (V1). The
  template creates the level: contribute plus the right to edit everyone's ideas, and no right to
  change the list. V1 confirmed it on 2026-12-08 (slice log, «V1 run»).
- **D19. The reporter edits their own idea until it has a recommendation, and cannot delete it**
  (was O5). The block after the recommendation is in the module, not in the list.
- **D20. «Under vurdering» still waits** (was O6): the queues «Til anbefaling» and «Til
  beslutning» count ideas without a choice and ideas under consideration. An idea leaves the
  queue when it is approved or rejected.
- **D21. The agent builds, tests, commits and pushes each green slice** on this branch (was O8).

### Confirmed by the user on 2026-12-08

- **D22. The core of the foundation first** («Kjernen først», settles O10): slices 1, 2 and 12
  (the table, the helpers and the shell, with the dynamic list as the first consumer and proof),
  then the idea module (slices 3 to 11), then slices 13 and 14 as far as 1.16 allows. Choosing it
  takes P10, P18 and P19 as the way to build those slices.
- **D23. The content type «Idé»** (was P1): a new content type with the fields of both old ones,
  with their existing ids and internal names (see Data model). No new field. The old content
  types stay on upgraded hubs, untouched.
- **D24. Idékonfigurasjon names the list** (was P3): one row per idea process;
  `GtIdeaRegistrationList` holds the title of the one list, and a row whose
  `GtIdeaProcessingList` is also filled is a pair that has not been moved. No new field.
- **D25. The seed row «Standard» turns from `Overwrite` to `Skip`** (was P4): an upgrade leaves
  what administrators have saved, and an upgraded hub's pair keeps working until it is moved. A
  changed default text reaches existing hubs through an upgrade step.
- **D26. Prosjektdata stays** as its own list, bound to the project content type (was P7). The
  lookup `GtIdeaProjectData` is on the content type «Idé», and `updateIdeaData()` looks in every
  configured idea list, new and old.
- **D27. The overview reads the list** (was P8): its columns are the list's default view, drawn
  by the shared cells. The three search data sources for ideas leave fresh installations.
- **D28. Members and visitors get the built-in «Bidra» on the idea list** (P17 not taken). The
  template makes one level of its own, the processors' (D18). With «Bidra» a reporter can delete
  their own idea through SharePoint, so D19's «cannot delete» is the module's, which offers the
  reporter no deletion, and not the list's. «Bidra» cannot change the list, so a member cannot
  switch «edit own only» off (V1).
- **D29. The Konfigurasjon page** (the user's wording, 2026-12-08). Under the heading «Idémodul»:
  «Idémodulen» (the module's page), «Ideer» and «Idékonfigurasjon», which moves there from the
  heading «Konfigurasjon». Idéregistrering, Idébehandling and Prosjektdata leave «Idémodul».
  Prosjektdata goes under the heading «Prosjektdata», after Tidslinjeinnhold: it is no longer the
  idea module's alone. An upgraded hub gets the same page, since the template overwrites it; its
  old lists are reached through the module's message for a process not moved, and Site contents.
  Since 2026-12-23, when 1.16 regrouped the page (#1820), the heading Prosjektdata stands under is
  «Porteføljedata». «Idémodul» keeps the three links above, not the two old lists.
- **D30. Who has access to «Ideer»:** owners Full Control, members and visitors «Bidra», and
  Idébehandlere the processors' level, given explicitly with the inheritance broken and nothing
  copied, as the hub's other lists with permissions of their own (`Lists/Security/*.xml`). Anyone
  with access to the hub outside these groups sees no ideas until they are added to one.
- **D31. Slice 3 is tried on two new hubs** on the test tenant, with the branch's templates and no
  app packages (`-SkipAppPackages`, so the tenant's app catalog is not touched): one fresh
  installation, and one installed with 1.15.0 and then upgraded. The user signs in when the
  install script asks.
- **D32. Prosjektdata's description is general:** «Inneholder data som synkroniseres til
  prosjekter.», en-US «Contains data synchronized to projects.»

### Confirmed by the user on 2026-12-10

- **D33. The three list command sets leave in 1.16** (changes D8 and P16, settles O9). The user
  said on 2026-12-09 that the functionality goes out of the product, and chose 1.16 the next day.
  PortfolioExtensions ships without «Sett anbefaling», «Gå til behandling» and «Opprett
  prosjektdata», and deletes them with their dialogs, strings, tests and manifests. The upgrade
  removes their three custom actions. An upgraded hub keeps the old lists, their ideas, content
  types and fields as an archive without the commands, and the module shows the process as not
  moved until an administrator runs the move script, which the release notes tell them to do
  right after the upgrade.
- **D34. A processor is whoever the list lets edit every idea** (was P6). The module reads it per
  process from the user's permissions on the process's list: the right that overrides «edit own
  only» (`CancelCheckout`, «Override list behaviours»), which the processors' level and Full
  Control have. Owners count as processors, a process can have processors of its own, and a list
  made by hand works the same; the group's name plays no part.
- **D35. The start page shows cards only, and the menu follows the card** (was P11; the user
  settled the menu before slice 5). The start page has a heading, a sentence and the cards, and
  no menu: «Mine ideer» and «Alle ideer» for everyone and the four queues for processors, each
  with its count. «Registrer ny idé» comes with the registration panel in slice 6. A click on a
  card opens its overview, and the menu to the left then shows «Start», the card's name with a
  link to its overview, and under it only the card's ideas, grouped by phase. An idea opens from
  the menu or from the overview's table. The menu no longer lists every idea. Changed by D91: the
  start page is a work surface, and only the two views are cards; the menu is as it was.
- **D36. The phase is read from the two fields** (was P5), from slice 5, since the overview
  groups by phase: an idea without an approved recommendation is Registrert, an approved
  recommendation is I behandling, an approved decision is Godkjent, and «Godkjent og
  synkronisert» is Prosjekt opprettet. The phase bar on the idea page follows.

### Confirmed by the user on 2026-12-11

- **D37. A processor edits the registration and the processing fields** once the idea is in
  processing or later: Idéeier, the solution description, the expected gain, the approach, the
  resource needs, the success factors and the reference. Before that, and for the reporter until
  the recommendation (D19), «Rediger» gives the registration fields. The scoring has its drawer
  (slice 8), the recommendation and the decision their dialogs (slice 7).
- **D38. The receipt is shown in the panel.** After «Registrer», the form closes and the panel
  shows the receipt with «Se idéen», «Registrer en til» and «Lukk», as Bestillingsportalen's order
  does.

### Confirmed by the user on 2026-12-14

- **D39. «Opprett prosjektdata» opens the new row in the module's panel:** the shared form with
  Prosjektdata's fields, as «Rediger» opens the idea. The idea page then offers «Rediger
  prosjektdata». The module no longer leaves for SharePoint's edit form.
- **D40. A project set up from an idea waits until the rest is done.** It depends on
  Bestillingsportalen, and the web part that orders projects is no longer in Prosjektportalen's
  code, so it gets a design of its own then (slice 16). Until then the flow ends at «Godkjent»:
  slice 7 leaves `updateIdeaData` as it is, so D26's reading of every idea list and the list's own
  choice on English hubs (slice 5's finding) go with slice 16, and «Godkjent og synkronisert» is
  not tried. The module still reads «Godkjent og synkronisert» as Prosjekt opprettet (D36), as
  upgraded hubs have such ideas.
- **D41. The scoring drawer as P12 proposed** (confirmed before slice 8): it computes the score
  and the priority while the user chooses, reads the level texts and the limits from the list, and
  requires a comment when the adjustment is not 0.
- **D42. The settings check each process's list, as P13 proposed** (confirmed before slice 9):
  they tell an administrator when a hand-made list lacks the content type «Idé» or a field, does
  not let users edit only their own ideas, or lacks the processors' level.
- **D43. The settings edit each process and add new ones** (before slice 9): its name and list,
  the start page's heading and sentence, the dialogs' texts, and the choices' texts and values,
  a value picked among the field's own choices; and a new process for a list made by hand (D6).
  They delete no process, and add or remove no choice.
- **D44. The move script as P14 proposed, resuming a broken run** (confirmed before slice 10): it
  deletes nothing and leaves the old lists as an archive. In place of refusing a target with rows,
  it knows an idea it has moved by the created time, the author and the title the move keeps, and
  goes on with the rest: a second run never duplicates, and nothing is cleaned up by hand.
- **D45. On the three fields both old rows have** (`Title`, `GtIdeaReporter`,
  `GtIdeaOtherComments`), the processing row's value wins when it is set, else the registration
  row's (before slice 10).
- **D46. The upgrade warns while a process is not moved, as P15 proposed** (before slice 10, built
  in slice 10): `PostInstallUpgrade.ps1` names each such process and the command that moves it, and
  changes no data.
- **D47. The guide is a wiki page** (before slice 10): a new page on the repository's wiki for idea
  lists made by hand (D6) and for the move, which the script links to. Drafted on the branch,
  published only on the user's word.

### Confirmed by the user on 2026-12-15

- **D48. The e2e flow brings its own idea process** (before slice 11): on the shared test hub,
  whose «Standard» names the old lists until someone moves it, the flow adds a row to
  Idékonfigurasjon naming «Ideer», takes an idea through the flow, and deletes the idea, its
  project data and the row after. Where a process already uses «Ideer», it uses that one. The hub
  is left as it was.
- **D49. The e2e flow and the integration test are tried locally before the merge** (before slice
  11): from the worktree against `IdemodulTestNy`, the flow with the local bundle. The user renews
  the e2e user's session first, as the sign-in is theirs. CI runs them first after the merge and
  the test channel's deployment.
- **D50. The user manual's page is drafted on the branch** (before slice 11): a new version of
  «3.10-Idemodul.md» (prosjektportalen-manual) in `docs/`, without screenshots, which the user
  takes to the manual's repository. The help content's link stays as it is.
- **D51. The tables move one by one** (before slice 13; changes P19): each of `DataGridList`'s
  nine call sites moves to `ListGrid` directly, in a green commit with its tests, and `ListGrid`
  gains what that call site needs as it moves. No adapter: the call sites not moved yet stay on
  `DataGridList` until they are, and it is deleted with the last, with `createDataGridColumns`.
- **D52. The timeline list gets the whole list shell in 1.16** (before slice 13; confirms P20):
  the shared header with its title and search box, the filters, the shared table and the
  shared hook for new, edit and delete, as the dynamic list and the idea module's overview
  have them, in place of its own toolbar.
- **D53. The pickers take `ListGrid`'s keyboard** (before slice 13): in the document template
  dialog and the project setup dialog's two sections the arrow keys move between the checks,
  the links and the column headers, as in every other list, not cell by cell as in Fluent's
  `DataGrid`. A row the template requires shows as checked and cannot be changed, and Tab
  enters the table at the first row that can.
- **D54. The front page's project list on the shared header, its views at the web part's width**
  (after slice 13, 2026-12-15, the user's «Topptekst og bredder»): the search box and the
  toolbar over the projects are `ListHeader`, flush with the tabs and the cards (`embedded`), in
  place of a copy of their own, whose search box stayed 227 px wide on every width. The list view
  fills the web part and scrolls sideways where its columns do not fit, in place of 996 px; the
  cards share a row between as many as fit at 240 px, in place of 240 px each in at most 1024.
  The tabs and the cards stay the project list's own: nothing else shows projects as cards or
  its selections as tabs.
- **D55. The column menu and the two panels go to the shared library** (before slice 14, on
  2026-12-16; changes P21): one column menu, reusable by every list where it makes sense, its
  commands chosen by the web part (the overviews: sort, their custom sorts, group by, width and
  the column settings; the dynamic list, the timeline list and the idea overview: sort and
  width); and one column panel and one view panel, each taking the configuration list it works
  on, made so that other lists can take them too. The menu labels its sort by the column's type,
  as SharePoint's own column menus do («A til Å», «Minste til største», «Eldste til nyeste»,
  else «Sorter stigende»), so the overviews keep their «A til Å».
- **D56. «Vis/skjul kolonner» in both overviews' column menus** (before slice 14): the
  portfolio overview's menu gets the command the aggregated overview has. The panel itself is
  in both already (under «Legg til kolonne»); only the command in the column menu was missing.
- **D57. Empty cells are blank in every list** (before slice 14; confirms P22): one cell
  renderer for every list, the portfolio's own cells registered in the shared registry, and the
  dynamic list's «-» for an empty value goes.
- **D58. One export function for the three lists** (before slice 14): the portfolio overview's,
  the aggregated overview's and the dynamic list's export hooks become one in the shared library,
  each list passing what it needs (its rows, a value's export form, the measurements sheet).
- **D59. A project from an idea comes last, and only on the user's word** (after slice 14, on
  2026-12-16; sharpens D40): slice 16 is built after everything else, and not before the user
  asks for it.

### Confirmed by the user on 2026-12-17, in the walkthrough

The user went through the lists component by component with the local bundle, starting with the
portfolio overview, and asked for these in every list where they apply.

- **D60. The column menu's icons on one line** in every list: a menu with checkable and plain
  items keeps the checks' column free in each (`hasCheckmarks`, `hasIcons`), as the toolbar's
  menus do. The check stays before the icon, Fluent's way.
- **D61. «Kolonneinnstillinger» in «Handlinger»'s order**: «Rediger», then «Legg til kolonne»
  and «Vis eller skjul kolonner» last. (The user had looked at the deployed menu, which had «Legg
  til en kolonne» and no «Vis eller skjul kolonner»; the branch had it since D56.)
- **D62. «Handlinger» in the toolbar, not a column**: between the view selector and the filter,
  with «Legg til kolonne» and «Vis eller skjul kolonner», in both overviews; the «Legg til
  kolonne» column at the end of the list is gone. Shown to those who may change the view's
  columns, hidden in a program view and where the web part locks them (my choice, told the user:
  the column showed its commands disabled to everyone).
- **D63. The grouped column marked in its header**: its name in a Fluent `Tag` (brand, small)
  with the grouping's icon before it, bold and as large as the other headers, and a description
  for screen readers. Not in the program administration, which groups by hub, no column.
- **D64. «Endre kolonnebredde» stays** where it is: the keyboard's way to resize a column (WCAG
  2.1.1).
- **D65. A card for every person a list shows** (the user's option B): our own card in Fluent,
  with the profile from SharePoint's user profile service: picture, name, title, department,
  mail, chat in Teams, a call, contact rows, manager and the profile link. The profile is fetched
  only when the card opens, on a click, Enter or Space, not on hover, and kept in memory for the
  page, so a list loads as fast as before. A search column of names (the overviews' people from a
  `RefinableString`) gets the e-mail address from `<InternalName>OWSUSER`, selected in the same
  request. The overviews first; the project list, the project information, the timeline list,
  the risk actions' Planner tasks and the idea module as the walkthrough reaches them.
- **D66. People in the lists with their pictures**: a person cell shows the person's picture in
  the small size (48 px), loaded by the browser after the list and only for the rows that show
  (`loading='lazy'`), the initials until it has come. Asked by the user after D65 kept the
  initials where the address came from `OWSUSER`.
- **D67. The card's actions look like the project card's buttons**: mail, chat and call are
  subtle icon buttons on a grey ground (`colorNeutralBackground3`), their icons filled under the
  pointer, 12px apart, each named by its tooltip, for one design across the cards.
- **D68. At most four cards a row in the project list** (changes D54's count, not its widths):
  the cards share the row as before, but never more than four, as the list had until 1.16.
- **D69. The project list's list view gets the overviews' column menu**: a header's click opens
  `ListGridColumnMenu` (both sorts named by type, grouping, the width), grouping by the phase, the
  two fields and the two people, the groups named and ordered as the portfolio overview's.
- **D70. The project list's title as the portfolio overview's** (2026-12-18): the link, and the
  «Åpne prosjektinformasjonspanel» button beside it that opens the panel the cards open, the title
  ending in «…» before the button in a narrow column.
- **D71. «+N» always in view**: in every list and on the cards the tags' `+n` shows whatever the
  column's width, the one tag always shown giving way to it.
- **D72. The project list's phase as a tag** (2026-12-18): in the list view as the portfolio
  overview's phase, a site that awaits the setup with its card's clock tag.
- **D73. The cards' sort button before the view mode button**: it shows only with the cards, and
  after the view mode button it moved that button sideways at each switch.
- **D74. «Fullfør oppsett» in the list view**: a site that awaits the setup has, in place of a
  project's quick menu, an icon button to the site with the awaiting-setup card's arrow, named and
  told by its tooltip, «Fullfør oppsett av <prosjekt>»; the 40 px column has room for an icon only.
- **D75. The dynamic list and the timeline list as the overview's** (2026-12-18, the walkthrough of
  ProjectWebParts): a header's click opens the column menu, as a right click did, and the menu
  groups. One grouping for every list (`useListGridGroups` in the library, the project list's
  moved there): by the text the cells show, «Ikke satt» last. A column groups as the column
  configuration says («Kan grupperes»), else by its field's type (`isGroupableType`: text, choice,
  lookup, person, term; not a note, a link, a date, a number or a yes/no); the timeline list has
  no configuration and goes by type.
- **D76. The status report's tables get the column menu** (2026-12-18): sort, group and width, as
  the other lists (`SectionListGrid`). The rows are `FieldValuesAsText`, so a number, an amount
  and a date are read from the text to sort by value (`sectionSort.ts`), the rows without one last
  both ways. No table item view elsewhere than the dynamic list and the idea module (the user,
  same day). Publishing captures the report as it shows (`useCaptureReportSnapshot`), so the
  picture has the sort, the groups and the widths; the JSON saved with it keeps the list view's
  order, and the published report opens in it: whether the choice should follow the report is
  asked.
- **D77. The sort in force, chosen again, takes the sort away** (2026-12-18, every list): back to
  the order the list opened with, as grouping by the column grouped by takes the grouping away.
  The shared menu calls `onClearSort` for the checked sort (a direction or an own order); the
  lists on `useListGridSort` go back to their `initialSort` (`clearSort`: the project list to its
  title, the dynamic list to its first column, the timeline list to its title, the status tables
  and the idea overview to the list's order), the portfolio overview to the search's order
  (`CLEAR_SORT`, the rows as fetched kept as `fetchedItems`), the aggregated overview to the
  project name's.
- **D78. The document template dialog's lists as every list** (2026-12-18, the walkthrough of
  ProjectExtensions): screen 1 (the templates) gets the shared header with a search box and
  filters, on the type and the phase, a new column «Type» (the program a file opens in, «Mappe»,
  or the extension, `templateType`), and the column menu on a click that sorts (`Endret` by time)
  and groups (type, phase), the folders kept first; screen 2 (the folders) a search box and the
  column menu's sorts, no filters, a folder having nothing but its name (`usePickerList`). A
  single selection's checks are square, as every list's (`ListGrid` drew radios for it). The
  first screen's least widths fit the dialog's 850 px, grouped or not.
- **D79. The project setup's lists as every list** (2026-12-18): both tabs («Prosjekttillegg»,
  «Standardinnhold») get the column menu on a click, sorting both ways (the sort taken away back
  to the section's own order: required, selected, then by name) and changing a width
  (`useSectionList`); «Standardinnhold» a third column «Innholdstype», the content type's name as
  the hub's «Listeinnhold» has it (`contentTypeName`: Listeinnhold, Planneroppgaver,
  Tidslinjeelementer), which the list groups by. The dialog is 50 % wider, 1275 px where there is
  room, the descriptions taking the added width. Seen in the browser on `PR1808TestA` (closed with
  «Lukk», not set up): 33 rows grouped into the three content types, the required rows still
  checked and locked, no sideways scroll.
- **D80. «Angitt i mal» in the project setup** (2026-12-18): both tabs get a column after the
  description, «Ja» for list content or an extension the selected template sets in its Maloppsett
  row (`contentConfig`, `extensions`; everything a cloud template bundles), else «Nei», which the
  list sorts and groups by (`templateColumn.ts`). The tabs sort by the text the cells show, so the
  columns with no field of their own («Innholdstype», «Angitt i mal») sort too. The lock beside
  what a template requires is filled, in the brand colour the buttons' filled icons take
  (`colorBrandForeground1`, 6.2:1 on white) and 18 px, 10 % smaller than a small button's icon
  (`LockedMark`, one for both tabs; it was a 12 px outline, then 20 px and grey until the user's
  look on 2026-12-21). Seen with «Enkel prosjektmal», the one test-hub template that locks list
  content.
- **D81. The project's data in the project setup** (2026-12-21, the user's look at the message
  «Prosjektdata funnet»): the message stands under the template and above the tabs, and
  points with an arrow on its lower edge (Fluent's popover arrow, in the message's own colours;
  `ProjectDataMessage`, `useTabPointer`) at the middle of a third tab, «Prosjektdata», which is
  there only when the setup found a row for the site in the hub's Prosjektdata. The pointer is
  measured from the layout (`offsetLeft`, which the dialog's opening scale does not change) after
  every render, and when the message or a tab changes size. The tab shows the row's filled-in
  fields in read mode as the project information shows a project's: the rendering of one property
  moved from ProjectWebParts' `ProjectProperty` to shared (`PropertyList`, `PropertyListItem`),
  and the project information renders through it now. The row is read as the project information
  reads a project's properties (`readProjectDataProperties`: the fields of the row's content type
  named and ordered by the hub's project columns, the values with their texts and people, the
  list's id, and whether the user may edit the row), once for the dialog. The fields lie in columns, as the dialog is
  wide. A user who may edit the row gets «Rediger prosjektdata», which opens the form the project
  information is edited in (`CustomEditPanel`) on the hub's row, without `GtSiteUrl`, which ties
  the row to the site. Both show the fields of the row's content type, required where it requires
  them and without those it hides (the user's rule, 2026-12-22): the list holds a content type per
  kind of project, and until then a «Prosjekt» row's form had the research project's fields too
  (38 fields, now 16: the ones the setup takes, D83). «Prosjekt» hides its title, so neither shows it, though the setup still
  takes the project's title from the row. The idea module's project data form (D39)
  follows since D85. A save goes to the hub's row, and the saved row to the dialog's state
  (`PROJECT_DATA_SAVED`), which the setup lays over its data, so `SetupProjectInformation` fills
  the project information from the edited values. The tab area keeps one height whatever the tab
  holds, so the tabs do not move under the pointer. In a low window the tab gives way down to
  188 px and scrolls, and below that the dialog's content scrolls: until 2026-12-22 the content
  cut off what the tab had no room for, in the list tabs too. Measured from 1512 x 770 down to
  320 x 500: the last field and the last row can be reached, and nothing scrolls sideways.
  No usage event: the setup has no provider for
  one, and an event needs the contract. Tried in the browser on `PR1808TestA` (the message, the
  pointer within 1 px of the tab's middle, the read view, a save, Escape and the focus back);
  that an edited value reaches the project information is held by unit tests only, as the setup
  is never run on that site.
- **D82. The template's info box leaves the project setup** (2026-12-22, the user: it takes room and
  is not needed): «… inneholder konfigurasjon for …. Dette er valgt som standard.» is gone with its
  two strings. The tabs' counts say how much is chosen, to a screen reader too, and «Angitt i mal»
  (D80) what the template set. The same day «Standardinnhold» became the first tab and the one the
  dialog opens on («Prosjekttillegg» when there is no list content), and «Prosjektdata funnet»
  (D81) an info message, in grey rather than green, with its title and text on one line.
- **D83. A warning for project data the template leaves out** (2026-12-22, asked and confirmed by
  the user): the setup takes the fields of the template's content type, and a value in any other
  field was lost without a word. The dialog now compares the row's filled-in fields with those the
  setup will take (`useUnusedProjectData`), by the setup's own rules: the template's parameters
  (`getTemplateParameters`: Maloppsett over the template file, a package's over both; `PreTask`
  reads a package the same way) and the adapter's field selection (`getMappedProjectFieldNames`,
  which `getMappedProjectProperties` maps by). It compares fields, not content types, since
  «Enkel prosjektmal» has a type of its own with the same fields. The message above the tabs turns
  into a warning that names the template, and the tab names the values; without a template it says
  the data are not used. The setup is not stopped, the row's content type not changed, and the
  template's own empty fields not mentioned. Nothing is said when the fields cannot be read.
  Tried on `PR1808TestA` with Standardmal, Enkel prosjektmal, Veiprosjekt and the cloud
  Forskningsprosjekt; «without a template» is held by tests only, as it takes a project that is
  set up already. At first every template warned of four budget fields on the test hub (total
  budget, costs, forecast and last reported): the status report's, which the hub's «Prosjekt»
  hides and Prosjektdata's copy of it shows. 1.13.0 took them out of the template, which leaves
  them on hubs from before it (seen on `pp365-test` and `pp365_i18n`, not on the two newer
  hubs). At the user's word the tab and the form leave out what the hub's content type hides.
- After D78, the user's next look at «Hent dokumentmal»: the search box and the filter button
  stood 30 px apart, with 15 px left after the button. The shared `Toolbar` drew an empty toolbar
  for its items when it had none, and the filter panel's provider in the row, each taking a gap;
  now neither (the panel's wrapper out of the flow), the far items kept at the row's end by
  `margin-left: auto` where a toolbar spans its row (the status page's). The screens' info boxes
  got 16 px above and below their text (`infoMessage`). Seen: 15 px between them, as in every
  list header, the button flush with the table, the text 16 px from the box's edges.

- **D85. The idea module's lists and forms as every other** (2026-12-23, found in its walkthrough,
  by what the user decided for the other lists): a click on a header in the overview opens the
  column menu (it sorted), and the menu groups by a column whose values repeat, as the dynamic
  list decides it (`isGroupableType`), and by the priority, calculated as it is, in the toolbar's
  order («Må ha» to «Ikke satt»). The toolbar's grouping by phase stays, and the two never apply at
  once. «Rediger prosjektdata» shows the fields of the row's content type, through the read the
  project setup uses (`readProjectDataProperties`, D81): `readProjectDataForm` is gone. The
  overview scrolls in a box of its own, so its title, search box and toolbar stay in place while
  the ideas scroll either way, as in the hub's lists (`usePinnedListHeader`, shared with `List`).
- **D86. A narrower menu** (2026-12-23, the user: it takes too much room, back to the width it had):
  it had 340 px in every release since 1.11, measured in the installed module too, so going back
  changed nothing. It has 260 px, Fluent's own width for a navigation drawer. On a screen of up to
  480 px it covers the content while it is open, as it did up to 340 px.
- **D87. Descriptions that help** (2026-12-23, the user: they repeat the title and add «for idéen»):
  each of the 40 idea fields says what to write, with examples where that helps, in both languages.
  The five criteria say how many points they give, and that a low risk gives the most; the
  calculated fields how the value comes about; Idékonfigurasjon's say that the module's settings
  are the easier way, and which keys must stay. Its text field's description still told of
  texts parted by semicolons. The descriptions are the site columns', so an upgrade brings them.
- **D88. The user is the reporter from the start** (2026-12-23, the user): the form for a new idea
  opens with whoever registers it as «Innmelder», who may pick another. Until then the field was
  empty in the form, and the user set as the idea was saved.
- **D89. The settings over the whole width** (2026-12-23, the user): each part is a framed part of
  its own, two side by side where each gets 440 px, one below that, never three; the check of the
  list fills the last row. A choice is a row, its text beside the value it writes. The check says
  what it looks at and that it changes nothing, since the user had to ask.
- **D90. Scoring starts in processing, in the overview too** (2026-12-23, the user): the overview
  offered «Vurder idé» on ideas only registered, where the idea's page offers it once the idea is
  in processing. Both now ask the same function (`canScoreIdea`), and a registered idea's score is
  an empty cell.

The start page from the user's design proposal (a PDF of two pages, 2026-12-23, not in the
repository), confirmed by the user the same day («Ja, bygg alt») and built as slice 17. D91 is its
first page, D92 and D93 come from its second, and D94 is ours.

- **D91. A work surface instead of equal cards** (was P23; changes D35). From the top: the heading
  with «Innstillinger» (site administrators), the sentence, «Registrer ny idé» as the one primary
  button (whoever may add), «Mine ideer» and «Alle ideer» as two cards with a large number, a
  divider, and «Behandlingskøer» (processors only) as a framed list of the four queues, each a row
  with its icon, name, description, number and an arrow. The switch stays last.
  - A card or a row is one link with an address of its own, as today, named by its title and number.
    Fluent's `Card` renders only a `div` in the version we have, so the links keep their own element
    and take the look of its outline: a thin border, no shadow.
  - The numbers in the queues are Fluent's `Tag`, not the pill the proposal draws, as the user asked
    for labels elsewhere (2026-12-17), in the brand's colour as the phase's beside them (2026-12-23,
    the user). «Til anbefaling» gets the clipboard icon.
  - The icon of a card or a row fills under the pointer, as in Fluent's own buttons (2026-12-23, the
    user, after seeing the page); a link of ours has to say so in its stylesheet, as the status
    report's cards do. So does «Registrer ny idé», a large button with the icon `LightbulbSparkle`
    (the user, the same day): Fluent's primary button leaves its icon as it is.
  - The module's own heading and sentence become «Idémodulen» and «Registrer, følg opp og behandle
    ideer i idéprosessen.»; a process with its own from the settings keeps them.
  - The queues say «under vurdering», the name of the choice, where the proposal and today's cards
    say «til vurdering», the name of another queue.
  - The queues overlap (a partly scored idea is in two), so nothing sums them or draws them as steps.
  - The bar «Idémodulen / Start» is read as the frame of the drawing and not built: SharePoint has
    the page's title and navigation above the module.
- **D92. «Mine siste ideer»** (was P24). The user's five ideas changed last, under a heading of its
  own, in the shared `ListGrid`: the title as the link to the idea, the phase as a `Tag` and when it
  was changed. For everyone, and left out for a user without ideas. The rows are those already read
  (`Modified` is among `IDEA_FIELDS`), so no request and no field is added.
- **D93. The process in a dropdown** (was P25; changes D7's page of processes): «Idéprosess» beside the
  heading when the user can read more than one. The module opens in the process chosen last on the
  device, or the first one, instead of asking first. «Bytt idéprosess» goes, on the start page and
  on the message of a process not moved yet, which gets the same dropdown. With several processes
  the form for a new idea names the one it registers in, since nobody has to choose first.
- **D94. The whole width, as the settings (D89)** (was P26). From about 1100 px the queues and «Mine
  siste ideer» stand side by side, below that under each other; a user without the queues has the
  list over the whole width. Replaces the page's limit of 1200 px.
- **D95. Two columns as a choice of the shared form, used by none** (2026-12-23, the user). The
  shared `CustomEditPanel` takes `columns={2}`, which also makes the drawer `large`; the fields keep
  their order, read from left to right, and stand under each other where one would get less than
  240 px. The idea module's forms had it for a moment; after seeing them the user wanted one column
  back and the property kept.
- **D96. One field for text over several lines, in every form** (2026-12-23, the user). The shared
  `GrowingTextarea` shows two lines, opens to the column's `NumLines` while it has the focus (three
  where no column says, the dialogs' and settings' fields among them), grows with its text, and
  takes the height the user drags its corner to. When the focus leaves it is as it was before (the
  user, the same day; it first stayed open): two lines, or what its text needs, the dragged height
  gone. Text shows whole, in use or not, up to twenty lines. The 39 editable columns of the hub's
  template that named no number get `NumLines="3"`; those with 6 or 10 of their own keep it. The four
  code fields in the property panes are the same field (the user, the same day); SharePoint's own
  text fields there stay as they are.
- **D97. Back to the overview as it was left** (2026-12-23, the user). An idea's page starts with
  «Tilbake», the shared `Toolbar`'s button as in the dynamic list, described by where it goes. It goes
  where the idea was opened from: the view's overview, or the start page for one of «Mine siste
  ideer»; an idea opened by its address goes to its view's overview. The view's entry in the menu
  does the same.
  - The overview keeps its search, filters, sorting, grouping, closed groups, column widths and
    scroll position. It stays drawn behind the idea, hidden and `inert`, rather than its state being
    lifted out: the widths, the groups and the scroll live in the shared `ListGrid`.
  - Kept from idea to idea in the menu too. The start page or another view starts afresh.
- **D98. The rejected ideas in a section of their own, «Avvist»** (2026-12-23, the user). An idea
  rejected by the step that counts where it is, the recommendation while it is registered and the
  decision while it is in processing, shows as «Avvist»: last in the menu and in the grouping by
  phase, as the tag in «Mine siste ideer», and last in the phase bar after the phases it reached. It
  leaves the queue «Til vurdering» as it leaves the two others (D20). Read from the process's own
  choices, as D36 reads the phases, so there is no new field. The phase itself still decides what a
  processor may do: the recommendation or the decision can be set anew, but no button is primary.
- **D99. The phase as a column, and what sorts the ideas first** (2026-12-23, the user). The overview
  has the column «Fase» with the start page's tag, and the phase, the score and the priority stand
  right after the title: with the menu open on a screen of 1680 px the priority was cut off, and now
  the later columns are. A view of the list that has the score or the priority itself keeps its
  place for it. The phase sorts and groups in the flow's order, «Avvist» last, and is searched and
  exported as the other columns.
- **D100. Filters worth choosing from** (2026-12-23, the user). No filter for the title or the score,
  where nearly every idea has a value of its own; the phase's comes first, in the flow's order. The
  priorities stand from «Må ha» to «Ikke satt», without the space character the formula sorts on,
  which indented each of them differently.
- **D101. «Registrer ny idé» in the overview's toolbar** (2026-12-23, the user), first in it and with
  its text, for whoever may add ideas; also in a view without ideas, where it is all the toolbar
  has. An idea registered from an overview that has it opens there with «Se idéen», so «Tilbake»
  finds the overview as it was (D97); else among «Mine ideer», as from the start page.
- **D102. A colour per phase** (2026-12-23, the user, from a list of suggestions for the overview;
  D103 to D106 too). Registrert blue, I behandling yellow, Godkjent green, Prosjekt opprettet purple,
  Avvist red: Fluent's own pairs of background and text, not the site's colour, which could give two
  phases one. On the start page as well. The queues' counts keep the site's colour.
- **D103. The priority as an icon and its name,** no longer a coloured badge, which would compete with
  the phase beside it. Each has a shape of its own and keeps its colour, on the icon alone. The same
  on the idea page and in the scoring drawer.
- **D104. The recommendation and the decision as neutral tags** in the overview, wide enough from the
  start for the templates' longest value.
- **D105. A bar beside the score,** full at 25, the most the five criteria give. The score stays the
  sum (D11), not the suggestion's average from 1 to 5. No bar until all five are set (D12).
- **D106. The grouping button says what it groups by,** «Gruppert etter fase», by the column's name.
  The choice «Prioritet» in its menu is now «Prioritering», as the column.

  The second round of the same list, the idea page, is D108 to D111, and the third D112. Of the
  third, a preview beside the list is not started: only if the idea page's previous and next do not
  cover it, which the user decides. Left out: saved personal
  views, tabs and history on the idea page, checks on the rows and a view selector in the toolbar.
- **D107. People with their picture and card in lists read from a SharePoint list too** (2026-12-23,
  the user). The overviews' people had both; the shared list read kept only their names, so the idea
  module and the dynamic list showed initials. The read now keeps the addresses beside the names, in
  the form search gives them, and the one person cell finds them the same way in every list. Several
  people in a field are a picture each, and a filter keeps a row that holds one of its values.
- **D108. The idea page says first where the idea stands** (2026-12-23, the user; D109 to D111 too).
  The status with its comment moves from the bottom to right under the buttons: «Beslutning: Godkjent
  for konseptutredning», in the colour and with the icon of an approval, a consideration or a
  rejection. Before there is one it says what the idea waits for, as its queue does: «Venter på
  anbefaling», «Venter på vurdering» or «Venter på beslutning». Under the title stand the reporter,
  with picture and card, no longer among the fields, and when and by whom the idea was last changed.
- **D109. The ideas before and after, on the idea page,** with «3 av 9» between, in the order of the
  overview the idea was opened from: its search, filters, sort and groups. An idea opened by its
  address, or one the search leaves out, has the view's own order. The order stands while the user
  goes through it: an idea recommended or decided leaves its queue and keeps its place here, so the
  next one is a click away. «Tilbake» still goes to the overview.
- **D110. «Slett» behind three dots,** «Flere handlinger», for idébehandlere, who alone may delete.
  The dialog asks first, as before.
- **D111. The phase bar shows the way** the idea has gone: a check on each phase it has been through,
  the current one marked, the rest in grey. A screen reader hears «gjennomført» and «gjenstår».
- **D112. What a score is made of, on hovering or focusing it** in the overview (2026-12-23, the
  user): the five criteria with their numbers and a bar each, «Ikke satt» for one not set, and the
  adjustment, so a high score that is mostly an adjustment is seen as one. «1 til 5, der 5 er best»
  stands below, since a 5 for the risk is a low risk. The levels' texts stay on the idea page. For
  everyone who sees the score (D10); a processor still opens the scoring by clicking it.

### Proposed, not confirmed

- **P1. Content type «Idé».** Confirmed as D23.
- **P2. The list.** Confirmed as D17.
- **P3. Idékonfigurasjon names the list.** Confirmed as D24.
- **P4. The seed row turns from `Overwrite` to `Skip`.** Confirmed as D25. Otherwise each upgrade
  would point «Standard» at the new, empty list before the move (which also hides the old
  commands), and wipe what administrators save in the settings view.
- **P5. The phase is read from the two fields.** Confirmed as D36.
- **P6. A processor is whoever the list lets edit every idea.** Confirmed as D34.
- **P7. Prosjektdata stays.** Confirmed as D26. Today `updateIdeaData()` reads only the list
  titled Idébehandling, so the synced status never reaches a customer's further list pairs.
- **P8. The overview reads the list.** Confirmed as D27.
- **P9. The settings.** Confirmed as D16.
- **P10. Building blocks to the shared library** (see Shared building blocks), and no import of
  the dynamic list web part into the hub.
- **P11. The start page.** Confirmed as D35, with the menu.
- **P12. The scoring drawer** computes score and priority while the user chooses, reads level
  texts and limits from the list, and requires a comment when the adjustment is not 0. Confirmed
  as D41.
- **P13. A check per process in the settings** tells an administrator when a hand-made list lacks
  a field or lets everyone edit every idea (D6 makes mistakes likely). Confirmed as D42.
- **P14. The move script** copies only into an empty target, deletes nothing and leaves the old
  lists as an archive (see The move script). Confirmed as D44, with a resumed run in place of the
  empty target.
- **P15. The upgrade warns** when a hub still has a pair that is not moved. Proposed for the
  version after 1.16; with D33 it belongs to 1.16, where the commands go. Confirmed as D46.
- **P16. The list command sets are left as they are in 1.16.** No shared logic is built for them;
  they are deleted with their dialogs, strings and tests in the next version. Replaced by D33:
  they are deleted in 1.16.
- **P17. A permission level without delete for those who register.** Not taken: the user chose
  the built-in «Bidra» (D28), though V1 showed the level works.

- **P18. One list foundation in the shared library, in layers** (R7; see One list foundation):
  the table, the list shell, the list helpers, the cells, and the item form and view. A consumer
  takes the layers it needs.
- **P19. `ListGrid` is the one table, and keeps its name.** It gains what `DataGridList` and
  `ListView` have and it lacks. `ListView` is deleted. `DataGridList` first becomes a thin
  adapter that renders `ListGrid` with its present props, so its nine call sites keep working
  untouched, and is deleted when they have moved. Taken with D22; D51 moves the call sites one
  by one instead, without the adapter.
- **P20. The timeline list becomes the list shell** with the item panel hook, as the dynamic list
  does. Confirmed as D52.
- **P21. One column menu, one column panel and one view panel** for the portfolio overview and
  the aggregated overview, in PortfolioWebParts, each taking the configuration list it works on.
- **P22. The portfolio's own cells stay in PortfolioWebParts** and are registered in the shared
  registry; the second `useOnRenderItemColumn` goes.
- **P23 to P26. The start page from the user's design proposal** (2026-12-23). Confirmed as D91 to
  D94.
- Not now, from the proposal's second page: the key figures as cards (the list of queues holds the
  same); «Nylig registrerte ideer» («Alle ideer» opens newest first); «Idéprosessen i tall»; «Om
  idéprosessen», which needs a text in the settings; and «Krever oppfølging», which needs to know
  how long an idea has waited: no field holds when a step was taken, and `Modified` changes with
  every edit.

### Open, and to be tried

- **O10. The order (R7).** Settled as D22 on 2026-12-08.
- **O9. The version number after 1.16** that removes the old flow (D8). Settled by D33 on
  2026-12-10: the commands leave in 1.16. O1 to O8 are settled as D14 to D21.
- **V1. The permission levels, on the test tenant, before slice 3.** Three things to try on a
  list set to «edit own only»: that a user with the built-in edit level cannot edit another
  user's row; that a level of our own with contribute and «override list behaviours» can, and
  cannot change the list (D18); and that a level without delete lets a member or visitor add and
  edit their own row and not delete it (P17). The first is from memory of how SharePoint works
  and is not verified. Prepared and run on 2026-12-08: all three as expected (slice log, «V1
  prepared» and «V1 run»).

## Design

### Data model

The content type «Idé» holds, with their existing ids and internal names:

| Group | Fields |
|---|---|
| Registration | `Title`, `GtIdeaBackground`, `GtIdeaIssue`, `GtIdeaPossibleGains`, `GtIdeaAffectedParties`, `GtIdeaSolutionProposals`, `GtIdeaExecutionPlan`, `GtIdeaCriticalSuccessFactors`, `GtIdeaResourceRequirements`, `GtIdeaOtherComments`, `GtIdeaReporter` |
| Recommendation | `GtIdeaRecommendation`, `GtIdeaRecommendationComment` |
| Processing | `GtIdeaOwner`, `GtIdeaSolutionDescription`, `GtIdeaExpectedGain`, `GtIdeaExecutionPlanApproach`, `GtIdeaExecutionResourceNeeds`, `GtIdeaExecutionSuccessFactors`, `GtIdeaReference` |
| Scoring | the five choice fields, the five `…Number` fields, `GtIdeaManualScore`, `GtIdeaManualComment`, `GtIdeaScore`, `GtIdeaPriority` |
| Decision | `GtIdeaDecision`, `GtIdeaDecisionComment`, `GtIdeaProjectData` |

`Title`, `GtIdeaReporter` and `GtIdeaOtherComments` were in both old content types and are one
value now.

Leaving fresh installations: the lists Idéregistrering and Idébehandling, the content types
Prosjektidé and Idébehandling, the fields `GtRegistratedIdea` (its lookup needs the registration
list), `GtIdeaUrl` and `GtIdeaCopyToProcess`, the three custom actions and the three search data
sources. Nothing is deleted from an existing hub by the template: an upgraded hub keeps all of it.

### Idékonfigurasjon and several processes

- One row per process. A row with only `GtIdeaRegistrationList` is a process on one list; a row
  with `GtIdeaProcessingList` too is a pair not moved yet (D24).
- Fresh installation: the seed row «Standard» names «Ideer».
- Upgraded installation: the existing «Standard» row is left alone (D25), so it still names the
  pair, the old commands keep working, and the module shows the process as not moved.
- The dialog texts and the choices of the two steps stay in the row's JSON fields. The settings
  view edits them there. The start page's heading and intro are two more keys in `GtDescription`.
- A changed default text no longer reaches existing hubs through the template; it needs an
  upgrade step.

### Permissions

- The list breaks inheritance, copying nothing (D30). Owners get full control. Everyone with
  access reads all ideas.
- Members and visitors add ideas and edit their own: the list's item-level setting is «edit own
  only», and their level is the built-in «Bidra» (D28). «Bidra» can delete; the module offers the
  reporter no deletion (D19).
- Processors edit all ideas through a level of their own (D18): contribute plus the right that
  overrides «edit own only», without the right to change the list. The group Idébehandlere gets
  it on «Ideer».
- The processors' level is defined on the hub, so a list made by hand can use it.
- This is not field-level security. A user can change the recommendation or decision on their
  own row through SharePoint, as any member can on any row today, and can edit their own idea
  there after it is recommended (D19). The module shows each action only to those it is for.
- A list made by hand (D6) needs the same content type, item-level setting and roles. The guide
  lists them, and the settings view checks them (P13).
- V1 tried all of this on the test tenant on 2026-12-08 (slice log, «V1 run»).

### The module: views and navigation

- **Start page (R4, D35).** A heading and one sentence, both from the settings, and no menu.
  Cards, each a real button or link:

  | Card | Shown to | Leads to |
  |---|---|---|
  | Registrer ny idé (slice 6) | Users who can add to the list | The registration panel |
  | Mine ideer (count) | Everyone | The overview, filtered on created by, `GtIdeaReporter` or `GtIdeaOwner` |
  | Alle ideer (count) | Everyone | The overview |
  | Til anbefaling (count) | Processors | Ideas without a recommendation, or under consideration (D20) |
  | Til vurdering (count) | Processors | Ideas in processing without a full score |
  | Til beslutning (count) | Processors | Recommended ideas without a decision, or under consideration (D20) |
  | Klar for prosjektdata (count) | Processors | Approved ideas without project data |

  The counts come from the same list read as the overview. A processor is whoever the process's
  list lets edit every idea (D34). «Registrer ny idé» is the page's primary button, the two views
  for everyone are cards, and the four queues a framed list, «Behandlingskøer», beside the user's
  five ideas changed last, «Mine siste ideer» (D91, D92, D94). With more than one process the user
  can read, the header has the dropdown «Idéprosess», and the choice is remembered (D7, D93).
  «Innstillinger» sits in the header, for site administrators.
- **The menu (D35).** It comes with a card: «Start», the card's name with a link to its
  overview, and the card's ideas under it, grouped by phase.
- **The user's own choice (D15).** The start page has a switch to open straight in the overview
  from then on. The navigation keeps a «Start» entry, so the user gets back and can turn it on
  again. This choice and the chosen process (D7) are kept in the browser's local storage, per
  hub and device; nothing about them is stored in SharePoint.
- **Overview.** `ListGrid` from the shared library (D14) with search, filters, Excel export and
  grouping by phase or priority. Columns from the list's default view (D27), with the phase, Score
  and Prioritering after the title (D99, see Scoring), and «Registrer ny idé» in its toolbar (D101).
- **Idea page.** A phase bar from D36, the idea's fields through the shared item view, the section
  «Vurdering», and the actions the user may take. «Rediger» shows to the reporter until the idea
  has a recommendation, and to processors throughout; nobody but processors and owners gets a
  delete action (D19).
- **Settings (R1, D16).** A view in the module, for site administrators. Per process: the list,
  the texts, the choices of the two steps, and the check of the list (P13).
- **Address.** The fragment holds the process, the view and the idea
  (`#process=…&ideaId=…`). An address with an idea or a view opens it directly; without one the
  start page shows, unless the user has chosen the overview (D15).
- **Not moved.** For a process that is still a pair, the module shows a message instead of data:
  administrators are told about the move script, others get links to the old lists (D2).

### Register and edit

«Registrer ny idé» and «Rediger» open the shared `CustomEditPanel` with the registration fields.
After registering, a receipt offers «Se idéen» and «Registrer en til». The receipt, the panel and
the list update without a page reload.

### Recommendation, decision and project data

- The two dialogs keep their content (the configured choices and a required comment) and are
  built in the module. A recommendation no longer copies anything: the idea stays one row.
- «Opprett prosjektdata» adds the Prosjektdata row, links it, and opens it in the module's panel
  (D39). The retry rule of the command set is kept: a row created but not linked is linked on the
  next try, not created again.
- The decision dialog shows the score and priority, and warns when an idea is decided without a
  full score.

### Scoring

- **Drawer «Vurder idé»** (the shared `BasePanel`), for processors, from the idea page and from a
  row in the overview. A drawer rather than a dialog: five criteria with long level texts need
  the room, and the idea stays visible behind it.
- Each criterion is a radio group of the five levels. The chosen level's text shows under it, and
  all levels can be read before choosing. The texts are the list field's choices, so a customer's
  own wording is used. The number is the text's first character, as in the formula.
- Score and priority are computed while the user chooses, with the limits read from the list's
  `GtIdeaPriority` formula (D11). If the formula has another shape than the one the install
  script writes, the drawer shows the score and leaves the priority to SharePoint.
- After saving, the module reads the idea again, so what it shows is what SharePoint computed.
- A scoring can be saved unfinished and then shows «3 av 5 vurdert» and «Ikke satt» (D12).
- The adjustment has a comment, required when the adjustment is not 0 (P12).
- **Idea page, section «Vurdering».** The score, the priority as a badge, the five criteria as
  lines with their number, the adjustment with its comment. Each criterion's level text can be
  opened. Without a scoring: «Ikke vurdert ennå», with the button for processors.
- **Overview.** A Score column (sortable; a click shows the five criteria) and a Prioritet column
  (a badge with text and colour, never colour alone). Grouping and filter on priority. The Excel
  export has score, priority and the five numbers.
- **Formula (D12).** `PostInstall.ps1` writes a `GtIdeaPriority` formula that gives «Ikke satt»
  unless all five criteria are set, and otherwise the limits as today. With `-UpdateExistingLists`
  it reaches the old lists too. The names stay as they are (D13).

### Shared building blocks

Moved from the dynamic list to the shared library, with the dynamic list importing them back and
behaving as before:

- the list read (`fetchListData`, `fetchSingleItem`), taking the web and the portal data service
  as arguments;
- `filterListItems` and `generateFilters`;
- the item view;
- the permission, announcement, focus, notification and Excel export hooks;
- a hook for new, edit and delete with `CustomEditPanel`, separated from the document and custom
  actions.

The generic strings move from `ProjectWebPartsStrings` (99 `DynamicList` keys, about 28 of them
for documents and custom actions) to the shared library's three loc files.

### One list foundation (R7)

Everything in `shared-library`, in layers. A consumer takes the layers it needs.

| Layer | What | From |
|---|---|---|
| Table | `ListGrid`: rows, columns from `IListColumn`, groups, selection, column sizes, sort indicator, keyboard, names for screen readers | PortfolioWebParts `List/ListGrid` |
| Shell | `List`: title, search box, toolbar, filter panel, the table, and its loading, error and empty states | PortfolioWebParts `List`, `ListHeader` |
| Helpers | Search, filters, sort, groups, selection, announcements, Excel export | `sortItems`, `createGroups`, `generateFilters`, `filterListItems`, the three export hooks |
| Cells | One registry and one `useOnRenderItemColumn`; a solution registers its own cells | shared `ItemColumn`; P22 |
| Item | `CustomEditPanel` for new and edit, the item view for reading, and a hook for new, edit and delete | shared `CustomEditPanel`; the dynamic list |
| Data | The list read (`fetchListData`) for lists; the search-based overviews keep their adapters and feed the same model | the dynamic list |

What `ListGrid` gains (P19): single selection, selection by row id, locked rows, sorting of its
own when the consumer does not sort, empty content, row double click, sizes, the quiet selection
style, a focus mode per cell, and typed items.

Who moves:

| Consumer | Today | After |
|---|---|---|
| Portfolio overview, aggregated overview, and the program web parts on them | `List` and `ListGrid` in PortfolioWebParts | The shared shell and table; one column menu, column panel and view panel (P21) |
| Program administration's project list | `ListGrid` by deep import | The shared table |
| Idea module's overview | `PortfolioAggregation` on search | The shared shell on the list read |
| Dynamic list | Its own `ListView`, toolbar and filter state | The shared shell, table, helpers and item hook; the document library view, upload, project folder, custom actions and property pane stay |
| Timeline list | `DataGridList`, its own toolbar, `CustomEditPanel` | The shared shell and item hook (P20) |
| Project list's list mode, the status report's two tables, `DialogColumn` | `DataGridList` | The shared table |
| The document template dialog's two screens, the project setup dialog's two sections | `DataGridList` as a picker | The shared table, last: they need single selection, locked rows and row double click |

What can go, counted today without tests: `DataGridList` and `createDataGridColumns` (about 425;
`fitColumnWidths` stays, the table uses it),
`ListView` and the dynamic list's `useColumns` (435), the portfolio's second
`useOnRenderItemColumn` (79), `IdeaField` (224), two of the three export hooks (about 120), and
one of each parallel pair in the two overviews (about 1 100). About 2 400 lines, as a rough sum;
more moves than disappears.

What does not fit the generic form: the column panel edits a configuration row through its own
controls (the data type picker with its options, the search property picker), so the two copies
are merged with each other (P21), not replaced by `CustomEditPanel`. The view panel is plain
fields with rules of its own (personal view, default view); slice 14 merges the two copies and
looks at whether the generic form can carry it. `NewRiskActionPanel` creates Planner tasks and
stays as it is.

### Templates, install and upgrade

| | Fresh installation | Upgrade |
|---|---|---|
| Content type «Idé» and list «Ideer» | Created | Created, empty |
| The processors' permission level (D18) | Created | Created |
| Old lists, content types, linking fields | Not created | Left as they are |
| Three list custom actions | Not added | Removed by the upgrade (D33) |
| Idékonfigurasjon «Standard» | Names «Ideer» | Left as it is (D25) |
| Search data sources for ideas | Not added | Left |
| Priority formula (D12) | Written | Written, on old and new lists |
| Idémodul page | The new web part properties | Overwritten with them (the page has `Overwrite="true"`) |
| Konfigurasjon page | «Idémodul» links to the module, «Ideer» and Idékonfigurasjon (D29) | Overwritten with the same, so the links to the old lists go |

To check in the test-channel upgrade: that the template leaves the old lists, content types,
fields and custom actions on an existing hub, and that a hub with `GtRegistratedIdea` in use is
unaffected by the field leaving the template.

### The move script

`Install/Scripts/Move-IdeasToIdeaList.ps1`, run by an administrator against one hub from the
release package, with `-WhatIf` first. Its rules are pure functions in `SharedFunctions.ps1`,
tested over scenarios under `.tasks` without SharePoint.

- Moves one process: the pair `-Process` names, or the hub's only pair. Its target is
  `-TargetList`, else «Ideer», which the upgrade created; a list another process uses is refused.
  For a further pair the administrator makes the target list first (D6) and names it.
- Each registration row becomes one row in the target, with the values of its processing row
  (found through `GtRegistratedIdea`) on the same row. On a field both rows have, the processing
  row's value wins when it is set (D45). A processing row without its registration row moves as a
  row of its own; when several point at the same registration row, the newest moves with it and
  the others stay in the archive, named in the log.
- Keeps created and created by from the registration row, and modified and modified by from the
  newer of the two rows. Copies the `GtIdeaProjectData` lookup as it is, since Prosjektdata does
  not move.
- Copies every column that exists with the same internal name in the target, the customer's own
  included, but none that is read-only or calculated (the score and the priority are computed
  again), and reports the columns with values that the target lacks before it copies anything.
- Resumes a broken run (D44): an idea is moved when the target has a row with its created time,
  author and title. A row is made with its title first and given its values, times and authors in
  one more request; a run that stops between the two names the row in its log, and the next run
  in the same log folder finishes it.
- Each run writes a CSV log: the old ids, the new id and what happened to each idea. `-WhatIf`
  reads, reports and writes nothing but the log.
- When every idea is moved, it clears `GtIdeaProcessingList` on the row and points
  `GtIdeaRegistrationList` at the target, so the module shows the process. A run with a failure
  leaves the row as it is, and a new run goes on.
- Deletes nothing. The old lists stay as an archive, with the attachments a customer may have
  turned on (the template's lists have none), which the log names.
- Not carried over: version history, and links with an old idea id.
- The upgrade warns while a process is not moved (D46), and the wiki page tells the administrator
  how to move it and how to make a list by hand (D47).

### The old flow in 1.16

1.16 deletes the three command sets with their dialogs, strings, tests and manifests, and the
upgrade removes their custom actions (D33, slice 15). An upgraded hub keeps the old lists, their
ideas, content types and fields as an archive, without the commands, and the module shows the
process as not moved until an administrator runs the move script. The release notes tell the
administrator to run it right after the upgrade, and P15 would have the upgrade say so too. The
old lists are never deleted, in 1.16 or later.

### Usage statistics

The contract ties `idea.recommended`, `idea.decided` and `idea.projectDataCreated` to the three
command sets. Sending them from the module adds its alias (`IdeaModuleWebPart`) to those events,
and registering and scoring are new events with `since` `'1.16.0'`. From 1.16 the module is their
only sender (D33); the command sets' aliases stay in the contract, since hubs on 1.15 still send
them. Every such change follows `.development-guide/spfx/bruksstatistikk.md`: the contract's two
copies, the fixture and the wiki page change together, and the receiving side deploys first.

### Strings and accessibility

- Every user-facing text is in the loc triad of its solution, and field and list names come from
  the `.resx` files in both languages.
- The pp365-a11y rules apply from the first slice: cards are buttons or links, the priority is
  never colour alone, the drawer and dialogs manage focus, saved and failed actions are announced,
  and each new view gets an axe scan.

## Slices and order

Efforts are rough estimates.

1. **Helpers and item building blocks to the shared library.**
   - Depends on: nothing.
   - Files: `shared-library/src` (the list read, search, filter, sort, group and export helpers,
     the item view and the item hook, with tests), `ProjectWebParts/src/components/DynamicList`
     and `PortfolioWebParts/src/components/{List,PortfolioOverview,PortfolioAggregation}` (import
     them), the loc files.
   - Done when: the dynamic list and the two overviews behave as before (their Jest tests, the
     e2e flows and the axe baseline are green; writing and custom actions in the dynamic list
     tried by hand), the moved code has unit tests, and no coverage floor is lowered.
   - Effort: M (4 days).
2. **`ListGrid` to the shared library, as the one table (D14, P19).**
   - Depends on: nothing.
   - Files: `PortfolioWebParts/src/components/List/ListGrid` and its tests to `shared-library`,
     with what `DataGridList` and `ListView` have and it lacks; the overviews and the program
     administration import it from there, without deep imports.
   - Done when: the portfolio overview, the aggregation, the program overviews and the program
     administration render and behave as before, and the new abilities have tests.
   - Effort: M (4 days; the backlog's 2 for the move alone).
3. **Templates and install.**
   - Depends on: V1.
   - Files: `Templates/Portfolio/Objects/ContentTypes/Idea`, `Lists/Idea` (Prosjektdata's file
     out of it, D29), `SiteFields/Idea`, their `@.xml`, `CustomActions.xml`,
     `Lists/Datakilder.xml`, `Lists/Prosjektinnholdskolonner.xml`, `ClientSidePages/Konfigurasjon.xml`
     (D29), `Security.xml` (the processors' permission level, D18), both `Resources.*.resx`,
     `Install/Scripts/PostInstall.ps1`. `ClientSidePages/Idemodul.xml` moves to slice 5, which
     defines the web part's new properties.
   - Done when, tried as D31 says: a fresh installation has one idea list with the permissions of
     D30 and no old list; an upgraded hub keeps the old lists and their ideas (D33 changed this
     from «keeps the old flow working»); `validate-loc` in `Templates` reports nothing missing.
   - Effort: M (3 days).
4. **Idea service and module state.**
   - Depends on: 1, 3.
   - Files: `PortfolioWebParts/src/components/IdeaModule` (state, data fetch, types),
     `PortfolioWebParts/src/data/DataAdapter.ts` (`getIdeaConfiguration`, `getIdeasData`
     replaced), `models/IdeaConfigurationModel.ts`.
   - Done when: the module reads every configured process through the shared list read, in a
     fixed number of requests, with all rows; a pair shows as not moved.
   - Effort: M (2 days).
5. **Start page, process picker and overview.**
   - Depends on: 2, 4, 12.
   - Files include `Templates/Portfolio/Objects/ClientSidePages/Idemodul.xml` (the web part's new
     properties) and the default view of «Ideer», whose columns are the overview's (D27).
   - Done when: the cards, counts and queues show by role; the user's choice of process and of
     opening in the overview is remembered; the overview has search, filters, groups and export;
     the address opens the right view.
   - Effort: L (4 days).
6. **Idea page, register and edit.**
   - Depends on: 1, 4.
   - Done when: a user registers and edits an idea in the module and sees it without a reload.
     (`IdeaField` went in slice 4, which reads the rows its per-row requests read.)
   - Effort: M (3 days).
7. **Recommendation, decision and project data.**
   - Depends on: 6.
   - Files: the module, the usage contract.
   - Done when: a processor takes an idea from registered to approved with project data in the
     module. A project set up from it waits for slice 16 (D40).
   - Effort: L (4 days).
8. **Scoring.**
   - Depends on: 5, 6.
   - Done when: the drawer saves the scoring, the page section and the overview columns show it,
     and the preview equals what SharePoint computes for every limit.
   - Effort: M (3 days).
9. **Settings view.**
   - Depends on: 4.
   - Done when: an administrator edits texts and choices per process and they survive an upgrade
     (D25); the check reports a wrong hand-made list.
   - Effort: M (3 days).
10. **Move script and guide.**
    - Depends on: 3.
    - Files: `Install/Scripts/Move-IdeasToIdeaList.ps1`, its pure parts in
      `SharedFunctions.ps1` with a scenario test under `.tasks`, the guide for hand-made lists.
    - Done when: the test hub's ideas are moved with authors and dates kept, a second run does
      nothing, and the old lists are untouched.
    - Effort: M (3 days).
11. **Tests and documentation.**
    - Depends on: 5 to 10.
    - Files: an e2e flow for the idea flow, an integration test of the list read,
      `.development-guide/spfx/testoversikt.md`, `komponentoversikt.md`, `maler/maler.md`, the
      skills that name the idea lists, `Hjelpeinnhold`, `CHANGELOG.md`, the release notes.
    - Done when: the idea flow is no longer listed as manual, and the release notes state D2,
      D12 and D33.
    - Effort: M (3 days).
12. **The list shell to the shared library, and the dynamic list on the foundation (R7).**
    - Depends on: 1, 2. Comes before 5 in the recommended order (O10).
    - Files: PortfolioWebParts `components/List` (`List`, `ListHeader`, `useList`) to
      `shared-library`; `ProjectWebParts/src/components/DynamicList` (its `ListView`, `useColumns`
      and the generic part of `useToolbarItems` replaced).
    - Done when: the dynamic list runs on the shared shell and table, `ListView` is deleted, and
      `list-layout`, `list-columns` and the axe baseline are green; writing, upload and custom
      actions tried by hand.
    - What `ListView` does that the move must keep (mapped 2026-12-08): multiselect, kept as
      indexes into the rows (`selectedItems`), which `ListGrid` keeps as items; sorting on a
      header click, and a context menu on the header with ascending, descending and the keyboard
      resize; each row's check named by its title, or its file name in a library (`ListGrid` has
      `getRowName`); the first column as a link that opens the item, or the file; a message when
      there are no rows and another when there are no columns (`ListGrid` gains empty content);
      the count a search or a filter leaves, told to screen readers (`useResultsAnnouncement`);
      and the links marked for `useNavigationFocus`. The item view and the item hook come here
      from slice 1 (see its log).
    - Effort: L (5 days).
13. **`DataGridList` on `ListGrid`, and the timeline list on the shell (P19, P20).**
    - Depends on: 2, 12.
    - Files: `shared-library/src/components/DataGridList` (an adapter over `ListGrid`), then its
      call sites one by one; `ProjectWebParts/src/components/ProjectTimeline/TimelineList`.
    - Done when: one table implementation renders every table; `timeline-list`,
      `document-template-dialog`, `document-template-copy` and `status-report` are green, and the
      project setup dialog's two sections are tried by hand.
    - Effort: M (4 days).
14. **One column menu, column panel and view panel for the two overviews (P21, P22).**
    - Depends on: 1, 2.
    - Files: `PortfolioWebParts/src/components/{PortfolioOverview,PortfolioAggregation}`
      (`ColumnContextMenu`, `ColumnFormPanel`, `ViewFormPanel`, `ToolbarItems/useExcelExport`),
      `List/ItemColumn`.
    - Built in parts, each a green commit (D55 to D58): the shared column menu for every list,
      with «Vis/skjul kolonner» in both overviews; the shared column panel; the shared view
      panel; one cell renderer with blank empty cells; one export function.
    - Done when: both overviews use the same three parts; `column-header-menu`,
      `edit-view-columns-drag`, `edit-view-columns-header`, `portfolio-overview-column` and
      `portfolio-overview-title-button` are green.
    - Effort: L (6 days).
15. **The old flow's commands out of PortfolioExtensions (D33).**
    - Depends on: 7, so the module does what the commands did, with the rules read from them,
      before they go.
    - Files: `PortfolioExtensions/src/extensions/{ideaRegistration,ideaProcessing,ideaProjectData}`
      with their tests and manifests, the dialogs `IdeaApprovalDialog` and `IdeaDialog`, the
      helpers, models and strings no other extension uses, and `config/serve.sample.json`; the
      three ids in `channels/*.json` and in `channels/$schema.json`'s required list; an upgrade
      step in `Install/Scripts` that removes the three web custom actions by title, as the
      1.14.0 step in `PreInstallUpgrade.ps1` removes duplicate site settings links;
      `komponentoversikt.md` and its copy in the guide's `README.md`.
    - Done when: PortfolioExtensions builds, lints and tests without them, with no coverage floor
      lowered; an upgrade removes the three custom actions on a hub that has them
      (`IdemodulTestOppgradert`); nothing in the repository names them except the usage
      contract and the changelog.
    - Effort: S (1 to 2 days).
16. **A project from an idea (D40).**
    - Depends on: the others; designed when they are done, with Bestillingsportalen, which orders
      the projects. Built last, and only when the user asks (D59).
    - Files: `shared-library` `PortalDataService.updateIdeaData` (D26), the text the setup writes
      (ProjectExtensions' `IdeaDecisionStatusApprovedAndSynced`), and whatever the design adds.
    - Done when: a project set up from an idea sets «Godkjent og synkronisert» on the idea's list,
      new or old, in the list's own language.
17. **The start page from the design proposal (D91 to D94).** Four parts, each green on its own.
    - Depends on: 5, 6.
    - Part 1, the page (D91, D94). Files: `IdeaStartPage` (its hook gives the cards and the queues
      apart; `IdeaQueueList` in a folder of its own), `ideaViews.ts` (`forProcessors` already tells
      them apart; the icon), and the strings in the three loc files: the heading, the sentence, three
      descriptions and «Behandlingskøer».
    - Part 2, «Mine siste ideer» (D92). Files: `LatestIdeas` in a folder of its own; `isOwnIdea`
      picks the ideas, as for «Mine ideer».
    - Part 3, the dropdown (D93). Files: `IdeaProcessPicker` (new), `ideaLocation.ts` (without a
      choice, the first process), `useIdeaModule.tsx` and `IdeaModule.tsx` (the page «processes» and
      `changeProcess` go), `IdeaForm` (the process's name), and the strings of the page of processes
      out.
    - Part 4, the rest: `CHANGELOG.md`, `releasenotes/1.16.0.md`, `docs/wiki/Idemodulen.md`,
      `docs/manual/3.10-Idemodul.md`, the test overview and the accessibility overview.
    - Tests: the start page's and the pick of a process in `IdeaModule.test.tsx`, `ideaLocation` and
      `ideaViews`; new ones for the order and the number of the latest ideas, the sections a user
      without the queues has, and axe. The browser flow finds «Registrer ny idé» by role and name,
      which stay.
    - Focus: the link left takes it back when its view closes, «Mine siste ideer» included, and the
      form gives it back to the primary button (WCAG 2.4.3).
    - Done when: the tests, the coverage floors and `validate-loc` are green; the page is seen on
      `IdemodulTestNy` at 1920, 1024, 768 and 375 px without anything past the edge, as a processor
      and as a user without the queues; and the dropdown is seen with two processes that can be read
      («S9 Testprosess» there has no list).
    - No change to the templates, the list, the permissions, an upgrade or the usage contract.

## Rules for the executing agent

- Read `AGENTS.md`, this plan and the skills pp365-ui, pp365-a11y, pp365-testing, pp365-templates
  and pp365-release before the first edit.
- On this branch the agent builds and tests in the worktree, and commits and pushes each green
  slice itself (D21). Green means: the build, Jest, lint and type check pass for every solution
  the slice touches, the coverage summary is read against the floors, and `validate-loc` is read
  after a loc or `.resx` change. Everything else in git stays with the user: other branches,
  merges, rebases, pull requests and releases.
- Commit messages follow pp365-release, with its CI tags. A change under `Templates/` never
  carries `[apps-only]`. A push to `feat/**` deploys nothing; only `ci-build-debug.yml` starts,
  and it builds only with `[build-debug]`.
- Build on D1 to D112. Ask before building on a P that the slice depends on, and run V1 before
  slice 3.
- No new SharePoint field without the cost and benefit shown to the user first.
- Do not change a shipped internal name, field id, content type id or list URL.
- Never delete a customer's list, row or column, in a template, a script or the module.
- Unit tests do not import `@pnp/*`. Raise a coverage floor when coverage grows; never lower one.
- Log each slice under Slice log: what was done, what was verified and how, and what is left.

## Risks

- **The upgrade stops the old flow (D33).** Ideas under way in the old lists wait until the
  administrator runs the move script. The release notes, and the upgrade if P15 is taken, tell
  them to run it right after the upgrade.
- **Customers who never move.** Their ideas stay in the old lists, readable, without the commands,
  and the module shows the process as not moved.
- **Hand-made lists (D6)** with the wrong fields or permissions. Mitigated by the guide and the
  check (P13).
- **Permissions (V1).** D18 rested on how SharePoint treats «edit own only». V1 confirmed it on
  2026-12-08: the processors' level edits every idea without the right to change the list. With
  «Bidra» (D28) a reporter can delete their own idea in SharePoint, though the module offers no
  deletion.
- **Changed priorities on upgrade (D12).** Partly scored ideas turn «Ikke satt», in old lists
  too. Stated in the release notes.
- **The move loses version history and old links.** The old lists stay readable, and the script
  writes the id map.
- **The foundation touches the components with the most accessibility work behind them** (the
  portfolio overview, the aggregated overview, the dynamic list). Each slice moves or merges
  without changing behaviour, and is done only when its e2e flows and the axe baseline are green.
- **One table for everything can grow into a component that does too much.** Its abilities stay
  in hooks a consumer opts into, and a call site that needs none of them pays for none.
- **The pickers in the dialogs** move from Fluent's `DataGrid` to `ListGrid`, which changes how
  the keyboard and selection behave there. They move last (slice 13), behind the adapter.
- **The foundation adds about 18 days** to the 33 the idea module was estimated at. O10 decides
  how much of it comes before the idea module and how much lands in 1.16.
- **The test hub is an existing hub.** The move has to run there before the e2e flow can cover
  the new module.
- **Coverage floors.** Tested code leaving ProjectWebParts and PortfolioExtensions can pull their
  numbers down. Read the coverage summary after slices 1 and 2, and after the old flow is
  removed.

## Definition of done

- Slices 1 to 12 and 15 are merged and green, and each has its log entry. Slices 13 and 14 are
  merged, or moved to the next version by the user's word (O10).
- A fresh installation has one idea list, no idea list command and no old list, and the whole
  flow, scoring included, is done in the module by a member, a visitor and a processor.
- An upgraded hub keeps its old lists and ideas, without the list commands (D33), until the move
  script has run, and works like a fresh one after.
- The start page, the overview, the idea page, the drawer and the settings pass their axe scans
  and the pp365-a11y audit.
- The idea flow has an e2e flow and is no longer listed as manual.
- The release notes state D2, D12 and D33, and the guide describes the hand-made list (D6) and the
  move.

## Slice log

### Decisions round (2026-12-07)

- Done: the module, the three command sets, the templates, the install scripts and the dynamic
  list were read and the findings above recorded. The user stated R1 to R6 and confirmed D1 to
  D13 in three rounds of questions.
- Changed on the way: the first proposal kept the two lists and put shared logic under the
  command sets. D1 and D8 replaced both.
- Left: O1 to O9, and the user's word on P1 to P16.

### The open points (2026-12-07)

- Done: the user went through O1 to O8, which became D14 to D21. Six followed the
  recommendation. Two did not: the start page is each user's choice and not a setting (D15), and
  the agent commits and pushes each green slice (D21).
- Added: P17, a level without delete for those who register, which D19 needs; and V1, the trial
  of the permission levels on the test tenant.
- Changed in the plan: the list is «Ideer», not «Idéer» (D17).
- Left: O9, V1, and the user's word on P1, P3 to P8 and P10 to P17.

### Review of reuse (2026-12-07)

- Asked by the user after the plan was written (R7): every list on one base table, the create
  and edit form shared, and whatever else can be shared mapped.
- Done: the three tables and their twelve call sites, the list shells, the cells, the search,
  filter, sort, group and export helpers, the forms, and the parallel parts of the two portfolio
  overviews were counted and compared (List components across the solutions).
- Added: R7, P18 to P22, O10, the section One list foundation, and slices 12 to 14. Slices 1 and
  2 grew. D14 no longer leaves the dynamic list on its own table.
- Not verified: the line counts are from `wc` and a comparison of distinct lines, not from
  reading every file; the estimate of what can be deleted is a rough sum.
- Left: O9, O10, V1, and the user's word on the proposals.

### The order, and slice 2's move (2026-12-08)

- The user chose the core of the foundation first (D22, «Kjernen først»).
- Done, as the first part of slice 2: `ListGrid` (with `useListGrid`, `useListSelection`, its
  styles and its test) moved unchanged from PortfolioWebParts `components/List/ListGrid` to
  `shared-library/src/components/ListGrid`, with `IListGroup` and `ResizeColumn` in its types;
  `sortItems` and its test moved to `shared-library/src/util`. The grid's six strings
  (`ListSelectAllLabel`, `ListSelectRowLabel`, `ListSelectNamedRowLabel`, `ListSelectGroupLabel`,
  `ListCollapseAllGroupsLabel`, `ListExpandAllGroupsLabel`) moved from `PortfolioWebPartsStrings`
  to `SharedLibraryStrings` with the same texts. The portfolio `List`, the two overviews and the
  program administration import them from `pp365-shared-library`; three of ProgramWebParts' five
  deep imports into PortfolioWebParts are gone (`List/ListGrid`, `List/types`, `List/sortItems`).
  Slice 2 came before slice 1 because the table is what the rest builds on; the two do not depend
  on each other.
- Found: a consumer's test cannot import `SharedLibraryStrings` (the module's typings are the
  library's); it reads them with `jest.requireActual`, as ProgramWebParts already does for
  `PortfolioWebPartsStrings`. Rush rebuilds a project that built with warnings, so every
  `rush build` here rebuilds the library and ProjectWebParts.
- Verified: `rush build -t pp365-programwebparts` with Node 26 in the worktree (its own
  `rush install`): build, lint, type check and Jest for shared-library, ProjectWebParts,
  PortfolioWebParts and ProgramWebParts, all green; coverage above every floor (statements,
  branches, functions, lines: shared-library 81.8, 85.9, 71.5, 81.8; ProjectWebParts 71.2, 75.1,
  68.9, 71.2; PortfolioWebParts 81.5, 81.7, 76.8, 81.5; ProgramWebParts 51.7, 84.4, 82.7, 51.7);
  `validate-loc` in shared-library and PortfolioWebParts reports nothing missing; `check-skills`.
- Not verified: the e2e flows and the axe baseline in the browser, since a push to `feat/**`
  deploys nothing. The commit carries `[build-debug]`, so CI builds it on Linux with the
  coverage floors.
- Left in slice 2: what `DataGridList` and `ListView` have and `ListGrid` lacks, added when
  slices 12 and 13 need it.

### Slice 1, first part: search, filters and one Excel export (2026-12-08)

- Done: the dynamic list's search and filtering became `filterListItems(items, columns,
  searchTerm, activeFilters)` in `shared-library/src/util`, and its `generateFilters` moved to
  `shared-library/src/components/FilterPanel` taking rows and columns; both with tests (the
  filters' test moved, with a case added for the hundred-value limit). The three Excel export
  hooks (portfolio overview, aggregated overview, dynamic list) now export through one
  `useExportToExcel(toasterId)` in `shared-library/src/services/ExcelExportService`: it
  configures the shared service, counts `excel.exported`, and tells a failure in a toast with the
  library's texts (`ExcelExportErrorTitle`, `ExcelExportErrorMessage`, the same texts the two
  solutions had; their own keys are gone). Each list keeps what is its own: which rows, the name,
  the view in the file name, the aggregation's trend values and measurements sheet. The rows are
  got inside the export (`getItems`), so a trend value that cannot be read still ends in the
  toast, as before. The overview's `EXCEL_EXPORT_ERROR` carries no error any more; its reducer
  never used it.
- Found: the hook imports the service by its folder, so the lists' tests, which mock
  `pp365-shared-library/lib/services/ExcelExportService`, reach it unchanged; it is exported from
  the services barrel, not the service's own index, or that mock would hide it (pp365-testing
  says so).
- Verified: `rush build -t pp365-programwebparts` green for the four solutions, the three lists'
  export tests unchanged apart from where the texts come from; coverage above every floor
  (shared-library 82.0, 86.0, 71.6, 82.0; ProjectWebParts 71.0, 74.8, 68.9, 71.0;
  PortfolioWebParts 81.5, 81.7, 76.9, 81.5; ProgramWebParts as before); `validate-loc` in
  shared-library, PortfolioWebParts and ProjectWebParts reports nothing missing.
- Not verified: an export in the browser (CI's e2e covers the hub overview's export when the
  branch reaches the test channel).
- Left in slice 1: the list read (`fetchListData`, `fetchSingleItem`, with the web, the portal
  data service and the web for the term store as arguments, and unit tests, which it has none
  of today), the item view and the item hook, and the announcement, focus, notification and
  permission hooks.

### Slice 1, second part: the list read (2026-12-08)

- Done: the dynamic list's list read moved to `shared-library/src/data/listData`:
  `fetchListData(options, sources)`, `fetchSingleItem(options, sources, itemId, columns)` and
  `transformListItem`, with `TaxonomyTermModel` and the field rules (`isVisibleListField`,
  `normalizeViewFieldNames`). What it took from ProjectWebParts' data adapter is now an argument,
  `IListReadSources`: the web the list is in, the portal data service (the list's fields and the
  column configuration) and the web whose language and term store name the terms. The options
  (`IListReadOptions`) are the dynamic list's properties the read used, and its result is
  `IListData` (the dynamic list keeps `IDynamicListData` as a name for it). The dynamic list
  builds its sources in `data/listReadSources.ts`; its property pane imports the field rules from
  the library.
- Added: the read's first unit tests (14), on stand-ins with the chains PnPjs offers: no list
  name, a column per visible field named and sized by the configuration or by the fields, the
  default view's hidden columns, a view by id or title and every field when it cannot be read,
  persons in requests of at most eight merged by id, terms in the web's language (several, one
  gone from its set, a set that cannot be read), the site filter and its warning, no or a
  failing column configuration, a failing list, and one row read again with and without the
  columns. `fetchListData.ts` is covered 93 % by lines.
- Found: a term whose set cannot be read stays as SharePoint gave it (`{ Label, TermGuid }`),
  not its label; the test records that as it is, since this part moves without changing
  behaviour. A column the configuration has without a data type loses the one the field gave it.
- Verified: `rush build -t pp365-programwebparts` green for the four solutions; coverage above
  every floor (shared-library 82.4, 85.6, 72.0, 82.4; ProjectWebParts 72.0, 74.7, 70.7, 72.0,
  up as untested code left it; PortfolioWebParts and ProgramWebParts as before). CI's debug
  build of `bc8942f8b` (run 48056588093, `Build-Release.ps1` on Linux with the coverage floors
  and the packaging proofs) is green; it holds the first two parts too, whose own runs were
  cancelled by the next push (the workflow's concurrency group).
- Left in slice 1, moved to slice 12: the item view, the item hook (new, edit and delete with
  `CustomEditPanel`), and the announcement, focus, notification and permission hooks. The item
  view renders its cells through `ListView`'s `useColumns`, which slice 12 replaces with the
  shared cell registry, and the item hook sits inside `useToolbarItems` with the document
  actions that slice 12 separates; moving them first would move code slice 12 deletes.

### Slice 12, first part: the dynamic list on `ListGrid` (2026-12-08)

- Done: the dynamic list's own table (`views/ListView`, 350 lines, and `useColumns`, 85) is
  deleted. Its list and library views render the shared `ListGrid` through `DynamicListGrid`
  (`views/DynamicListGrid`), and the item view shows the same columns (`useListColumns`) through
  `renderItemColumn`. The shared library gained what the move needed: `useListGridSort` (a list
  that sorts its own rows: by a column as its data reads, the column marked for its header's
  arrow, a header's click ascending first and then the other way), `ListGridColumnMenu` (sort
  ascending, sort descending, and change the width with the arrow keys, opened from state on a
  header's right click), three strings, and in `ListGrid` a header with a right-click menu is
  where the focus returns when the menu closes. Six strings left ProjectWebParts' bundle.
- Kept from the old table: the selection as indexes into the list's rows, which the toolbar's
  actions read; the first column's link (a file opens itself, an item or a folder opens in the
  list) with its mark for `useNavigationFocus`; each row's check named by its title, or its file
  name in a library; the sort by the first column at the start, a library's folders first; the
  widths from the column configuration, else at least 120 and starting at 160 pixels; the count
  a search leaves, told to screen readers; the messages without rows or columns; the header's
  menu on a right click, Shift+F10 or the menu key.
- Changed, to match the hub's lists: the table is a `grid` (one tab stop, the arrow keys between
  its cells) named by the list's title, where it was «Listetabell»; the column headers stay pinned
  while the rows scroll; Shift-click selects a range; numbers and dates sort by value, where the
  old table sorted every column as text.
- Found: text sorts with `sortItems`, as the hub's lists do, comparing lower-cased text by code
  units, so «Å» came before «Æ» and «Ø» (the Norwegian order is Æ, Ø, Å). The old table compared
  with the browser's locale and got it right. Fixed in the next commit: `sortAlphabetically`
  compares text with a Norwegian collator, for every list that sorts with `sortItems` and for the
  project list's cards, with a test of its own (it had none); the four solutions' tests held.
- Verified: `rush build -t pp365-programwebparts` green; the dynamic list's whole-web-part test
  holds with the same assertions (columns, the resize handle's name, the header menu from the
  keyboard, the empty list, the item view, focus to an item and back, the checks' names, folders)
  and now also sorts from a header's click; `DynamicListGrid.test.tsx` (5) covers the selection as
  indexes under a search, folders first, the file link, the name and the messages; coverage above
  every floor (shared-library 82.3, 85.6, 72.0, 82.3; ProjectWebParts 72.0, 75.0, 71.0, 72.0).
  CI's debug build of `e67449685` (run 48065955481) is green on Linux.
- Not verified: in the browser. `list-layout` (typography, toolbar on one line), the axe baseline
  of the dynamic list page and writing, upload and custom actions by hand need the branch on the
  test channel or a local bundle; planned for the end of slice 12.
- Left in slice 12: the list shell (the hub's `List` and `ListHeader`) to the shared library and
  the dynamic list's header on it; the item view and the item hook to the shared library; the
  browser round.
- The shell differs in more than code (mapped 2026-12-08), so its move is a choice of behaviour
  as well:
  - The search box: the hub renders a `SearchBox` beside the toolbar (`ListHeader`), named by
    what it searches; the dynamic list puts it in the toolbar as an item
    (`ListMenuItem.setSearchBox`). Both are Fluent's `SearchBox` with the same clear button.
  - The scrolling: the hub's whole list scrolls in SharePoint's content area, with its command
    bar and then its column headers pinned (`List` measures the bar); the dynamic list keeps its
    title and toolbar still and scrolls its rows in a box of its own, as high as the web part (at
    least 372 pixels, or the `minHeight` set in its properties).
  - The states: the dynamic list also has a loading title, a refresh spinner, a warning when the
    site fields are missing, a library's folder trail and upload zone, and the item view.
  - Proposed (not confirmed): one shared `ListHeader` with the hub's layout (title with its info
    text, the search box beside the toolbar, the filter panel, the error), which the dynamic list
    takes over from its own header; the dynamic list keeps its own scroll box until the browser
    round has shown both on a page.

### Slice 12, browser round 1: the dynamic list on `ListGrid` (2026-12-08)

- How: the user chose a local bundle in Chrome. ProjectWebParts served from the worktree
  (`npm run watch`, `SERVE_CHANNEL=test`, `SERVE_BUNDLE_REGEX=dynamic-list-web-part`), the page
  `pp365-test/SitePages/DynList.aspx` (the dynamic list on the hub's `Prosjekter`, 47 rows) opened
  with `debugManifestsFile`, in the Chrome the user signed in to; the page took the dynamic
  list's bundle from localhost and this branch's code.
- Seen to work, without writing anything:
  - the table: a `grid` named «Dynamisk liste», the hub lists' typography, the persons with their
    picture, the column widths from the configuration (200 for the title and «Endret av», 120 for
    the dates, else 160), the title column sorted ascending at the start;
  - sorting: a header's click ascending then descending, the focus staying on the header; dates
    sort by value;
  - the column menu on a right click: three items, the focus on the first, a choice from the
    keyboard sorts and closes it, and the focus returns to the header (Escape too);
  - the keyboard resize from the menu: the focus on the handle, named «Bredde på kolonnen
    Opprettet», 120 to 180 pixels with three presses of the right arrow, Escape back to the
    header;
  - the arrow keys from a header down into the rows; Enter on a title opens the item, its
    heading takes the focus, its fields show with formatted values, and «Tilbake» gives the focus
    to the item's link again;
  - the selection: one row enables «Rediger element», Shift-click selects a range of three (edit
    disabled, select-all mixed), select-all selects 47 and clears; «Rediger element» opens the
    form for the selected row (closed without saving), and closing clears the selection;
  - the search: 9 of 47 rows for «Grimstad», sorted, and «Viser 9 av 47 elementer» told once
    through the browser's `ariaNotify`, which Fluent uses where the browser has it;
  - the column headers stay pinned while the rows scroll in their box;
  - axe 4.13.0 (the e2e suite's version, served from the worktree's own dependencies) with the
    e2e scans' WCAG tags: no violations in the web part, the open column menu or the item view
    (color contrast left incomplete, as axe does over the page's backgrounds); no console errors.
- Not seen: Shift+F10 and the menu key themselves (the automation's key press fires no
  `contextmenu`; the same event a browser sends for them opened the menu); a document library
  (no page on the test hub or the e2e project shows one in the dynamic list); saving, deleting
  and uploading, which write to the tenant and wait for the user's word and a list that is safe to
  write to (this page shows the hub's `Prosjekter`).
- Found: after an item and «Tilbake» the list sorts by its first column again, as the old table
  did, since the table mounts anew; keeping the sort in the list's state would be a small
  improvement.

### Slice 12, browser round 2: writing and a library (2026-12-08)

- Set up at the user's word («Ja, lag testside»), on the test site `PR1808TestA` (Norwegian, not
  set up; its setup wizard opens on every page and was closed with «Lukk», which leaves the site
  as it was, since the setup is not done): the list `DynListTest` (a number field «Antall», six
  rows, three of them starting with Æ, Ø and Å), the library `DynListDokumenter` (the folder
  «Mappe A» with `inni.txt`, and `rot.txt` at the root) and the page `SitePages/DynListTest.aspx`
  with two dynamic lists, delete turned on. Kept for the next browser rounds until the user says
  to delete them.
- Seen to work, with the local bundle:
  - the list in Norwegian order (Alfa, Bravo, Charlie, Ærlig, Østfold, Åpen), and «Antall» by
    value (2, 4, 7, 12, 30, 56, 100), where the old table sorted it as text;
  - a new item saved from the form shows in the table without a reload (the shared
    `fetchSingleItem`); the edit form opens with the selected row's values, and the saved change
    shows; delete removes the selected row only; the selection is cleared after each;
  - the library: the folder first; its link opens it in the list, the folder trail
    («Mappenavigasjon») gets the focus on the current folder, and its root gives the focus back
    to the folder's link; a file's link opens the file in a new tab; the checks are named by
    the file names;
  - upload from «Ny» › «Last opp fil» (the file given to the input it makes, since the browser's
    file picker cannot be driven): the file shows after the list reloads, and deleting it removes
    it;
  - axe without violations in both web parts.
- Found, older than this branch:
  - Delete asks with the browser's `window.confirm` («Er du sikker på at du vil slette 1
    element?»), not the shared `ConfirmDialog`: a native dialog in the middle of a Fluent
    interface. The item hook that slice 12 moves to the shared library should ask with
    `ConfirmDialog`.
  - A dynamic list set to «All Fields» shows its first load in the fields' order and every
    reload in the default view's order: `useDynamicListDataFetch` reads through `currentView`
    once the first load has set it. The library's columns came as «Endret, Endret av, Navn» and,
    after the upload, «Navn, Endret, Endret av».
  - The first column is always the item's link, whatever column it is: in that library a date
    opened the folder until the order changed.
- Not seen: dropping files on the library (the same `uploadFiles` behind it).

### Slice 12, second part: one list header (2026-12-08)

- The user confirmed the proposal («Ja, bygg forslaget»): one shared header with the hub's
  layout, which the dynamic list takes over, keeping its own scroll box.
- Done: `ListHeader` moved from PortfolioWebParts `components/List/ListHeader` to
  `shared-library/src/components/ListHeader`, with what the dynamic list needs: the title's info
  text (`description`), a placeholder for the title while the list loads (`titleLoading`, hidden
  from screen readers), the toolbar's far items, `hideCommands` (the title alone, as when no list
  is chosen or the command bar is off) and `pinned` (the bar kept at the top, which only the hub's
  list asks for, since its rows scroll in the page). Its props are explicit, no longer read from
  the hub list's context. Two strings (`ListSearchBoxPlaceholder`, `ListErrorTitle`) with the
  texts the hub had. The hub's `List` renders it pinned; the dynamic list's own header (the title
  row, its skeleton, the command bar and their styles) is gone. Its search box left the toolbar:
  `useToolbarItems` hands the header `searchBox`, named by the text it shows («Søk i alle
  elementer...») where it was named «Søk», and cleared by the box's own button;
  `DynamicList.Search` left the bundle.
- Changed for the dynamic list, as the hub's lists look: the title, the search box and the toolbar
  on one line, the title and the search box giving way first, the toolbar under them below 480
  pixels; the refresh spinner under the bar, where it sat between the title and the toolbar.
- Verified: `rush build -t pp365-programwebparts` green; `ListHeader.test.tsx` (7, with axe), the
  hub list's tests (24) and the program administration's unchanged, the dynamic list's (14, one
  new: the search from the header's box); coverage above every floor (shared-library 82.2, 85.6,
  72.0, 82.2; ProjectWebParts 72.1, 74.9, 71.2, 72.1; PortfolioWebParts 81.5, 81.9, 77.0, 81.5).
- Not verified yet: the browser (the layout of both lists, and e2e's toolbar-on-one-line check,
  which covers the dynamic list too).

### Slice 12, browser round 3: the shared header (2026-12-08)

- Found and fixed: in the browser the dynamic list's toolbar wrapped its buttons on two lines at
  a web part width of 900 pixels, and on three at 700, while the search box kept its 180. The
  shared toolbar wraps its buttons at any width when it holds no search box and no shrinkable
  selector; with the search box gone to the header, the dynamic list's toolbar was such a
  toolbar, and the header's flex rules started it from its narrowest width. `ListHeader` now
  keeps a toolbar with no shrinkable selector whole (`wholeToolbar`): the line wraps instead,
  the toolbar going under the title and the search box, and only a toolbar wider than the line
  wraps its buttons. A hidden shrinkable selector counts, as in the toolbar's own rule. A test
  checks the class; CSS is not laid out under jsdom.
- Measured as e2e's «toolbar of the hub lists» does, in pages loaded in iframes 1440, 1024, 768
  and 320 pixels wide (the automation could not resize the window):
  - the dynamic list (`DynList.aspx`, web part 1204, 919, 689 and 241 pixels): the toolbar on one
    line, 40 pixels high, at 1440, 1024 and 768, beside the title and search box at full width
    and under them below about 950; at 320 its buttons wrap and nothing is past the web part's
    edge. At 768 it fits with 8 pixels to spare (a line of 625 for a toolbar of 617).
  - the portfolio overview (`Porteføljeoversikt.aspx`, PortfolioWebParts served the same way):
    as before, the toolbar on one line at every width, the search box giving way (864, 448, 218
    pixels), nothing past the edge at 320; the command bar pinned, and after 900 pixels of
    scrolling the column headers right under it.
- Also seen: the dynamic list's search box named «Søk i alle elementer...», outside the toolbar;
  the title, search box and toolbar on one line at full width.
- Not seen: the aggregated overview (its toolbar has a shrinkable selector, so it keeps the
  hub's rules, as the portfolio overview does).

### Slice 12, third part: new, edit and delete in the library (2026-12-08)

- The user asked for it now («Ja, ta den nå»): the item hook to the shared library, asking with
  the library's `ConfirmDialog` where the dynamic list asked with the browser's `window.confirm`
  (browser round 2).
- Done: `shared-library/src/components/ListItemActions`, `useListItemActions({ web, listName,
  newItemProperties, notify })`. `addItem` adds the form's fields with `newItemProperties` over
  them and gives the new item's id; `updateItem` writes the form's fields alone; `deleteItems`
  asks in `ConfirmDialog` («Bekreft sletting», the count in the singular or the plural, «Slett»
  and «Avbryt»), deletes, tells the count or the failure through `notify`, and gives the ids it
  deleted, none on «Avbryt», Escape or a failure; `confirmDialog` is rendered where the list
  renders its dialogs. A failure is counted once for usage statistics; a failed save is thrown
  on, for the panel to show. Eight library strings with the dynamic list's texts and a title,
  which the browser's dialog had none of; five of the dynamic list's strings left its bundle.
- The dynamic list's `useToolbarItems` keeps its panel and its rows: the site fields a new item
  gets on a list shared by projects (`useSiteIdFiltering`) are the hook's `newItemProperties`, a
  deletion removes the rows whose ids the hook gives back, and `DynamicList` renders the dialog
  beside the custom action dialog.
- Changed for the user: the deletion is asked in a Fluent dialog named «Bekreft sletting», with
  the focus on the dialog and its question read with the title, as the library's dialog does
  everywhere, and Escape answers no. The browser's dialog, with no title and its buttons
  in the browser's language, is gone, and with it the need to patch `confirm` in browser tests.
- Verified: `rush build -t pp365-programwebparts` green; `useListItemActions.test.tsx` (8: the
  new item with the fields every new item gets, the update, a failed save thrown on and counted
  once, the question in the library's dialog in the plural and the singular, «Avbryt» and Escape,
  a failed deletion told and counted once, no question when no row has an id); the dynamic list's
  toolbar tests (10: the deletion asked in the dialog, never with `window.confirm`, and a new item
  on a shared list stamped with the project); coverage above every floor (shared-library 82.3,
  85.5, 72.0, 82.3; ProjectWebParts 72.2, 75.0, 71.2, 72.2; PortfolioWebParts 81.5, 81.9, 77.0,
  81.5; ProgramWebParts 51.7, 84.4, 82.7, 51.7); `validate-loc` with no key missing in either
  bundle of the library and ProjectWebParts. CI's debug build of `5fda8401b`, which holds it
  (run 48089660025), is green on Linux.
- Not verified yet: the browser (new, edit and delete on `DynListTest` with the dialog).
- Left in slice 12: the item view (`SingleItemView`) and the small hooks (announcements, focus,
  notifications, permissions) to the library.

### Slice 12, browser round 4: new, edit and delete with the library's dialog (2026-12-08)

- On `DynListTest` (`PR1808TestA`), with the local bundle of `2a4a7d16c`:
  - New: «Krok-test» (Antall 5), saved from the form, shows in its sorted place without a
    reload, and SharePoint has it.
  - Edit: the form opens with the row's values; «Krok-test endret», 6 is stored and shown, and the
    selection is cleared.
  - Delete asks in the library's dialog: modal, named «Bekreft sletting», described by «Er du
    sikker på at du vil slette 1 element?» («… 2 elementer?» for two rows), the focus on the
    dialog, then «Slett» and «Avbryt». «Avbryt» and Escape delete nothing and keep the selection.
    «Slett» deletes in SharePoint, removes the rows, clears the selection and tells «Elementet er
    slettet» or «2 elementer er slettet» in a toast, which the toaster's own live region speaks.
    `window.confirm` was not called once.
  - By keyboard (Enter on «Slett», then Escape, or Tab and Enter on the dialog's «Slett») the
    focus goes back to the toolbar's «Slett», which keeps it when the deletion has disabled it.
- Found: closed with the mouse, the dialog leaves the focus on the page (`body`). Fluent's focus
  restorer (tabster) gives the focus back only after keyboard use, or once the dialog has left
  the page, and the focus leaves it while it fades out; the browser's own dialog gave it back to
  «Slett». A screen reader that clicks rather than sending keys may then start again at the top
  of the page. The library's dialog could give the focus back to the control that opened it, for
  every confirmation; not done in this part.
- The test data is as before: the three items made in this round (ids 8 to 10) are deleted, and
  the list has its six rows.

### The library's dialog gives the focus back (2026-12-08)

- The user asked for it after browser round 4 («Ja, fiks fokuset»).
- Done: `useConfirmationDialog` keeps the element that has the focus as the dialog opens, and
  gives it the focus back once the dialog has faded out (`surfaceMotion`'s `onMotionFinish` for
  the exit), however it was answered: with the mouse, by a screen reader's click, with keys or
  Escape. Not when that element has left the page, nor when the focus has moved on (a field the
  caller focused after the answer). A dialog opened from the answer to another gives it back to
  where the first was opened from. The dialog asks before the dynamic list's delete
  (`useListItemActions`) and before a column is deleted in the portfolio overview and the
  aggregated overview (`ColumnFormPanelFooter`).
- Verified: four new tests in `useConfirmationDialog.test.tsx`, three of which failed before the
  fix (the mouse, Escape from a button without Fluent's restore target, and a second dialog);
  `rush build -t pp365-programwebparts` green (shared-library 1 106 tests, the other three as
  before), coverage above every floor (shared-library 82.3, 85.4, 72.0, 82.3). In the browser on
  `DynListTest`, with the local bundle: «Avbryt» with the mouse gives the focus back to the
  toolbar's «Slett», without a focus ring; a deletion with the mouse gives it back to «Slett» too,
  which the deletion has disabled and which keeps it; Enter and Escape give it back with its
  focus ring, as before. The item made for the round (id 11) is deleted. CI's debug build of
  `e07b74a99` (run 48092805470) is green on Linux.
- Not changed: the solutions' other dialogs (the phase change, the news dialog, «Kjør
  oppsettveiviser», «Gjør om til overordnet prosjekt», the template catalog's compatibility
  dialog) rely on Fluent's restorer and may leave the focus on the page when answered with the
  mouse; not checked in the browser.

### Slice 12, fourth part: the item view and the small hooks (2026-12-08)

- The user asked for the rest of slice 12 («Ja, ta den nå»).
- Done, to the shared library, each with the dynamic list's context turned into arguments:
  - `ListItemView` (from `SingleItemView`): the title as an `h3` under the web part's, from the
    item's title, its file name or «Uten tittel», the fields as `dt`/`dd` pairs drawn by
    `renderItemColumn` in columns that become one at 320 pixels, the mark for the focus of an
    opened item, and the message without an item. It registers the cell renderers itself. The
    dynamic list's `SingleItemView` only maps its context to the view's props.
  - `useResultsAnnouncement(shown, total, searchTerm, filters)` and
    `useRefreshAnnouncement(isRefetching)` (from `useAnnouncements`), `useNavigationFocus({
    isItemOpen, itemKey, folderPath }, container)` with its two attributes, `useNotify(toasterId)`,
    and `useListPermissions(web, listName)`, which now drops an answer for a list changed since
    and counts a failed check once for usage statistics, where it was written to the console.
  - Five strings with the dynamic list's texts (`ListItemsShown`, `ListRefreshDone`,
    `ListItemNotFoundTitle`, `ListItemNotFoundText`, `ListItemUntitled`); they left its bundle.
- Not moved: `useListColumns` (the web part's hidden columns and column order) and the dynamic
  list's `useExcelExport` (its rows and columns for the shared export) stay with the dynamic list.
  The project list in PortfolioWebParts tells its count after a search the same way
  (`useProjectList`), with a string of its own; it could take `useResultsAnnouncement`.
- Verified: `rush build -t pp365-programwebparts` green; 16 new tests in the library
  (`ListItemView` 4 with axe, the announcements 3, the navigation focus 3, `useNotify` 2,
  `useListPermissions` 4), every new file fully covered; the dynamic list's 59 tests as before,
  its test now standing in for the shared permission check by its path; coverage above every
  floor (shared-library 82.0, 85.4, 72.3, 82.0; ProjectWebParts 72.3, 75.1, 71.0, 72.3);
  `validate-loc` with no key missing.

### Slice 12, browser round 5: the item view and the hooks (2026-12-08)

- On `DynListTest` (`PR1808TestA`), with the local bundle of `a52a58092`, by keyboard:
  - The permission check answers from SharePoint: «Nytt element» and the library's «Ny» are on.
  - «Alfa» opened from its link shows the shared item view: an `h3` «Alfa» with the focus and
    its mark, the fields as pairs («Tittel» Alfa, «Antall» 30). «Tilbake» gives the focus back to
    the link of «Alfa».
  - Typing «Al» in the search box is told once, «Viser 1 av 6 elementer», not per letter;
    clearing it «Viser 6 av 6 elementer»; the refresh button «Listen er oppdatert».
  - In the library, «Mappe A» opened gives the focus to the folder trail's current folder, and
    «Tilbake» back to the folder's link (which shows the date, the older finding that the first
    column is always the link).
  - A deletion is told in a toast, «Elementet er slettet», spoken by the toaster's live region,
    and the focus goes back to «Slett». The item made for it (id 12) is deleted; the list has
    its six rows.
- Not seen: single mode, and the message without an item (both in Jest).

### Slice 12: what is left (2026-12-08)

- The parts are done: the table, the list read, the helpers, the header, new, edit and delete,
  the item view and the small hooks are in the shared library, and the dynamic list runs on
  them; `ListView`, its `useColumns` and the dynamic list's own header are gone.
- Of the slice's «done when», two are open, and neither can be done from a local bundle alone:
  `list-layout`, `list-columns` and the axe baseline in e2e (they run after a deployment to the
  test channel, which this branch has not had), and the dynamic list's custom actions tried by
  hand (the test page has none configured; a trigger action needs a hook URL to call).

### V1 prepared (2026-12-08)

- The user asked for V1 to be made ready («Ja, forbered V1»). Nothing has been changed on the
  tenant yet; the run needs the user's word, since it makes permission levels and lists with
  permissions of their own.
- Read from the test site `PR1808TestA` (its role definitions, nothing written): «Rediger» has
  «Manage lists» and not «Override list behaviours», which is what lets a user past «edit own
  only»; «Utforme» and «Full kontroll» have both; «Bidra» has neither. On paper that is what D18
  assumed, and it adds a point: with «Manage lists», a user with «Rediger» can switch «edit own
  only» off on the list. The idea list must therefore give members and visitors a level without
  it (P17's), which the plan already does. Contribute's mask on the site: High 432, Low
  1011028719; the processors' level adds bit 8 (Low 1011028975), the reporters' level takes
  away bits 3 and 7, delete items and delete versions (Low 1011028583).
- How V1 is tried, as two users, so that the one tried is neither owner nor admin:
  - The owner (the user's own session in the browser) makes the trial on `PR1808TestA` with
    `integration/scripts/permission-levels-owner.js` (now `permission-levels-browser.js`): two
    levels on the site, «V1 Idébehandler
    (prøve)» and «V1 Idéinnmelder (prøve)», and five lists, «V1 Bidra», «V1 Rediger», «V1
    Utforme», «V1 Idébehandler» and «V1 Idéinnmelder», each set to read all and edit own only,
    with inheritance broken and nothing copied, a row «Eierens rad», and the e2e user given the
    level the list is named after and no other. `V1.verify` reads back each list's settings and
    the user's permissions on it.
  - The e2e user (its session from `e2e/.auth/user.json`) runs `npm run try-permission-levels --
    check <site>` in `integration/`: on each list it reads and edits the owner's row, adds a row
    of its own and edits it, changes the list's description, and deletes its row to the recycle
    bin, and prints what SharePoint allowed beside what V1 expects.
  - Expected, by level (read the owner's row, edit it, add, edit own, change the list, delete
    own): «Bidra» yes, no, yes, yes, no, yes; «Rediger» yes, no, yes, yes, yes, yes; «Utforme»
    all yes; «V1 Idébehandler» yes, yes, yes, yes, no, yes; «V1 Idéinnmelder» yes, no, yes, yes,
    no, no.
  - Afterwards `V1.cleanup` moves the five lists to the recycle bin and deletes the two levels.
    The e2e user stays in the site's users, without permissions.
- The order of the run: the user renews the e2e user's session (`npx playwright test
  --project=setup` in `e2e/`; it expired on 2026-11-22, and signing in is the user's, since it
  types the test user's password); `whoami <hub>` gives the user's login name; the owner's
  `setup` and `verify`; `whoami <trial site>` shows the user is not an admin there; `check`;
  the owner's `cleanup`; the results here.
- Tried without the tenant: the e2e script refuses to run without arguments, without a session
  and with the expired one, before any request; the owner's script loads, finds the site from
  the page's address and refuses a login name that is not one, before any request.

### V1 run (2026-12-08)

- Run at the user's word, in the browser. The e2e user of `e2e/.env` is the tenant's admin, an
  admin of every site, so the trial ran as the test user christine, a user of the tenant without
  admin rights, signed in in the user's Chrome with the password the browser keeps (the user's
  way: sign out, pick the account, «Logg på»). The owner's steps ran as the admin, signed in the
  same way; the test user's steps ran from a page of the site the user cannot open (403), on the
  same host. The browser script holds both sides now (`permission-levels-browser.js`, renamed
  from `permission-levels-owner.js`).
- Set up and verified on `PR1808TestA`: five lists, each read all and edit own only, with
  permissions of their own and one row of the owner's; on each the test user has only the level
  the list is named after, and the admin has Full Control as the one who broke the inheritance.
- Result, as the test user (not a site admin), all 30 steps as V1 expected:
  - «Bidra»: reads the owner's row and cannot edit it; adds and edits its own; cannot change the
    list; deletes its own row.
  - «Rediger»: cannot edit the owner's row under «edit own only», so the claim from memory holds;
    it can change the list, though, and could therefore switch «edit own only» off.
  - «Utforme»: edits every row and changes the list.
  - «V1 Idébehandler» (contribute and «override list behaviours»): edits the owner's row, and
    cannot change the list.
  - «V1 Idéinnmelder» (contribute without delete): adds and edits its own row, cannot edit the
    owner's, cannot change the list, and cannot delete its own.
- What it settles: D18 stands as decided. Of the built-in levels only «Utforme» and «Full
  kontroll» edit every row, and the processors' level of our own does so without the right to
  change the list. P17's level does what P17 proposes. And the idea list must not give members
  «Rediger», the level a site's members have by default: with «Manage lists» a member could switch
  «edit own only» off, and edit everyone's ideas.
- Cleanup: the five lists are in the site's recycle bin and the two levels are deleted. The test
  user stays in the site's users, without permissions.
- Left before slice 3: nothing from V1. The user's word on the proposals slice 3 builds on, among
  them P1 (the content type «Idé») and P17 (the reporters' level), is still to come.

### The proposals slice 3 builds on (2026-12-08)

- Gone through with the user at their word («Ja, gå gjennom»), after V1. Confirmed as proposed:
  P1 and P7 (the content type «Idé» with the lookup to Prosjektdata, which stays a list of its
  own: D23 and D26), P3 and P4 (one Idékonfigurasjon row per process naming the one list, and
  the seed row as `Skip`: D24 and D25), and P8 (the overview reads the list, and the three search
  data sources leave fresh installations: D27).
- P17 not taken: members and visitors get the built-in «Bidra» on the idea list (D28), though V1
  showed the level without delete works. The template therefore makes one level of its own, the
  processors' (D18). A reporter can delete their own idea through SharePoint; the module offers
  no deletion to the reporter, so D19's «cannot delete» holds in the module only. «Bidra», like
  P17's level, cannot change the list, so V1's finding on «Rediger» is met.
- Updated with them: the permissions design, the templates table, slice 3's files and the risk
  on permissions.
- Not part of slice 3, and still open: P5, P6 (now possible, since V1 showed the processors'
  level works), and P11 to P16; the user's word comes before the slice that builds each.

### Before slice 3: the Konfigurasjon page and a last check (2026-12-08)

- The user set what the Konfigurasjon page holds (D29) and asked for one more check for what is
  still to be decided before slice 3 starts. Four things came up and were decided as recommended:
  Idékonfigurasjon moves to «Idémodul» rather than showing twice (D29); who has access to
  «Ideer» (D30); how slice 3 is tried on the tenant (D31); Prosjektdata's description (D32).
- Settled while building, as consequences of what is decided:
  - The 28 rows of the category Idémodul in Prosjektinnholdskolonner leave fresh installations,
    with `GtIdeaCopyToProcess`: the overview takes its columns from the list's default view
    (D27), and the copy command they served leaves too.
  - «Ideer» gets the old lists' settings: versioning on, attachments off, shown in Site contents.
    Its default view starts with Title, Innmelder, Opprettet, Anbefaling, Idéeier and Beslutning,
    and slice 5 settles it with the overview; nothing ships before 1.16.
  - The Idémodul page waits for slice 5, which defines the web part's new properties.
  - Prosjektdata's file leaves `Lists/Idea`, as it is no longer the idea module's alone.
- Today's page, read from `Konfigurasjon.xml`: «Prosjektdata» holds Prosjekter, Prosjektstatus
  and Tidslinjeinnhold; «Idémodul» holds Idéregistrering, Idébehandling and Prosjektdata;
  Idékonfigurasjon sits under «Konfigurasjon».

### Slice 3, first part: the templates (2026-12-08)

- The user started slice 3 («Ja, start del 3»).
- Done in `Templates/Portfolio`:
  - The content type «Idé» (`ContentTypes/Idea/Ide.xml`, `0x010051B3FDFBBF5B45AFA27CB969EF363140`,
    D23): the fields of both old content types in the order of the flow, with their ids, and the
    registration's required fields as before.
  - The list «Ideer» (`Lists/Idea/Ideer.xml`, D17): read all, edit own only, versioning on, no
    attachments, the content type alone, and a first default view (Title, Innmelder, Opprettet,
    Anbefaling, Idéeier, Beslutning, newest first) that slice 5 settles with the overview.
  - Its permissions (`Lists/Security/IdeaSecurity.xml`, D30), and the processors' level «Behandle
    ideer», en-US «Process ideas», in `Security.xml` (D18): Contribute's 20 permissions and
    `CancelCheckout`, the level V1 tried.
  - Out of fresh installations (D8, D27): the lists Idéregistrering and Idébehandling, the
    content types Prosjektidé, Idébehandling and Idékolonne, the fields `GtRegistratedIdea`,
    `GtIdeaUrl` and `GtIdeaCopyToProcess`, the three list command sets, the three search data
    sources, and the 28 Idémodul rows of Prosjektinnholdskolonner with the view that showed them.
    They were the last rows of both lists, so no other row's fresh-install id moves. Upgraded hubs
    keep all of it.
  - Idékonfigurasjon's «Standard» names «Ideer» and is `Skip` (D24, D25).
  - Prosjektdata's file moved out of `Lists/Idea`, and its description is general (D29, D32).
  - The Konfigurasjon page as D29 says.
  - Nine texts in both `.resx` files, next to their alphabetical neighbours.
- In `Install/Scripts/PostInstall.ps1`: the priority formula gives «Ikke satt» until all five
  criteria are set (D12), on old and new lists alike.
- Verified locally: the assembled hub template validates against PnP's 2022/09 schema (taken from
  `PnP.Framework.dll`); every `{resource:}` token is in both languages (1 254); `npm run build`
  and `validate-loc` in `Templates` report nothing missing (1 490 keys); `PostInstall.ps1`
  parses, and its formula lines, run with stand-in field titles, build the formula, and skip it
  when a criterion is missing. The guide's «Rettigheter på hubens lister» and the templates skill
  name `IdeaSecurity.xml`, and the skill the local schema check.
- Not verified yet: on the tenant, as D31 says: two new test hubs, one fresh and one installed
  with 1.15.0 and then upgraded, templates only.
- Left for the release notes, with the module: on upgraded hubs the Konfigurasjon page loses the
  old lists' links, and a partly scored idea's priority turns «Ikke satt», in the old lists too.

### Slice 3 on the tenant, as D31 says (2026-12-08)

- Two new hubs on the test tenant, templates only (`-SkipAppPackages -SkipSearchConfiguration
  -SkipSiteDesign -SkipDefaultSiteDesignAssociation -SkipTaxonomy -SkipPingback`, usage statistics
  off), each a public group hidden in Outlook: `IdemodulTestNy`, a fresh installation from the
  branch's package (`pp365-1.15.0.da0ed9224`, built with `-SkipBuildSharePointFramework`), and
  `IdemodulTestOppgradert`, installed with the 1.15.0 release (byte for byte the GitHub asset) and
  then upgraded with the same package. The user signed in when the scripts asked. The template took
  51 minutes on a fresh hub and 36 on the upgrade; the scripts 62, 58 and 55 minutes in all.
  Both hubs and their test ideas stay until the user says delete.
- The fresh hub, read through REST and the pages:
  - «Ideer» (`Lists/Ideer`): read all, edit own (`ReadSecurity` 1, `WriteSecurity` 2), versioning
    with 50 000 versions, no attachments, the content type «Idé» alone, no command sets.
  - Its permissions as D30 says: owners Full Control, members and visitors Contribute,
    Idebehandlere «Behandle ideer». SharePoint also gives the installing account Full Control of its
    own, as on every list whose inheritance the template breaks (Fasesjekkliste, Malbibliotek).
  - «Behandle ideer» is Contribute and `CancelCheckout`: High 432 as Contribute, Low 256 more.
  - None of what D8 and D27 take out of fresh installations: no Idéregistrering or Idébehandling,
    no Prosjektidé, Idébehandling or Idekolonne, no `GtRegistratedIdea`, `GtIdeaUrl` or
    `GtIdeaCopyToProcess`, no idea command sets or data sources, no idea rows (67 left) and no idea
    view in Prosjektinnholdskolonner.
  - «Standard» names «Ideer»; the Konfigurasjon page is as D29 says; «Ideer» has the priority
    formula, «Ikke satt» while a criterion is blank.
- The upgraded hub: before the upgrade, a registered idea went through «Sett anbefaling» →
  «Godkjenn» into Idébehandling, and an idea with two of five criteria had «Skal ikke ha». After it:
  - Kept: both old lists and their items, the three command sets, the old fields, content types,
    rows and data sources, and «Standard» naming the old lists (D25's `Skip`).
  - Added: «Ideer» with D30's permissions, and «Behandle ideer».
  - The partly scored idea's priority is «Ikke satt» (D12, in the old list too).
  - The Konfigurasjon page has the new links; a page loaded before reload showed the old ones from
    the browser's cache.
  - Idébehandling's «Sett anbefaling» opens its dialog.
- Found:
  1. Idéregistrering's five required fields (background, issue, gains, affected parties, solution
     proposals) are no longer required in the list after the upgrade; the site content type still
     requires them. The upgrade's field handler rewrites those site columns and pushes them to the
     lists, which leaves the list's field links not required; until now `Prosjektide.xml` set them
     back with `Required="true" UpdateChildren="true"`, and it is no longer in the template.
  2. On the upgraded hub, Idéregistrering's «Sett anbefaling» does not open: SharePoint's dialog
     code throws «The value for "domElement" must not be undefined» in `sp-dialog` as the command
     shows the dialog, and the footer is not shown on that list page either. It opened there before
     the upgrade, the same code opens it on the shared test hub, and Idébehandling's dialog opens on
     the upgraded hub; nothing in the upgrade touches that list or the command sets, and the app
     catalog was not deployed in between. Ruled out: the window, the item, the required fields
     (set back and removed again) and the help content. The cause is not known yet.
  3. Before the branch: a fresh installation leaves the hub's members with Rediger, not Lese
     (`Install.ps1` passes role objects to `Set-PnPGroupPermissions`, which takes names); proposed
     as a task of its own on the release branch.
- D31 is not passed until 1 and 2 are settled.

### Slice 3's findings settled, and the commands out in 1.16 (2026-12-10)

- Found 1, explained from the upgrade's log on `IdemodulTestOppgradert`: the field handler
  rewrote every site column in the template that the hub already had, 289 of them (337 writes),
  the five included («Updating field … in site»), and pushed each to the lists that use it. The
  site columns are not required, so the lists' field links lost the requirement. The content type
  handler then updated every content type in the template, 34, and pushed each to its lists
  («Update child Content Types: True»). Every upgrade has done both. Until now «Prosjektidé» was
  in the template with `Required="true" UpdateChildren="true"` on the five fields, and its push
  put the requirement back in the same run; it is no longer in the template, and the five field
  definitions are unchanged on the branch. Inheritance plays no part: «Idé» derives from Item, not
  from «Prosjektidé». «Ideer» keeps its requirement through later upgrades, since «Idé» states the
  five with `UpdateChildren`.
- The user said on 2026-12-09 that the old commands' functionality goes out of the product, and on
  2026-12-10 chose 1.16 for it (D33). So:
  - Found 1 is accepted without code: the old lists are an archive until the move.
  - Found 2 is not pursued: «Sett anbefaling» leaves the product.
  - D31 is passed, with slice 3's «done when» as D33 changed it: the fresh hub as logged above,
    and the upgraded hub kept both old lists, their ideas and data, and got «Ideer».
- Updated with D33: the status, the goal, D8, P15, P16, O9, the templates table, the move script,
  «The old flow in 1.16», usage statistics, slices 3 and 11, the risks and the definition of done.
  Slice 15 added: the commands out of PortfolioExtensions, after slice 7.
- Left for the release notes, with the module: what D33 takes away and the move right after the
  upgrade, the Konfigurasjon page's links on upgraded hubs, and the «Ikke satt» priority.
- Slice 3 is done. Next by D22's order: slice 4.

### Slice 4: the idea service and the module's state (2026-12-10)

- The user started slice 4 («Ja, start del 4»). It builds on no proposal: the phase keeps the rule
  the module had, read from one row (P5 waits for slice 6, P6 for the slice that needs a role).
- Done in PortfolioWebParts:
  - `data/ideaData.ts`: `readIdeaProcesses` reads every row of Idékonfigurasjon, in pages, in the
    order made; `readIdeaList` reads a process's list through the shared list read
    (`fetchListData`), its columns named by the list's fields; `readLegacyIdeaLists` gives a
    pair's two lists with the address of each one's default view. `DataAdapter` has
    `getIdeaProcesses`, `getIdeaProcessData` and `getLegacyIdeaLists` over them, in place of
    `getIdeaConfiguration` and `getIdeasData`.
  - `IdeaConfigurationModel`: the row's id, `listTitle`, `isMoved` (no processing list, D24), and
    a JSON field that is not valid read as empty, so one row written by hand keeps the others
    showing.
  - The module's state in `reducer.ts` (the house's `createReducer`), and a data fetch that reads
    every process once when the module mounts, the lists at the same time. A list that cannot be
    read marks its process only, and a failed read is counted by its code.
  - What the module shows instead of ideas: for a pair not moved, the design's message (D2) with
    links to the old lists, and for site administrators a sentence naming the move script; for a
    list that cannot be read, for Idékonfigurasjon that cannot be read, and for no process, a
    message each. Names from the rows are shown as text, never through the message's markdown.
  - The menu and the idea page as before, fed from the one list: the menu's two groups by the
    phase, and the idea page's fields through the shared item view (`ListItemView`) in the groups
    of the content type «Idé». `IdeaField` is deleted (slice 6's «done when»), since it was fed by
    a request per row.
  - The process is in the address by its id (`#process=2`), left out for the first, so a hub with
    one process keeps its addresses.
  - Nine strings in both bundles.
- Requests: before, each of the two lists was read with `items()` (the first 100 rows) and then
  once per row for its field values. Now Idékonfigurasjon is read once, each process on one list
  through the shared list read, whose requests do not grow with the number of ideas (pages of
  2000 rows), and each pair by two small reads.
- Found: `parseUrlHash` in the shared library reads every value as a number (`Number.isNaN` of a
  string is always false, so `parseInt` runs on it), and a text value becomes `NaN`. Hence the
  id in the address. Slice 5, which settles the address, decides whether the library is fixed.
- Verified: `heft build` (type check and lint) and the module's tests (IdeaModule 15,
  IdeaConfigurationModel 4, ideaData 4, ideaFlow 5, reducer 6); the whole PortfolioWebParts suite
  with a clean build (`heft test --clean`), with coverage above every floor (statements, branches,
  functions, lines: 83.1, 83.0, 78.2, 83.1; floors 67, 78, 56, 67), up from slice 1's 81.5, 81.7,
  76.9, 81.5; `validate-loc` reports nothing missing.
- Not verified: in the browser, since a push to `feat/**` deploys nothing; the commit carries
  `[build-debug]`, so CI builds it on Linux with the coverage floors.
- Left for slice 5: the overview is still the aggregation on search, so a fresh hub, which has no
  idea data sources (D27), opens on «Ingen visning funnet» until slice 5's overview; the property
  pane's «Konfigurasjonsnavn» no longer chooses anything, and slice 5 defines the web part's
  properties.

### Slice 5: the start page, the process picker and the overview (2026-12-10)

- The user started slice 5 («Ja, start del 5») and, before it, confirmed P6, P11 with the menu
  and P5 as D34 to D36, and left «Registrer ny idé» to slice 6 with the panel.
- Done in PortfolioWebParts `components/IdeaModule`:
  - The start page (`IdeaStartPage`, R4, D35): a heading and a sentence, from the process's
    `GtDescription` (`startHeading`, `startIntro`, which slice 9's settings write) or else the
    module's own, and a card per view the user has, each a link with its count, its description
    read after its name, and no menu. Everyone has «Mine ideer» (created by, reported or owned
    by the user, by the person fields' ids) and «Alle ideer»; a processor has the four queues as
    the design defines them (`ideaViews.ts`, D20). Under the cards, the switch to open «Alle
    ideer» from now on (D15) and, with several processes, «Bytt idéprosess».
  - A processor (D34) is read per process with one request, `canEditEveryIdea` in
    `data/ideaData.ts` (`CancelCheckout` on the process's list), beside the list read. A check
    that fails leaves the user without the queues and is counted by its code.
  - The process picker: with more than one process the user can pick (a list read or a pair not
    moved; one the user cannot read is left out), a card per process with its count, or «Ideene
    er ikke flyttet ennå». The choice is kept in the browser's local storage per hub
    (`ideaModuleStorage.ts`, D7), with the switch of D15; nothing goes to SharePoint.
  - The menu (D35) comes with a card: «Start», the card's name leading to its overview, and the
    card's ideas under it by phase, each phase open, the ideas by title. Every entry is a link.
  - The overview (`IdeaOverview`): the shared `ListHeader` and `ListGrid` (D14) in the columns of
    the list's default view in its order (D27; the list read now gives the view's field names,
    `viewFieldNames`), newest first; a header's click sorts and its right click opens the sort
    menu; the title opens the idea. The search box and the filter panel (`generateFilters`,
    `filterListItems`) narrow it, and the count left is told (`useResultsAnnouncement`); the
    toolbar groups by phase or by priority from «Må ha» to «Ikke satt» (`ideaGroups.ts`) and
    exports what is shown to Excel (`useExportToExcel`).
  - The idea page moved to `IdeaPage` as it was, its phase bar on D36's names.
  - The phase by D36 (`getIdeaPhase`): «Godkjent og synkronisert» is Prosjekt opprettet.
  - The address (`ideaLocation.ts`): `#process=…&view=…&ideaId=…`, the process only on a hub with
    several, and `?ideaId=` as older links have it. A bare address opens the process chosen, or
    the picker, and «Alle ideer» for a user who chose it; a queue the user does not have opens
    «Alle ideer». The browser's back and forward buttons follow the address.
  - The web part reads no search configuration and has the properties the module uses:
    `ideaConfigurationList`, `showFilters`, `showExcelExportButton` and the two lists of hidden
    fields. `Idemodul.xml` sets the first three; the upgrade overwrites the page (it has
    `Overwrite="true"`). The default view of «Ideer» keeps its six columns, and its comment says
    they are the overview's. The unused command stubs (`IdeaModule/Commands`) and 21 strings the
    old module had are gone, one of them renamed (the last phase's); 31 strings are new in both
    bundles, and the phases' four texts are D36's names.
- In the shared library: `parseUrlHash` reads a whole number as a number and any other value as
  its text (with a test, it had none), and `fetchListData` gives `viewFieldNames`.
- Found:
  - `parseUrlHash` read every value as a number, so the portfolio overview's `groupBy` in the
    address was lost on a reload; with the fix it groups by it again.
  - The project setup writes «Approved and synced» (ProjectExtensions' own string) where the list's
    choice is «Approved and Synchronized» on English hubs, so an English hub's synced idea shows
    as Godkjent. Slice 7, which changes `updateIdeaData`, writes the list's choice.
  - The usage contract lists no `IdeaModuleWebPart` for `excel.exported`, so the overview's export
    is not counted, as the old module's was not. It goes into the contract with the module's
    other events (slice 7).
- Verified: `heft build` (type check and lint) and the module's tests: `IdeaModule` 26 (the start
  page by role with axe, the queues' counts, a failed permission check, a card's overview with its
  menu by phase and axe, an idea from the table and the menu and back to the start page, the
  address, an idea not found, the two idea pages, D15, D7, the search with its announcement, a
  filter, the grouping by phase, the export, the menu on narrow screens, and the messages),
  `ideaViews` 9, `ideaLocation` 10, `ideaGroups` 3, `ideaModuleStorage` 4, `ideaFlow` 7,
  `reducer` 4, `ideaData` 5, the web part 3; in the library `parseUrlHash` 4 and the list read's
  view fields; `validate-loc` with nothing missing. `rush build -t pp365-programwebparts` green
  (build, lint, type check and Jest for the library, ProjectWebParts, PortfolioWebParts and
  ProgramWebParts), with coverage above every floor (statements, branches, functions, lines:
  shared-library 82.7, 85.4, 72.4, 82.7; ProjectWebParts 72.3, 75.1, 71.0, 72.3;
  PortfolioWebParts 84.2, 84.0, 80.4, 84.2, up from slice 4's 83.1, 83.0, 78.2, 83.1;
  ProgramWebParts 51.7, 84.4, 82.7, 51.7).
- Not verified here: in the browser; tried with the local bundle the same day (the next section).
- CI's debug build of `3d057e429` (run 48565815790) failed on one test: the module's test opened
  the toolbar's grouping menu, a Fluent menu, which took over its 60 seconds on the runner (the
  file took 274 seconds there, 52 here). As pp365-testing says, the module's test now only
  asserts the menu's trigger, and `useIdeaOverview.test.tsx` (4) reads the grouping's choices and
  what they do from the hook, with the overview's columns. The file takes 16 seconds here;
  PortfolioWebParts' whole suite is green with a clean build, coverage 84.2, 84.1, 80.4, 84.2.
  CI's debug build of the fix, `75b01ea22` (run 48571535549), is green on Linux. pp365-testing
  says it for a plain menu too.
- Left: «Registrer ny idé» and editing (slice 6), the actions (slice 7), the score and priority
  columns and the page section (slice 8), «Innstillinger» and the start page's texts in the
  settings (slice 9).

### Slice 5, browser round (2026-12-10)

- The user asked for it («Ja, prøv nå»). The local bundle of PortfolioWebParts (`SERVE_CHANNEL=main`:
  both test hubs' «Idémodul» pages hold the main channel's component), in the Chrome that was
  signed in to the test tenant as its administrator, so as a site administrator and a processor.
- Test data: six ideas «S5 …» in «Ideer» on `IdemodulTestNy` (ids 1 to 6), one in each phase and
  queue, kept until the user says delete. A row «S5 Ny prosess» in Idékonfigurasjon on
  `IdemodulTestOppgradert`, naming its empty «Ideer», for the picker; moved to the recycle bin
  afterwards, so «Standard» is the hub's only process again.
- Found and fixed: the list's forms hide the recommendation, the decision and their comments
  (`ShowInEditForm="FALSE"`: the old flow's dialogs set them), and the shared list read gave a
  column only to a field the forms show and that is not read-only. So the overview lacked
  Anbefaling, Beslutning and Opprettet, and with Opprettet the newest-first sort, and the idea
  page showed no recommendation and an empty status. Jest's stand-ins handed the module those
  columns. The list read takes `alwaysShowFields` now, fields that get a column whatever the forms
  say, read-only ones included, and the module names its own (`IDEA_FIELDS`) with `Created`,
  `Modified`, `Author` and `Editor`. After the fix: the view's six columns, newest first, the
  recommendation in the registration and the decision in the status, coloured by its choice.
  Verified: the list read's test (a field the forms hide and a read-only one get a column only
  when named, and a name the list lacks gets none), the idea list's read naming the module's
  fields, and `rush build -t pp365-programwebparts` green with coverage above every floor
  (shared-library 82.7, 85.5, 72.5, 82.7; PortfolioWebParts 84.2, 84.1, 80.4, 84.2).
- Seen working: the start page's counts (6, 6, 2, 1, 2, 1); a card's overview and its menu by
  phase; an idea's page with D36's phase; the browser's back button and «Start»; the search; the
  grouping by phase and by priority from the real menu («Bør ha», «Kan ha», «Skal ikke ha», «Ikke
  satt», as SharePoint computed them with D12's formula); a filter, with the focus back on
  «Filtrer» after Escape; D15 across a reload; the picker with a card for the pair not moved and
  one for the new process; the message for the pair, with its two lists, the administrator's
  sentence and «Bytt idéprosess»; the chosen process per hub across a reload; an empty view's
  message without the search box and the toolbar. axe (WCAG 2.0 to 2.2, A and AA) in the page:
  nothing on the start page, and on the overview and the idea page only Fluent's Tabster guards
  (`aria-hidden-focus`), which e2e's scans leave out. At 320 pixels the start page has one column
  of cards, and the overview its menu closed, the toolbar under the search box and the table
  scrolling in its own box; the page never scrolls sideways.
- Noted, not changed: the toolbar's checkable items are `menuitemcheckbox`, where the grouping's
  choices exclude each other; the shared toolbar does so for every list's selectors.
- Not seen: the start page of a user who is no processor (the two cards for everyone), the export
  (it downloads a file) and the count told after a search.

### Slice 6: register and edit in the module (2026-12-11)

- The user started slice 6 («Ja, start del 6») and, before it, settled the fields of «Rediger»
  and where the receipt shows (D37, D38).
- Done in PortfolioWebParts `components/IdeaModule`:
  - «Registrer ny idé» on the start page, first, for a user the list lets add (a button card, as
    the others are links), opens the shared `CustomEditPanel` with the registration's fields.
    «Registrer» adds the idea through the shared item hook (`useListItemActions`), with the user
    as its reporter when the form names none, reads it again (`getIdea`, the shared
    `fetchSingleItem`), and the panel shows the receipt (D38): «Se idéen» opens its page in «Mine
    ideer» with the focus on its title, «Registrer en til» opens the form again, «Lukk» gives the
    focus back to the card. The cards' counts, the menu and the overview follow without a reload.
  - «Rediger» on the idea page for a processor always and for whoever registered the idea until
    it has a recommendation (D19), with the registration's fields, and a processor's in processing
    or later the processing's too (D37). The idea is read again and put in its place; a toast says
    it is updated, and the focus goes back to «Rediger».
  - «Slett» on the idea page for processors only (D19): the shared hook asks in the library's
    dialog, deletes, tells it in a toast, and the module opens the view's overview.
  - What the user may do is read per process in one request (`readIdeaPermissions`: the user's
    rights on the list, add and `CancelCheckout`), in place of slice 5's processor check.
  - The form marks the fields the content type requires (`readIdeaList` reads the list's content
    types' field links with the list read): the list's own fields say only the title is required,
    while «Idé» requires five registration fields too, as SharePoint's own form does. A save that
    fails is told in the panel, which keeps what was typed.
  - The form's data adapter is the shared `SPDataAdapterBase` given the hub's client and the
    page's context, all the form asks of one (its people search and term pickers), as the dynamic
    list hands its form one of its own.
  - 16 strings in both bundles.
- Verified: `heft build` (type check and lint); the module's tests: `IdeaModule` 31 (five new: the
  registration with the user as reporter and the receipt, the form again from the receipt and a
  failed registration told in the form, the reporter's edit before the recommendation, no edit
  for a user who is no processor after it, and a processor's edit with the processing's fields
  and deletion), `ideaFlow` 9, `reducer` 7, `ideaData` 8; `validate-loc` with nothing missing.
  The module's test stands in for the shared form, panel and item hook, which have their own
  tests in the library. Its new tests click with `fireEvent` and find by text and label, not by
  role: the file takes 21 seconds here, no new test over 1.2. `rush build -t
  pp365-programwebparts` green, with coverage above every floor (PortfolioWebParts 84.5, 84.3,
  80.7, 84.5, up from slice 5's 84.2, 84.1, 80.4, 84.2; the others as before).
- Tried in the browser the same day, on `IdemodulTestNy` as its administrator (a processor), with
  the local bundle on port 4322 (another session's server held 4321, so a manifests copy named
  only 4322): the form with the six required fields marked and «Registrer» off until they were
  filled; an idea «S6 Sykkelverksted» registered, stored with the user as reporter, the receipt in
  the panel and the start page's counts up by one without a reload; «Se idéen» to its page with
  the focus on its title; «Rediger» with the stored values, a comment saved, shown at once, the
  toast and the focus back on «Rediger»; «Slett» asked in the library's dialog (no browser
  dialog), the row gone from the list, the overview and the menu, and the toast. The test idea is
  deleted.
- CI's debug build of `1119bcdad` (run 48752715671) failed on one test: «Idéen er oppdatert» was
  found twice on the runner, in the toast and in the toaster's own live region, which holds a
  toast's whole text for half a second (Fluent's `MESSAGE_DURATION`). `findByText` retries past
  the double for a second: here the region had emptied by then, on the runner, where the file took
  75 seconds, it had not. The test finds the toast's title since `a1f5ee382`; the dynamic list's
  toolbar test (four) and the library's `useNotify` test (one) do the same with their toasts with
  only a title, which had passed CI by luck. The testing skill has the rule.
- CI's debug build of `a1f5ee382` (run 48755833586) failed in ProjectWebParts, on a test no slice
  has touched: the information panel's drawer had not opened ten seconds after the click
  (`ProjectInformationPanel.test.tsx`, the focus back on close), where the run before, with the
  same ProjectWebParts, had passed it. Taken for a flake under CI's load; the next debug build
  runs it again.
- CI's debug build of `f5c974033` (run 48758590447), with the toasts found by their titles, green,
  the information panel's test passed again: slice 6 is done.
- Noted, not changed: the shared form's save button keeps the title «Lagre» when its text is
  «Registrer» (`CustomEditPanelFooter` sets the title from the library's own string).
- Not seen in the browser: the start page and the idea page of a user who is no processor.
- Left: the recommendation, the decision and the project data with their dialogs (slice 7), the
  usage statistics' events for registering and the module's other actions (slice 7, with the
  contract), the scoring (slice 8), the settings (slice 9).

### Slice 7: the recommendation, the decision and the project data (2026-12-14)

- The user started slice 7 («Ja, start del 7») and, before it, had the project data open in the
  module's panel (D39) and set a project set up from an idea aside until the rest is done (D40,
  slice 16): the flow in the module ends at «Godkjent».
- Done in PortfolioWebParts `components/IdeaModule`:
  - The idea page gives a processor the flow's next step as its first, primary button: «Sett
    anbefaling» while the idea is registered, «Sett beslutning» while it is in processing, and
    «Opprett prosjektdata» once it is approved, then «Rediger prosjektdata» (D3, D39). The old
    commands' rules hold: a recommendation can be changed until it approves, a decision until it
    approves, and a step offers only the process's choices that have a value to write.
  - The two steps' dialog (`IdeaStepDialog`) keeps the old dialogs' content: the process's text,
    its choices (radio buttons, so all show at once) and a required comment. The decision shows
    the score and the priority, «Ikke satt» while the idea is not fully scored (D12), with a
    warning that does not stop it. The choice's value is written, read again and told in a toast,
    and the focus goes to the idea's title, as the step's button may be gone; a cancel gives the
    focus back to the button, and a click beside the dialog does not close it and lose what was
    typed. A save that fails is told in the dialog, which keeps what was typed.
  - «Opprett prosjektdata» adds the idea's row in Prosjektdata, named after the idea as the command
    named it, links it, and opens it in the shared form with the list's fields, those the content
    type requires marked (D39). A row made but not linked is kept by its idea in the module's state
    and linked on the next try, not made again. The form's open state is kept in the idea page's
    hook (`useProjectData`) beside the list's fields, which are no state for the reducer.
  - Usage statistics: the contract lets `IdeaModuleWebPart` count `idea.recommended`,
    `idea.decided`, `idea.projectDataCreated` and `excel.exported` beside the old commands, which
    hubs on 1.15 still send, and adds `idea.registered` (`since` `'1.16.0'`). The module counts a
    registration, a recommendation and a decision by their choice's key, and a creation of project
    data once it is linked; the overview's export is counted now that the contract lists it.
    Assist's copy of the contract and the wiki page Bruksstatistikk are not changed: both must
    follow before 1.16 is released, Assist deployed first (`.development-guide/spfx/bruksstatistikk.md`).
    The level 4 branch changes other parts of the same file.
  - The focus markers moved to `focusTargets.ts`, and the read of an idea after a save and the
    form's data adapter to `useIdeaReadBack` and `usePanelAdapter`, which the form, the dialog and
    the project data share.
  - 18 strings in both bundles; the fields' names in the dialogs are the resources' display names.
- In Templates: the seed row's default text for the recommendation no longer says that an item is
  made in Idébehandling, in both languages. Existing hubs keep their row's text (D25); the settings
  view (slice 9) or the move script (slice 10) is where they get the new one.
- Verified: `heft build` (type check and lint) in shared-library and PortfolioWebParts; the
  contract test 12 (one new: the idea events' components and versions); the module's tests:
  `IdeaModule` 34 (three new: the recommendation in its dialog with a save that fails and the
  count; the decision with the score, the warning and a cancel; the project data made, linked on
  the next try, opened and saved; and four tests got assertions: the registration and the export
  counted once, a failed registration not, and no step for a user who is no processor),
  `ideaFlow` 14, `reducer` 9, `ideaData` 9; `validate-loc` with nothing missing (410 keys). No new
  test over 1.5 seconds here.
- A full `rush build` found one test that the contract change broke: the aggregation's export test
  took the idea module as a web part without an export, and names another now. ProjectExtensions
  failed there too, but only in this worktree: 21 of its packages here are links into the main
  checkout, left from serving it without an install, so its tests ran with two copies of React
  (133 hook errors). Its code is not touched, and CI builds it from its own install. `rush build -t
  pp365-programwebparts` then green, with coverage above every floor (PortfolioWebParts 84.9,
  84.6, 80.9, 84.9, up from slice 6's 84.5, 84.3, 80.7, 84.5; the others as before).
- Tried in the browser the same day on `IdemodulTestNy`, with the local bundle on port 4322 (another
  session's server held 4321):
  - As a user who is no processor (the test user the browser had): the start page without the
    queues, and the idea pages without the flow's steps, «Rediger» or «Slett» (slice 6 had not seen
    this).
  - As a processor (the browser switched to the test tenant's administrator on the user's word, and
    back to the test user afterwards): an idea «S7 Delebiler» registered; «Sett anbefaling» with the
    hub's own text, choices and required comment, «Lagre» off until both were given, Escape giving
    the focus back to the button; «Godkjenn» stored the hub's value («Godkjent for detaljering av
    idé») with the comment, the toast came, the focus went to the title, the phase bar and the menu
    moved the idea to I behandling and «Sett beslutning» took the button's place; the decision
    showed «Ikke satt» twice and the warning, and «Godkjenn» stored «Godkjent for konseptutredning»,
    the phase Godkjent, the status green and «Opprett prosjektdata» in the button's place; the
    creation made Prosjektdata's row 1 («S7 Delebiler», its finance name too), linked it, and
    opened the form with the list's 17 fields shown in forms (the site address not among them); a
    project number saved, told and shown again in «Rediger prosjektdata»; the start page's counts
    followed without a reload, the idea not among those ready for project data. No error in the
    console.
  - The idea «S7 Delebiler» (id 8) and its row in Prosjektdata are kept as test data, until the user
    says delete.
- Noted, not changed:
  - Usage statistics are off on `IdemodulTestNy` (level 0), so the counts were seen in Jest only.
  - The new row in Prosjektdata gets the list's defaults from SharePoint (Prosjektstatus «Aktivt»,
    the administration role), as the old command's did.
  - The test hub's recommendation text is the old one, as its seed row was made before this change.
- CI's debug build of `9733c1e8e` (run 49277519817) green: slice 7 is done.
- Left: the scoring and its event (slice 8), the settings (slice 9), the commands out of
  PortfolioExtensions (slice 15, which slice 7 opens), and a project from an idea (slice 16, D40);
  before 1.16 is released, Assist's copy of the contract and the wiki page.

### Slice 8: the scoring (2026-12-14)

- The user started slice 8 («Ja, start del 8») and confirmed P12 before it (D41).
- Done in PortfolioWebParts `components/IdeaModule`:
  - The drawer «Vurder idé» (`IdeaScoringPanel`, the shared `BasePanel`), for processors, from the
    idea page and from a row's score in the overview (R5): a radio group per criterion with the
    levels' whole texts as the list's fields word them, so every level can be read before
    choosing; the score and the priority follow the choices, «N av 5 vurdert» and «Ikke satt»
    while a criterion is not set (D12), the priority by the limits read from the list's formula
    (D11), or «Settes av listen» for a formula of another shape; the adjustment, and its comment,
    required while the adjustment is not 0 (D41). A scoring may be saved unfinished. The save is
    counted, the idea read again, so the module shows what SharePoint computed, and told in a
    toast; the focus goes back to where the drawer was opened; a save that fails is told in the
    drawer. The scoring rules are in `ideaScoring.ts`.
  - «Vurder idé» sits with the idea page's other actions, for a processor once the idea is in
    processing: primary while the idea is in processing and not fully scored, then «Sett
    beslutning» is. The design had the button in the section; the actions row is where the user
    finds the flow's other steps.
  - The idea page's section «Vurdering» (`IdeaScoringSection`), for everyone once the idea is in
    processing (D10): the score, or «N av 5 vurdert», the priority as a badge, each criterion with
    its number and its level's text to open, and the adjustment with its comment; «Ikke vurdert
    ennå» before anything is scored. The processing's fields no longer list the scoring's.
  - The overview gets Score, sorted as a number, and Prioritering after the view's own columns
    (R5). The score is a button that opens the drawer for a processor, named by what it shows and
    by the idea (WCAG 2.5.3), and text for others: the design's popover with the five criteria is
    left out, as the idea page shows them to everyone. The priority's badge has a colour by its
    place in the formula's order, never the colour alone (WCAG 1.4.1). The Excel export adds the
    five criteria's numbers, and writes the priority without its sort character.
  - Usage statistics: `idea.scored` (`since` `'1.16.0'`), counted once per save that goes through.
  - 10 strings in both bundles.
- The module's test file was split in two (`IdeaModule.test.tsx` the views, 26 tests;
  `IdeaModule.actions.test.tsx` what the user does to an idea, 9), with its stand-ins and fixtures
  in `__fixtures__`: with the scoring, the one file ended in «Cannot create a string longer than
  0x1fffffe8 characters», its tests green but its coverage data too large for a string; the
  testing skill has the rule. The drawer, the section and the score are tested on their own
  (`IdeaScoringPanel.test.tsx`, 10).
- Verified: `heft build` (type check and lint); the tests `ideaScoring` 8, `IdeaScoringPanel` 10,
  `IdeaModule` 26 and `IdeaModule.actions` 9, `reducer` 10, the overview's hook 6 and the
  contract 12; `validate-loc` with nothing missing (420 keys); `rush build -t
  pp365-programwebparts` green, PortfolioWebParts' 593 tests with coverage above every floor
  (85.4, 85.0, 81.6, 85.4, up from slice 7's 84.9, 84.6, 80.9, 84.9).
- Tried in the browser the same day on `IdemodulTestNy` as a processor (the test profile switched
  to the tenant's administrator and back to the test user, on the user's word):
  - The overview showed the S5 ideas' scoring as SharePoint holds it: 7 «Skal ikke ha», 14 «Kan
    ha», 22 «Bør ha», «2 av 5 vurdert» with «Ikke satt», and «Vurder idé» where nothing is scored.
  - Found and fixed: the drawer left the priority to the list. SharePoint keeps the formula in the
    field's schema with bare internal names (`IF(GtIdeaScore>22,…)`), not the bracketed names the
    install script writes, which the unit tests had assumed; both are read now, and the tests use
    the stored shape.
  - Then on «S7 Delebiler», all five criteria at 1 and the adjustment taking the score to 8, 9, 16,
    17, 22 and 23: the drawer's preview equaled the score and the priority SharePoint computed
    each time («Skal ikke ha», «Kan ha», «Kan ha», «Bør ha», «Bør ha», «Må ha»). SharePoint sends
    the score as text («8.00000000000000»), read as a number. The partly scored «S5 Grønt tak»
    showed «2 av 5 vurdert» and «Ikke satt», as SharePoint has it. The comment's requirement, a
    cancel and a save giving the focus back, the page's section and «Vurder idé» as the primary
    step in processing were seen too.
  - «S7 Delebiler» keeps its scoring (23, «Må ha») as test data.
- CI's debug build of `d5cba717e` (run 49294292537) green: slice 8 is done.
- Left: the settings (slice 9), the move script (slice 10), the tests and documentation (slice 11),
  the commands out (slice 15) and a project from an idea (slice 16).

### Slice 9: the settings (2026-12-14)

- The user started slice 9 («Ja, start del 9») and confirmed before it P13 (D42) and what the
  settings edit, new processes included (D43).
- Done in PortfolioWebParts `components/IdeaModule`:
  - A process's settings (`IdeaSettings`, D16, D43), for a site administrator, opened from
    «Innstillinger» beside the start page's heading and from the message of a process whose list
    cannot be read. Their address is `#view=settings`, with `process=N` on a hub with several; for
    anyone else it shows «Alle ideer». A process not moved yet has none, as its row is for the
    move.
  - They edit the process's name and list, the start page's heading and sentence (empty for the
    module's own, which shows as the placeholder), the recommendation's and the decision's dialog
    texts, and each choice's text and the value it writes, picked among the list field's own
    choices, with the one it writes now if the field has it no more. The row's other texts stay.
    A name and a list are required. A save keeps the process in the module, and one that changes
    the list reads the processes again; a save that fails is told in the settings and counted.
  - The check of the list (D42), as the settings open and on «Kontroller på nytt», of the list
    title written: that it exists, has the content type «Idé» and the fields the module reads,
    lets users edit only their own ideas, and has permissions of its own with a level besides
    Full Control that overrides «edit own only» (the right `CancelCheckout`, by which D34 finds
    the processors). A part it cannot read is told as unknown.
  - «Ny prosess» adds a process to Idékonfigurasjon with its own name and list and the open
    process's texts and choices; the module reads the processes again and opens its settings.
  - Added while building: the settings link to the other processes' settings, marking one whose
    list cannot be read. Such a process is left out of the picker and shows nowhere else, so a
    process added before its list was made could be found again only by its address.
  - The focus goes to the settings' heading as they open, and back to the link or button that
    opened them as they close (WCAG 2.4.3). The buttons that save, add and check stay focusable
    while they wait (`disabledFocusable`, as the shared form's).
  - Data: `saveIdeaProcess`, `addIdeaProcess` and `checkIdeaList` in `data/ideaData.ts`, on the
    data adapter. The module reads the processes again on `DATA_RELOAD` and keeps a saved process
    on `PROCESS_SAVED`; the settings' address may name a process whose list cannot be read.
  - No usage event: the settings are an administrator's, used a few times per hub. Their failed
    reads and saves are counted as errors.
  - 41 strings in both bundles.
- Verified: `heft build` (type check and lint); the tests `ideaProcessSettings` 3, `IdeaSettings`
  9 (an axe scan among them), `ideaData` 14, `ideaLocation` 12, `reducer` 12, `IdeaModule` 26 and
  `IdeaModule.actions` 12; `validate-loc` with nothing missing (461 keys); `rush build -t
  pp365-programwebparts` green, PortfolioWebParts' 616 tests with coverage above every floor
  (85.8, 85.2, 81.5, 85.8; slice 8 had 85.4, 85.0, 81.6, 85.4). The links to the other processes,
  the focusable buttons and the axe scan came after that build; the module's tests ran again.
- Tried in the browser the same day on `IdemodulTestNy`, with the local bundle on port 4322, as
  the tenant's administrator (the test profile switched on the user's word, and back to the test
  user after):
  - The check found «Ideer» right: its content type, its fields, «edit own only», and the
    processors' level among the list's role assignments, which only an administrator can read
    (403 for the test user).
  - The value lists held the fields' own choices, three for the recommendation and four for the
    decision.
  - A heading saved («S9 Velkommen») went into the row's `GtDescription` beside its other texts
    and showed again after a reload; emptied and saved again, the start page had the module's own
    heading back.
  - Found and fixed: «Lagre», disabled while saving, lost the focus to the page.
  - The focus went to the heading as the settings opened, by a click and by Enter on the link,
    and back to «Innstillinger» on «Tilbake til startsiden».
  - «Ny prosess» added «S9 Testprosess» on the list «S9 Finnes ikke» (row 2); the module read the
    processes again and opened its settings, which said the list does not exist, and linked to
    Standard's, which linked back to it as a process whose list cannot be read. The start page
    stayed Standard's, without a picker.
  - As the test user, the settings' address showed «Alle ideer» and no «Innstillinger».
  - The console's one error was the shared list read's, for «S9 Finnes ikke».
  - «S9 Testprosess» (row 2 in Idékonfigurasjon on `IdemodulTestNy`) is kept as test data until
    the user says delete.
- CI's debug build of `d1711107c` (run 49308803705) green: slice 9 is done.
- Left: the move script (slice 10), the tests and documentation (slice 11), the commands out
  (slice 15) and a project from an idea (slice 16); before 1.16 is released, Assist's copy of the
  contract and the wiki page.

### Slice 10: the move script and the guide (2026-12-14)

- The user started slice 10 («La oss starte på Del 10») and settled before it P14 with a resumed
  run (D44), the values on both old rows (D45), P15 (D46) and the guide on the wiki (D47).
- Done:
  - `Install/Scripts/Move-IdeasToIdeaList.ps1`, as The move script describes: one process, the hub's
    only pair or the one `-Process` names, to «Ideer» or the list `-TargetList` names (refused
    when it is another process's list or lacks the content type «Idé»); the columns with values
    the target lacks reported first; each idea made with its title, then given its values, times
    and authors in one more request; a CSV log per run; `-WhatIf`; Idékonfigurasjon pointed at
    the target only when every idea is moved.
  - Its rules as pure functions in `SharedFunctions.ps1` (the region «Moving ideas to one list»),
    tested in `.tasks/idea-move.test.js` over `.tasks/fixtures/idea-move.json` (39 scenarios):
    the process and the target, the columns, how the old rows pair up, the values when both rows
    have one, the times and authors, a moved idea's key, the rows an earlier run could not finish,
    and the upgrade's warning.
  - `PostInstallUpgrade.ps1` names, on every upgrade, each process not moved, with the command
    that moves it and the wiki page (D46). It changes nothing, and a failed read is a warning.
  - `Initialize-Resources` takes the folder of the `.resx` files, so the script also runs from the
    repository, where they are in `Templates/Portfolio`.
  - The wiki page drafted in `docs/wiki/Idemodulen.md` (D47): processes and lists, a list made by
    hand (D6), and the move, its log and a stopped run.
- Verified:
  - `npm run test:tasks`, 141 tests green (39 new), which CI's debug build runs on Linux.
  - Offline, against stand-ins for the PnP cmdlets (in the scratch folder, not committed):
    `-WhatIf`, a move, a second run with nothing to move, and a run stopped between the two
    requests whose next run finishes the row.
  - On `IdemodulTestOppgradert` (1.15.0 upgraded with the branch's templates), signed in as the
    tenant's administrator by the user: `-WhatIf` found 2 registration and 2 processing rows to
    make 3 ideas (one pair, one idea not recommended, one processing row without its
    registration row).
  - Found and fixed on the hub, before anything was written: SharePoint gives an item's values
    as a generic Dictionary, whose one-argument `Contains` the stand-ins' hashtables had hidden;
    read through the interface now, and a scenario holds it.
  - Found and fixed in the first run, which stopped at its first idea as it should: PnP's
    `Set-PnPListItem` took a person's id for a name to look up («Finner ikke den angitte
    brukeren»). The row it had made was logged as unfinished, and Idékonfigurasjon left as it
    was; a second run took up the same row and stopped the same way. The script now writes
    SharePoint's own values back through CSOM (`UpdateOverwriteVersion`), people and lookups as
    the objects it gave, which also keeps a person who has left.
  - Then the next run finished the row from the earlier run's log and moved the two others:
    created, created by, modified and modified by as in the old lists, every row at version 1.0,
    the recommendation copied. A second run had nothing to move. The old lists were the same row
    by row before and after, and «Standard» names «Ideer».
  - Not read back: the scoring of «D31 delvis vurdert», as the test user has no access to that
    hub's lists. Not tried in an upgrade: the warning, whose text and rule the scenarios hold.
- Test data: «Ideer» on `IdemodulTestOppgradert` holds the three moved D31 ideas (rows 1 to 3),
  and «Standard» names «Ideer» there; kept until the user says delete. The old lists keep theirs.
- Found, left for slice 15: the description of the group Idebehandlere
  (`Security_SiteGroup_IdeaProcessors_Description`) links to `Lists/Idebehandling`, which a fresh
  installation does not have.
- CI's debug build of `4ea72c858` (run 49353627210) green, with the scripts' 141 tests run on
  Linux, none skipped: slice 10 is done.
- Left: the wiki page published on the user's word, before 1.16 is released; the tests and
  documentation (slice 11), the commands out (slice 15) and a project from an idea (slice 16).

### Slice 15: the old flow's commands out of PortfolioExtensions (2026-12-15)

- The user started slice 15 («Ja, start del 15»).
- Done:
  - Deleted from PortfolioExtensions: the command sets IdeaRegistration, IdeaProcessing and
    IdeaProjectData with their tests and manifests, the dialogs `IdeaApprovalDialog` and
    `IdeaDialog`, the helpers `ideaChoiceVariant` and `isUserAuthorized`, `IdeaConfigurationModel`,
    `startCommandSetTelemetryWithOwnPortal`, the stand-ins in `extensions/testFixtures.ts` that only
    they used, their three bundles in `config/config.json`, and the 23 strings only they read (270
    left in each language). `config/serve.sample.json` serves the footer on the hub's front page by
    default, and the template package catalog on Maloppsett.
  - Their ids out of `channels/main.json`, `test.json`, `kurs.json` and `i18n.json`, and out of
    `channels/$schema.json`'s properties and required list.
  - The upgrade removes their custom actions: `Remove-IdeaCommandSetActions` in
    `SharedFunctions.ps1` (the region «The old idea flow's list commands»), run at the end of
    `PreInstallUpgrade.ps1` on every upgrade, `-SkipTemplate` included, by state rather than
    version. It removes the web custom actions titled `IdeaRegistration`, `IdeaProcessing` or
    `IdeaProjectData` at the list view command bar, the titles the template gave them on every
    channel until 1.16; the template package catalog's command set and other custom actions stay.
    A removal SharePoint refuses is a warning, and the next upgrade tries again. The choice is the
    pure `Select-IdeaCommandSetActions`, with four scenarios in `.tasks/idea-move.test.js`.
  - The description of the group Idebehandlere links to the idea module («Idebehandlere kan
    behandle alle ideer i idémodulen, i listene der gruppen har tillatelsesnivået Behandle
    ideer.»), not to `Lists/Idebehandling`, which a fresh installation does not have.
  - The guide: the three rows out of the component overview, the test overview and the
    accessibility table; the WCAG overview says the idea extensions left in 1.16.0; the testing
    chapter and the testing skill point at other tests for a `Proxy` over a stub, the swallowed
    navigation and the combobox stand-in (`riskAction/dataAdapter.test.ts`,
    `projectSetup.test.ts`, `CustomEditPanel.test.tsx`). The guide's README carries the same.
- Verified:
  - PortfolioExtensions `heft test --clean`: build and lint without errors (13 warnings, none in a
    changed file), 13 test files with 243 tests green; coverage 70.74 / 84.31 / 85.23 / 70.74
    against the floors 61 / 80 / 79 / 61 (73.3 / 85.17 / 87.25 / 73.3 before: the deleted command
    sets were well tested). `validate-loc`: 270 keys, none missing. The bundle has the footer's
    and the catalog's manifests only.
  - `Templates`: `npm run build` and `validate-loc` report nothing missing (1 490 keys); the
    project templates' validation reports reverted, as only their stamp changed.
  - `npm run test:tasks`: 145 tests green (4 new). `.tasks/check-channel-ids.js` and
    `npm run check-skills` pass.
  - Offline, against stand-ins for `Get-PnPCustomAction` and `Remove-PnPCustomAction`, the end of
    `PreInstallUpgrade.ps1` as it stands: the three removed and named one by one, the footer and
    the catalog left; nothing on a second run; a refused removal a warning that does not stop the
    upgrade, and the next run removes what was left.
  - Nothing in the code, configuration, guide or skills names the three any more but the usage
    contract (hubs on 1.15 still send their events), the upgrade step that removes them with its
    scenarios, and the 1.9.1 step that removed their site scripts; the plans keep their history.
- On `IdemodulTestOppgradert` (1.15.0 upgraded with the branch's templates), signed in as the
  tenant's administrator by the user, the end of `PreInstallUpgrade.ps1` as committed: the hub had
  the three at the list view command bar with the main channel's ids, beside the footer, the
  template package catalog and the site settings link «Konfigurasjon av Prosjektportalen», and no
  custom actions on the site collection. The step removed the three and named each; the others
  stayed. Run again, as on a later upgrade, it found nothing to remove.
- CI: the debug build of `235d65d22` (run 49493024017) failed in the shared library: the usage
  contract's test compared the contract's components with `channels/main.json`, which no longer
  has the three, while the contract keeps them. The contract stays as it is (Assist's copy is word
  for word the same); the test now adds them as retired extensions and checks that the channel no
  longer has them (`82f914359`). The local run had covered PortfolioExtensions only.
- CI's debug build of `82f914359` (run 49494207872) green: the scripts' 145 tests on Linux, none
  skipped, and every solution above its floors, PortfolioExtensions at 70.76 / 84.31 / 85.23 /
  70.76 against 61 / 80 / 79 / 61. Slice 15 is done.
- Not verified: whether an upgrade rewrites the group's description on an existing hub (a fresh
  installation gets it from the template).
- Left: the tests and documentation (slice 11) and a project from an idea (slice 16); before 1.16
  is released, the wiki page on the user's word, Assist's copy of the contract and the wiki page
  Bruksstatistikk, and the e2e checks that need a test-channel deployment.

### Slice 11: tests and documentation (2026-12-15)

- The user started slice 11 («Ja, start del 11») and settled before it the e2e flow's own process
  (D48), the local trial before the merge (D49) and the manual's draft (D50).
- Done:
  - E2E: `tests/flows/idea-module.spec.ts`, its steps in `tests/fixtures/idea-module.ts`. On the
    process's start page «Registrer ny idé», every required field, the receipt and «Se idéen»;
    «Sett anbefaling» with the choice that approves and a comment, then the phase «I behandling»;
    «Vurder idé» with each criterion at its first level, the drawer's priority the same as the
    section's on the page after the save, which is what SharePoint computed; «Sett beslutning»,
    then «Godkjent»; «Opprett prosjektdata», its form, then «Rediger prosjektdata». axe scans the
    start page and the idea page (`IdeaModuleWebPart`, blocking) and the form, both dialogs, the
    drawer and the project data form (reported). The process is one that names the idea list
    alone, or one the flow adds with the texts and choices of the first process that has them
    (D48); the flow's ideas, their project data and the processes it added are deleted before and
    after. It skips without the idea list and for a test user who is no processor.
    `tests/local/idea-module.spec.ts` runs it with the local bundle, in the hub's process and in
    one of its own. `rest.ts` got `addItem`, `listItems` and a body for `restPost`;
    `local-bundle.ts` keeps a page's fragment after the debug parameters and finds the dev
    server's bundles at the address `DEBUG_MANIFESTS` gives.
  - Integration: `tests/idea-list.test.ts`. An idea the test adds to the hub's «Ideer», read
    through the shared `fetchListData` as the module reads it: a column for the recommendation,
    the score, the priority and `Created`, the reporter by name, «Ikke satt» with nothing scored.
    Then the score and the priority SharePoint computes at each limit (8, 9, 16, 17, 22, 23, and
    25 with every criterion at its last level), and «Ikke satt» with two of five set, read with
    `fetchSingleItem`. The ideas are deleted in `finally`, an earlier run's by title first. It
    skips without the list unless the run applied the templates.
  - Docs: `CHANGELOG.md` for 1.16.0 (the module, the one list, the move script, the dynamic list,
    the commands removed, the Norwegian sort order fixed, and under «Merk» D2, D33, D12, the
    Konfigurasjon page and Idékonfigurasjon's `Skip`); the draft `releasenotes/1.16.0.md` with
    the module, the upgrade and the move (D2, D12 and D33) and the shared table; in the guide
    `testoversikt.md` (the module's row, `idea-list`, `.tasks/idea-move.test.js`, the flow no longer
    manual), `komponentoversikt.md`, `maler.md` («Idémodulens lister»), `tilgjengelighet.md` (the
    module's status in 1.16) and the README's copies; `e2e/README.md` and the testing skill on the
    flows that write; the manual's draft `docs/manual/3.10-Idemodul.md` (D50).
- Verified: the module's 16 test files with 149 tests green (`heft test` on PortfolioWebParts,
  counted for `testoversikt.md`); `tsc` on `e2e` and `integration`; Prettier on the new files.
- Found by `idea-list` on `IdemodulTestNy`, which passed: the read of Prosjektinnholdskolonner
  answered 400 («Feltet eller egenskapen GtIdeaCopyToProcess finnes ikke»), eight times. Its
  model, `SPProjectContentColumnItem`, is the read's `$select` and still named the copy flag,
  which slice 3 (`da0ed9224`) took out of fresh installations with the content type Idékolonne.
  `fetchListData` and the dynamic list only log the failure; the aggregated overviews on the hub
  and on programs await it in `getAggregatedListConfig` and throw `GetPortfolioConfigError`, so on
  a hub installed with 1.16 every one of them would show its configuration error. Seen on
  `IdemodulTestNy`, which runs the main channel's 1.15.0 apps on the 1.16 templates: Nytteoversikt
  shows «Ingen konfigurasjon tilgjengelig», and its read of Prosjektinnholdskolonner answers 400.
  Upgraded hubs, CI's test hub among them, keep the field and hid it. Fixed in `4cb2fdab4`: the field and `ideaCopyToProcess`, which nothing read any more,
  out of the model; `shared-library/src/models/ProjectContentColumn.test.ts` holds the model to
  the fields of the content types `Prosjektinnholdskolonner.xml` binds (the old model fails it on
  `GtIdeaCopyToProcess`); `integration/tests/portal-data-service.test.ts` reads the columns as the
  overviews do; the templates skill names the trap. Nothing else this branch took out of the
  templates is in a model or a query.
- Verified on `IdemodulTestNy` with the e2e user's renewed session (cookies,
  `INTEGRATION_STRICT` and `INTEGRATION_TEMPLATES_APPLIED` set): `idea-list` 2 of 2, after the fix
  without the 400; `portal-data-service` 2 of 2, the project's test skipped without
  `INTEGRATION_PROJECT_URL`. The model's test green (`heft test`), ESLint and Prettier clean.
- E2E, `tests/local/idea-module.spec.ts` with the local bundle on `IdemodulTestNy`
  (`E2E_CHANNEL=main`, `--no-deps` on the renewed session): the first run failed at once in both
  tests, «Registrer ny idé» not found in the module, though the screenshot showed it. The flow
  looked the module up by `data-sp-feature-tag`, which SharePoint stamps only on a canvas page's
  web parts, and the module's page is a single web part app page. The fixture now finds it by its
  id in the channel under test (`channelWebPartSelector` in `fixtures/pp365.ts`), for the axe
  scans too; the e2e README and the testing skill say so. Then 2 of 2 green twice (60 s and 47 s),
  in the hub's process and in one the flow added, with axe finding no violation on any of the
  seven surfaces (the start page, the form, the idea page, both step dialogs, the scoring drawer,
  the project data form). Afterwards the hub held no idea, process or project data of the runs;
  the «S5» and «S7» test ideas are untouched.
- CI's debug build of `5af7fd71d` (run 49538095666, the fix `4cb2fdab4` with it) green: every
  solution above its floors, the shared library at 82.72 / 85.49 / 72.54 / 82.72 against
  78 / 82 / 61 / 78, and the scripts' 145 tests on Linux, none skipped. Slice 11 is done.
- Not verified: the flow in CI, which runs the flows only after a test-channel deployment; a test
  user who is no processor (manual, as `testoversikt.md` says).
- Left: slices 13 and 14 (the list foundation) and a project from an idea (slice 16); before 1.16
  is released, the wiki page on the user's word, Assist's copy of the contract and the wiki page
  Bruksstatistikk, the e2e checks that need a test-channel deployment, and the manual's draft to
  the manual's repository (the user).

### Slice 13: one table for every list (2026-12-15)

- The user started slice 13 («Yes, start slice 13») and settled before it the tables moved one
  by one without P19's adapter (D51), the timeline list on the shell (D52, P20) and the pickers
  on `ListGrid`'s keyboard (D53).
- Done, in five parts, each a commit of its own:
  - Part 1 (`4b5dd2a09`): the status report's list and uncertainty sections and the measurements
    dialog (`DialogColumn`). `ListGrid` gained `embedded` (no list page's margins, scrolled
    sideways in its own box), `wrapMultiline`, a default cell renderer (the column's `onRender`,
    else the field's value, text titled with the whole value) and a plain header where a click
    does nothing. CI green (run 49555355531).
  - Part 2 (`a6cd49b63`): the document template dialog's two screens and the project setup's two
    sections. `ListGrid` gained a single selection by radio (toggling the selected row clears
    it), `lockedItems` (checked and disabled, kept through selecting and clearing all),
    `enterAtFirstRow` (#130), `onRowDoubleClick`, `emptyContent`, `getRowId` for the rows' keys,
    and a column with `isResizable: false` keeping its width (no handle, no share of a justified
    width). The sections sort by a header through `useListGridSort` and wrap their text. CI green
    (run 49563740512).
  - Part 3 (`4817e0cf9`): the project list's list view. `useListGridSort` takes a column's own
    order (a person by name, tags by their text); `ListGrid` gained Fluent's three row heights, a
    plain header for a column without a name (the logo's, the menu's), and sizing keyed on the
    columns' keys and widths, so a list that builds its columns on every render keeps a width the
    user set.
  - Part 4 (`ae88c70cd`): the timeline list on the shell (D52): the shared header with a search
    box and filters over the text the cells show, sorted by title and then by each column's type,
    the column menu, and `useListItemActions` on the hub's timeline content. A new item gets the
    project and the template's content type, an edit keeps the item's, and a deletion asks first
    and tells the outcome in a toast; until now it deleted at once, without waiting for the
    deletions. `ListGrid` gained `subtleSelection`.
  - Part 5 (`d5fee9283`): `DataGridList`, its types, `createDataGridColumns` and its three strings
    deleted; `fitColumnWidths` and `useContainerWidth` moved into `ListGrid`. The UI and
    accessibility skills, the guide's test and accessibility overviews, the changelog and the
    release notes' draft.
- Verified locally: the library's 128 test files (coverage 83.72 / 85.47 / 72.99 / 83.72 against
  78 / 82 / 61 / 78), `validate-loc` with nothing missing; ProjectExtensions' 38 (83.55 / 86.12 /
  84.41 / 83.55 against 56 / 82 / 73 / 56), which run in the worktree since its 21 links into the
  main checkout were removed and `rush install` ran; ProjectWebParts' 74 (73.22 / 74.83 / 71.59 /
  73.22 against 60 / 72 / 58 / 60); PortfolioWebParts' lists, overviews and idea module (63) and
  the program administration (6) after each part; `tsc` on all five solutions once
  `DataGridList` was gone.
- Browser round with the local bundles on the test channel and the e2e user's session, writing
  nothing:
  - The project setup's wizard on `PR1808TestA`, closed with «Lukk»: both tabs on `ListGrid`; Tab
    from the search box enters at the first row, the arrows move between the rows' checks, Space
    selects and a click on a row toggles it. Found: a section ranks a selected item first, and
    with rows keyed by position the focus stayed on the place, now another item; fixed with
    `getRowId` before part 2 was pushed.
  - The document template dialog on the e2e project: picking a template, «Velg», the folder
    screen's radios, a click on a folder row selecting it and a second clearing it. Found:
    Fluent's DataGrid filled its width by default and `ListGrid` did not, so the click landed on
    the folder's link and opened the folder; every former `DataGridList` table is `justified`
    now. The icon's column then took a share of the width (75 px), fixed with `isResizable: false`.
  - The status report on the e2e project: both tables fill the section (958 of 958 px), the
    headers plain, the notes wrapping.
  - The timeline list on the e2e project: the header «Tidslinjeinnhold» with the search box and
    the commands, the search, a header's sort, the column menu (both sorts, «Endre
    kolonnebredde»), the filter panel («Ingen filtre tilgjengelig» with one row).
  - The project list's list view on the test hub: 47 rows by title, the named headers sorting, the
    logo's and the menu's headers plain, a quick menu in every row. The list's fixed 996 px
    reaching into the web part beside it is as the deployed version has it.
- Not verified: a locked row in the browser (the test hub's templates require nothing); a deletion
  from the timeline list in the browser (Jest covers the question and the refetch); the e2e flows
  `timeline-list`, `document-template-dialog`, `document-template-copy` and `status-report`, which
  run after a test-channel deployment, their selectors moved to `ListGrid`'s markup.
- CI: parts 1 and 2 green (runs 49555355531 and 49563740512). Parts 3 to 5 (run 49568482665)
  failed in ProjectWebParts on two dialog tests that pass locally and passed in both runs before,
  neither touching what the slice changed: the dynamic list's deletion test, whose confirmation
  dialog Fluent's modalizer kept hidden for a moment after the one before it, now waits until the
  dialog's button can be reached; and `ProjectInformationPanel`'s focus test, a load flake since
  slice 6. The fix (`e13b0a613`, run 49572300644) passed ProjectWebParts and failed in
  PortfolioWebParts, which the first failure had held back: the project list's search
  announcement comes 500 ms after the last key, and CI ran the file almost five times slower than
  a laptop (46 s against 10), past the test's 2 s wait. The seven tests that wait for an
  announcement wait 10 s now, with the rule in the testing skill (`c8d8b2aa1`, after the front
  page's search box fix `c9fff52b7`); run 49579054962 green, in 28 minutes.

### The front page's project list (D54, 2026-12-15)

Asked by the user beside slice 13: the search box over the front page's projects takes all the
width there is, and the list streamlined further (D54).

- `c9fff52b7`: the search box had `width: inherit`, which takes only `auto` from a flex item, so
  it stayed 227 px wide on every width under a row capped at 1024 px. It fills the row beside the
  toolbar now; the hub's smoke test holds it.
- `d7c32234c`: the search box and the toolbar are `ListHeader`, which gained `embedded` (no
  padding or background of its own, flush with the tabs and the cards); `Commands` renders it
  and its stylesheet is gone. The list view fills the web part, where it had 996 px, and scrolls
  sideways where its columns do not fit. The cards share a row between as many as fit at 240 px
  (`ProjectList/cardLayout.ts`), where each had 240 px in at most 1024, by a count without the
  gaps; the card's sizes are reckoned from `--pp-project-card-width`, so the project card web
  part keeps 240 px. The search box is named «Søk...» while the projects load, where it had no
  name. The smoke test holds the cards to the search row.
- Verified locally: `ListHeader`'s 9 tests, and the project list's, the cards' and the project
  card web part's 10 files, `cardLayout` among them.
- Browser round with the local bundle on the test hub's front page, writing nothing: at 1920,
  1440, 1100, 760 and 400 px the search box, the tabs and the cards start at the web part's edge;
  the cards are 282, 304, 303, 338 and 328 px, four to one on a row, and the row ends 4 to 6 px
  before the search row; at 400 px the toolbar goes under the search box. The list view fills
  1172 and 946 px, and scrolls sideways inside the web part at 760 and 400 (816 px of columns).
  No page errors.
- Not verified: the project card web part in the browser (Jest covers it); the smoke test runs
  after a test-channel deployment, and fails on the deployed front page until then.
- CI: run 49585454271 green, in 26 minutes.

### Slice 14: the column menu, the two panels, the cells and the export, shared (2026-12-16)

Before the slice the user decided D55 to D58 (2026-12-16): the column menu and the two panels in
the shared library, the menu for every list with its commands chosen by the web part (changing
P21); «Vis/skjul kolonner» in both overviews' column menus; empty cells blank in every list (with
P22); one export function.

- Part 1 (`5a682ef86`): `ListGridColumnMenu` is every list's column menu. A list chooses its
  commands by what it passes: the overviews their own orders, grouping and column settings
  (`canManage`, `locked`, `disabledReason`, `isAddColumn`) from a small hook over their
  reducers; the dynamic list, the timeline list and the idea overview sorting and width. The sort
  is named by the column's type (`getSortLabels`), and the menu checks the list's sort and
  grouping from the items, where the overviews' menus checked only the last choice made in them.
  `renderMenuItem` moved to the library and gives a submenu a `MenuList` of its own. The portfolio
  overview's column settings got «Vis eller skjul kolonner» (D56), under the add column's rule:
  the column menu offered adding a column in a program view, and the aggregated overview's showing
  or hiding was open to those who cannot change columns. Nine texts moved to the library.
- Parts 2 and 3 (`0a4ec6087`): `ColumnFormPanel` and `ViewFormPanel` in the library, each overview
  passing its list through a hook (`IColumnFormList`, `IViewFormList`: the writing of a column or
  view, the fields its rows add, its texts); the writing and its tests stay with each overview,
  the panels' own tests moved with them. No theme provider inside the panels; the width limits
  alike in both lists (a minimum width up to the default width, which goes to 1000); the column
  panel's search property message, which it never showed, gone. `columnIdentity` moved to the
  library; 64 texts added there, 45 taken out of PortfolioWebParts.
- Part 4 (`b7b5911bf`): one cell renderer (`renderItemColumn(item, column, options)`, P22): the hub's
  lists add their cell types and their title cell (`PORTFOLIO_CELLS`), `ConfigColumn` moved to the
  library, and an empty value is an empty cell in every list (D57); the view of one item keeps its
  «-» for a field without a value.
- Part 5 (`228ee97c3`): `useListExcelExport`, the lists' one export (D58); each list's
  `useExcelExport` only builds its options, and the lists' export tests stand as they were.
- Verified locally after parts 4 and 5: the library's 137 test files and 15 runtime tests
  (coverage 83.54 / 85.55 / 73.06 / 83.54 against 78 / 82 / 61 / 78), PortfolioWebParts' 70 (85.18 /
  85.16 / 83.36 / 85.18 against 67 / 78 / 56 / 67), ProjectWebParts' 74 (73.22 / 74.94 / 71.75 /
  73.22 against 60 / 72 / 58 / 60); `validate-loc` with nothing missing in either solution after
  each move of texts.
- Browser round with the local bundles on the test hub, writing nothing:
  - Part 1, the e2e user's session: both overviews' column menus name the sort by the column's
    type («A til Å» on «Tittel», «Minste til største» on «Prosjektnummer», rendered as a number)
    and check it after a sort; «Kolonneinnstillinger» is a menu now, with «Rediger», «Vis eller
    skjul kolonner» and «Legg til kolonne», and ArrowDown moves in it, where the deployed version
    stayed on «Rediger»; «Egendefinert sortering» shows «Logisk rekkefølge»; the add column's own
    menu.
  - Parts 2 and 3, the user's Chrome, as the e2e user cannot change columns: both overviews'
    column and view panels opened, read and closed with «Avbryt». The portfolio overview's has the
    pages, «Presiser» and «Grupperbar»; the aggregated overview's the sort order kept, «Oppdater
    visningsmodus globalt» and the category, read-only. The view panels: a default view's sort
    order disabled and the warning, as the test hub has four views marked as default (1, 6, 7
    and 12); the personal view hidden for it; the data source's category and level read-only.
    One provider in each panel, none of their own.
  - Part 4: the portfolio overview's first rows have the same cells as deployed (the title cell's
    link and button, tags, the phase's icon, people, the status report strip, empty cells empty);
    the dynamic list leaves «Prosjektnummer» empty where the deployed one shows «-», and its column
    menu checks «A til Å» on «Tittel» and names «Endret» «Eldste til nyeste».
- Not verified: an export in the browser (a download; the hub's smoke test exports after a
  test-channel deployment); a save or a delete in the panels (they write to the hub; the
  overviews' tests cover what reaches it); the e2e flows `column-header-menu`,
  `edit-view-columns-drag`, `edit-view-columns-header`, `portfolio-overview-column` and
  `portfolio-overview-title-button`, which run after a test-channel deployment.
- CI: part 1 green (run 49762195142, in 19 minutes), parts 2 and 3 green (run 49767045027, in 26
  minutes), parts 4 and 5 green (run 49771947812, in 17 minutes).

### The UU round and the roles (2026-12-16 and 17)

At the user's word («Ja, ta runden»), the last browser round before the pull request: the
pp365-a11y audit of the new module, and the flow as a member and a visitor, which the definition of
done asks for. With the local bundle on `IdemodulTestNy`.

- The audit, as the e2e user (the tenant's admin, so a processor and a site admin):
  - axe in the browser found nothing on the start page, the process picker, «Alle ideer», «Mine
    ideer», «Til anbefaling», the idea page and the settings; `tests/local/idea-module.spec.ts`
    passed 2 of 2 with its axe scans of the form, both step dialogs, the scoring drawer and the
    project data form.
  - Keyboard: the menu and the toolbar move with the arrow keys, the table is one stop with the
    arrows inside; Escape closes the scoring drawer, both step dialogs, the edit form, the delete
    confirmation and the register form, each giving the focus back to what opened it. The focus
    rings, looked at: Fluent's dark border on buttons, the underline on fields, the double
    underline on links.
  - Visual: nothing scrolls sideways at 320 px or at 200 % (640 px), 1.4.12's text spacing cuts no
    text (the settings' two text areas scroll, as text areas do), and a contrast theme shows the
    current phase and the menu's current entry.
  - The search tells its count once typing stops (Chromium's `ariaNotify`); with no ideas left the
    empty message and the count are both read.
  - Forms: every field has its label and hint, the required ones marked; «Registrer» waits with its
    reason, as the shared `CustomEditPanel` does. A required field left empty shows no error of its
    own: the shared panel's way, noted in its row in `tilgjengelighet.md`, not changed here.
  - Screen reader: not run. The accessibility tree was read in Chromium (names, roles, states);
    VoiceOver or NVDA is left to a person.
- Found and fixed (WCAG 2.4.3): a view or an idea opened from a link that leaves the page sent the
  focus to the page's start: a start page card, a title in the table, the menu's «Start», and the
  browser's back from an idea. The module now uses the shared `useNavigationFocus`, which gained
  `onlyWhenLost` (the focus moves only when the element that had it left the page, so the menu's
  links keep it and a page load moves nothing), `folderFocusSelector`, and an item closed with its
  folder going by the folder. The idea's title, the menu's current view (its button beside the
  content while the menu is closed) and the start page's heading take the focus; the table's link
  and the start page card take it back. Tried in the browser, wide and at 320 px, and held by the
  module's test and the hook's.
- Found and fixed: the shared `Toolbar` drew an empty toolbar for far items it had none of, which a
  screen reader reads as a toolbar; every list had one.
- The roles, in the user's Chrome as a test user of the tenant who is neither site admin nor
  processor (the round's first test user was not in the browser's accounts; this one was):
  - As a member (the hub's members group holds everyone but external users): the start page
    without the queues and the settings; «UU medlem 17.12» registered with the keyboard, the
    receipt, «Se idéen» (the focus on the title), edited and saved (the toast, the focus back on
    «Rediger»); another's idea without actions; the table without the score's buttons. «Slett» is
    for processors only, as built.
  - As a visitor: for the round, everyone but external users out of the members group and the test
    user in the visitors group, which gave Read on the site and «Bidra» on «Ideer» (D30). The same
    steps with «UU besøkende 17.12», all with the keyboard, and an idea with project data read
    without actions or errors. Both groups were put back the same day, and the test user's
    permissions read back as before; the user's Chrome signed in again as before.
  - Kept as test data until the user says delete: «UU medlem 17.12» and «UU besøkende 17.12» on
    `IdemodulTestNy`.
- Noted, not changed: the idea page shows an empty note field blank and other empty fields «-», as
  the shared renderer did before slice 14; the receipt panel opens on its close button, the
  skill's exception for panels.
- Verified locally: the library's 137 test files and 15 runtime tests (coverage 83.56 / 85.59 /
  73.11 / 83.56), PortfolioWebParts' 70 (85.23 / 85.23 / 83.38 / 85.23), ProjectWebParts' 74
  (73.22 / 74.94 / 71.75 / 73.22) and ProgramWebParts' 14 (51.69 / 84.31 / 82.66 / 51.69), every
  floor kept; ESLint clean on the changed files.
- CI: the fix (`0effd04ea`) green in run 50031796467, in 26 minutes.

### releases/1.16 merged in (2026-12-17)

At the user's word («Ja, slå inn»), before the pull request: the twelve commits on `releases/1.16`
since the branch was cut, merged in as `ecb7fcd4a`.

- The conflicts: the changelog, the test overview and two skills kept both sides (the changelog's
  two «Merk» sections made one); DataGridList's types stay deleted, as 1.16 changed only a comment
  there.
- #1807 («Venter på oppsett» in `Mine prosjekter`) had changed the project list's columns for
  `DataGridList`, which the list left in slice 13. Carried over to the shared table: the phase
  column says that the site awaits the setup, such a site has no quick links, and it sorts ahead of
  the projects by any column (`useList`'s `compareFor`), with a test. #1807's test of the sort
  buttons expected the two fields not to sort; on the shared table they sort by their tags' text
  (slice 13), and the test now says so. The card of a site that awaits the setup had a fixed
  240 px; it takes the width the list gives every card now, as a project's card does.
- Verified: `rush rebuild` of every project green (3 046 Jest tests, every floor kept),
  `test:tasks` 200 of 200, `validate-loc` with nothing missing, `check-skills`. In the browser,
  with the local bundle on the test hub: in «Mine prosjekter» the site that awaits the setup comes
  first, as wide as the cards beside it (304 px; 4 px taller, as on the deployed 1.16, #1807's own);
  in the list view it is the first row, its phase «Venter på oppsett» and no menu, the other rows
  with theirs.
- CI: the merge (`ecb7fcd4a`) green in run 50039599596, in 27 minutes. The pull request opened as a
  draft the same day, at the user's word: #1828, to `releases/1.16`, which names its overlaps with
  #1825, #1809, #1826 and #1827.

### The walkthrough, first round: the portfolio overview (2026-12-17)

The user asked to go through the lists component by component, served locally, PortfolioWebParts
first, the idea module last on the user's word. D60 to D65 came from the portfolio overview.

- Built: the column menu's alignment (`getMenuListLayout` on the menu and its submenus, D60);
  «Kolonneinnstillinger» in «Handlinger»'s order (D61); «Handlinger» from
  `createColumnActionsMenuItem` over each overview's `getColumnSettings`, which the column menu
  takes too, and the add column, `useAddColumn` and `isAddColumn` gone (D62); `ListGrid`'s
  `groupedBy` (D63); `PersonCard` with `fetchPersonProfile` in the library, in the shared person
  cell (`UserColumn`), with `getPersonSearchProperties` in both overviews' and the program's
  reads (D65). The e2e specs that opened «Vis eller skjul kolonner» and «Legg til kolonne» from
  the add column open them from «Handlinger».
- Found: the overviews' people are `RefinableString50`, `51` and `60`, mapped from
  `ows_GtProjectOwner`, `ows_GtProjectManager` and `ows_GtProjectSupport`, which hold the names
  only; the card opened for nobody until the reads selected `<InternalName>OWSUSER` beside them.
  A cell kept its initials at first, so the list loaded no pictures; the user then asked for them
  (D66), small and lazy.
- Seen by the user in the browser on the test hub: the menu, «Handlinger», the tag and the card.
- Found by the user after: a card that opened beside the person (Benjamin Dover's, placed
  `left` with no room below) scrolled sideways. Its arrow stands 9px outside the surface, and the
  surface scrolled (`overflow-y: auto`, which makes the other axis scroll too), so the arrow made
  it 347px wide in a 338px box; below a person the same rule cut the arrow off. The surface lets
  the arrow show and the card scrolls in a box of its own; measured again in the browser: no
  sideways scroll, the content 306 by 228px in its box, the arrow showing.
- The project list next (D65): the card opens from the list view's people and from the project
  cards' pictures (also in the project card web part), by the address the data adapter now keeps
  beside the picture (`ProjectListPerson`); a person without one keeps the picture named by role
  and name, as before. The pictures are the small size, loaded lazily, as in the other lists
  (D66), where the large one came with every card. Seen in the browser on the test hub's front
  page: the card from a project card, no sideways scroll.
- Found by the user on the front page: two cards a row, the third drawn over the first of the
  row under it. The list of cards scrolls (at most 880 px high) and a scroll bar that takes room
  (Windows, macOS with a mouse) took its 15 to 17 px from the rows, which the layout did not
  reckon with, so the last card of a row wrapped onto the next. The layout takes the scroll bar's
  width where the list scrolls (`getScrollbarWidth`), a row no longer wraps, and a row holds at
  most four cards (D68). Measured with 17 px scroll bars forced on: four cards of 244 px in a
  1039 px web part, rows apart.
- The user's next round on the list view (2026-12-18): the title as the overview's (D70), `+n` in
  view at any width (D71), and grouping by `Tjenesteområde` and `Prosjekttype` put every project
  under «Ikke satt». A term field comes from the hub as an empty list, its labels in `<field>Text`;
  the cell fell back to the text field, but the sort and the grouping read `data[field] ||
  data[fieldText]`, where the empty list counts as a value and reads as no text, so the sort by
  those columns did nothing either. One reader for all three (`getFieldTags`). Seen in the browser:
  «Prosjekttype: Anlegg, Bygg (1)» and the like; the title's button opening «Agder 2025»'s
  information and the focus back on it after Escape (real keys); `+1` inside a 116 px column, the
  tag beside it at 48 px ending in «…».
- The phase as a tag in the list view (D72, 2026-12-18): `OverflowTagMenu` with the portfolio
  overview's phase icon, and «Venter på oppsett» with the awaiting-setup card's clock. The tag
  «Venter på oppsett» needs 128 px, and at the column's old 100-150 px the fitted list gave it
  124: the column prefers 160. Seen in the browser at the web part's 1172 px: the column 147 px,
  no phase tag cut off.
- The cards' sort button before the view mode button (D73): seen in the browser, the view mode
  button's right edge at 1285 px with the cards and with the list.
- ProjectWebParts' walkthrough started (2026-12-18), after the project list was pushed as
  `87ce6a1f6` (a full rebuild green: one test had read the new setup link's empty text as a
  title, fixed first). Served on the test channel: the dynamic list on `DynList.aspx` and
  `PR1808TestA/SitePages/DynListTest.aspx`, the timeline list and the status report on
  `FrisbeegolfbaneiGrimstad2025`, the only project with both timeline content and reports.
  Found and left to the user: the status report's tables have no name (they could take their
  section's). D75 the user's first point. The column menu's Jest stand-in went into the harness
  (`pp365-jest-config/lib/columnMenuStandIn.js`), from the project list's own copy, for the two
  lists' tests too.
- «Fullfør oppsett» in the list view (D74), 32 by 32 px as the quick menu's button. Its tooltip was
  made but hidden: Fluent took it as escaped from the cell, which clips its content (the trap the
  person cells met). Placed against a stand-in for the button, it shows; so does the quick menu's
  in the same column, hidden there the same way since the list view had the menu. The cards' quick
  menu, its tooltip and Escape back to the button checked again.
- The list view got the column menu and grouping (D69): seen in the browser, «A til Å», «Å til A»,
  «Grupper etter Fase» and «Endre kolonnebredde»; grouped by phase into «Fase: Avslutte (2)» …
  «Fase: Ikke satt (33)», the header's tag and description in place.
- ProjectExtensions' walkthrough done (2026-12-22): the document template dialog and the project
  setup (D78 to D83), a full rebuild green, pushed as `cbdf839a2`. ProgramWebParts is next. A
  setup run with edited project data has not been tried on a tenant.

### releases/1.16 merged in again (2026-12-22)

Eleven commits since the last time: 1.15.1 with its version stamps, `sp-js-provisioning` 1.6.2, the
benefit overview on pages from before 1.14, the menu item «Nytteoversikt», the benefit names on
upgrade and the front page search box. Ten files conflicted. Decided in them:

- The three idea commands' manifests and the project list's `Commands.module.scss` stay deleted:
  upstream changed only the version in the first, and the search box's width in the last, which
  the shared `ListHeader` has already.
- The program's data adapter takes upstream's `isBenefitOverviewCategory` and keeps the person
  card's search properties. `PostInstallUpgrade.ps1` keeps both its last steps.
- The changelog is upstream's, with only what this branch adds under 1.16.0: what 1.15.1 released
  left the section, and so did the search box's line, which 1.15.1 has.
- The browser test keeps this branch's version, which checks the cards too.
- Verified: `rush rebuild` of every project green (3 165 Jest tests, every floor kept),
  `test:tasks` 223 of 223, `validate-loc` with nothing missing, `check-skills`.

### ProgramWebParts' walkthrough (from 2026-12-22)

Served on the test channel, on the program `NysvmmehalliGrimstad` (30 sub-areas, the browser
suite's own): `ProgramOversikt.aspx`, the five aggregated pages, `ProgramTidslinje.aspx` and
`Admin.aspx`. The solution's own code hardly changed: the overviews and the timeline render
PortfolioWebParts' and the shared library's components, and got the column menu, «Handlinger», the
person card and the shared table through them.

- Found and fixed: the aggregated overview's column menu had no «Endre kolonnebredde», on the hub
  and in programs. Its reducer copied the menu's column and anchor and dropped the resize command,
  so the keyboard had no way to a column's width (WCAG 2.1.1). It now keeps the menu whole, as the
  portfolio overview's does. Tried on `ProgramLeveranser.aspx`: 336 to 396 px with the arrow key.
- The program administration's list and its add dialog, the one list without the column menu, got
  it at the user's word (**D84**, 2026-12-22): a click or a right click on a header sorts both ways,
  takes the sort away when it is chosen again (back to the title's order) and changes a column's
  width. No grouping, as the groups are the hubs'. The list sorts with the shared
  `useListGridSort`; `projectRows.ts` keeps the search and the groups. The browser suite's test
  that a right click opened nothing now opens the menu and sorts with it. Tried in the page and in
  the dialog, and with the keyboard in the dialog: Escape closes the menu, not the dialog, and the
  focus goes back to the header.
- The pull request's first build after the merge failed on one test of the dynamic list's
  deletion, the second time CI met it: the test asked for a button Fluent held hidden for a
  moment. It no longer asks whether the button can be reached, which is the library's own test.

### The idea module's walkthrough (from 2026-12-23)

Served on the main channel, on `IdemodulTestNy`, as its administrator: the start page, the
overview, an idea's page, the project data form, the scoring drawer and the settings.

- Changed: D85 to D90. «Rediger prosjektdata» on «S7 Delebiler» shows 16 fields, those of
  «Prosjekt». Grouped by the reporter, the decision and the priority, with the groups' counts right.
- At first every «Grupper etter» in the overview was grey: the shared list read gives a column its
  field type but not whether it can be grouped by, which the dynamic list adds itself. The unit
  tests had set the mark by hand and saw nothing; they now give the columns as the read does.
- Measured with the menu open: the overview 1158 px wide where it had 1078, and the search box and
  the column headers in place with the rows scrolled 290 px sideways and to the end.
- The descriptions were put on `IdemodulTestNy` with a script outside the repository, which reads
  the resource file and writes only descriptions that differ (41, Idékonfigurasjon's text field
  included; site columns and lists). `IdemodulTestOppgradert` has the old ones until its next
  upgrade. Pushing the site columns took the requirement off the five registration fields in the
  list's content type, as the upgrade's field handler does (slice 3's finding 1); the script does
  not run the content type handler, which puts it back in an upgrade, so it was set back by hand.
  Compared with the untouched hub afterwards: the two lists' fields and field links are the same.
- The settings measured at four widths of the page: two columns at 1920 and 1024 px, one at 768 and
  375, nothing past the edge. The form for a new idea shows the signed-in user as the reporter.
- The user asked what a field added to the content type or the list does. As built: it is read, and
  shows in the overview (with search, filters, the column menu and the export) once it is in the
  list's default view (D27). The form and the idea's page show the module's own fields only, by
  name (`ideaFlow.ts`), and the check of the list tells of missing fields, not of new ones. A
  required one is not asked for, and the idea is saved without it: SharePoint's REST took an idea
  with a title only on `IdemodulTestNy`, though the content type requires five more fields (the row
  is in the recycle bin). Open: whether the form and the idea's page should show such fields.
- A hub set up before slice 7's texts keeps the recommendation dialog's old one, which tells of an
  item in «Idébehandlingslisten»: the row in Idékonfigurasjon is never overwritten. An
  administrator changes it in the settings. Open: whether the move script should.
- The nine ideas on `IdemodulTestNy` were filled in with content that fits each one's step
  (2026-12-23, the user), 111 empty fields; steps, scores and titles as they were. The first real
  texts showed two things: D90, and that the shared item view ran a text's lines together, so a
  numbered list read as one paragraph. `ListItemView` keeps the line breaks now, in the dynamic
  list's item view too.
- Slice 17, the start page from the user's design proposal (D91 to D94, 2026-12-23), built in one
  go:
  - The links to a view or an idea come from one hook (`useLinkTo`), which the overview uses too.
    The page «processes» is gone from the module's state, and without a choice on the device
    `resolveLocation` takes the first process whose ideas are moved, else the first.
  - Two new test files, `IdeaStartPage.test.tsx` and `IdeaOverview.test.tsx`: with the start page's
    new tests, `IdeaModule.test.tsx` again ran its coverage data past what a string can hold (slice
    8's finding), its tests green.
  - Seen on `IdemodulTestNy` at 1920, 1680, 1280, 1024, 768 and 375 px with nothing past the page's
    edge: the two parts side by side from 1280 up, under each other below; at 375 the table of the
    latest ideas scrolls sideways in its frame. The numbers were 7, 9, 4, 1, 2 and 1. An idea opened
    from «Mine siste ideer», the browser's back gave its link the focus again, and Escape in the
    form gave it to «Registrer ny idé».
  - Changed after seeing it: the queues and the latest ideas in line with the cards above, and the
    date's column wider, since it was cut short at 1280 px.
  - «S9 Testprosess» has no list that can be read and the browser's user is an administrator, so two
    answers were changed in the browser on their way to the module, nothing in SharePoint: the second
    process given the first one's list, which showed the dropdown and «Ny idé i «S9 Testprosess»»,
    and the user's permissions without the processors' right, which showed the page without the
    queues. Not seen signed in as such a user.
  - All of PortfolioWebParts' tests green (642), the coverage well over its floors, `validate-loc`
    without a missing key.
- D95, `columns` on the shared `CustomEditPanel` (2026-12-23), one by default. Tried in the new
  idea's form, «Rediger» and «Rediger prosjektdata» on `IdemodulTestNy`: two columns from 940 px
  down to 560, one at 375 and 320 px, nothing past the edge. A short field beside a tall one
  («Tittel» beside «Bakgrunn») left room under it, since the fields keep the form's order row by
  row. Taken out of the forms again the same day, at the user's word; the property and its test stay.
- D96, `GrowingTextarea` (2026-12-23): in place of eight uses of Fluent's `Textarea` in three
  solutions, the form's `Note` among them. The height is CSS (`field-sizing: content`, in every
  browser since June 2026: Chrome 123, Safari 26.2, Firefox 152); an older one keeps the least height
  and scrolls.
  - Seen on `IdemodulTestNy`: 52 px closed, 72 px once clicked, 132 px with six lines of text, 412 px
    at thirty, and back to 72 when the text was cut; the corner dragged down to 577 px and up to 52;
    a click from one open field to the next lands. The same in «Rediger», «Vurder idé», «Sett
    anbefaling» and the settings. Nothing was saved. Not seen in the other solutions' forms, whose
    tests are green.
  - On that hub the 39 site columns, and the 15 of them in «Ideer» and Prosjektdata, were set to
    three lines by script. Writing a list's column took «required» off four of the five links in the
    list's «Idé» (slice 3's finding 1 is the same thing on a push); set back at once. An upgrade
    ends right, since the content type is written after the columns.
  - Existing projects' own lists keep the number they have, 6 where none was given: the upgrade
    writes the hub's columns only.
  - Closing as the focus leaves (the same day) waits for the click that took it to be over: closed as
    the button goes down, the field under it moves up, the button comes up on something else, and
    the browser sends no click. Seen on `IdemodulTestNy`: from field to field with the mouse and
    with Tab, the one left at 52 px and the next at 72; a field dragged to 329 px back to the 112 its
    five lines need; «Avbryt» right under a comment field dragged to 169 px closed the dialog on the
    first click. A corner dragged on a field not in use gave it no focus, and its height stayed: the
    field takes the focus as the corner is let go.
  - The height glides both ways (the same day, the user found the jump abrupt): 250 ms with Fluent's
    `curveEasyEase`, measured before and after the render and played with the element's `animate`,
    since a CSS transition to or from `auto` (a dragged height let go) works only in Chromium.
    Nothing moves under `prefers-reduced-motion`. Seen on `IdemodulTestNy` frame by frame: 52 to 72
    and back in even steps, 471 to 52 after a dragged corner. From field to field one closes as the
    next opens, so what lies under both stays where it is.
- D97, «Tilbake» and the kept overview (2026-12-23), after the user opened an idea from a filtered
  overview and came back to an unfiltered one: the module drew either the idea or the overview, so
  opening one threw the other away.
  - With both drawn, the focus had to be told what is out of reach: `useNavigationFocus` and
    `focusMarked` pass over what lies in an `inert` part, or a row behind the idea would take it.
  - Seen on `IdemodulTestNy`: a search, the grouping by phase with one group closed, a sorted Score, a
    column dragged from 176 to 262 px and 60 px scrolled sideways were the same after «Tilbake» and
    after «Alle ideer» in the menu, by way of another idea; the focus was on the idea left. «Tilbake
    til startsiden» from «Mine siste ideer», and a queue's own overview. The part behind adds
    nothing to the page's scroll, and nothing goes past the edge at 320 px. Nothing was saved.
  - Rejected ideas (the user asked): they had no phase of their own (D36) and stayed in the phase
    they reached, and one rejected in the decision without a full scoring stood in «Til vurdering».
    D98 is the answer.
- D98 to D101, the overview (2026-12-23), built and tried together.
  - `getIdeaStage` says where an idea is shown, `getIdeaPhase` still what may be done with it. The
    column «Fase» is no field: `withPhase` puts the phase's name on the rows, so the search, the
    filters, the grouping and the Excel export read it as a field's (`phaseColumn.ts`, shared with
    «Mine siste ideer», as `PhaseTag` is).
  - Shared: `ListMenuItem.setAttributes` puts data attributes on a toolbar button. The receipt
    replaces the form, so Fluent has no button to give the focus back to; the module finds it by its
    mark, as on the start page.
  - Seen on `IdemodulTestNy` at 1680 px with the menu open: the table is 1584 px in a box of 1327,
    and what lies outside is Idéeier and Beslutning. The column menu, the sort and the grouping by
    phase, the filter panel, the form opened and closed with the focus back on the button, an empty
    queue, and nothing past the edge at 1024 and 320 px.
  - No test idea is rejected, so «Avvist» was seen by changing two ideas in the answer the page got,
    in the browser alone: the menu, the column, the sort, the groups, the filter, the phase bar, and
    the queues' counts without them. Nothing was saved.
- D102 to D106, how the columns look (2026-12-23). `PriorityLabel` replaces `PriorityBadge`,
  `StatusTag` is new and `PhaseTag` stands on it.
  - Measured on `IdemodulTestNy`: the phases' text 4.8:1 or more on its tag, the priorities' icons
    4.5:1 or more on white. The cells' texts stand within 3 px of each other in a row.
  - The grouping button was first made to shrink (`makeShrinkable`). Beside the open menu on a page
    of 640 px that squeezed the title to a letter a line: the shared header wraps such a toolbar only
    under a page of 480 px, and the overview is narrower than the page. It wraps as the dynamic
    list's instead: from 1280 to 320 px the title keeps its line and nothing goes past the edge.
- D107, the people's pictures (2026-12-23), in `transformListItem`: `<InternalName>OWSUSER` beside a
  person field's names, and `internalName` on the read's columns, which `UserColumn` looks it up by.
  - Several people were joined by a comma, which the cell read as one person; they are joined by a
    semicolon, as terms are. The filter offered each part of such a value and then matched only the
    whole, so a choice kept no row that held several terms: `splitFilterValue` now serves both.
  - Tried on `IdemodulTestNy` (overview, card, filter panel, idea page) and in the dynamic list on
    `pp365-test`. No row there held several people: Jest alone covers those.
  - The status report's sections read their rows as text and show a person as the name alone.
- D108 to D111, the idea page (2026-12-23): `IdeaStatus`, `IdeaPager` and `IdeaMoreActions` are new.
  - The overview hands its order to the module's context as an idea opens over it, before the page is
    drawn. At either end the button stays, disabled and with the focus; a turn of the page is
    announced («S5 Kantine, idé 4 av 9»), and the focus stays on the button.
  - Fluent's filled `HourglassHalf` is the sand alone, a small triangle without the glass, so a
    consideration has `PauseCircle`, new in the shared icon catalog.
  - Tried on `IdemodulTestNy`: all nine ideas in the order of an overview grouped by priority, a link
    into a queue, «Slett» opened and cancelled with the focus back on the three dots, 1024 and 320 px.
    The status icons stand at 4.8:1 or more on their background, the texts at 14:1. Nothing was
    saved. No test idea is rejected, so the red status is covered by Jest alone.
- D112, the score's criteria (2026-12-23): `ScoreDetails` in a Fluent tooltip on `ScoreCell`.
  - The pattern is the matrix element's: the tooltip is `inaccessible` and a hidden text describes
    the score, since a description would keep a portal in the page for each row. It is placed
    against a stand-in, as the person cell's, or Fluent hides it as escaped from the cell.
  - For who does not process ideas the score is text and takes the focus, as an `img` named «Score:
    23». `readScoring` gives the overview and the idea page's «Vurdering» the same numbers.
  - Tried on `IdemodulTestNy` as a processor: the pointer, the arrow keys from score to score,
    Escape, the drawer opened and closed with the focus back, and 320 px, where it lies below.
    Nothing was saved. The text variant is covered by Jest alone. An open tooltip took jsdom 27 s,
    so the tests read the content and the description, not the opening.
  - The idea page's menu «Flere handlinger» (D110) took jsdom over 30 s to open in the full build,
    past the tests' limit, though it passed alone: `fluentWithMenuStandIn` in the module's
    `standIns.ts` stands in for Fluent's menu there. Opening it was tried in the browser.
- D96, the code fields and long words (2026-12-23, made in a session of its own and taken in here):
  - `CollectionCodeField` in shared-library is `GrowingTextarea` in a cell of PnP's
    `PropertyFieldCollectionData`, for the three JSON fields of the project list's tabs and the
    iframe content of the dynamic list's actions. `renderThemedPanelBody` gives PnP's panel the theme.
  - A word without a space, such as a link, made the field as wide as the word, past the edge of its
    form, in every form. `min-width: 0` lets it break inside the field.
  - Both panels were tried in the browser on the test hub.
- releases/1.16 merged in a third time (2026-12-23), with three commits of its own: the page
  Konfigurasjon regrouped (#1820), a hidden template on a site locked to it (#1830) and the documents
  view after a phase change. The changelog and the template skill keep both sides' lines. The page is
  the release branch's, with D29's links under «Idémodul» and Prosjektdata after Tidslinjeinnhold.
  Verified: `rush rebuild` of every project green (3 243 Jest tests, every floor kept), `test:tasks`
  259 of 259, `validate-loc` with nothing missing. The merged page is not yet tried on a hub.
