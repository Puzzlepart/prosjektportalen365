# Decision points in the phase selector

Status: proposed 2026-12-08 and gone through with the user the same day. D1 to D13 are decided
(D6 became O5); P1 to P21 are proposals that follow from them. Open: O1 to O5 for the delivery's owner, and T1 to
T3 to be found out while building. Nothing is built.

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
and the product should offer a term set with decision points that a customer can choose.

## Goal and non-goals

Goal:

1. A term in a phase term set can be marked as a decision point, and the phase selector then
   draws it as a hexagon between the phases, as a step the project can stand in, readable on wide
   and narrow screens. The term set decides; an installation without marked terms is unchanged.
2. The product has a second phase term set, «Faser og beslutningspunkter», beside «Fase»: the
   ordinary phases with Prosjektveiviseren's six decision points. A customer who wants it can
   switch to it, and a ready template that uses it is offered through the template package
   catalog (Malpakkekatalogen).

Non-goals:

- A phase change that skips decision points by itself, or that stops the project manager from
  passing one (D9; [#1301](https://github.com/Puzzlepart/prosjektportalen365/issues/1301) stays
  open).
- Decision point views in the portfolio overviews or on the timeline.
- Checkpoints or Planner tasks written for the decision points (D11).
- Setting a new project's first phase by itself (D12).
- Decision points in the program phases («Fase (Program)»).
- The customer's quality assurance workflow (its own web part, outside this plan).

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

### The product's own (D10, D11)

| ID | Criterion |
|---|---|
| AC10 | A new installation has the term set «Faser og beslutningspunkter» with the phases and BP1 to BP6 in order, the decision points marked |
| AC11 | A script adds the same term set to an existing installation, and changes nothing when it is run again |
| AC12 | The template package catalog offers a template that uses the term set. A project set up from it shows the decision points as hexagons, with no page edited |
| AC13 | A project on «Fase» looks and behaves as before, on a new installation, after an upgrade and after the script |
| AC14 | A project on the new term set can be taken through every step, and the hub shows the step it stands in, a decision point included |

## What exists today (2026-12-08)

Read on `main` at `0fb1d22b6`; `releases/1.16` at `2a6f5efe1` has no difference in any file named
here.

- **A phase is a term.** `ProjectDataService.getPhases` reads every term of the phase term set
  with `localProperties`, in the term set's order, and wraps each in `ProjectPhaseModel`
  (`shared-library/src/models/ProjectPhaseModel.ts`). The model already reads these local custom
  properties: `ShowOnFrontpage`, `EndPhase`, `IsInitial`, `ChecklistMandatory`, `PhaseLevel`,
  `PhaseColor`, `PhaseLetter`, `PhaseSubText`, `PhaseDescription` (the two last with a language
  suffix). A new property fits the pattern and needs no SharePoint field.
- **The standard term set** is «Fase» (`abcfc9d9-a263-4abb-8234-be973c46258a`) in the group
  «Prosjektportalen», in `Templates/Taxonomy/Taxonomy.xml`: Idé and «Flere faser» (both with
  `ShowOnFrontpage` false), then Konsept, Planlegge, Gjennomføre, Avslutte and Realisere.
- **The taxonomy is applied at installation only.** `Install/Install.ps1` skips `Taxonomy.pnp` on
  an upgrade, so a new term set reaches an existing installation only through a script (as
  `Install/Scripts/Add-EnglishPhaseProperties.ps1` did for new term properties).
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
- **A phase change** writes the term to the project's properties and to the hub
  (`SPDataAdapter.updateProjectPhase`), filters the documents view «Gjeldende fase» on the new
  step's name (`useModifyCurrentPhaseView`), and with dynamic front pages switches to the page
  named as the step, if there is one (`useChangeWelcomePage`).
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
  reads as one sequence.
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
- **D10 A new term set «Faser og beslutningspunkter»** in the product, beside «Fase», which stays
  as it is. It holds the ordinary phases with all six decision points, BP1 between Idé and
  Konsept. The setup lives in the term set and on the terms: what is a phase and what is a
  decision point is governed from there. The customer's Phase 0, BP 1 and Phase 1 are the pilot's
  own, in a term set made for the customer when it is installed there.
- **D11 What ships with it:** the term set in new installations, a script for existing ones, and
  a ready template offered through the template package catalog. No checkpoints or tasks written
  for the decision points.
- **D12 A new project's first phase** is chosen by the project manager, as today. (The agent's
  reading of the user's answer, which was about the term sets; O3 for the delivery.)
- **D13 A GitHub issue** is drafted for the user's approval before it is created.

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
- **P5** The button's accessible name is «Beslutningspunkt: {name}», the prefix visually hidden,
  so a screen reader hears the kind and the visible text is part of the name (WCAG 2.5.3). The
  current mark is `aria-current="step"`, as for a phase.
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

The term set, the script and the template:

- **P13** The term set is «Faser og beslutningspunkter» (English label «Phases and decision
  points») in the group «Prosjektportalen» in `Templates/Taxonomy/Taxonomy.xml`, with fixed ids.
- **P14** Its terms, in order: Idé, BP1, Konsept, BP2, Planlegge, BP3, Gjennomføre, BP4, Avslutte,
  BP5, Realisere, BP6, and «Flere faser» as in «Fase». The phases carry the texts and properties
  they have in «Fase». A decision point is named «BP1» to «BP6», with Prosjektveiviseren's title
  as sub text (BP1 «Beslutte oppstart av en konseptfase», BP2 «Beslutte oppstart av
  planleggingsfasen», BP3 «Beslutte overgang til gjennomføringsfasen», BP4 «Beslutte overgang til
  avslutningsfasen», BP5 «Beslutte avslutning av prosjektet», BP6 «Beslutte videre tiltak for økt
  nyttevirkning»), a short description, both in Norwegian and English, and `DecisionPoint` true.
- **P15** Idé and BP1 have `ShowOnFrontpage` false, as Idé has in «Fase»: the project site is set
  up when the concept phase starts. The selector then shows five phases and five decision points,
  Konsept to BP6. To be confirmed by the user.
- **P16** The phases in the new set are the terms of «Fase» reused, if the installation, the
  script and a template package can all provision a reused term (T1). Their ids are then the same
  in both sets, so checkpoints and tasks tied to a phase in the hub's lists hold for projects on
  either set. Otherwise they are new terms with the same names.
- **P17** The script is `Install/Scripts/Add-PhasesAndDecisionPointsTermSet.ps1`: it adds the term
  set to the term store of an existing installation, and is safe to run again. An upgrade does
  not run it; a customer who wants the term set does (D10: an alternative to switch to).
- **P18** The ready template is a template package in the hosting repository, a copy of the
  standard template whose `projectPhaseTermSetId` is the new term set, with the term set in its
  hub template under the same ids, so it installs on a hub that lacks the set. Its `minPPVersion`
  is 1.16.0. It is its own change in that repository, made after the ids are fixed here.
- **P19** Switching is described in the wiki: install the package from the catalog, or set the
  term set on a template option. It applies to projects set up afterwards; a project keeps the
  term set it was set up with.
- **P20** Two pull requests here, so the first can be reviewed and reach the delivery early: the
  selector (slices 1 to 5 and their documentation), then the term set and the script (slice 6).
  The package is a pull request in the hosting repository (slice 7).
- **P21** Decision points get no place in the standard project template's content: the phase
  checklist and the Planner tasks stay tied to phases (D11).

### To find out while building

- **T1** Whether a reused term can be provisioned by `Taxonomy.pnp`, by the script and by a
  package's hub template, each with its own local properties per term set (P16).
- **T2** How the hub's phase column takes a term from a second term set: what the portfolio
  overview shows and filters on while a project stands in a decision point (AC14). Customers with
  their own term sets rely on it today; it has not been checked here.
- **T3** What the catalog's installer does when a package's term set already exists with the same
  ids (after the script or a new installation).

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
- The hexagon (D1) is drawn on the button, as high as a phase (4rem, 5rem when current, as the
  current phase grows today), with points of the same depth as the arrows' so it sits in the next
  phase's notch at the row's ordinary gap. In a contrast theme it keeps its shape, with the
  theme's text colour as edge and the theme's selection colours when current.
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

- Where a decision point is drawn, a phase has a smallest width (about 9rem), so a narrow
  container wraps the row into several rows instead of pressing a long name into many lines
  (D4). A decision point follows the phase before it in the wrapping order.
- A phase's name is never cut, as today. Its sub text is cut at `subTextTruncateLength`, which
  can now reach 120.
- Fit is checked at 1280, 1024, 480 and 360 px with two rows: three steps with a 67 character
  name (and with a short name and a 57 character sub text), and the new term set's ten steps
  with the standard phases' texts. A phase's height is fixed by how the arrow is drawn; if a text
  does not fit, the slice says so before anything is restyled.

### The term set, the script and the template

- `Templates/Taxonomy/Taxonomy.xml` gets the term set of P13 to P16. It is a change under
  `Templates/`, so its commits take CI's full path (no `apps-only`), and the `pp365-templates`
  skill is read first.
- The script (P17) signs in as the other scripts in `Install/Scripts/` do, creates the term set
  and its terms with labels and local properties, and updates what differs when run again.
- The package (P18) is made in the hosting repository after its conventions, with the term set's
  ids copied from here. Its front page needs nothing for the decision points, since the switch is
  on by default.

### What a decision point touches elsewhere

Nothing here is changed; it is how a step that is not a phase behaves today, to be known and
tested.

- The hub's phase column shows the decision point's name while the project stands there (T2).
- The documents view «Gjeldende fase» shows only documents tagged with the decision point while
  the project stands there.
- With dynamic front pages, a step without a page of its own name leaves the front page as it is.
- The end phase is shown once the current step is one of the last two visible steps; a decision
  point counts as a step there.

## Slices and order

Slices 1 to 5 are what the delivery needs; they come first.

1. **Model and switch.** P1 to P3 with unit tests: `isDecisionPoint` for `true`, a missing and
   an unreadable value; the toggle and its default. Nothing is drawn differently yet.
2. **Drawing.** The hexagon, colours, text and current mark, the contrast theme, the accessible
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
6. **The term set and the script.** P13 to P17 after T1, with a new installation and the script
   tried on the test tenant (asked for first), and AC10, AC11, AC13 and AC14 checked there.
7. **The template package.** P18 in the hosting repository, after T3, and AC12 checked by
   installing it from the catalog.
8. **Documentation.** `CHANGELOG.md` under 1.16.0, the release notes, the wiki (the term property,
   the switch, the new term set and how to switch to it), and the rows for the phase selector in
   `.development-guide/spfx/tilgjengelighet.md` and `testoversikt.md`. GitHub writes are asked
   for first.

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
| AC11 | The script on an existing hub, run twice, the term store compared |
| AC12 | The package installed from the catalog, and a project set up from it |
| AC13 | The e2e smoke test and a project on «Fase» after each of the three ways in |
| AC14 | A project on the new term set taken through all ten steps, the portfolio overview read after each |

## Risks

- **The arrows' fixed height.** A long name in a narrow phase can outgrow the arrow. The smallest
  width and the wrapping are meant to prevent it; drawing the arrows anew to let them grow is a
  larger change and is not planned.
- **Ten steps in one row.** The new term set shows five phases and five decision points. At
  1280 px that leaves a phase about two thirds of the width it has today, so the standard sub
  texts wrap to more lines. Slice 4 checks it and reports before anything is restyled.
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
- **Two term sets with the same phases.** If the phases cannot be reused (T1), a checkpoint tied
  to «Konsept» in the hub's list belongs to one set's term only, and a template on the other set
  needs its own content.
- **The hub's phase column** may not take or show a term from the second set as expected (T2).
  It is checked in slice 5, before the term set is built.
- **The delivery gets a pre-release of 1.16**, with whatever else the branch holds in January
  (D5). What that is, and whether it is fit to install, is checked when the package is built.

## Definition of done

- AC1 to AC7 and AC9 to AC14 hold on the test tenant, and the checks are recorded per criterion.
- An installation without marked terms looks and behaves as before.
- Unit and component tests pass, the coverage floors hold or are raised, lint passes,
  `validate-loc` reports no missing key.
- The axe scans pass, and the keyboard, screen reader and contrast theme checks are recorded.
- Changelog, release notes and the wiki describe the term property, the switch, the term set, the
  script and the template.

## Slice log

Nothing yet.
