# Decision points in the phase selector

Status: proposed 2026-12-08 and gone through with the user the same day. D1 to D31 are decided (D6
became O5; D22, new terms and not reused ones, D23, the package's own checklist, D24, one row at the
front page's widths, and D25, a package without a term set of its own, are of 2026-12-09, D26, the
package's Planner tasks with a task for each decision point, D27, no new shape on the timeline, D28,
its type «Beslutningspunkt» as it is, and D29, phases and decision points as arrows in the
portfolio, are of 2026-12-10, D30, the phase as a tag in the tables and the card's arrow in the
round badge's colours, is of 2026-12-11 and amends D29, D31, the arrow icon on the phase's tag in
Prosjektinformasjon, is of 2026-12-14, and D22 replaces P16 and P30); P1 to P29 are proposals that
follow from them (P25 and P26 are withdrawn by D27). Open: O1 to O8 for the delivery's owner. T1, T2
and T5 are answered on the test tenant, T3 and T4 from the code. The requirements were read against
the sources once more the same day (see «Checked against the sources»). Slices 1 to 5 are built and
pushed, and of slice 6 the templates and the upgrade step (see the Slice log); the upgrade step is
tried on the test tenant, and a project on the new term set is taken through its ten steps there
(AC14). Left of slice 5: a Teams tab and a screen reader. Left of slice 6: the step inside a whole
upgrade, and a new installation. Of slice 7 the package is built in the hosting repository's working
tree, with a generator and tests here, and AC12 is tried on the test hub with a test copy of the
package (2026-12-15), whose two findings in the package are settled the same day and the rebuilt
package imported there; left: the commit there, a thumbnail, and the real package from the real
catalog once the version is 1.16.0. Slice 9 has nothing to build (D28); Slice 8 is built and pushed:
the mark as D30 has it, seen on the test hub, and the logical order (P24) with its upgrade step,
which is run on the test hub, where AC16 is seen in the browser with the project that stands in BP6.
Of slice 10 the texts are written: the changelog, the release notes, the guide's rows and a draft of
the wiki section, which is published with the release. The templates' tests run in the pull
request's build from 2026-12-14. The release branch is merged into this one on 2026-12-17, after
the pull request came in conflict with it (see the Slice log).

Issue: [#1823](https://github.com/Puzzlepart/prosjektportalen365/issues/1823), milestone 1.16.0.
Pull request: [#1825](https://github.com/Puzzlepart/prosjektportalen365/pull/1825), into
`releases/1.16`, opened 2026-12-14.

Branch `feat/beslutningspunkter-fasevelger`, cut from `releases/1.16` at `2a6f5efe1`, in the
worktree `.claude/worktrees/beslutningspunkter-fasevelger-df4a95`. On this branch the agent
installs, tests, commits and pushes each green part itself (D7).

The first requirements come from a customer delivery. Its documents are working material kept
outside git (`docs/beslutningspunkter-fasevelger/`, ignored by its own `.gitignore`). This plan
restates what the product needs, and names neither the customer nor its content.

## Context

Some organisations run a phase model where a **decision point** (beslutningspunkt, BP) stands
between two phases. A customer's pilot has Phase 0 → BP 1 → Phase 1, in a term set of its own.
Prosjektveiviseren, which the standard phases follow, has six: BP1 before the concept phase to BP6
after the realisation phase. The project *stands in* the decision point while the decision is
prepared, and the project manager moves into it and out of it with the ordinary phase change.

The phase selector (web part `ProjectPhases`, «Fasevelger») draws every term of the phase term set
as an arrow. A decision point is a term in that set like any other, so it already works as a step;
what is missing is that it looks like one of the phases. It should be drawn in a shape of its own,
the product should offer a term set with decision points that a customer can choose, and a
decision point should be recognised where the portfolio shows a project's phase and on the
timeline.

## Goal and non-goals

Goal:

1. A term in a phase term set can be marked as a decision point, and the phase selector then
   draws it as a small arrow between the phases, as a step the project can stand in, readable on wide
   and narrow screens. The term set decides; an installation without marked terms is unchanged.
2. The product has a second phase term set, «Fase og beslutningspunkt», beside «Fase»: the
   ordinary phases with Prosjektveiviseren's six decision points. New installations have it, an
   upgrade adds it to existing ones, and a ready template that uses it is offered through the
   template package catalog (Malpakkekatalogen).
3. Where the portfolio shows a project's phase, a decision point is marked as one, and the phases'
   logical order holds with decision points in it. On the timeline the element type
   «Beslutningspunkt» stays the diamond it is (D27, D28; the shape of its own that D16 gave it,
   a hexagon, was dropped).

Non-goals:

- A phase change that skips decision points by itself, or that stops the project manager from
  passing one (D9; [#1301](https://github.com/Puzzlepart/prosjektportalen365/issues/1301) stays
  open).
- Setting a new project's first phase by itself (D12).
- The customer's quality assurance workflow, and the phase sequence on its page (its own web
  part, outside this plan; D20, O6).

What the user was offered and did not take in is recorded with the decisions (D11, D16), not
here.

## Requirements and acceptance criteria

### From the delivery

The source's criteria are numbered AK 3.1.1 to 3.1.9. «Product» is this plan; «configuration» is
set up per customer and is listed so that nothing falls between the two.

| ID | Source | Criterion | Kind | Today |
|---|---|---|---|---|
| AC1 | AK 3.1.1 | In a new project the selector shows Phase 0 → BP 1 → Phase 1, with BP 1 in a shape clearly different from the phases | Product, and the customer's term set | New |
| AC2 | AK 3.1.2 | The tooltip or description of a decision point shows its name, and its description where the term set holds one | Product | The popover does this for every term |
| AC3 | AK 3.1.3 | The project manager changes from Phase 0 to BP 1 and on to Phase 1 with the ordinary phase change. BP 1 is shown as current while the project stands there | Product | The change works for every term; the current mark is new for the shape |
| AC4 | AK 3.1.4 | The phase change dialog shows the checkpoints tied to the step the project is leaving | Product | Works: the dialog reads the current step's checklist. Lacks a test for leaving a decision point |
| AC5 | AK 3.1.5 | Checkpoints can be tied to each of the three steps in the hub's phase checklist, and follow to new projects | Configuration | Works: the checklist's phase field is the term set. Checked in the browser |
| AC6 | AK 3.1.6 | The display reads on a wide screen (≥ 1280 px), on a narrow screen (≤ 480 px) and in the project's Teams tab | Product | New |
| AC7 | AK 3.1.7 | With the display turned off, or with no decision point terms, the selector behaves as today | Product | New (a regression criterion) |
| AC8 | AK 3.1.8 | The project gets the delivered tasks in Planner when it is created | Configuration | Outside this plan |
| AC9 | AK 3.1.9 | The phases are shown with their full names (the longest is 67 characters) | Product, and the customer's term set | The name is never cut; the sub text is cut at 50 characters at most |

Requirements from the source's solution text that the criteria do not spell out:

- R1: A decision point is a step in the phase sequence, on a par with the phases. It is marked
  with a local custom property on the term. Terms without the property are phases.
- R2: The display can be turned off and on with a setting in the web part. The source says off by
  default; D8 makes it on by default, since the term set decides (O2).
- R3: A decision point can be the current step, and is marked as current the way a phase is.
- R4: Long phase names are shown without being cut on a wide screen.
- R5: The phase change dialog works for decision points as for phases.

### The product's own (D10, D11, D14 to D16)

| ID | Criterion |
|---|---|
| AC10 | A new installation has the term set «Fase og beslutningspunkt» with the phases and BP1 to BP6 in order, the decision points marked |
| AC11 | An upgrade adds the same term set to an existing installation, and a second upgrade changes nothing |
| AC12 | The template package catalog offers a template that uses the term set. A project set up from it shows the decision points in their own shape, with no page edited |
| AC13 | A project on «Fase» looks and behaves as before, on a new installation and after an upgrade |
| AC14 | A project on the new term set can be taken through every step, and the hub shows the step it stands in, a decision point included |
| AC15 | Where the portfolio shows a project's phase: on the project card the step is the phase selector's arrow in the round badge's place and colours, a decision point with its name and a phase with its letter; in the tables (the phase column of the portfolio overview, the project list) it is a tag with the selector's arrow for its icon (D30) |
| AC16 | Sorting and grouping on the phase by «Logisk rekkefølge» puts each decision point between its phases. Other sort orders are unchanged |
| AC17 | On the timeline the element type «Beslutningspunkt» is drawn as today, a diamond on one date, on a new installation and after an upgrade (D27, D28) |
| AC18 | The shapes the timeline has today (bar, diamond, triangle) are all still there to choose, and an element of a type that uses one is drawn as before |

## What exists today (2026-12-08)

Read on `main` at `0fb1d22b6`; `releases/1.16` at `2a6f5efe1` has no difference in the phase
selector's files, the phase model, the taxonomy or the install script.

- **A phase is a term.** `ProjectDataService.getPhases` reads every term of the phase term set
  with `localProperties`, in the term set's order, and wraps each in `ProjectPhaseModel`
  (`shared-library/src/models/ProjectPhaseModel.ts`). The model already reads these local custom
  properties: `ShowOnFrontpage`, `EndPhase`, `IsInitial`, `ChecklistMandatory`, `PhaseLevel`,
  `PhaseColor`, `PhaseLetter`, `PhaseSubText`, `PhaseDescription` (the two last with a language
  suffix). A new property fits the pattern and needs no SharePoint field.
- **The standard term set** is «Fase» (`abcfc9d9-a263-4abb-8234-be973c46258a`) in the group
  «Prosjektportalen», in `Templates/Taxonomy/Taxonomy.xml`: Idé and «Flere faser» (both with
  `ShowOnFrontpage` false), then Konsept, Planlegge, Gjennomføre, Avslutte and Realisere.
- **Terms reach existing installations through an upgrade template.** `Install/Install.ps1`
  applies `Taxonomy.pnp` at installation only. For existing installations there is
  `Templates/Upgrade/<version>/<version>.xml` (term groups only; 1.8.1, 1.12.0 and 1.14.0 exist),
  applied by `ApplyUpgradeTemplate "<version>"` behind a version gate in
  `Install/Scripts/PreInstallUpgrade.ps1`. It is skipped with `-SkipTemplate` (an apps-only
  upgrade), which still logs the new version.
- **A project template can have its own phase term set.** The template option's
  `GtProjectPhaseTermId` (default: «Fase») goes into the template's parameters
  (`ProjectTemplate.getSchema`), and the project's phase field is bound to it. Switching term set
  is therefore done per template, for the projects set up from it afterwards.
- **Template packages carry term sets.** A package in the catalog names its phase term set in
  `manifest.json` (`projectPhaseTermSetId`) and holds it in `provisioning/hub-template.json`
  (`Taxonomy`, each term with `CustomProperties`); the catalog's installer provisions it to the
  term store. The packages live in the hosting repository, not here.
- **The web part's settings are set per page.** The project template's front page sets them in
  `Templates/JsonTemplates/_JsonTemplateProject.json`. A setting that is on when absent needs
  nothing there.
- **Drawing.** `ProjectPhases.tsx` renders a named `ul`; `ProjectPhase.tsx` renders
  `li > Popover > button`, the current step with `aria-current="step"`. The arrow is the `li`'s
  background with two bordered pseudo-elements, 4rem high (5rem when current), `flex: 1`, in a
  wrapping row (`ProjectPhase.module.scss`, 324 lines). Colours come from `PhaseLevel` (project,
  portfolio, end) or the term's `PhaseColor`, with the text colour chosen for 4.5:1
  (`useProjectPhase.ts`). A contrast theme (`forced-colors`) turns each phase into a bordered box.
- **Two states only:** current and not current. The selector does not show passed or coming
  phases differently.
- **The popover** (`ProjectPhasePopover`) shows name, sub text, description, the checklist's
  status counts, a link to the checklist filtered on the step, and «Endre til denne fasen».
- **The dialog** (`ChangePhaseDialog`) takes its checkpoints from the step the project stands in
  (`reducer.ts`, `INIT`), so leaving a decision point shows the decision point's checkpoints.
  Its texts say «fasen»: «Endre til {0} fasen», «Dette vil medføre endring fra {0} til {1}
  fasen».
- **Any step can be chosen.** The project manager can change to any step from its popover, also
  past the next one; the dialog then shows the checkpoints of the step the project leaves only
  (#1301).
- **A new project has no phase** until the project manager chooses the first. `IsInitial` only
  tells the dialog whose checkpoints to show then.
- **Checkpoints are matched on the term's id.** `ChecklistItemModel.termGuid` is the row's phase
  term id, and `getChecklistData` keys the checklists by it. The setup copies a hub row's phase to
  the project with the source term's id (`CopyListData`). A row tied to a phase in the hub's list
  therefore belongs to that one term, and shows only in a project whose term set holds the same
  term.
- **Planner buckets** come from the task rows' categories, not from the term set, so a decision
  point gives no bucket.
- **A phase change** writes the term to the project's properties and to the hub
  (`SPDataAdapter.updateProjectPhase`), filters the documents view «Gjeldende fase» on the new
  step's name (`useModifyCurrentPhaseView`), and with dynamic front pages switches to the page
  named as the step, if there is one (`useChangeWelcomePage`).
- **The portfolio knows the phase as text.** The hub sync writes the term's text, and the
  portfolio overview reads it from search (`GtProjectPhaseTextOWSTEXT`): a `Prosjektkolonner` row
  of the type Text, refinable and groupable. Its `GtFieldCustomSort` is one named order,
  «Logisk rekkefølge», a fixed list of the five phase names
  (`Lists_ProjectColumns_Fields_GtFieldCustomSort_Value`), parsed in `ProjectColumn`. The project
  list (`PortfolioWebParts/src/components/ProjectList`) shows the text in its list, and the
  project card a round badge with the phase's first letter. Nothing on the hub knows whether a
  phase's name belongs to a decision point. On the project's own front page, and in a status
  report, `ProjectInformation` shows the phase as a tag with an arrow icon.
- **The timeline already has the element type «Beslutningspunkt».** `Tidslinjekonfigurasjon` is
  seeded with six types: Prosjekt, Beslutningspunkt (a diamond, `#6495ed`), Fase, Delfase, Milepæl
  (a diamond) and Prosjektleveranse. The shape is the choice field `GtElementType`: Bar, Diamant
  or Trekant. A decision point is a row in `Tidslinjeinnhold` with a date, entered by hand. The
  shapes are `clip-path` polygons with a fill and an edge
  (`shared-library/src/components/ProjectTimeline/Timeline`, `useItemRenderer.tsx`).
- **Tests.** Jest: `ProjectPhases.test.tsx` (13 cases, three axe scans), the two reducers,
  `useChangePhase`, the data fetch. Playwright smoke (`e2e/tests/smoke/project.spec.ts`) relies on
  `li > button[aria-current="step"]` and on the contrast theme's boxes. The test tenant's term set
  has no decision points.
- **Usage statistics** count `phase.changed` for the web part; no setting is reported.
- **1.16.0** has the milestone date 2027-02-12.

## Decisions

### Decided by the user (2026-12-08)

- **D1 Shape: a hexagon**, over a diamond and a circle. Its points to the left and right have the
  slope of a phase arrow's point, so its right point sits in the next phase's notch and the row
  reads as one sequence. Seen built at an arrow's height, the user found it too heavy, looked at
  a low hexagon, a circle and a diamond side by side, and chose the low hexagon: half an arrow's
  height at rest, an arrow's height when the project stands in it, and its ends at the arrows'
  angle at both heights, so that the two complement each other. Replaced by D21.
- **D21 Shape: a small arrow** (the same day, after the low hexagon and a small arrow of the same
  height were drawn side by side). It is half as high as a phase's arrow, with a notch and a point
  at the arrows' angle, so it takes the point before it and lies in the notch after it. When the
  project stands in it, it is a fifth larger, not as high as a phase. Its name is in the middle of
  it. The small arrow is the default; a setting on the web part for the shape, with the hexagon,
  a diamond and a circle to choose, is on the backlog (see «Backlog»).
- **D2 Colour: teal, filled, without an edge.** The user wanted a colour of its own, other than
  the phases' green and blue, that goes well between today's colours (blue for the portfolio
  level, green for the project level, orange for the end phase). Teal lies between the green and
  the blue; it was chosen over violet, gold, slate and plum. The shape is flat as the phases are,
  light at rest and dark when current, chosen over a darker edge (the recommendation with teal)
  and an edge only at rest. A term's `PhaseColor` still sets the colour where a customer wants
  another.
- **D3 Text: the name inside the shape**, over the name under it. A name longer than the shape
  holds falls back to `PhaseLetter`.
- **D4 Narrow screens: the row wraps**, as today, and the phases get a smallest width so the text
  stays readable. Chosen over a vertical list at 480 px and below.
- **D5 It ships in 1.16**, from `releases/1.16`, on the new branch
  `feat/beslutningspunkter-fasevelger`. Chosen over a package of 1.15.0 with this change alone and
  over a 1.15.1. The delivery is installed in January 2027, before 1.16.0's date, so it gets a
  pre-release package of 1.16 with everything else that branch holds then.
- **D7 Way of working:** the agent installs the dependencies in the worktree, runs tests and lint
  itself, and commits and pushes each green part.
- **D8 The term set decides, and the web part's switch is on by default.** A marked term is drawn
  as a decision point with nothing set anywhere else. The switch «Vis beslutningspunkter» can turn
  the display off, which makes AC7 testable. Chosen over no switch and over off by default, which
  would have every page edited before a decision point showed.
- **D9 Passing a decision point is as today.** The project manager can choose any step; nothing
  warns or stops. Chosen over a warning in the dialog.
- **D10 A new term set** in the product, beside «Fase», which stays as it is. It holds the
  ordinary phases with all six decision points, BP1 between Idé and Konsept. The setup lives in
  the term set and on the terms: what is a phase and what is a decision point is governed from
  there. The customer's Phase 0, BP 1 and Phase 1 are the pilot's own, in a term set made for the
  customer when it is installed there.
- **D11 What ships with it:** the term set in new installations and in existing ones (D15), and a
  ready template offered through the template package catalog. No checkpoints or tasks written for
  the decision points. Amended by D26: the package's Planner tasks have a task for each decision
  point.
- **D12 A new project's first phase** is chosen by the project manager, as today. (The agent's
  reading of the user's answer, which was about the term sets; O3 for the delivery.)
- **D13 A GitHub issue** is drafted for the user's approval before it is created.
- **D14 The term set is named «Fase og beslutningspunkt»**, in the singular as «Fase» is.
- **D15 Existing installations get the term set with the upgrade**, as a part of the pre-install
  or post-install step, not from a script a customer runs. (It replaces the separate script first
  planned.)
- **D16 Decision points have views of their own in the portfolio and on the timeline:**
  - Where the phase is shown (the portfolio overview's phase column, the project list, the
    project card), a decision point is marked.
  - The phases' logical order is kept when there are decision points, so sorting and grouping are
    right. Only the logical order is touched.
  - On the timeline the hexagon is a new shape, and the element type «Beslutningspunkt» takes it in
    place of the shape it has. The shapes that exist stay, and can be used where one wants. (The
    user named the triangle; the type has the diamond today. Read as: no shape is removed.) Amended
    by D27: the timeline gets no new shape.
  - Not chosen: a ready portfolio view of the projects in a decision point, timeline elements
    made by a phase change, and timeline elements made from the term set at setup.
- **D17 Switching to the new term set applies to new projects only.** A customer changes the term
  set on a template, or installs the template from the catalog. A project that exists keeps the
  term set it was set up with. Chosen over a step that moves existing projects.
- **D18 Idé and BP1 are hidden in the selector**, as Idé is in «Fase». It shows five phases and
  five decision points, Konsept to BP6. Chosen over showing BP1 first, and over showing all twelve.
- **D19 The plan builds on the nine criteria of the source's version 1.1.** Version 1.0, which the
  source's change summary points to, is not at hand (O1).
- **D20 The phase sequence on the customer's quality assurance page is outside this plan.** That
  web part draws its own. Chosen over a reusable row in the shared library and over the phase
  selector placed on that page.
- **D22 The new term set has terms of its own, not the terms of «Fase» reused** (2026-12-09,
  after T1). Each phase in «Fase og beslutningspunkt» is a new term with its own id, as in «Fase
  (Program)» and in the catalog's packages with phases of their own. It replaces P16 and P30. The
  two term sets then share nothing: a phase renamed or deleted in one is as it was in the other,
  the upgrade does not depend on what an installation has done with «Fase», and no term of «Fase»
  becomes a reused term. Its price is the standard phase checklist, whose 63 rows are tied to the
  terms of «Fase» by id: under a phase of the new term set none of them shows (O11, D23).
- **D23 The package brings the new term set's checkpoints** (2026-12-09, answering O11): a
  checklist of its own on the hub, with the standard rows tied to the new term set's phases and
  named as list content in the package's manifest, as the catalog's packages with phases of
  their own have. Chosen over a setup that ties a copied row to the term of the same name. The
  63 rows are then in two places, kept alike by hand; a template option made by hand on the new
  term set gets checkpoints only when that list content is chosen for it.
- **D24 What ships stands on one row at the front page's widths** (2026-12-09, answering O12:
  «Alt bør passe inn på standardbredden», and proposal C of three drawn from the real styles). In
  a row with decision points a phase's smallest width is 6rem (8rem before) and a decision point
  is 56 px wide (72 px before, D21's shape otherwise as it was), so five phases with their
  decision points and sub texts hold one row from a list of about 980 px, a window of 1725 px.
  Where the steps do not fit a row with their sub texts, the row shows names only: each phase as
  wide as its name needs, in 14 px, a decision point 52 px wide. Ten steps then hold one row from
  about 800 px, a window of 1500 px. The sub text is still in the phase's popover. Names that do
  not fit either wrap as before.
- **D25 The package holds no term set and names the one 1.16 brings** (2026-12-09, answering O10:
  «Ja, bruk 1.16 sitt»). Its manifest names the term set's id as the template's phase term set,
  its hub template has no taxonomy part, and its `minPPVersion` is 1.16.0. Chosen over letting
  the model read a shared term property where a local one is missing. Installing the package
  then writes nothing to the term store and needs no rights to it. A hub at 1.16 that was
  installed or upgraded without the taxonomy step lacks the term set; the setup stops on the
  missing term set there, as it does for «Fase» today.
- **D26 The package brings the Planner tasks too, with a task for each decision point** (2026-12-10:
  «A: oppgave med etikett», of three placements drawn for the user). The package has a Planner task
  list of its own on the hub: the 26 standard tasks, and one task for each decision point, the
  decision itself, last in the bucket of the phase it closes and labelled «Beslutningspunkt». Its
  title is the step's name and sub text and its description the step's description, both from the
  term set; its checklist of four items is the agent's wording, for the user to read. Chosen over
  one bucket for the decision points and over a bucket for each: the setup makes the buckets in the
  alphabetical order of their names, so neither would stand between the phases, and Planner groups
  and filters by label. It amends D11 and P21 for this package alone: the standard template's
  Planner tasks are untouched, and the phase checklist still has no checkpoint for a decision point.
- **D27 The timeline gets no new shape** (2026-12-10, the user on O9: «Siden vi gikk bort i fra
  sekskant og siden BP er pil kan det godt bare være vanlig rektangel som fasen har idag på
  tidslinjen»). With the hexagon gone from the selector, where a decision point is an arrow as a
  phase is, a decision point on the timeline is drawn with a shape the timeline has. The choice
  «Sekskant» is not built: P25 is withdrawn, and so are the hexagon, the teal and the upgrade step
  of P26. It amends the point on the timeline in D16. The type is a diamond on one date today, not a
  rectangle, so which of the timeline's shapes the delivered type has is what is left of O9. The
  mark in the portfolio is the selector's small arrow, as P23 says; the user sees it in the three
  places before slice 8 is built.
- **D28 The timeline's type «Beslutningspunkt» stays as it is delivered** (2026-12-10: «Behold
  diamanten», after three drawings of the diamond, a rectangle over a period and a rectangle of one
  day). A decision point on the timeline is a date, and the diamond stands on one; a rectangle needs
  a start date too. Shape and colour are untouched, on new installations and on upgrade, so nothing
  is built for the timeline. An installation that wants the rectangle sets Bar on the type's row. It
  answers what D27 left of O9.
- **D29 The portfolio draws the phase as an arrow, for phases and decision points alike**
  (2026-12-10, after two drawings of the mark: «Ønsker A, og det skal også gjelde Faser, fasefargen
  må matche. På kortet liker jeg pilen. Ønsker at vi også gjør det samme med faser her, men kun
  bokstaven slik vi har i sirkelen idag»). In the tables (the portfolio overview's phase column and
  the project list) the step a project stands in is an arrow holding its name, in the colour the
  phase selector gives that step: the level's colour or the term's own for a phase, teal for a
  decision point. On the project card the arrow takes the round badge's place: a decision point with
  its name, a phase with its first letter as the badge has today. It widens P22 and P23 from the
  decision points to every step: the helper gives each name its colour, and a name it does not know
  is drawn as today. Amended by D30.
- **D30 In the tables the phase is a tag, and the card's arrow has the round badge's colours**
  (2026-12-11, when the user had seen D29 built: «Kan vi beholde fargene vi hadde før på kortet for
  faseindikator. Jeg syntes kanskje det kan bli rotete på listene med pilene … Jeg tror vi går
  tilbake til tags, dersom vi har et ikon med pil som ligner på fasepilen kan vi benytte oss av det
  på taggen», and then, from a drawing of two cards and three tags, «K1: alt som før, L2»). On the
  project card the arrow stays, for phases and decision points alike, in the colours the round badge
  had: see-through white, the card's text colour and the badge's shadow. A decision point is told
  from a phase by its name in the arrow and by its lower height, not by a colour. In the tables (the
  portfolio overview's phase column and the project list) the step is a tag as the fields beside it
  are, with an icon in the shape of the selector's arrow, which Fluent has none of, in the tag's own
  colour; a decision point's tag is as a phase's. Not chosen: teal for the decision point on the
  card (K2), the circle with a chevron the tags column gave the phase before (L1), and the arrow
  icon in the step's colour (L3). It amends D29: nothing in the portfolio is drawn in the selector's
  colours, and the tables do not read the term sets.
- **D31 The phase's tag in Prosjektinformasjon has the tables' arrow icon** (2026-12-14, the user's
  «Ta med 2 og 4 først» to a list of what was left, where 2 was this icon and 4 the templates' tests
  in the pull request's build). The tag that Prosjektinformasjon shows for the phase, on the
  project's front page, in its panel with all properties and in the portfolio's project information
  panel, takes `PhaseArrowFilled` in place of the circle with a chevron, for phases and decision
  points alike, as D30 gave the tables. It is P28 as D30 has the mark: an icon on the tag, and
  nothing drawn in the selector's colours. The status report shows the phase as text and is not
  touched. The idea module's field for the phase keeps the circle: that module is being rewritten on
  another branch.

### Open, for the delivery's owner

- **O1** The source's change summary says the criteria of this requirement stand unchanged from
  the agreed version, while its detailing marks the requirement as changed and AK 3.1.9 as new.
  This plan builds for all nine.
- **O2** The source's solution text says the display is off by default. D8 makes it on by default;
  no other installation is touched, since none has a marked term. AK 3.1.7 holds either way.
- **O3** The source says a new project starts in Phase 0. Here that means it is the first step the
  project manager chooses (D12), not a phase set at creation.
- **O4** The project manager can go straight from Phase 0 to Phase 1, past BP 1 (D9).
- **O5 (was D6) Names in the customer's term set.** The source's requirement text puts the full
  name in the term (67 characters); the customer's own table and the sketch split it into a short
  name and a sub text. The selector is built for both. Proposal: name and sub text, which keeps
  the portfolio overview's phase column and the dialog's texts short.
- **O6 The quality assurance page** is to show the phase sequence and where the project stands,
  also to readers with no access to the rest of the project. The phase selector reads the
  project's properties and fails for them, so it cannot be placed there as it is (D20). What that
  web part can take from here is `ProjectPhaseModel.isDecisionPoint` in the shared library, there
  from slice 1; where it reads the current step from is its own to solve.
- **O7 The sketch the customer has seen** shows a blue diamond, and passed and coming steps in
  different colours. The product gives a small teal arrow (D21, D2) and two states, current and not
  (P11). The criterion asks for a shape clearly different from the phases; see O8.
- **O8 The small arrow against the criterion** (D21). AK 3.1.1 asks for a shape clearly different
  from the phases. A small arrow has the phases' outline: it differs by its size and its colour.
  The user chose it knowing this; the delivery's owner should be at ease with it before the
  acceptance test. A term's `PhaseColor` equal to the phases' leaves the size alone to tell them
  apart.
- **O9 The timeline's shape, for the user.** Answered on 2026-12-10 by D27 (no hexagon, no new
  shape) and D28 (the type stays the diamond it is). The mark in the portfolio follows the
  selector's small arrow (P23); how it looks in a table cell and on the project card is asked the
  same day, with two drawings.
- **O10 The template package and the term set, for the user** (after T1 and D22; answered by D25 on
  2026-12-09: the package holds no term set). With terms of its own (D22) a package could make the
  term set as the catalog's other packages make theirs, but the catalog's engine writes a term's
  properties as shared ones, which the selector does not read (T5): the decision points would be
  drawn as phases, and the phases would lack their texts. Proposed: the package holds no term set
  and names the one 1.16 brings, with `minPPVersion` 1.16.0 (P18 without its term set). A hub at
  1.16 has the term set from its installation or its upgrade; one installed without the taxonomy
  template does not, and the setup then stops on the missing term set, as it does for «Fase» today.
  The other way is to let the model read a shared property where a local one is missing, which would
  also give the catalog's other packages their phase texts; the package could then carry the term
  set under the same ids (T3).
- **O11 Where the new term set's checkpoints come from, for the user** (after D22; answered by
  D23 on 2026-12-09: the package brings them). The hub's
  phase checklist ties each of its 63 rows to a term of «Fase» by id, and the setup copies that
  id to the project (`CopyListData`), so under a phase of the new term set none of them shows.
  Proposed: the package brings a checklist of its own, as the catalog's packages with phases of
  their own do: a list on the hub with the standard rows tied to the new term set's phases, named
  as list content in the package's manifest. It costs a copy of the 63 rows in the hosting
  repository, kept alike by hand, and a template option made by hand on the new term set gets
  checkpoints only when that list content is chosen for it. The other way is to let the setup
  tie a copied row to the term of the same name in the project's term set when the row's own
  term is not in it: one checklist for both term sets, at the price of a change in the setup
  that reaches every template whose phases share a name with «Fase».
- **O12 The selector's last row, for the user** (found with the real term set, 2026-12-09;
  answered by D24 the same day: proposal C). Five
  phases with their decision points need 1192 px to stand on one row. The front page's column
  was 1172 px in a 2527 px wide window, so «Realisere» and BP6 stood alone on a second row, the
  phase stretched across it. The user's answer the same day: what ships is to stand on one row
  at the standard width. Measured for that: the list's width on the front page is three quarters
  of the page's canvas (the window less 332 px, at most 1648 px) less 64 px, which gives 1172 px
  from a 1980 px window, 1127 px at 1920 px, 996 px at 1920 px zoomed to 110 %, 839 px at 1536 px
  and 821 px at 1512 px; 16 px of it is the list's own padding. Three proposals, drawn from the
  real styles at those widths, are with the user:
  - A: a phase's smallest width is 100 px. One row from a window of about 1860 px.
  - B: 96 px, and a decision point 56 px wide where it is 72 px. One row from about 1725 px, so
    also at 1920 px zoomed to 110 %.
  - C: as B, and where the steps with their sub texts do not fit the list, the row shows the
    names only, in 14 px, each phase as wide as its name needs. One row from about 1500 px, so
    also on a laptop, and with the English names («Benefits realization» on two lines). The web
    part has to measure for it (the steps' smallest widths against the list's), so it is a hook
    and a class, not styles alone. Chosen (D24).

### Proposals

The selector:

- **P1** The mark is the local custom property `DecisionPoint` with the value `true` on the term,
  read as `EndPhase` is. No new SharePoint field. It becomes part of what customers set in their
  term sets, so the name is not changed later.
- **P2** `ProjectPhaseModel.isDecisionPoint` in the shared library.
- **P3** The switch is the web part property `showDecisionPoints`, a toggle «Vis
  beslutningspunkter» in the general group, `true` in `PROJECT_PHASES_DEFAULT_PROPS` so a page
  without a stored value has it on (D8). Off, a marked term is drawn as a phase (AC7).
- **P4** One component. `ProjectPhase` keeps `li > Popover > button`, and `useProjectPhase`
  decides the shape; the styles get a block of their own beside `.projectPhase`. The popover, the
  focus handling and the e2e selectors stay one implementation.
- **P5** The button's accessible name is «{name}, beslutningspunkt», so a screen reader hears the
  kind, and the text shown is where the name starts (WCAG 2.5.3, as the house rule for an
  `aria-label` on a button with text asks). The current mark is `aria-current="step"`, as for a
  phase.
- **P6** No hover tooltip. The popover is the description AC2 asks for, and it is reached by
  pointer and keyboard alike.
- **P7** Texts for a decision point in the popover and the dialog: the change button and its
  reason when disabled, the dialog's title, subtitle and question. Used only with the switch on.
  Seven new keys in the loc triad of `ProjectWebParts`, the toggle's label and the accessible
  name's prefix (P5) among them.
- **P8** Layout rules that apply only where the row has a decision point drawn: a decision point
  has a fixed width, the phases a smallest width so a narrow row wraps before the text is
  squeezed, and the tighter padding for more than six steps counts phases only.
- **P9** The slider «Max lengde fasetekst» goes to 120 (from 50). The default stays 50. Without
  it a sub text of 57 characters cannot be shown in full.
- **P10** No change to usage statistics.
- **P11** No passed or coming state. The selector has two states today, and nothing asks for more.
- **P12** A decision point's sub text is not drawn in the row; it is in the popover.

The term set, the upgrade and the template:

- **P13** The term set «Fase og beslutningspunkt» is in the group «Prosjektportalen» in
  `Templates/Taxonomy/Taxonomy.xml`, with fixed ids. It has that one name in every language, as
  the other term sets have: a template gives a term set no label per language, so the English
  label first proposed («Phase and decision point») fell away in slice 6.
- **P14** Its terms, in order: Idé, BP1, Konsept, BP2, Planlegge, BP3, Gjennomføre, BP4, Avslutte,
  BP5, Realisere, BP6, and «Flere faser» as in «Fase». The phases carry the texts and properties
  they have in «Fase». A decision point is named «BP1» to «BP6», with Prosjektveiviseren's title
  as sub text (BP1 «Beslutte oppstart av en konseptfase», BP2 «Beslutte oppstart av
  planleggingsfasen», BP3 «Beslutte overgang til gjennomføringsfasen», BP4 «Beslutte overgang til
  avslutningsfasen», BP5 «Beslutte avslutning av prosjektet», BP6 «Beslutte videre tiltak for økt
  nyttevirkning»), a short description, both in Norwegian and English, and `DecisionPoint` true.
  Built in slice 6 with «Flere faser» last in the order, «DP1» to «DP6» as the decision points'
  English labels, and the descriptions in the agent's wording, for the user to read through.
- **P15** Idé and BP1 have `ShowOnFrontpage` false, as Idé has in «Fase»: the project site is set
  up when the concept phase starts. The selector then shows five phases and five decision points,
  Konsept to BP6. Confirmed by the user (D18).
- **P16** (Replaced by D22 on 2026-12-09: the new set gets terms of its own, and the checklist
  is O11.) The phases in the new set were to be the terms of «Fase» reused, with the same ids in
  both sets, as a condition and not a nicety: the checkpoints of the standard phase checklist are
  matched on the term's id, and the setup copies that id to the project, so with new terms a
  project on the new set would get no checkpoints for its phases. Whether the installation, the
  upgrade template and a template package can all provision a reused term is T1, tried first. If
  one cannot, the fallback is brought to the user before the term set is built: content of its own
  for the new set (as the catalog's packages with their own phases have), or a way to provision
  that can reuse. T1 found that the installation and the upgrade template can, and the package
  cannot: O10.
- **P30** (after T1; falls away with D22, since no term is reused: the template states each
  phase's texts and properties in the new term set, as P14 says.) The templates were to state no
  local properties for the reused phases. A reused
  term starts with a copy of the local properties it has in «Fase», so the new term set's phases
  get the texts, level and colour the installation has: the product's on a new installation, and
  a customer's own where «Fase» has been changed. The phases' long texts then live in one place
  in the templates, not three. Only the decision points carry properties in the new term set's
  template. For the user to confirm; the other way is to state the product's texts for the
  phases in the new term set too, which gives every installation the same texts and three
  copies to keep alike.
- **P17** Existing installations (D15): `Templates/Upgrade/1.16.0/1.16.0.xml` holds the term set,
  and `PreInstallUpgrade.ps1` applies it with `ApplyUpgradeTemplate "1.16.0"`, the way 1.8.1,
  1.12.0 and 1.14.0 brought their terms. The gate is the state alone (changed in slice 6 from the
  version and the state together): the template is applied while the term set is missing from
  the term store. The version says too little, since an apps-only upgrade logs 1.16.0 without
  applying templates and a tenant's hubs share one term store; and on a term set that is there
  the template would put back terms a customer has removed and reset the order of the rest (T1).
  A failure is a warning and the upgrade goes on, since no project uses the term set until a
  template names it.
- **P18** The ready template is a template package in the hosting repository, a copy of the
  standard template whose `projectPhaseTermSetId` is the new term set, with the term set in its
  hub template under the same ids, so it also installs on a hub that lacks the set. Its
  `minPPVersion` is 1.16.0. It is its own change in that repository, made after the ids are fixed
  here. Amended by D25: its hub template holds no term set, only the checklist of D23, so it
  installs only where 1.16 has brought the term set.
- **P19** Switching is described in the wiki: install the package from the catalog, or set the
  term set on a template option. It applies to projects set up afterwards; a project keeps the
  term set it was set up with.
- **P20** Three pull requests here, so the first can be reviewed and reach the delivery early: the
  selector (slices 1 to 5), then the term set and its upgrade step (slice 6), then the views in the
  portfolio (slice 8; slice 9, the timeline, has nothing to build after D28). The package is a pull
  request in the hosting repository (slice 7).
- **P21** Decision points get no place in the standard project template's content: the phase
  checklist and the Planner tasks stay tied to phases (D11). Amended by D26 for the package's
  Planner tasks.

The views in the portfolio and on the timeline:

- **P22** What is a decision point is read from the term sets, with no new field: a helper in the
  shared library reads the phase term sets the installation's template options name
  (`GtProjectPhaseTermId`, with «Fase» as default), cached as the terms are elsewhere, and gives the
  names of the marked terms with their colours. The portfolio has the phase as text, so the match is
  on the name, in every language the term has a label in. After D30 it gives a name its letter and
  whether it is a decision point, no colours, and only the project card asks.
- **P23** One shared piece draws the mark: the selector's small teal arrow with the decision point's
  name, in the colours of D2, used by the portfolio overview's phase column, the project list's
  phase column and the project card's badge (which shows the name's short form in place of the first
  letter). A phase is drawn as today in all three. The phase column is recognised by its internal
  name, `GtProjectPhase`, so no `Prosjektkolonner` row changes for it. Changed by D29 and D30: the
  card's arrow holds a phase's letter too and has the round badge's colours, and the tables show the
  phase as a tag.
- **P24** «Logisk rekkefølge» gets the decision points in place: the delivered value becomes BP1,
  Konsept, BP2, Planlegge, BP3, Gjennomføre, BP4, Avslutte, BP5, Realisere, BP6 (Idé is not in the
  list today, and stays out). A project on «Fase» sorts as before, since the phases keep their
  order. New installations get it from the template; an existing installation's row is changed in
  `PostInstallUpgrade.ps1` only where it still holds the delivered list. A customer with a term set
  of its own sets its own order in the row, as today. No other sort order is touched. Built on
  2026-12-11, with one change of code that the proposal did not foresee: the groups of the portfolio
  overview follow a custom sort chosen for their column (see the Slice log).
- **P25** The timeline gets a fourth shape: the choice «Sekskant» in `GtElementType`
  (`TimelineConfiguration_Hexagon_ElementType` in both resx files), drawn as a third polygon beside
  the diamond and the triangle, with the fill and edge the other two have. Bar, Diamant and Trekant
  stay as they are (AC18). Withdrawn by D27.
- **P26** The seeded type «Beslutningspunkt» takes the hexagon and the teal of D2 on a new
  installation. On an upgrade the row is changed in `PostInstallUpgrade.ps1` only where it still has
  the delivered shape and colour (Diamant, `#6495ed`); a row a customer has changed is left.
  Withdrawn by D27; whether the delivered row changes at all is O9.
- **P27** Nothing else about the timeline changes: a decision point is still an element entered
  with a date, shown on the project's, the program's and the portfolio's timeline by the type's
  settings.
- **P28** The phase's tag in `ProjectInformation` (the project's front page and a status report)
  takes the mark of P23 when the project stands in a decision point. The project has its own term
  set at hand there, so it needs no lookup by name. Confirmed on 2026-12-14 as D31, in the form D30
  gave the tables: the arrow icon on the tag, for every step.

The delivery:

- **P29** The delivery's own milestone for the selector is 2026-12-18, and the installation at the
  customer is planned for January 2027. When slices 1 to 5 are merged, a stamped pre-release
  package of 1.16 is built for it from a branch, the way a package was built from a branch before.
  It is asked for first, as it pushes a branch that starts a workflow.

### To find out while building

- **T1** Whether a reused term can be provisioned by `Taxonomy.pnp`, by an upgrade template and
  by a package's hub template, each with its own local properties per term set (P16). Tried first,
  on the test tenant (asked for first), before slice 6 is started, since the term set's design
  hangs on it. Answered on 2026-12-08 (see «T1: reused terms» in the Slice log): the installation
  and the upgrade template can, a template package cannot (O10). D22 then chose terms of its own
  for the new term set, so the answer is not built on.
- **T2** How the hub's phase column takes a term from a second term set: what the portfolio
  overview shows and filters on while a project stands in a decision point (AC14). Customers with
  their own term sets rely on it today; it has not been checked here. Found in slice 5: the hub's
  row gets the step's name as the phase text and no term, which is what P22 builds on.
- **T3** What the catalog's installer does when a package's term set already exists with the same
  ids (after an upgrade or a new installation). Read from the engine's code with T1: a term set
  found by its id is used as it is, and a term found by its id anywhere in the term store is
  kept and not written, so nothing collides. It falls away if the package carries no term set
  (O10).
- **T5** Whether a term set from a template package gives the phase selector its properties at
  all. The provisioning engine the catalog uses writes a term's custom properties as shared ones
  (`SetCustomProperty` in sp-js-provisioning's `handlers/taxonomy.ts`); `ProjectPhaseModel` reads
  the local ones, per term set. Read from the code on 2026-12-08, not yet from a tenant. If it
  holds, a package cannot mark a decision point (P18), and the packages' own phase texts and
  `ShowOnFrontpage` are not read today either: then either the engine writes local properties, or
  the model reads shared ones where a local one is missing. To be read from the test tenant (a
  term of a package's term set, with `properties` and `localProperties`) before slice 7.
  Confirmed on the test tenant on 2026-12-08: see slice 5 in the Slice log.
- **T4** What reading the phase term sets costs the portfolio pages (P22): how many term sets an
  installation with many templates has, and whether one cached read per page view is enough.
  Answered from the code and the templates on 2026-12-10 (see the Slice log): three delivered term
  sets with 1.16, one more for each catalog template that has its own (four today), and each is one
  request that the browser keeps for an hour, as the phase selector's is. How long a read takes on a
  tenant is not measured.

## Design

### Model and switch

`ProjectPhaseModel.isDecisionPoint` parses `properties.DecisionPoint` as `isEndPhase` parses
`EndPhase`: `true` only for the value `true`, false for a missing or unreadable one.

`IProjectPhasesProps.showDecisionPoints?: boolean`, `true` in `PROJECT_PHASES_DEFAULT_PROPS`, with
a `PropertyPaneToggle` in `webparts/projectPhases/index.ts` that shows the effective value for a
page without a stored one, as the comment length slider does. Nothing in the manifest or the
project template.

`useProjectPhase` returns `isDecisionPoint = context.props.showDecisionPoints &&
props.phase.isDecisionPoint`. Everything below hangs on that one value.

### Drawing

- The `li` takes the class `decisionPoint` in place of `projectPhase`, with `flex: 0 0 auto` and a
  fixed width, so the phases share the rest of the row as today. Its arrows to the left and right
  are the neighbours' own; nothing about a phase changes.
- The small arrow (D21) is half as high as a phase's arrow at rest (56 by 48 px since D24, 72 by
  48 px before, against the arrow's 96 px of height) and a fifth larger when current (67 by 58
  px; the current phase itself
  grows to 120 px, as today). An arrow's point is a sixth as deep as the arrow is high; the small
  arrow's notch and point keep that proportion (8 px, and 9.6 px when current), which gives them
  the arrows' angle. It is moved to the left by the notch's depth, so the point of the step before
  it lies in its notch, and its own point in the next step's notch, each at the gap two phases
  keep. In a contrast theme it keeps its shape, with the theme's text colour as edge and the
  theme's selection colours when current.
- Colour (D2): teal, flat, with no edge outside a contrast theme. Proposed values, in the order
  of `DEFAULT_PHASE_COLORS` (at rest, under the pointer, current, current under the pointer):
  `#8fd6cf`, `#5dbfb6`, `#17706a`, `#125c57`. Black text reads about 12.7:1 and 9.6:1 on the two
  light ones, white text about 5.9:1 and 7.8:1 on the two dark ones; the component test computes
  them, as it does for the phases. The term's `PhaseColor` takes their place where set. The
  values go through the variables the phases use (`--phase-color`, `--font-color`, …), so
  `phaseTextColor` picks black or white for 4.5:1 on every colour the shape takes.
- The text (D3) is the term's name. A name longer than the shape holds is replaced by
  `PhaseLetter` (the model's `letter`); the full name is always in the accessible name and the
  popover.
- Focus: the ring of the phases, in the text's colour, following the button.

### Popover and dialog

The popover's content is unchanged: name, sub text, description, checklist status, the link to the
checklist and the change button. For a decision point the button reads «Gå til dette
beslutningspunktet», and its title when disabled says the project stands in it.

The dialog's flow is unchanged. Its title, subtitle and question take the neutral variants when
the step the project goes to, or leaves, is a decision point («Gå til {0}», «Dette vil medføre
endring fra {0} til {1}», «Vil du gå til {0}?»), since «BP 1 fasen» is wrong. Final wording is
set in the slice, in Norwegian and English.

### Width and long names

- Where a decision point is drawn, a phase has a smallest width (6rem for its text since D24,
  8rem in slice 5), so a narrow container wraps the row into several rows instead of pressing a
  long name into many lines (D4). A decision point stays on the row of the phase before it: the
  phase holds the decision point's room, so the two wrap together. Built in slice 5.
- Before a row wraps, it shows names only (D24). `useNamesOnly` adds up what the steps need at
  their smallest widths with their sub texts, read from the styles they have, and compares it
  with the list's width, at first and whenever the list changes size; the steps get the class
  `namesOnly` through the context. The width is measured while the sub texts show and kept, since
  a row of names has no smallest widths to read, and measured anew when the steps or the current
  step change. A row of phases alone has no smallest width and is never touched.
- A phase's name is never cut, as today. Its sub text is cut at `subTextTruncateLength`, which
  can now reach 120.
- Fit is checked at 1280, 1024, 480 and 360 px with two rows: three steps with a 67 character
  name (and with a short name and a 57 character sub text), and the new term set's ten steps
  with the standard phases' texts. A phase's height is fixed by how the arrow is drawn; if a text
  does not fit, the slice says so before anything is restyled.

### The term set, the upgrade and the template

- `Templates/Taxonomy/Taxonomy.xml` gets the term set of P13 to P15 (its own terms, D22), and
  `Templates/Upgrade/1.16.0/1.16.0.xml` the same term set for existing installations (P17). Both
  are changes under `Templates/`, so their commits take CI's full path (no `apps-only`), and the
  `pp365-templates` skill is read first.
- `PreInstallUpgrade.ps1` applies the upgrade template behind its gate. The step is safe to run
  again and writes nothing that is already there.
- The package (P18) is made in the hosting repository after its conventions, with the term set's
  ids copied from here. Its front page needs nothing for the decision points, since the switch is
  on by default.

### The portfolio and the timeline

- **Knowing a decision point (P22).** The helper returns, per name, the step's letter and whether it
  is a decision point. It reads only term sets, so a customer's own set with marked terms is covered
  with nothing configured. A name that two term sets have is what the first set read says, «Fase»
  first; none is known. Only the project card asks (D30).
- **The mark (P23, D30)** on the project card is one component in the shared library, `PhaseMark`:
  the selector's arrow as a `clip-path` shape in the round badge's place, with its colours and its
  shadow, holding a phase's letter or a decision point's name. Its accessible name says
  «beslutningspunkt» for a decision point. The card's tooltip is as today. In the tables the phase
  is a tag (`OverflowTagMenu`, and `TagsColumn` in the portfolio overview) with `PhaseArrowFilled`,
  an icon of our own in the arrow's shape.
- **The logical order (P24)** is data: the delivered value of the row's custom sort, and no code
  changes how a custom sort is read. The overview's groups came by their names whatever sort was
  chosen, so `createGroups` now lists them in the order of a custom sort chosen for the group
  column; grouped by another column, or sorted by name, they come by their names as before.
- **The timeline (D27)** gets nothing new: a decision point is drawn by its type's row with a shape
  the timeline has, so `Timeline.module.scss` and `useItemRenderer.tsx` are not touched.

### What a decision point touches elsewhere

Nothing here is changed; it is how a step that is not a phase behaves today, to be known and
tested.

- The hub's phase column holds the decision point's name while the project stands there (T2).
- The documents view «Gjeldende fase» shows only documents tagged with the decision point while
  the project stands there.
- With dynamic front pages, a step without a page of its own name leaves the front page as it is.
- The end phase is shown once the current step is one of the last two visible steps; a decision
  point counts as a step there.

## Slices and order

Slices 1 to 5 are what the delivery needs; they come first.

1. **Model and switch.** P1 to P3 with unit tests: `isDecisionPoint` for `true`, a missing and
   an unreadable value; the toggle and its default. Nothing is drawn differently yet.
2. **Drawing.** The shape, colours, text and current mark, the contrast theme, the accessible
   name. Component tests: off draws a marked term as a phase (AC7); on draws the shape, marks it
   current, keeps `li > button`; axe on the list; text contrast on every colour.
3. **Popover and dialog texts.** P7, with tests for both directions (into and out of a decision
   point), and that leaving a decision point shows its checkpoints (AC4).
4. **Width.** P8 and P9, with the fit checks above.
5. **In the browser.** A test project with its own term set (three steps, long names): wide,
   narrow, a Teams tab, keyboard, a screen reader, a contrast theme, a full phase change through
   the decision point, the checklist tied to all three steps (AC5), the hub's phase column (T2),
   and a project on «Fase» unchanged (AC7). The term set and the project are writes to the test
   tenant: asked for first.
6. **The term set and the upgrade.** P13 to P15 and P17 with terms of its own (D22), a new
   installation and an upgrade tried on the test tenant (asked for first), and AC10, AC11, AC13
   and AC14 checked there.
7. **The template package.** P18 in the hosting repository with the checklist of D23 and no term
   set of its own (D25), and AC12 checked by installing it from the catalog.
8. **The portfolio.** P22 to P24 after T4: the helper with unit tests, the mark with component
   tests and an axe scan, the three places that show the phase, the sort order with its upgrade
   step. AC15 and AC16 checked in the browser with projects on both term sets.
9. **The timeline.** Nothing to build: no new shape (D27), and the type stays as it is delivered
   (D28). AC17 and AC18 hold as the timeline is today.
10. **Documentation.** `CHANGELOG.md` under 1.16.0, the release notes, the wiki (the term property,
    the switch, the new term set and how to switch to it), and the rows for the phase selector and
    the portfolio overview in `.development-guide/spfx/tilgjengelighet.md` and `testoversikt.md`.
    GitHub writes are asked for first.

## Verification per criterion

| ID | Checked by |
|---|---|
| AC1 | Component test (the shape and the order), browser on the test project |
| AC2 | Component test (the popover holds name and description), browser |
| AC3 | Component test (current mark on the shape), `useChangePhase` test, a full change in the browser |
| AC4 | Component test: leaving a decision point lists its checkpoints |
| AC5 | Browser: checkpoints on all three steps in the hub's list reach a new project |
| AC6 | Browser at 1280, 1024, 480 and 360 px and in a Teams tab; screenshots kept with the slice |
| AC7 | Component tests with the switch off and with no marked term; the existing 13 cases and the e2e smoke test unchanged |
| AC8 | Outside this plan |
| AC9 | Browser with the full names, in both forms of O5 |
| AC10 | A new installation on the test tenant: the term set, its order and its properties read back |
| AC11 | An upgrade of an existing hub, run twice, and once after an apps-only upgrade; the term store compared |
| AC12 | The package installed from the catalog, and a project set up from it |
| AC13 | The e2e smoke test and a project on «Fase» after an installation and after an upgrade |
| AC14 | A project on the new term set taken through all ten steps, the portfolio overview read after each |
| AC15 | Component tests of the card's arrow and of the tag in the two tables; browser with a project in a decision point and one in a phase |
| AC16 | Unit test of the delivered order; browser: sorted and grouped by «Logisk rekkefølge», and by name as before |
| AC17 | Nothing is changed: the row in `Tidslinjekonfigurasjon.xml` and the diamond's component cases in `Timeline.test.tsx` are as before |
| AC18 | The component cases the bar, the diamond and the triangle have (`Timeline.test.tsx`); nothing about the shapes is changed |

## Backlog

Not planned in any slice; kept so it is not lost.

- **A setting for the decision points' shape** on the web part: the small arrow (the default),
  a hexagon, a diamond and a circle. The user raised it on 2026-12-08 and put the three on the
  backlog. All three were drawn in the session's preview, each small at rest and larger when
  current; the hexagon's stylesheet (low, at the arrows' angle, with its focus ring and its
  contrast theme drawing) is in commit `fff9e6c7e`.

## Checked against the sources (2026-12-08)

The requirement was read once more in every source at hand: the detailing of the requirement, the
solution overview, the quality assurance requirements, the other requirements, the assumptions,
the change log and the change summary, the Word version of the solution proposal, the customer's
spreadsheet (its sheets on phase terms, the checklist for BP 1 and the tasks) and the sketch.

- The Word version states the requirement and its nine criteria as the detailing does.
- All nine criteria are in the table above: AC1 to AC4, AC6, AC7 and AC9 are built here, AC5 and
  AC8 are configuration.
- Found, and now in the plan: the quality assurance page shows the phase sequence (D20, O6); the
  sketch differs from what is built (O7); reused terms are a condition for the new term set (P16);
  the phase is also shown as a tag on the project's front page (P28); the delivery needs a package
  and has a date (P29).
- Found, and no gap: Planner buckets do not follow the term set; the hub stores the phase as text,
  so a decision point's name reaches the portfolio as a phase's does; the logical order's format
  takes names such as «BP1»; the Teams criterion is about the project's page in the team that is
  connected to the project's group.

## Risks

- **The arrows' fixed height.** A long name in a narrow phase can outgrow the arrow. The smallest
  width and the wrapping are meant to prevent it; drawing the arrows anew to let them grow is a
  larger change and is not planned.
- **Ten steps in one row.** The new term set shows five phases and five decision points. At
  1280 px that leaves a phase about two thirds of the width it has today, so the standard sub
  texts wrap to more lines. Slice 4 checks it and reports before anything is restyled. Slice 5
  found it on a real page, where the row is about 820 px wide and not 1200: the texts ran out of
  the arrows. The smallest width of P8 was built then, and the ten steps stand in two rows.
- **Shared styles.** The phases' stylesheet was tuned for contrast and contrast themes in 1.15.
  The new block stands beside it and the layout rules are scoped to rows with a decision point,
  so the existing look is covered by the existing tests.
- **Customer colours.** A `PhaseColor` set by a customer is the customer's to judge, as for
  phases; the text takes black or white by contrast either way.
- **Teal beside green and blue, without an edge.** The colour is close to both neighbours by
  design, and the light shape has little contrast against the page, as the light phases have. The
  shape and the name carry the difference, so colour is never the only cue (WCAG 1.4.1). If the
  browser check in slice 5 shows the decision points blending in, the edge is the first thing to
  bring back to the user.
- **On by default.** Any installation where a term already carries a property named
  `DecisionPoint` would change look on upgrade. None is known, and the standard term sets have
  none.
- **Every upgraded installation gets a second term set** (D15), also those that never use it. It
  shows in the term store and nowhere else until a template names it.
- **Two term sets with the same phase names** (D22). The standard checklist is tied to the terms
  of «Fase» and does not serve the new term set: its checkpoints are O11. A project cannot go
  from one term set to the other and keep its phase, since the phase's term is another one; the
  phase is chosen anew (D17 has new projects only). The hub holds a phase as text (T2), so the
  portfolio should show «Konsept» from both term sets under one name: seen in slice 8, with
  projects on both.
- **A term set left half made.** With the state as the only gate, a template that fails midway
  leaves a term set the next upgrade takes for whole. The step's warning says to delete it from
  the term group and upgrade again.
- **A term set deleted on purpose comes back** at the next upgrade with templates, since the step
  reads only whether it is there.
- **The upgrading account must be a term store administrator** to bring the term set; otherwise
  the step warns and the installation is without it until an upgrade by one. Whether CI's app
  identity is one is not known, and CI will not show it: the term set is now on the tenant CI
  upgrades, so the step finds it there and applies nothing.
- **A later release cannot change a term that is there.** The template engine adds terms to a term
  set that exists and sets its order, and leaves every existing term's properties alone (T1,
  trial A). A change to a decision point's text after 1.16.0 needs a script step, not a template.
- **The hub's phase column** may not take or show a term from the second set as expected (T2).
  It is checked in slice 5, before the term set is built.
- **Matching on the name (P22).** The portfolio has only the phase's text. On the project card a
  step is known while its name is a label of a term in a phase term set; a term renamed after a
  project went into it has the round badge with the name's first letter until the project changes
  step again. The tables show the name as it is, and match nothing (D30).
- **Rows a customer has changed.** The upgrade changes the sort order only where it is as delivered
  (P24). An installation that has changed it keeps its own, and the release notes say how to set the
  new value by hand.
- **The delivery gets a pre-release of 1.16**, with whatever else the branch holds in January
  (D5). What that is, and whether it is fit to install, is checked when the package is built.

## Definition of done

- AC1 to AC7 and AC9 to AC18 hold on the test tenant, and the checks are recorded per criterion.
- An installation without marked terms looks and behaves as before.
- Unit and component tests pass, the coverage floors hold or are raised, lint passes,
  `validate-loc` reports no missing key.
- The axe scans pass, and the keyboard, screen reader and contrast theme checks are recorded.
- Changelog, release notes and the wiki describe the term property, the switch, the term set, the
  template and the mark in the portfolio.

## Slice log

### Setting up the worktree (2026-12-08)

- `rush install` with Node 26 (`~/.nvm/versions/node/v26.13.0/bin` first in `PATH`): 1 min 38 s.
- The shared library does not build until `src/loc/shared` exists: `npm run generate-resx-ts` in
  `Templates/` writes it into every solution. Then `rush rebuild -o pp365-shared-library`
  (1 min 22 s, 1031 tests). `rush build -T <project>` builds what the project depends on and not
  the project itself.
- The look is read from a static page, without a build of the solution: a script in the session's
  scratchpad compiles `ProjectPhases.module.scss` and `ProjectPhase.module.scss` with the
  installed `sass-embedded` and lays out the DOM the component renders, served by
  `python3 -m http.server` (`.claude/launch.json`, ignored by git). The scratchpad does not
  outlive the session.

### Slice 1: model and switch (2026-12-08)

- `ProjectPhaseModel.isDecisionPoint`: true for `DecisionPoint` set to `true`, whatever its case
  and surrounding spaces, since the value is typed by hand in the term store. (P1 said «read as
  `EndPhase` is»; `EndPhase` is parsed as JSON, which takes `true` only in lower case.)
- `showDecisionPoints` on the web part, `true` in `PROJECT_PHASES_DEFAULT_PROPS`, with a toggle
  «Vis beslutningspunkter» in the general group that shows the effective value where nothing is
  stored.
- Nothing is drawn differently yet.
- Green: the shared library's 1031 tests, the phase selector's 64. Commit `1cefae40f`.

### Slice 2: drawing (2026-12-08)

- The hexagon is as high as an arrow (1.5em: the arrow's line and its padding, 96 px, and 120 px
  when current) and 1.2em wide (77 px). As wide as it is high, ten steps did not fit a row of
  1200 px. Its points are 0.25em deep, as the arrows' are.
- The shape is a pseudo-element behind the button, not the button: a `clip-path` would cut the
  focus ring. The ring is drawn inside the hexagon, between its points, in the text's colour.
- A name of more than five characters is shown by the term's `PhaseLetter`.
- The accessible name is «{name}, beslutningspunkt», the name first (P5 is changed to say so).
- In a contrast theme the hexagon is drawn in the theme's text colour with the theme's background
  laid inside it, and in the selection colours when current.
- Read in the static preview, with the stylesheet as it is: ten steps share one row at 1200 px and
  wrap after the fourth phase at 1024 px; three steps share one row at 480 px with short names
  and take two rows with the full names in the terms, as at 360 px; no text is cut, and a sub
  text of 57 characters wraps to three lines inside its arrow. The focus ring and the contrast
  theme's drawing were read there too (the theme's colours stood in for by fixed ones).
- Not checked on a page in SharePoint, in Teams, or with a screen reader: slice 5.
- Green: all 482 tests of ProjectWebParts (seven new cases for decision points), the coverage
  floors met, lint and `validate-loc` clean.
- Commit `fbefbc335`.
- Changed after the user saw it (same day): the hexagon at an arrow's height was too heavy. It is
  now 72 by 48 px at rest and 88 by 96 px when current, with points of the arrows' angle at both
  (see D1 and «Drawing»); the focus ring lies as far in as the points are deep. A stylesheet
  change only. The preview's readings hold with more room to spare: ten steps on one row at
  1200 px.
- Changed again (same day, D21): the shape is a small arrow, 72 by 48 px, with a notch to the
  left and a point to the right at the arrows' angle, and 86 by 58 px when current. It lies in
  both neighbours, where the hexagon lay in the next step only. The name is in the middle of the
  shape's box, which is also the middle of its area: moved to the right to sit between the
  notch and the point, as the first preview had it, it looked off centre. The edge in a contrast
  theme is an arrow laid 2 px inside the shape's edges, since a smaller copy would leave the
  notch's edge thinner than the point's.
- Left for slice 5: the smoke test of the contrast theme (`e2e/tests/smoke/project.spec.ts`) reads
  every item of the list as an arrow (no pseudo-elements, a solid border). Its project is on
  «Fase», so it passes; a project with decision points needs the test to tell the two apart.

### Slice 3: popover and dialog texts (2026-12-08)

- `isShownAsDecisionPoint(props, phase)` in `ProjectPhases/decisionPoint.ts` is the one place that
  decides it, for the shape, the popover, the dialog and the text while the change runs.
- Seven new texts in the triad: the popover's action («Gå til dette beslutningspunktet») and its
  reason when disabled; the dialog's title («Gå til {0}»), its subtitle with and without a step to
  leave, and its question; the text while the change runs.
- Only the step the project goes to decides the wording. Leaving a decision point for a phase
  reads as any change to a phase («Endre til Planlegge fasen», «… fra BP2 til Planlegge fasen»).
- The dialog's title, subtitle and question are built in its hook (`texts`); the component
  formatted them inline before.
- Five new component cases, among them that leaving a decision point lists its checkpoints (AC4).

### Slice 4: width (2026-12-08)

- The slider «Max lengde fasetekst» goes to 120 (P9). The default is 50, as before.
- No smallest width for the phases (P8 is not built). In the preview the row wraps by itself
  before a text is squeezed: ten steps share a row at 1200 px and wrap after the fourth phase at
  1024 px, and three steps with a 67 character name, or a short name and a 57 character sub text,
  read in full at 1200, 480 and 360 px. A rule that changed how the phases wrap would have had to
  be kept apart from rows without decision points, for nothing gained.
- The tighter padding for more than six steps counts decision points as steps, as today (P8 said
  phases only). A row of five phases and five decision points is as crowded as one of ten phases,
  and the tighter padding gives the phases' texts the room.
- Left for slice 5: the same widths on a page in SharePoint, where the web part's column and the
  page's fonts decide, and in a Teams tab.
- Green after slices 3 and 4: all 487 tests of ProjectWebParts, the coverage floors met, lint and
  `validate-loc` clean.

### The phase arrows at other zoom levels (2026-12-08)

Asked for by the user after slice 4: at 110 % zoom the arrows looked broken, a light line between
a phase's box and its point. Outside the plan's slices, and for every installation.

- Cause: an arrow was three pieces, the phase's box and two triangles made of borders. At a zoom
  where a piece's edge falls on a part of a device pixel (80, 90, 110 and 120 %; not 100, 125 or
  150 %) each piece is smoothed on its own, and the page shows between them.
- Fix: the arrow is one shape, a `clip-path` polygon on one layer behind the button, in
  `--arrow-color`, which a mixin sets per level and state. «Bruk startpil» and «Bruk avsluttende
  pil» are the same shape without the notch or the point, with the layer's own rounded corners.
  The contrast theme's boxes are as before.
- A phase and a decision point are now stacking contexts of their own (`isolation: isolate`).
  The decision point's shape relied on the shadow for that, and the shadow is off in a contrast
  theme: behind a background, as the web part has, the shape would have been hidden there. The
  preview had no background behind the phases and did not show it; it has one now.
- Checked with Playwright against the preview, old stylesheet beside new, as device pixels at 80,
  90, 100, 110, 120 and 200 %, over eleven rows (the three levels, each current; start and end
  arrows; a phase alone; a colour of its own; seven phases with the tighter padding; a wrapped
  row; decision points). At 100 and 200 % five rows are the same to the pixel and the rest differ
  only along the slanted edges, where the old pieces were placed up to a pixel apart. At the
  other levels the old drawing has the line and the new has none.
- Checked under a real contrast theme (`forcedColors`), dark and light: the phases are boxes with
  an edge and no arrow layer, the current one in the selection colours, which is what the smoke
  test reads; the decision points keep their shape and their focus ring.

### Preparing slice 5 (2026-12-08)

Nothing written to the tenant yet; what follows is what the user is asked to approve.

- The term sets are made with PnP PowerShell from a small template with local custom properties
  (`Invoke-PnPSiteTemplate -Handlers TermGroups`, signed in interactively by the user), the way
  `Taxonomy.pnp` is applied. Not with sp-js-provisioning's local runner: it writes shared
  properties (T5), and the phase selector would not see the mark. The template is in the ignored
  working folder (`docs/beslutningspunkter-fasevelger/test/bp-test-1823-termsets.xml`): «BP-test
  1823 (tre ledd)» (Fase 0, BP 1, Fase 1, with a 57 character sub text) and «BP-test 1823 (ti
  ledd)» (Konsept to BP6), new terms with ids of their own, texts of our own.
- A project gets a term set through a template option: two rows in the test hub's `Maloppsett`,
  each Standardmal with one of the term sets, and a new site set up from each. This is the path
  a customer takes, and it reads AC1 as written («in a new project»).
- The local bundle of ProjectWebParts is served from this worktree and read in the user's Chrome
  (the built-in browser cannot load a local bundle on a SharePoint page).
- The session of the e2e user (`e2e/.auth/user.json` in the main checkout) is from 2026-11-18 and
  has expired; nothing here uses it.

### Slice 5: in the browser (2026-12-08)

On the test tenant, asked for first, with the local bundle of ProjectWebParts served from this
worktree and read in Chrome. Made there, and kept until the user says delete: the term sets
«BP-test 1823 (tre ledd)» and «BP-test 1823 (ti ledd)» in the group «Prosjektportalen», two rows
in the test hub's `Maloppsett` (ids 28 and 29), and the sites `BP1823TestA` (three steps) and
`BP1823TestB` (ten steps), each set up through the wizard from its template option, with their
rows in the hub's `Prosjekter` (51 and 52). `BP1823TestA` has four checkpoints made by hand and
stands in BP 1.

- AC1: on a new project the marked term is the small arrow between its two phases, with nothing
  set on the web part.
- AC2: its popover is a dialog named by the decision point and described by its description,
  with «Gå til dette beslutningspunktet».
- AC3: the project was taken from Fase 0 to BP 1. The dialog reads «Gå til BP 1», «Dette vil
  medføre endring fra Fase 0 til BP 1» and «Vil du gå til BP 1?». Afterwards BP 1 is the current
  step, a fifth larger and with `aria-current="step"`, and Prosjektinformasjon shows «Fase: BP 1».
- AC4: leaving BP 1 lists its two checkpoints. Cancelled there; the project still stands in BP 1.
- AC5, in the project's own checklist: checkpoints tied to each of the three steps show under
  their step. Not tried: checkpoints in the hub's list reaching a new project, which belongs with
  the reused terms of slice 6 (T1).
- AC6, and what it found. On the project's front page the selector's column is 821 px wide in a
  1512 px window, not the 1200 px the preview was drawn at. Ten steps shared it with a phase
  about 105 px wide: the sub texts took four lines and ran out of the arrows in two phases, and
  the row broke after the eighth step, with the last phase stretched across the second row. So
  P8 was built after all, in two rules that apply only where a decision point is drawn:
  - a phase has a smallest width of 8rem (the class `amongDecisionPoints`, set by the hook where
    the row has a visible decision point; two component tests). At 821 px the ten steps stand as
    three phases and two, each with its decision point, and no text leaves its arrow;
  - a decision point stays on the row of the phase before it. With the smallest width alone, a
    924 px row broke between a phase and its decision point, which then started a row. The phase
    now holds the decision point's room as a margin and the decision point is moved back into it
    (`:has()`, as the shared `Toolbar` uses), so the two wrap together, and stand where they
    stood. A browser without `:has()` wraps as before the rule.

  Measured after that in frames 1024, 640 and 400 px wide, for both sites: no step wider than
  its row, no sideways scrolling, three, two and one phase to a row for the ten steps, and for
  the three steps one row down to 640 px and two rows at 400 px.
- AC7. A project on «Fase» (`PR1808TestB`, read only) with the local bundle beside the deployed
  build: every phase's box, name and sub text has the same place and size to a tenth of a pixel,
  and no class of the decision points is set. The switch, in the web part's pane on
  `BP1823TestA`: «Vis beslutningspunkter» is on with nothing stored; off draws BP 1 as a phase
  with its sub text, named by its text; on again it is the small arrow. The page's edits were
  discarded.
- Keyboard: Tab goes from a phase to the decision point after it, in the row's order. The focus
  ring is drawn inside the arrow, 2 px in the text's colour. Enter opens the popover with the
  focus in it; Escape closes it and gives the focus back to the decision point.
- T2: after the change the project's row in the hub's `Prosjekter` has «BP 1» as its phase text
  (`GtProjectPhaseText`) and no term in the phase column, the term set not being the one the
  hub's column is tied to. The portfolio has the step's name to go by, as P22 assumes.
- T5, confirmed: read from the term store, the terms of a term set made by the provisioning
  engine have their phase properties as shared custom properties and no local ones, while a term
  set made from a PnP template has them as local ones. A term set from a template package gives
  the phase selector no sub text, level or mark today. Slice 7 waits for one of the two ways
  out (the engine writes local properties, or the model reads a shared one where the local one
  is missing).
- Not done: a Teams tab (it needs a team; asked for first), a screen reader, and a contrast theme
  on a real page (the preview was read under one after slice 4). AC9 is read only as far as the
  three steps' texts go: a 57 character sub text, no 67 character name.
- When a page is compared with the deployed build in the same tab, the debug session has to be
  taken out first (`spfx-debug` in the session storage): while it is there, a frame without the
  debug query loads the local bundle too.
- Green: all 489 tests of ProjectWebParts, the coverage floors met, no lint error.

### T1: reused terms (2026-12-08)

On the test tenant's term store, on the user's word, with PnP PowerShell 3.3.0 (the release pins
3.2.0; slice 6 tries the release's own). Three small templates were applied with
`Invoke-PnPSiteTemplate -Handlers TermGroups`, as `Taxonomy.pnp` and an upgrade template are, and
the term store was read back after each step, through CSOM and through the REST call the phase
selector makes (`sets/<id>/terms` with `localProperties`). The templates and the results are in
the ignored working folder (`docs/beslutningspunkter-fasevelger/test/t1-*`). Made in the group
«Prosjektportalen» and kept until the user says delete: «BP-test 1823 T1a (gjenbruk)», «BP-test
1823 T1b (kilde)» and «BP-test 1823 T1b (gjenbruk)». Four phases of «BP-test 1823 (ti ledd)» are
now reused in the first of them.

How a reused term is written: the term's own id, `IsReused="true"` and `IsSourceTerm="false"`.
The engine leaves such a term for a second pass, finds the term by its id anywhere in the term
store, and reuses it into the term set (`ReuseTerm`), then sets the template's local properties
on it. A term without the flags and with an id the term store has is an error.

- **Trial A, the upgrade's case:** a new term set that reuses three terms of a term set that
  exists, with two new terms between them. The reused terms are in both term sets under the same
  id, each with local properties of its own per term set, and the term set they came from holds
  what it held. The REST call gives a reused term one entry of local properties per term set,
  which `getLocalProperties` picks by the term set's id (a unit test covers a term in two sets).
  The custom sort order is as the template gives it, and the REST call returns the terms in it.
- **A reused term starts with a copy of its source's local properties.** The template's values go
  on top of them, key by key: a reused term given no properties had all of its source's, and one
  given two had those two and the source's third. Hence P30.
- **Run again:** nothing changes, and nothing is reported.
- **A changed template on a term set that exists:** terms that are there keep their properties,
  reused or not (a changed text and a new key were both left out). A reused term and a new term
  added to the template were added, and the order was set anew.
- **Trial B, a new installation's case:** one template makes a term set and a second one that
  reuses its terms. Same result, also when run again.
- **Trial C, a missing source:** a reused term whose id is nowhere in the term store is left out,
  with no error and no warning. The terms after it are made, and the order holds the missing id
  to no harm.
- **The template package**, read from the engine's code (sp-js-provisioning 1.6.1), not tried: its
  taxonomy handler looks a term up by its id anywhere in the term store and leaves one it finds
  where it is; it makes the others in the package's term set with `CreateTerm` and shared
  properties. It has no reuse. A package with this term set would, on a hub that lacks it, make a
  term set of the decision points alone. O10.
- For slice 6: the term set as P13 to P16 describe it can be built for the installation and the
  upgrade. A phase of the new term set is the same term as in «Fase», so the hub's phase column,
  which is tied to «Fase», can hold it; a decision point it holds as text only (T2). To be
  checked there with a project on the new term set (AC14).


### New terms, not reused ones (2026-12-09)

After T1 the user chose terms of its own for the new term set (D22). Before it was written down,
the code was read for what hangs on a phase having the same id in both term sets:

- **The phase checklist does.** `getChecklistData` keys the checkpoints by the row's term id, and
  `CopyListData` writes the hub row's term id to the project. The hub's «Fasesjekkliste» has 63
  rows, each tied to a term of «Fase». O11.
- **Nothing else found.** The hub holds a project's phase as text (T2); no search query in the
  templates or the web parts asks for a phase by its term id; the document templates' phase is
  read as text (`TemplateItem`); the Planner buckets come from the task rows' categories.
- **It is how the other term sets are made.** «Fase (Program)» has «Gjennomføre» and «Avslutte»
  as terms of its own. A catalog package with phases of its own (one was read) brings a term set
  with new ids, also for «Idé» and «Flere faser», and a checklist of its own on the hub, named as
  list content in its manifest.

What falls away: P16, P30 and the risks of a phase missing from «Fase» and of the terms of «Fase»
becoming reused terms. T1's findings stay above as a record of what the template engines do. The
three trial term sets of T1 are still in the test tenant's term store.

### Slice 6: the term set and the upgrade step (2026-12-09)

Built after D22 and D23, without a write to the test tenant:

- **The term set** «Fase og beslutningspunkt» (`34e78f98-10fe-48f2-9534-cd2cd0552f22`) in
  `Templates/Taxonomy/Taxonomy.xml`, after «Fase»: thirteen terms with ids of their own, in the
  order of P14 with «Flere faser» last. The six phases and «Flere faser» carry the English labels
  and the local properties they have in «Fase», copied by a script. BP1 to BP6 carry
  `DecisionPoint`, `ShowOnFrontpage` (false for BP1, D18), the sub text of P14 and a description,
  each in Norwegian and English, and the English labels «DP1» to «DP6». The descriptions and the
  English labels are the agent's wording: for the user to read through before the release, since
  a later release cannot change a term that is there.
- **The upgrade template** `Templates/Upgrade/1.16.0/1.16.0.xml` holds the same term set alone,
  in its group. The release build packs every folder under `Templates/Upgrade`, so `1.16.0.pnp`
  follows with no change to the build.
- **The upgrade step** in `Install/Scripts/PreInstallUpgrade.ps1`: `Test-TermSetExists` looks the
  term set up by its id in the whole term store, and `ApplyUpgradeTemplate "1.16.0"` runs while
  it is missing (P17 as changed: the state alone). An upgrade without templates skips it and
  says so; a failure is a warning that names the term set and what to do.
- **A test** `Templates/.tasks/phase-term-sets.test.js` (seven cases, `npm test` in `Templates`):
  the upgrade template holds the term set as `Taxonomy.xml` has it; the step looks for the same
  id; the steps come in order; a phase has the labels and properties it has in «Fase», so the
  three copies of the phase texts stay alike; only the decision points are marked; what the front
  page hides; no term shares an id with another.
- **The skill** `pp365-templates` got what T1 found about a template on a term set that exists,
  and when a new term set is gated on the state.

Checked here: 14 of the template project's 15 tests pass (one skips without generated project
templates, as before); both templates are read and packed by the release's PnP PowerShell 3.2.0
(`Read-PnPSiteTemplate`, `Convert-PnPFolderToSiteTemplate`), each with the thirteen terms, their
labels and local properties; the upgrade script parses.

The step was tried on the test tenant the same day: the next entry. The changelog and the
release notes belong to slice 10.

### Slice 6 on the test tenant (2026-12-09)

On the user's go-ahead the upgrade step was run against the test tenant's term store with the
release's PnP PowerShell 3.2.0: the two functions and the gate cut out of `PreInstallUpgrade.ps1`
as they are, with `1.16.0.pnp` packed as the release build packs it.

- **A fault found before any write.** `Get-PnPSiteCollectionTermStore`, which the step first used,
  returns nothing on the hub with 3.2.0, so the check threw, and in an upgrade the step would have
  warned and added nothing, every time. The term store now comes from `Get-PnPTaxonomySession`
  (`GetDefaultSiteCollectionTermStore`), probed read-only first: `GetTermSet` gives a null object
  for an id that is not there and a term set for one that is, whatever its group.
- **An upgrade without templates** (apps-only) skips the template and says so; the term set is
  still missing afterwards.
- **An upgrade with templates** adds the term set. Read back through CSOM and through the REST
  call the selector uses, it is as the template has it, with no difference: thirteen terms in
  order, each with its Norwegian and English label, its local properties under the term set's id,
  `DecisionPoint` on BP1 to BP6 alone, no shared property and no reused term. The empty sub text
  of «Flere faser» is stored as an empty value.
- **The same upgrade again** applies nothing: the gate finds the term set. The template applied
  once more past the gate changes nothing either.
- **«Fase»** reads the same before and after.

This is AC11 for the step, and the term set of AC10 as an upgrade makes it. Not tried: the step
inside a whole `Install.ps1 -Upgrade` of a built package; a new installation (`Taxonomy.pnp` holds
the same term set, which the test keeps alike, but applying it writes the order of every product
term set on the tenant anew, so it was left); CI's app identity against the term store; a project
on «Fase» after an upgrade (AC13); and a project on the new term set taken through its steps
(AC14), which needs a template option and a site on the test hub: asked for first.

The term set is now in the test tenant's term store under its real ids, for every hub there. If
its texts are changed before the release, it is deleted there and made again.

### A project on the new term set (2026-12-09)

On the user's go-ahead, on the test tenant: a row in the test hub's `Maloppsett` (id 30:
Standardmal with the new term set, and the standard checkpoints as its list content) and the site
`BP1823TestC`, set up through the wizard of the deployed build (1.15.0, test channel), with its
row in the hub's `Prosjekter` (53). Kept until the user says delete.

- **AC14.** With the local bundle of ProjectWebParts the project was taken through all ten steps,
  Konsept to BP6, each from the step's popover and its dialog. After every change the step was the
  current one (`aria-current="step"`, a phase 120 px high, a decision point 86 by 58 px), the
  project's phase was the step's term of the new term set, and the hub's row had the step's name
  as its phase text and no term (T2). Prosjektinformasjon read «Fase: BP6» at the end. The dialog
  for a decision point reads «Gå til BP2», «Dette vil medføre endring fra Konsept til BP2» and
  «Vil du gå til BP2?»; for a phase «Endre til Planlegge fasen» and «Dette vil medføre endring fra
  BP2 til Planlegge fasen».
- **The selector with the real term set:** five phases and five decision points, Idé and BP1 not
  shown (D18), and the term set's sub texts and descriptions in the popovers. A build without this
  change (the deployed one) draws the same project with the decision points as phases of full
  size.
- **The standard checkpoints do not follow (D22, now seen).** The setup copied the hub's 63
  checkpoints to the project's «Fasesjekkliste», and every one lost its phase: the row's term is
  not in the term set the project's phase column is tied to, and no value was stored. A template
  option made by hand on the new term set with the standard list content therefore gives 63
  checkpoints tied to no step. The package's own checklist (D23) is what gives the term set its
  checkpoints.
- **One row needs 1192 px** (O12). A phase's smallest width is 8rem of content with 8 px of
  padding on each side, and it holds its decision point's room: five pairs and their gaps come to
  1192 px. The front page's column was 1172 px in a 2527 px wide window, so the row broke as four
  pairs and one. A narrower window gives three and two, as in slice 5.
- Not read: the project in the portfolio overview (the search index did not have the new site
  yet; slice 8), and a screen reader.

### One row at the front page's widths (2026-12-09)

D24, proposal C, built on the selector:

- **Styles.** A phase's smallest width among decision points is 6rem, and a decision point is
  0.875em wide (56 px). The rules that keep a decision point with its phase are one mixin, used
  for both widths a decision point has. A step with the class `namesOnly`: a phase without a
  smallest width, as wide as its longest word and sharing the rest of the row, its name in 14 px
  (17 px when current) and its sub text left out; a decision point 0.8125em wide (52 px) with its
  name in 14 px (16 px when current).
- **Measuring.** `useNamesOnly` (a hook of its own, with the pure `getNeededWidth`), wired through
  `useProjectPhases`, the list's ref and the context to every step's class.
- **Tests.** Six cases for the measuring (the sum, a row without smallest widths, the limit to a
  pixel, narrower and wider with the measured width kept, other steps, a row of phases alone) and
  two component cases for the class.

Green: all 497 tests of ProjectWebParts (489 before), and no lint error.

In the browser, with the local bundle on the test tenant:

- `BP1823TestC` at the widest column (a list of 1172 px): the ten steps stand on one row with
  their sub texts, a phase 151 px wide and a decision point 56 by 48 px, BP6 current at 67 by 58
  px.
- The same page in a frame made narrower and wider: one row with the sub texts at a list of
  1034, 1000 and 996 px; names only from 960 px down, on one row at 946, 866 and 826 px (the
  width of a 1512 px window), the names in 14 px and a decision point 52 px wide; and the sub
  texts again when the list is wide again, with no reload. Below that the names wrap: two rows at
  686 and 526 px, three at 406 and 306 px, a decision point always on its phase's row, no step
  past the list and no sideways scrolling.
- `BP1823TestA` (three steps): one row with its sub texts, BP 1 current.
- A project on «Fase» (`PR1808TestB`): five phases of 209 px, no smallest width and none of the
  new classes.

Not checked: a real window of 1512 or 1536 px (the browser's window kept its width, and a frame
has no site menu, so the widths above are the list's own and not the frame's), a zoom of 110 %,
a screen reader and a contrast theme. Ten steps now show no sub texts in the row on a laptop;
three steps need about 380 px by the styles' numbers (not measured), so a row like the delivery's
keeps its sub texts on a front page.

### Slice 7: the template package (2026-12-09)

Built after D25 in the hosting repository's working tree (not committed there: the user runs git in
that repository), with its two hub templates written from here.

- **The generator.** `Templates/.tasks/generate-decision-point-package.js` (`npm run
  generate-decision-point-package -- <the package's folder>`) reads the standard checklist's 63 rows
  from the two content templates and the term ids from `Taxonomy.xml`, and writes the package's hub
  template in Norwegian and in English. Each holds one list, «Fasesjekkliste (Fase og
  beslutningspunkt)» and «Phase Checklist (Fase og beslutningspunkt)»: the phase column as the
  list's own column bound to the new term set (the content type «Sjekkpunkt» would bring it bound to
  «Fase»), the rows keyed on `GtSortOrder`, each tied to the phase of the same name in the new term
  set, and the standard checklist's permissions. No term set, and nothing else. The readers of a PnP
  template that the term set test had are now `Templates/.tasks/pnp-template.js`, shared by both.
- **Tests.** `decision-point-package.test.js`, 13 cases: the standard checkpoints in their order in
  both languages, each tied to the phase of the same name and none to a decision point or to a term
  of «Fase», a key on every row, the column bound to the new term set, no term set in the template,
  and the same term per row in both languages. `npm test` in `Templates`: 27 pass, one skips as
  before.
- **The package.** `packages/pp-standardmal-beslutningspunkter` («Standardmal med
  beslutningspunkter», 1.0.0). Its manifest names the term set as the template's phase term set and
  the checklist as list content (tied to this template, no default for others), asks for 1.16.0 and
  holds both languages; its project template is empty, and the setup lays it over the standard
  template. With a README and a changelog. It is marked `hidden`, so the catalog shows it to nobody
  until that is taken off. It has no thumbnail: the catalog's are illustrations, for the user to
  make. The name and the id are the agent's, for the user to confirm before the package is
  published, since an id cannot change afterwards.
- **Checked.** The hosting repository's validation passes for all 13 packages, its build made the
  `.pppkg` (seven files) and the catalog entry, and the manifest's list content names the generated
  lists in both languages with the rows' key among its fields.

Found while building, none of it changed:

- **Planner tasks.** The standard template preselects the standard Planner tasks beside the
  checkpoints (`PostInstall.ps1` ties both to its row). The package brings the checklist alone
  (D23). Imported, its template has the standard Planner tasks to tick in the setup, not
  preselected. As a cloud template it offers only what the package holds, so no Planner tasks. A
  copy of the 26 tasks in the package would close both. For the user.
- **The standard checkpoints are still offered.** The setup lists every list content of the hub for
  every template, so «Fasesjekkpunkter» can be ticked for this template too, and gives 63
  checkpoints without a phase. The README warns of it. The same holds for the catalog's other
  templates with phases of their own.
- **A cloud template is not checked for its term set.** The setup validates the phase term set of an
  imported template and stops where it is missing. For a cloud template it skips the validation,
  since publishing one provisions what it depends on. This package's term set is not provisioned by
  the package (D25), so on a hub without the term set a cloud template of it is set up unchecked.
- **A cloud template is Norwegian only.** `CloudTemplatePackage` reads the manifest's base hub
  template and list content, never the `localized` ones, so the English variant reaches an English
  hub by import alone. It holds for every package with a second language.
- **AC12 cannot be tried on the test tenant yet.** The release branch's version is 1.15.0, and the
  catalog refuses a package whose `minPPVersion` is newer than the installed version: it takes the
  version raised to 1.16.0, or a test copy of the package that asks for 1.15.0. The package must
  also be within reach: pushed to the hosting repository (hidden, and shown with the catalog's flag
  for hidden packages), or served from another catalog address.

Left of slice 7: the user's commit in the hosting repository, a thumbnail, the name confirmed, and
AC12. The Planner tasks were decided the day after (D26, next entry).

### Slice 7: the Planner tasks, with the decision points (2026-12-10)

D26 built:

- **The generator** writes a second list into each hub template, «Planneroppgaver (Fase og
  beslutningspunkt)» and «Planner Tasks (Fase og beslutningspunkt)»: bound to the product's content
  type for a Planner task, its rows keyed on `GtSortOrder`. It holds the standard tasks as they are,
  and a task for each decision point from the term set's own texts: the title from the step's name
  and sub text («BP2: Beslutte oppstart av planleggingsfasen»), the description from the step's
  description, the bucket of the phase before the step, a sort order 50 after that phase's last
  task, the label in `GtPlannerTags`, and a checklist of four items.
- **Tests.** Eleven more cases (38 pass, one skips as before): every standard task as it is, one
  task for each decision point named and described as its term, last in the bucket of the phase
  before it, the keys in order and none twice, the checklist within what Planner takes (20 items of
  100 characters), and a task at the same places in both languages.
- **The package.** Its manifest names the list as Planner task content for the plan
  «Prosjektoppgaver» («Project Tasks»), in both languages, and its README tells where the decision
  points are in Planner. The hosting repository's validation and build pass, and the `.pppkg` is
  built anew.

Read from the setup's code while choosing, none of it changed:

- Buckets are made in the alphabetical order of their names (`CopyListData` sorts the rows by
  `GtCategory` before `GtSortOrder`), not in the phases' order. How Planner then shows them is not
  looked at in a real plan.
- The label's colour is Planner's: the setup gives the plan its labels in the order they come, so
  one label takes the first colour.
- By the code, a project that also gets the standard Planner tasks gets no task twice: the plan is
  found by its title, a bucket by its name, and a task by its title in the bucket.

Not tried: a project set up with these tasks, which waits with AC12. The first item of the decision
points' checklist names «den som skal beslutte» and not the project owner, since the term set lets
the organisation decide at BP1, BP2 and BP6.

### The timeline, read for O9 (2026-12-10)

The user answered O9: no hexagon, a decision point on the timeline can be «vanlig rektangel som
fasen har idag» (D27). Read from the templates and the code before anything is changed, since the
type is no rectangle today:

- **The delivered types.** `Tidslinjekonfigurasjon` has «Beslutningspunkt» as a diamond in
  `#6495ed`, in the category «Styring», and «Fase» as a Bar in `#2589d6`, in «Leveranse». The rows
  are seeded with `Skip`, so an upgrade changes none that exists.
- **A point and a rectangle are placed differently.** A diamond or a triangle stands on the
  element's end date, 22 px wide, with no text (it is named by its title, and the form says the end
  date is required for such types). A Bar runs from the start date to the end date with its title
  inside, in a light tone of the type's colour, and is at least 28 px wide.
- **A Bar needs a start date.** The content type does not require one. By the code a Bar without it
  gets no start time on the project's timeline (`transformItems.ts`) and an invalid one on the
  portfolio's (`useProjectTimelineDataFetch.ts`); what the calendar then draws is not tried.
- **A day is a few pixels.** The timeline opens on thirteen months (a month back, a year ahead), so
  a Bar of one day is drawn at the least width, 28 px, with 10 px for its name inside the edge and
  the padding.
- **Nothing has to be built for a rectangle.** The shape is the choice field `GtElementType` on the
  type's row, so an installation can set Bar on «Beslutningspunkt» today.

Shown to the user as three drawings of the two rows: the diamond as today, a rectangle over a period
and a rectangle of one day. Which the delivered type has is asked (O9); proposed is to leave it.
Nothing is changed in the code or the templates.

### The diamond stays, and T4 (2026-12-10)

The user chose the diamond («Behold diamanten», D28), so slice 9 has nothing to build. T4 was then
read from the code and the templates, and the three places of slice 8 with it:

- **A term set is one request, kept for an hour.** The phase selector reads
  `termStore/sets/{id}/terms` with the local properties in one request
  (`ProjectDataService.getPhases`) under `DefaultCaching`: the browser's local storage, sixty
  minutes, keyed on the address. The helper of P22 can read the same way.
- **How many term sets.** `Maloppsett` is delivered with three rows: the standard and the parent
  template name no term set and get «Fase», the program template names «Fase (Program)». With 1.16
  comes «Fase og beslutningspunkt». In the catalog five of thirteen packages name a term set, one of
  them the product's new one. So an installation with every catalog template has seven, and one with
  none has two that a template names.
- **What a page view costs.** One read of the `Maloppsett` rows for the ids, and one request for
  each term set, side by side, the first time in an hour in that browser; nothing after that. How
  long a read takes on a tenant is not measured; it is read in the browser when slice 8 is tried.
- **The three places today.** The portfolio overview's phase column is delivered as the type Text, a
  plain text; where a customer has set Tags, `TagsColumn` draws a tag with an icon for
  `GtProjectPhase`, so the mark must cover both. The project list has the text in a cell
  (`ProjectList/List/useColumns.tsx`). The project card has a round badge with the first letter of
  the phase, named by the phase to a screen reader, with a tooltip (`ProjectCard.tsx`).

The mark was drawn for the user in two forms, each in a table cell and on a card: A, the name in the
small teal arrow in both; B, a small dark teal arrow before the name in the cell and a round teal
badge with the name on the card. Asked; nothing is built.

### Slice 8: the phase mark in the portfolio (2026-12-10)

Built after D29, in three solutions, and pushed. The logical order (P24) is not touched yet.

- **The lookup (P22, widened by D29).** `fetchPhaseAppearances` in the shared library reads «Fase»
  and the term sets the hub's template options name, each once and under the cache the phase
  selector uses, and `buildPhaseAppearances` gives every label of every term its appearance: the
  step's colour at rest, black or white text by the contrast, its letter, and whether it is a
  decision point. A name two term sets share keeps the first, «Fase» first. A term set that cannot
  be read is left out, and a hub whose template options cannot be read has «Fase». One read per hub
  and page, however many web parts ask.
- **The colours are the selector's.** The default colours and the choice of text colour moved from
  the selector's hook to the shared library (`util/phaseColors.ts`), and the selector reads them
  from there: one definition for both.
- **The mark (P23, widened by D29)** is `PhaseMark` with `PhaseAppearancesProvider`: the selector's
  arrow, its point a sixth as deep as it is high, drawn behind the text so a focus ring round it is
  not cut. In a cell a phase is 24 px high and a decision point 20; on the card 28 and 24. A
  decision point is told by colour and size to the eye and by «BP2, beslutningspunkt» to a screen
  reader. In a contrast theme the arrow is the theme's text colour. The sizes are the agent's, for
  the user to judge from the screenshots.
- **Where it is used.** The portfolio overview's phase column, found by its internal name, whatever
  type the column is set to (the program's overview is the same component); the project list's phase
  cell; the project card, in the list and as the web part of one card: a phase with its letter, a
  decision point with its name where it is five characters or fewer, otherwise its letter. A name no
  term set has, and «Ikke satt», are shown as before.
- **Tests.** Shared library: 28 new cases (colours, lookup, the read, the mark with an axe scan),
  and its coverage is 82 % of the lines against a floor of 78. PortfolioWebParts: seven new cases
  and one changed (the cell, the list's cell, the card), run with the files of the overview, the
  list and the card, not the whole suite, so its coverage is not read. The selector's 29 cases pass
  as they were. `validate-loc` reports no missing key for the one new text.

On the test hub with the local bundle (read only, the hub's front page and «Porteføljeoversikt»):
the cards, the list view and the overview's phase column drew the arrows, the test projects in «BP
1» and «BP6» as teal decision points and the others green or blue by their level. «BP 1» is a term
of a test term set that only a template option names, so the read through the template options
holds. The second page asked for no term set: the browser had them from the first.

Not done: the logical order and its upgrade step (P24, AC16); the whole test suite of
PortfolioWebParts and its coverage; the program's overview, an English hub, a screen reader and a
contrast theme in the browser; how long the first read takes; the mark in `ProjectInformation` (P28,
not confirmed). Group headers and the filter panel still show the phase as text.

### Slice 8 after D30: a tag in the tables, the badge's colours on the card (2026-12-11)

Built the day after slice 8, when the user had seen the arrows of D29 and chosen again (D30), and
pushed. The logical order (P24) is still not touched.

- **The tables.** The project list's phase cell is a tag (`OverflowTagMenu`), as the fields beside
  it are. The portfolio overview's phase column is rendered by the tags type (`TagsColumn`) also
  where it has the type it is delivered with, text. A column given another type keeps it, and so
  does a value the column has a configuration for (`Prosjektkolonnekonfigurasjon`); the arrow of
  slice 8 took the place of both. The program's overview is the same component.
- **The icon** is `PhaseArrowFilled` in the shared library, made with Fluent's `createFluentIcon` on
  Fluent's 20 px grid: the selector's arrow, a notch to the left and a point to the right, which
  Fluent has no icon of. It is sized and coloured as Fluent's own. `TagsColumn` gave the phase
  column a circle with a chevron before, so an installation that had set the column to tags gets the
  new icon too. It has the form of the card's arrow, 36 wide to 28 high with the notch and the point
  a sixth as deep as it is high, which is 13 by 10 px in a tag: the user's wish the same day («litt
  høyere enn lengre»), after seeing a first one that was lower and longer, with a deeper point.
- **The card.** `PhaseMark` is the card's badge alone: a phase's letter, or a decision point's name
  where it is five characters or fewer and otherwise its letter, 28 px high and 24 for a decision
  point. It takes its colour (`--phase-mark-color`) and its shadow (`--phase-mark-shadow`) from its
  host, and its text colour too. The card gives it the round badge's see-through white, its hover
  colour and its shadow. The shadow is cast by a solid arrow and cut away where the arrow is: a
  `drop-shadow` on the see-through arrow itself showed through it, and the arrow was darker than the
  round badge beside it.
- **What went out.** The lookup gives a name its letter and whether it is a decision point, and no
  colours. The selector's default colours and its choice of text colour are back in its own hook, as
  before slice 8, and `util/phaseColors.ts` is gone from the shared library. The portfolio overview
  no longer reads the term sets, and the project list reads them for its cards, not for its list
  view.
- **Tests.** Shared library: the whole suite passes, 1059 cases in 117 files; the mark has nine
  cases, the lookup seven and the tag's icon three, and the coverage is 82 % of the lines against a
  floor of 78. PortfolioWebParts: the whole suite passes, which slice 8 had not run: 505 cases in 70
  files, the four cases of the overview's cell and the one of the list's cell written anew, and 82 %
  of the lines covered against a floor of 67. The selector's 29 cases pass as they were before slice
  8.

On the test hub with the local bundle (read only, the hub's front page and «Porteføljeoversikt»):
the cards showed «BP 1» and «BP6» as low arrows and the phases as arrows with A, K, P and I, in the
same white as the round badge of a project without a phase beside them. The list view showed 13
phase tags, none cut short in the column's 116 px (the widest, «Identifisere», is 93 px), and the
overview 14, a decision point's tag as a phase's. The overview's page asked for no term set and no
template option.

Not done: the logical order and its upgrade step (P24, AC16); the program's overview, an English
hub, a screen reader and a contrast theme in the browser; the mark in `ProjectInformation` (P28, not
confirmed). Group headers and the filter panel show the phase as text, as before.

### Slice 8: the logical order (2026-12-11)

Built on the user's «Ja, gå videre», and pushed. It ends slice 8, but for what can only be seen on a
hub.

- **The delivered order (P24).** `Lists_ProjectColumns_Fields_GtFieldCustomSort_Value` is «Logisk
  rekkefølge» with BP1, Konsept, BP2, Planlegge, BP3, Gjennomføre, BP4, Avslutte, BP5, Realisere,
  BP6, and in English «Logical order» with DP1, Starting up, DP2 and so on: the steps of «Fase og
  beslutningspunkt» in the term set's order. «Idé» stays out, since the order's format holds names
  of letters, digits and spaces and never held it, and «Flere faser» is no step. A project on «Fase»
  sorts as before. A value the order does not name comes first, as before.
- **The groups, which the proposal did not foresee.** AC16 asks for the order in groups too, and the
  design said no code would change. But the overview listed its groups by their names whatever sort
  was chosen: grouped by the phase and sorted by «Logisk rekkefølge», it showed the phases
  alphabetically, before this branch too. `createGroups` now lists the groups in the order of a
  custom sort chosen for the group column, in the direction chosen, with the values the order does
  not name first and by name among themselves. Grouped by another column, or sorted by name, the
  groups come by their names as before. It reaches every custom sort, not only the phases', so it
  has a line of its own in the changelog under «Forbedringer».
- **The upgrade step** is in `PostInstallUpgrade.ps1`, for an upgrade from before 1.16.0: the
  project columns are seeded once, so an existing hub's row is written there, and only where it
  holds an order the product delivered. That is the Norwegian one of 1.9.0, which was written into
  the template until 1.12.0 and so can stand on a hub in any language, or the English one of 1.12.0.
  The row gets the order of the hub's language. An order somebody has changed, an empty one, and a
  row that already has the new order are left, each with a line in the log. The delivered orders are
  spelled in ASCII in the script, so the comparison does not depend on how the file is read.
- **Tried.** The step was run with PowerShell 7 against made-up rows, the resources read from the
  two resource files: the Norwegian and the English delivered order, the Norwegian one on an English
  hub, one with a line end after it, the new order, an order of the customer's own, the delivered
  order in other case, no order, no phase column, and an upgrade from 1.16.0. It wrote in the first
  four and in no other.
- **Tests.** Templates: two new cases, that the order in both languages lists the term set's steps
  in their order, and that the step's delivered orders are the new ones without the decision points;
  40 pass and one is skipped, as before. Shared library: two new cases for how the column model
  reads the order; the whole suite passes, 1061 cases in 117 files. PortfolioWebParts: two new cases
  for the groups; the whole suite passes, 507 cases in 70 files. Coverage is 82 % of the lines in
  both, against floors of 78 and 67.

Not done: the step against a hub, and AC16 in the browser (sorted and grouped by «Logisk rekkefølge»
with projects on both term sets), which needs the row changed on the test hub and is asked for
first; a new installation; the line in the release notes on how to set the order by hand where a
customer has changed it (slice 10).

### The logical order on the test hub (2026-12-14)

Run on the user's «Ja, kjør det»: one value written on the test hub, the custom sort of the phase
row in the project columns.

- **The step** was taken out of `PostInstallUpgrade.ps1` as it is and run with the release's PnP
  PowerShell 3.2.0. The hub is Norwegian and was last installed with 1.15.0, and its row held the
  Norwegian order as delivered. The first run wrote the new order; the second wrote nothing, said
  the row already had the decision points, and left the row's time of change as it was. What the row
  held before is saved beside the trial script, outside git.
- **Sorted (AC16),** in «Porteføljeoversikt» with the local bundle: by «Logisk rekkefølge» the
  project in BP6 came last, after the two in «Avslutte»; under the old order it came first, among
  the values the order does not name. Those values came first as before: «Detaljprosjektering», the
  projects without a phase, «Identifisere», and «BP 1», which with its space is a step of a test
  term set and not the product's BP1. A customer's own steps sort so until the customer names them
  in the row.
- **Grouped (AC16):** grouped by the phase and sorted by «Logisk rekkefølge», the groups were BP 1,
  Detaljprosjektering, Identifisere and «Ikke satt», the values not named, by name, and then
  Konsept, Planlegge, Avslutte and BP6. Sorted the other way they were BP6, Avslutte, Planlegge,
  Konsept and then the four not named. Sorted «A til Å» they came by their names, as before the
  change.
- **What it does not show.** Of the product's decision points the hub has a project in BP6 only, and
  none in «Gjennomføre» or «Realisere», so a decision point between two phases is seen in the unit
  tests and not in the browser. The hub runs 1.15.0, which lists the groups by name: the order of
  the groups is seen with the local bundle only, until this branch is released. The sort without
  groups works on the hub as it is.
- **On the way:** the search answered 429 for the page's first twenty seconds, and the overview
  showed its placeholders until PnPjs's retries got through. It has nothing to do with the change.

The test hub's row keeps the new order: it is the product's value for 1.16. Not done: the step
inside a whole upgrade, and a new installation.

### Slice 10: the documentation (2026-12-14)

Written on the user's «Ja, start den», and pushed. Nothing was written to GitHub but the push.

- **The changelog** has two lines under «Ny funksjonalitet», the decision points with a pointer to
  the release notes and the term set, and two under «Forbedringer», the card with the tags and the
  logical order, beside the line for the groups from slice 8.
- **The release notes.** `releasenotes/1.16.0.md` is new on this branch, with the head another
  branch of 1.16 gave its copy, and one section, «Beslutningspunkter i fasevelgeren»: how it looks
  and works, the switch, the term set, how to take it into use, the portfolio, and the logical order
  with the value to set by hand where a customer has changed it. Three pictures from the test hub
  are in `releasenotes/assets/1.16/`. Both branches add the file, so the one merged second takes the
  two sections under the one head. The template package's name is a TODO in the notes: it is not
  confirmed, and the package is not published.
- **The guide.** `testoversikt.md` has the rows of the phase selector, the portfolio overview, the
  shared list, the project list and the project card with the counts of the last full runs, rows for
  the phase mark and the column model in the shared library, and a line for the templates' tests.
  `tilgjengelighet.md` says for the same four what a decision point, the card's arrow and the tag
  are to a screen reader and in a contrast theme, and what is not tried: a screen reader, a contrast
  theme in the browser and a Teams tab.
- **The skill.** `pp365-ui` has `PhaseMark` with its provider in the table of shared pieces, and a
  line on an icon of our own where Fluent has none (`PhaseArrowFilled`).
- **The wiki** has no text on phases or their term properties today. The section «Faser og
  beslutningspunkter» for the page «Tilpasninger» is written as a draft in
  `docs/plans/phase-selector-decision-points-wiki/`, as the usage statistics plan kept its page: the
  term sets, the properties on the terms, a customer's own decision points, the switch, how to
  switch term set (P19), and the logical order. It is not published: it describes 1.16.0 and the
  package, and neither is out. Publishing it is a GitHub write, asked for then.
- **Found:** the templates' tests (`npm test` in `Templates`, 41 cases) are run by neither `rush
  rebuild` nor CI, whose `test:tasks` takes the root's `.tasks` only. The guide now says so; adding
  them to `test:tasks` is a change of the build, left for the user to decide.

Not done: the wiki's publishing, and the English page there; pictures of the popover, the dialog and
the names-only row, which the release's editor may want; the package's name in the notes and the
draft.

### The tag in Prosjektinformasjon, and the templates' tests in the build (2026-12-14)

On the user's «Ta med 2 og 4 først», before the pull request is opened.

- **The tag (D31).** `useProjectProperty` gives the phase's tag `PhaseArrowFilled` from the shared
  library in both places it chose the circle with a chevron: the tag made from the phase's text, and
  the icon a taxonomy field named `GtProjectPhase` gets. Two component cases in
  `ProjectProperties.test.tsx`: the phase's tag has the arrow's path for its only icon, and another
  tag has not.
- **The templates' tests.** `npm run test:tasks` in the root now takes `Templates/.tasks/*.test.js`
  beside the root's `.tasks/*.test.js`, so the step that runs it after the build in
  `ci-build-debug.yml` (every pull request, and a push with `[build-debug]`) runs them too. They
  need `xml2js` from the Rush project `pp365-templates`, which the build's `rush install` gives, and
  the project templates the rebuild writes, without which one test is skipped. `rush rebuild` does
  not run them, and the deploying workflows are not changed. The guide's rows, the workflow's
  comments and the release skill say so.
- **Run:** ProjectWebParts' whole suite (`npx heft test`: 75 files, 499 cases, coverage 71.46 % of
  statements against a floor of 60); `npm run test:tasks` in the root, 143 cases, with one skipped
  before `npm run build` in `Templates` had written the project templates and none after.
  `npm run check-skills` passes.
- **Not done:** seen in the browser; the icon is the one the tables show, and the tag's markup is
  unchanged.

### AC12: the package from the catalog, on the test hub (2026-12-15)

On the user's «Ja, prøv malpakken», as an administrator of the test hub. The hub runs 1.15.0 (the
installation log's newest entry is `1.15.0.10ee86d`, test channel), so with a test copy.

- **The test copy.** The hosting repository's working copy of the package with `minPPVersion`
  1.15.0 and nothing else changed, zipped as its `.pppkg`, and a catalog of the 13 entries where
  this package's entry names the copy and is not hidden. Both were served from ProjectWebParts' dev
  server (a folder under `temp/`, which it gives with `Access-Control-Allow-Origin: *`). In the one
  tab, `fetch` of the default catalog address was answered with the test catalog, and the catalog's
  copy in localStorage was removed before and after. The hub's configuration was not touched, the
  tab's `PP_DISABLE_TELEMETRY` kept the test's events out of the usage statistics, and nothing in
  the hosting repository was changed.
- **The catalog** (the deployed test-channel build) shows the package with its name, description,
  tags, «Norsk, Engelsk», its two lists and two list contents by name, and the changelog as history.
  The card has initials for a picture (no thumbnail) and cuts the name after «Standardmal med
  beslutnin»; the whole name is in the tooltip and in the details.
- **The import** («Kopier til min installasjon») took 58 s and ended «Malpakke importert»: every
  step green, the extensions' step skipped (the package has none), and no warning or error line in
  the advanced log. It made the two lists, each with its own permissions, 63 and 32 rows, rows 30
  and 31 in `Listeinnhold`, the project template in
  `Malbibliotek/pp-packages/pp-standardmal-beslutningspunkter/` and row 31 in `Maloppsett`:
  «Importert», the project template «Standardmal», the phase term set `34e78f98…`, and both list
  contents tied to this row and to no other.
- **Read back from the hub.** All 63 checkpoints have a phase of the new term set (Idé 8, Konsept 9,
  Planlegge 16, Gjennomføre 12, Avslutte 12, Realisere 6) and none a decision point. The 32 tasks
  are the 26 standard ones and one for each decision point, in the bucket of the phase before it,
  with the label, the description and the four checklist items.
- **The setup** (the deployed wizard, 1.15.0) on a new site, `BP1823TestD`: the template is offered
  with its description, its two list contents are ticked and first in the list, and the standard
  «Fasesjekkpunkter» and «Planneroppgaver» are offered unticked. The setup took 5 min 9 s, and the
  hub's log says «provisjonert uten feil». On the project, `Prosjektegenskaper` and `Fasesjekkliste`
  have the phase column on the new term set, the 63 checkpoints all have a phase and are open, the
  template and both list contents are recorded, and the hub's `Prosjekter` has row 55.
- **Planner, in a real plan** (the project's page «Oppgaver»): the plan «Prosjektoppgaver» has six
  buckets in the alphabetical order of their names (Avslutte, Gjennomføre, Idé, Konsept, Planlegge,
  Realisere) with 5, 6, 4, 7, 6 and 4 tasks. A decision task has the label «Beslutningspunkt» in
  Planner's first colour (pink), the description as its notes and the four checklist items in order.
- **This branch's phase selector** (the local bundle) on the project: five phases and five decision
  points on one row at 1172 px (a phase 153 by 96 px, a decision point 56 by 48 px and named «BP2,
  beslutningspunkt»), Idé and BP1 hidden (D18). The project was taken to Konsept and on to BP2: the
  popover names and describes BP2, leaving Konsept lists its nine checkpoints from the package, the
  dialog asks «Vil du gå til BP2?», and afterwards BP2 is the current step (67 by 58 px,
  `aria-current="step"`) and both the project's properties and the hub's row say «BP2».

Found (the first two are settled the same day, see below; the others are left as they are):

- **A bucket shows the decision task first, not last.** Planner's board lists a bucket's tasks with
  the newest on top, so the reverse of the sort order: the decision task, made last, is at the top.
  The standard tasks are reversed the same way, so it is the setup's and not the package's. The
  package's changelog and README said «lagt sist i bøtten».
- **The Planner rows on the hub have the content type «Element»**, not «Planneroppgave». The hub
  template binds the content type and keeps the list's own (`RemoveExistingContentTypes` false), so
  «Element» stays the default and the rows get it. The setup reads a row by its fields, so the
  project's tasks are as they should be (seen). An administrator who opens a row in the hub's list
  sees its title alone until the content type is changed in the form. The catalog's packages for
  building and construction projects declare their Planner lists the same way.
  `RemoveExistingContentTypes: true` in the generator would leave «Planneroppgave» alone on a list
  the import makes.
- **SharePoint's own first-run dialog stood over the wizard.** On the new site's first load
  «Begynn å utforme nettstedet» was in the page, not drawn (`display: none`), with its backdrop
  over the whole page: the wizard took no click until the dialog's «Kanskje senere» was pressed by
  script. Seen once, in an automated tab, with the deployed 1.15.0 wizard; not tried by hand.
- **Whoever imports gets Full control of the new lists by name.** Breaking the inheritance without
  copying adds the one who runs it beside the three groups the template names. The hub's other
  lists made by an import have it too; the standard lists have the groups alone.
- **The row in `Maloppsett` keeps the address the package came from** (`PpPkgSourceUrl`), here the
  local test server.

Not tried: the English variant on an English hub, an update of an imported package, the package as
a cloud template, and the real package from the real catalog, which waits for the version 1.16.0
and the commit in the hosting repository.

Kept on the test tenant until the user says delete: the two lists, rows 30 and 31 in
`Listeinnhold`, row 31 in `Maloppsett`, the package's folder in `Malbibliotek`, and the site
`BP1823TestD` with its group, its plan and row 55 in `Prosjekter`.

The two findings in the package were settled the same day, at the user's word («Ja, rett begge»):

- **The wording, not the order.** The package's README says the task is made last in its bucket,
  and that Planner, which shows the newest task first, has it on top; its changelog no longer says
  «sist». The order stays: it is the setup's, for every template's tasks. Where D26 and the entries
  above say «last in the bucket», read the row's place in the list.
- **«Planneroppgave» is the list's only content type.** The generator writes
  `RemoveExistingContentTypes: true` for the Planner list, as the hub's standard list has it
  (`Planneroppgaverv6.xml`) and as the project template declares eleven of its twelve lists. The
  engine then removes «Element» from a list the import makes, before the rows are written. A test
  holds the list to the standard list's binding (43 cases in `Templates`, 145 with the scripts').
  Both hub templates are written again, with that one line changed, and the `.pppkg` is built again
  in the hosting repository's working tree.
- **An existing list keeps its content types:** the engine removes them only from a list made in
  the same run. The test hub's list from the first import is as it was, and an update of an imported
  package gets one line more in the compatibility check, which says so.
- **Tried on the test hub the same day** (the user's «Ja, prøv den»), with a second test copy of the
  rebuilt package: an id and a name of its own («… (test 2)»), list names that end in «test 2», and
  1.15.0 as its least version (the hub's footer said 1.15.0.183241c). The import took about a
  minute, with every step done and 135 writes, one more than the first import's: the removal. None
  of the advanced log's 67 lines is a warning or an error; it names «Element» as removed from the
  Planner list, and the folder type and «Planneroppgave» as kept. Read back: the list has
  «Planneroppgave» and «Mappe», all 32 rows are «Planneroppgave», and the six decision tasks have
  their bucket, label and sort order. The form of BP2's row shows the content type, the
  description, the bucket, the checklist and the label. Beside it, the first import's list still
  has «Element» on its 32 rows, and the standard list «Planneroppgave» on its 26.
- **A test copy's catalog needs the package's folder too.** The catalog reads a package's content
  summary from `manifest.json` beside the changelog's address: with the changelog alone there, the
  card said «Kunne ikke laste innholdsoversikt». The test set-up's, not the package's.
- **Not tried:** a project set up from the second copy. The setup reads a row by its fields, and the
  standard list's rows have the same content type.

Kept on the test tenant from the second import, until the user says delete: the lists
«Fasesjekkliste (Fase og beslutningspunkt test 2)» and «Planneroppgaver (Fase og beslutningspunkt
test 2)», rows 32 and 33 in `Listeinnhold`, row 32 in `Maloppsett` («Standardmal med
beslutningspunkter (test 2)») and the folder
`Malbibliotek/pp-packages/pp-standardmal-beslutningspunkter-test2`.

### The release branch merged in (2026-12-17)

On the user's «Ja, flett inn». `releases/1.16` got twelve commits on 2026-12-15 and 16, and the pull
request was in conflict with it from the 15th. GitHub runs no pull request build while a pull
request conflicts, so the last one was on `f3a81dee6`: the three pushes after it, the generator's
fix among them, were tested here and built by no one.

Four files conflicted, and each keeps both sides:

- **`CHANGELOG.md` and `testoversikt.md`:** both branches' lines, this branch's after the release
  branch's in each section. The overview keeps this branch's line on the templates' tests and takes
  the release branch's line on the scripts' tests.
- **`Install/Scripts/PreInstallUpgrade.ps1`:** both branches had added a check for a term set at
  the same place. Both stay, since they answer a term store that cannot be read differently on
  purpose. `Test-TermSetInTermStore` (#1818, template 1.8.1) counts it as a missing term set, so a
  failed check never skips a template. `Test-TermSetExists` (this branch, template 1.16.0) throws to
  its caller, which warns and applies nothing: applied to a term set that is there, the template
  puts back terms a customer has removed. The comment on the second says so now.
- **The project list's `useColumns.tsx`:** a site that awaits the setup (#1807) says so in the phase
  column, in plain text as on the release branch, and a project shows its phase as the tag with the
  arrow icon (D30). The list's tests hold both.

What the merge changes for what is written above:

- **The Planner buckets come in the phases' order** (#1810): the setup now makes them by the lowest
  sort order among each bucket's tasks, not by their names. For the package's rows that is Idé,
  Konsept, Planlegge, Gjennomføre, Avslutte, Realisere. D26's reason, the notes read from the
  setup's code on 2026-12-10 and the plan of `BP1823TestD` say «alphabetical»: that was the setup
  then. The tasks of a bucket are made in their sort order as before, so a decision task is still
  the last one made in its bucket, and the package's texts stand. Not tried on the tenant.

Checked on the merged tree, before the merge was committed (`39cd5820a`):

- `rush rebuild` of every project: all twelve operations pass, six with the lint warnings they had,
  338 test files and 2936 tests, none failed and no coverage floor missed.
- `npm run test:tasks`: 200 of 200, where it was 145: the release branch brought five test files
  for the install and upgrade scripts. Its test of `PreInstallUpgrade.ps1` takes the 1.8.1 step and
  its two functions out of the script by name, and finds one of each.
- `check-skills` and `check-channel-ids`, and the script parses in pwsh without errors.

Not tried: the merged project list in the browser, with a site that awaits the setup beside a
project with a phase tag.
