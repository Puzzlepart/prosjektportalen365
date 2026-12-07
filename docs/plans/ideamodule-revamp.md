# Idea module revamp: one idea list, the whole flow in the module, a start page and scoring

Status: proposed and decided 2026-12-07. The user stated the requirements R1 to R6 and confirmed
the decisions D1 to D21 that day, D14 to D21 in a round on the open points. P1 to P17 are the
design proposed on top of them and are not confirmed, except P2 and P9, which became D17 and D16.
One point is open (O9), and one has to be tried on the test tenant (V1). Nothing is built yet.
Branch: `feat/ideamodule-revamp`, cut from `releases/1.16` (`2a6f5efe1`). Target: 1.16.0. The old
flow is removed in the version after 1.16 (D8).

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
- moves the generic parts of the dynamic list web part to the shared library, so both build on
  them (R6);
- gives existing installations a script that moves their ideas when the customer is ready (D2).

No new SharePoint field is added. The work adds one content type and one list.

## Goal and non-goals

Goal: from 1.16.0 a fresh installation has one idea list and no idea list commands, and every
step of the idea flow is done in the Idémodul: register, edit, recommend, score, decide and create
project data. An upgraded installation keeps working as in 1.15 until an administrator runs the
move script, and after it works like a fresh one.

Non-goals:
- per-processor scores and averages (D9);
- weighting of the scoring criteria (all five count the same today);
- editing the priority limits or names in the settings (D11, D13);
- recording who scored and when, beyond SharePoint's version history;
- creating a further idea list from the module or by script (D6);
- merging the dynamic list's own table with another table (a separate task, see D14);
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
  remembered. With one process there is no picker.
- **D8. The old flow ships through 1.16** and is removed in the next version: the old lists and
  the three list command sets keep working on upgraded hubs until the ideas are moved.
- **D9. One shared score per idea,** as today.
- **D10. Everyone who sees the idea sees its score and priority.**
- **D11. The priority limits stay fixed** (over 22, 16 and 8). They are not editable in the
  settings in this round. The module reads them from the list and shows what SharePoint computes.
- **D12. A partly scored idea shows «Ikke satt»** until all five criteria are set. The formula in
  the list changes, so partly scored ideas at customers change priority on upgrade.
- **D13. The priority names stay Norwegian** on English installations too.

### Confirmed by the user on 2026-12-07, the round on the open points

- **D14. The overview builds on `ListGrid`, moved to the shared library** (was O1). The dynamic
  list keeps its own `ListView`.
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
  change the list.
- **D19. The reporter edits their own idea until it has a recommendation, and cannot delete it**
  (was O5). The block after the recommendation is in the module, not in the list.
- **D20. «Under vurdering» still waits** (was O6): the queues «Til anbefaling» and «Til
  beslutning» count ideas without a choice and ideas under consideration. An idea leaves the
  queue when it is approved or rejected.
- **D21. The agent builds, tests, commits and pushes each green slice** on this branch (was O8).

### Proposed, not confirmed

- **P1. Content type «Idé».** A new content type with the fields of both old ones (see Data
  model). No new field.
- **P2. The list.** Confirmed as D17.
- **P3. Idékonfigurasjon names the list.** One row per idea process. `GtIdeaRegistrationList`
  holds the title of the one list. A row whose `GtIdeaProcessingList` is also filled is a pair
  that has not been moved. No new field.
- **P4. The seed row turns from `Overwrite` to `Skip`.** Otherwise each upgrade points «Standard»
  at the new, empty list before the move (which also hides the old commands), and wipes what
  administrators save in the settings view.
- **P5. The phase is read from the two fields:** no recommendation is Registrert; an approved
  recommendation is I behandling; an approved decision is Godkjent; «Godkjent og synkronisert» is
  Prosjekt opprettet. This also corrects the phase bar.
- **P6. A processor is whoever the list lets edit every idea,** read from the user's permissions
  on that list, not from the group's name. Processes can then have different processors, and
  owners count as processors too. Depends on V1.
- **P7. Prosjektdata stays** as its own list, bound to the project content type. The lookup
  `GtIdeaProjectData` moves to the new content type, and `updateIdeaData()` looks in every
  configured idea list, new and old. Today it reads only the list titled Idébehandling, so the
  synced status never reaches a customer's further list pairs.
- **P8. The overview reads the list.** Its columns are the list's default view, rendered through
  the shared column registry. The three search data sources leave fresh installations.
- **P9. The settings.** Confirmed as D16.
- **P10. Building blocks to the shared library** (see Shared building blocks), and no import of
  the dynamic list web part into the hub.
- **P11. The start page** shows task cards for everyone and queue cards for processors (see The
  module).
- **P12. The scoring drawer** computes score and priority while the user chooses, reads level
  texts and limits from the list, and requires a comment when the adjustment is not 0.
- **P13. A check per process in the settings** tells an administrator when a hand-made list lacks
  a field or lets everyone edit every idea (D6 makes mistakes likely).
- **P14. The move script** copies only into an empty target, deletes nothing and leaves the old
  lists as an archive (see The move script).
- **P15. The upgrade of the version after 1.16 warns** when a hub still has a pair that is not
  moved.
- **P16. The list command sets are left as they are in 1.16.** No shared logic is built for them;
  they are deleted with their dialogs, strings and tests in the next version.
- **P17. A permission level without delete for those who register.** D19 says the reporter
  cannot delete, and the built-in contribute level allows it. The template creates a second
  level (view, add and edit; no delete) for members and visitors on the idea list. Depends on V1.

### Open, and to be tried

- **O9. The version number after 1.16** that removes the old flow (D8). O1 to O8 are settled as
  D14 to D21.
- **V1. The permission levels, on the test tenant, before slice 3.** Three things to try on a
  list set to «edit own only»: that a user with the built-in edit level cannot edit another
  user's row; that a level of our own with contribute and «override list behaviours» can, and
  cannot change the list (D18); and that a level without delete lets a member or visitor add and
  edit their own row and not delete it (P17). The first is from memory of how SharePoint works
  and is not verified.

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
  with `GtIdeaProcessingList` too is a pair not moved yet (P3).
- Fresh installation: the seed row «Standard» names «Ideer».
- Upgraded installation: the existing «Standard» row is left alone (P4), so it still names the
  pair, the old commands keep working, and the module shows the process as not moved.
- The dialog texts and the choices of the two steps stay in the row's JSON fields. The settings
  view edits them there. The start page's heading and intro are two more keys in `GtDescription`.
- A changed default text no longer reaches existing hubs through the template; it needs an
  upgrade step.

### Permissions

- The list breaks inheritance. Owners get full control. Everyone with access reads all ideas.
- Members and visitors add ideas and edit their own: the list's item-level setting is «edit own
  only», and their level has no delete (D19, P17).
- Processors edit all ideas through a level of their own (D18): contribute plus the right that
  overrides «edit own only», without the right to change the list. The group Idébehandlere gets
  it on «Ideer».
- Both levels are defined on the hub, so a list made by hand can use them.
- This is not field-level security. A user can change the recommendation or decision on their
  own row through SharePoint, as any member can on any row today, and can edit their own idea
  there after it is recommended (D19). The module shows each action only to those it is for.
- A list made by hand (D6) needs the same content type, item-level setting and roles. The guide
  lists them, and the settings view checks them (P13).
- All of this rests on V1.

### The module: views and navigation

- **Start page (R4, P11).** A heading and one sentence, both from the settings. Cards, each a
  real button or link:

  | Card | Shown to | Leads to |
  |---|---|---|
  | Registrer ny idé | Users who can add to the list | The registration panel |
  | Mine ideer (count) | Everyone | The overview, filtered on created by, `GtIdeaReporter` or `GtIdeaOwner` |
  | Alle ideer (count) | Everyone | The overview |
  | Til anbefaling (count) | Processors | Ideas without a recommendation, or under consideration (D20) |
  | Til vurdering (count) | Processors | Ideas in processing without a full score |
  | Til beslutning (count) | Processors | Recommended ideas without a decision, or under consideration (D20) |
  | Klar for prosjektdata (count) | Processors | Approved ideas without project data |

  The counts come from the same list read as the overview. With more than one process the user
  can read, the start page first shows one card per process, and the choice is remembered (D7).
  «Innstillinger» sits in the header, for site administrators.
- **The user's own choice (D15).** The start page has a switch to open straight in the overview
  from then on. The navigation keeps a «Start» entry, so the user gets back and can turn it on
  again. This choice and the chosen process (D7) are kept in the browser's local storage, per
  hub and device; nothing about them is stored in SharePoint.
- **Overview.** `ListGrid` from the shared library (D14) with search, filters, Excel export and
  grouping by phase or priority. Columns from the list's default view (P8), plus Score and
  Prioritet (see Scoring).
- **Idea page.** A phase bar from P5, the idea's fields through the shared item view, the section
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
- «Opprett prosjektdata» adds the Prosjektdata row, links it, and opens it for editing. The retry
  rule of the command set is kept: a row created but not linked is linked on the next try, not
  created again.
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

### Templates, install and upgrade

| | Fresh installation | Upgrade |
|---|---|---|
| Content type «Idé» and list «Ideer» | Created | Created, empty |
| The two permission levels (D18, P17) | Created | Created |
| Old lists, content types, linking fields | Not created | Left as they are |
| Three list custom actions | Not added | Left; removed by the move script |
| Idékonfigurasjon «Standard» | Names «Ideer» | Left as it is (P4) |
| Search data sources for ideas | Not added | Left |
| Priority formula (D12) | Written | Written, on old and new lists |
| Idémodul page | The new web part properties | Overwritten with them (the page has `Overwrite="true"`) |
| Konfigurasjon page | Links to the new list | Overwritten, so the links to the old lists go |

To check in the test-channel upgrade: that the template leaves the old lists, content types,
fields and custom actions on an existing hub, and that a hub with `GtRegistratedIdea` in use is
unaffected by the field leaving the template.

### The move script

`Install/Scripts/Move-IdeasToIdeaList.ps1`, run by an administrator against one hub.

- For each Idékonfigurasjon row that is a pair: each registration row becomes one row in the
  target list, with the values of its processing row (found through `GtRegistratedIdea`) on the
  same row.
- Keeps created, created by, modified and modified by. Copies the `GtIdeaProjectData` lookup as
  it is, since Prosjektdata does not move.
- Copies every column that exists with the same internal name in the target, the customer's own
  included, and reports the columns the target lacks before it copies anything.
- Runs only against an empty target, so a second run cannot duplicate. Writes a log of old id to
  new id.
- Then clears `GtIdeaProcessingList` on the row and points `GtIdeaRegistrationList` at the
  target. When no pair is left, it removes the three custom actions.
- Deletes nothing. The old lists stay as an archive.
- Not carried over: version history, and links with an old idea id.
- For «Standard» the target is «Ideer», which the upgrade created. For a further pair the
  administrator makes the target list first (D6) and names it.

### The old flow in 1.16 and its removal

1.16 ships the three command sets unchanged (P16). The release notes say that the ideas must be
moved before the next version. That version deletes the command sets, their dialogs, strings,
tests and manifests, and its upgrade warns about pairs that are not moved (P15).

### Usage statistics

The contract ties `idea.recommended`, `idea.decided` and `idea.projectDataCreated` to the three
command sets. Sending them from the module adds its alias (`IdeaModuleWebPart`) to those events,
and registering and scoring are new events with `since` `'1.16.0'`. Every such change follows
`.development-guide/spfx/bruksstatistikk.md`: the contract's two copies, the fixture and the wiki
page change together, and the receiving side deploys first.

### Strings and accessibility

- Every user-facing text is in the loc triad of its solution, and field and list names come from
  the `.resx` files in both languages.
- The pp365-a11y rules apply from the first slice: cards are buttons or links, the priority is
  never colour alone, the drawer and dialogs manage focus, saved and failed actions are announced,
  and each new view gets an axe scan.

## Slices and order

Efforts are rough estimates.

1. **Building blocks to the shared library.**
   - Depends on: nothing.
   - Files: `shared-library/src` (new list data, filter, item view and hook modules with tests),
     `ProjectWebParts/src/components/DynamicList` (imports them), the loc files of both.
   - Done when: the dynamic list behaves as before (its 33 Jest tests, the e2e spec and the axe
     baseline are green; writing and custom actions tried by hand), the moved code has unit tests,
     and no coverage floor is lowered.
   - Effort: M (3 days).
2. **`ListGrid` to the shared library (D14).**
   - Depends on: nothing.
   - Files: `PortfolioWebParts/src/components/List/ListGrid`, its context and cell registry and
     their tests, to `shared-library`; the three overviews import it from there.
   - Done when: the portfolio overview, the aggregation and the program overview render as
     before.
   - Effort: M (2 days, the backlog's estimate).
3. **Templates and install.**
   - Depends on: V1.
   - Files: `Templates/Portfolio/Objects/ContentTypes/Idea`, `Lists/Idea`, `SiteFields/Idea`,
     their `@.xml`, `CustomActions.xml`, `Lists/Datakilder.xml`,
     `Lists/Prosjektinnholdskolonner.xml`, `ClientSidePages/Idemodul.xml` and `Konfigurasjon.xml`,
     `Security.xml` (the two permission levels), both `Resources.*.resx`,
     `Install/Scripts/PostInstall.ps1`.
   - Done when: a fresh installation has one idea list with the permissions of D4 and no old
     list; an upgrade of the test hub leaves the old flow working; `validate-loc` in `Templates`
     reports nothing missing.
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
   - Depends on: 2, 4.
   - Done when: the cards, counts and queues show by role; the user's choice of process and of
     opening in the overview is remembered; the overview has search, filters, groups and export;
     the address opens the right view.
   - Effort: L (4 days).
6. **Idea page, register and edit.**
   - Depends on: 1, 4.
   - Done when: a user registers and edits an idea in the module and sees it without a reload;
     `IdeaField` is gone.
   - Effort: M (3 days).
7. **Recommendation, decision and project data.**
   - Depends on: 6.
   - Files: the module, `shared-library` `PortalDataService.updateIdeaData` (P7), the usage
     contract.
   - Done when: a processor takes an idea from registered to project data in the module, and a
     project set up from it sets «Godkjent og synkronisert» on the new list.
   - Effort: L (4 days).
8. **Scoring.**
   - Depends on: 5, 6.
   - Done when: the drawer saves the scoring, the page section and the overview columns show it,
     and the preview equals what SharePoint computes for every limit.
   - Effort: M (3 days).
9. **Settings view.**
   - Depends on: 4.
   - Done when: an administrator edits texts and choices per process and they survive an upgrade
     (P4); the check reports a wrong hand-made list.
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
      D8 and D12.
    - Effort: M (3 days).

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
- Build on D1 to D21. Ask before building on a P that the slice depends on, and run V1 before
  slice 3.
- No new SharePoint field without the cost and benefit shown to the user first.
- Do not change a shipped internal name, field id, content type id or list URL.
- Never delete a customer's list, row or column, in a template, a script or the module.
- Unit tests do not import `@pnp/*`. Raise a coverage floor when coverage grows; never lower one.
- Log each slice under Slice log: what was done, what was verified and how, and what is left.

## Risks

- **Two flows in 1.16.** Upgraded hubs run the old flow until the move. The old command sets are
  not changed, so the risk is in the template: slice 3's upgrade check covers it.
- **Customers who never move.** In the next version they lose the commands. Their ideas stay in
  the old lists. The release notes of both versions and the upgrade warning (P15) say so.
- **Hand-made lists (D6)** with the wrong fields or permissions. Mitigated by the guide and the
  check (P13).
- **Permissions (V1).** D18 and P17 rest on how SharePoint treats «edit own only», which is not
  verified. If a level of our own cannot give processors «edit all», the fallback is the built-in
  design level, where processors can also change the list: that goes back to the user.
- **Changed priorities on upgrade (D12).** Partly scored ideas turn «Ikke satt», in old lists
  too. Stated in the release notes.
- **The move loses version history and old links.** The old lists stay readable, and the script
  writes the id map.
- **The dynamic list regresses** when its parts move. Slice 1 moves code without changing
  behaviour, and its tests stay where they cover.
- **The test hub is an existing hub.** The move has to run there before the e2e flow can cover
  the new module.
- **Coverage floors.** Tested code leaving ProjectWebParts and PortfolioExtensions can pull their
  numbers down. Read the coverage summary after slices 1 and 2, and after the old flow is
  removed.

## Definition of done

- Slices 1 to 11 are merged and green, and each has its log entry.
- A fresh installation has one idea list, no idea list command and no old list, and the whole
  flow, scoring included, is done in the module by a member, a visitor and a processor.
- An upgraded hub works as in 1.15 until the move script has run, and like a fresh one after.
- The start page, the overview, the idea page, the drawer and the settings pass their axe scans
  and the pp365-a11y audit.
- The idea flow has an e2e flow and is no longer listed as manual.
- The release notes state D2, D8 and D12, and the guide describes the hand-made list (D6) and the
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
