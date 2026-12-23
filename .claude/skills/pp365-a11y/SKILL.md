---
name: pp365-a11y
description: 'Universal design (WCAG 2.1 A and AA) in Prosjektportalen 365: auditing a web part, extension or shared component, fixing what the audit finds, and keeping it fixed with tests. Use when asked to "check accessibility", "universell utforming", "UU", "WCAG", "a11y", "screen reader", "skjermleser", "keyboard navigation", "aria-label", "contrast", "focus", "status message", "axe", "jest-axe", "make this accessible", or when working on issue #1788. Encodes the target and why, what Fluent UI v9 gives and what stays ours, the rules for our code, the audit of one component, the axe scans in Jest and in the browser suite and how a component''s scan turns blocking, how a result is recorded, and the traps found. Pair with pp365-ui for components and pp365-testing for tests.'
---

# Universal design in PP365

The plan, the inventory and the order: `docs/plans/universal-design-wcag.md`. The checklist:
issue #1788. The result per component (Norwegian): `.development-guide/spfx/tilgjengelighet.md`.

## Target

- WCAG 2.1 levels A and AA, as Norway's regulation requires of public bodies through EN 301 549
  v3.2.1; their intranets are covered when new or substantially revised after 1 February 2023, and
  procurement must weigh universal design either way (Uutilsynet). Our customers are mostly public.
- WCAG 2.2's 2.4.11 Focus Not Obscured, 2.5.7 Dragging Movements, 2.5.8 Target Size and 3.3.7
  Redundant Entry are checked too, as "should".
- Ours is what our components render. SharePoint's chrome (page header, list views, command bar,
  property pane), what editors write, and the PnP controls' internals are not; note their findings
  and leave them.

## What Fluent UI v9 gives, and what stays ours

Fluent's components carry keyboard patterns, roles and states, focus handling (`Dialog`,
`OverlayDrawer`, `Menu`, `Popover`, `Combobox`, `TagPicker`, `TabList`, `DataGrid`), visible focus
from the theme and forced-colours support. Ours: names, text alternatives, composites of our own
(matrices, timeline, phase selector, cards, the hub grid's groups), our styles, status messages,
the headings under `WebPartTitle`, colour-only information, form errors, and drag alternatives.

## Rules for our code

Rules 1, 2, 5, 6, 8 and the tooltip handling are adapted from Microsoft's
`detecting-accessibility-issues` skill (`microsoft/vscode-documentdb`, MIT), rewritten for PP365.

1. **Icon-only buttons** get `aria-label` from the strings (`BasePanel`'s close button:
   `strings.CloseText`; `ListGrid`, every list's table, names its selection checks with
   `ListSelectAllLabel`, `ListSelectNamedRowLabel` (by the row) and `ListSelectGroupLabel`). `title` alone shows only on hover and is the last name a browser
   computes: do not rely on it. With a `Tooltip`, `relationship="label"`
   when the trigger has no text, `relationship="description"` when it has; never copy the tooltip
   into `aria-label` as well, or it is read twice.
2. **Visible text is in the name** (2.5.3, voice control): an `aria-label` on a button with text
   starts with that text. An `aria-label` equal to the visible text is noise: drop it. A text
   that does not say what the button does (a count) is no name (2.4.6): a toolbar item takes
   one that holds the text through `ListMenuItem.setAriaLabel` (the dynamic list's export,
   «Eksporter 3 valgte elementer til Excel»). Nor does a selector's current value: it adds what
   it selects, `format(strings.SelectorButtonLabel, value, purpose)` («Alle prosjekter,
   Porteføljevisninger», the portfolio overview's view and portfolio selectors).
3. **Every input has a label.** In a `FieldContainer` the control takes the field's id, so the label
   names it and a click on the label reaches it; check `for` against `id` in the browser. A slot
   render function passes on what Fluent wired (kodemonster.md, «Render-funksjoner for slots»:
   `FieldContainer/IconLabel/IconLabel.tsx` puts
   `labelProps.id` and `htmlFor` on its `Label`). A control that ignores the field takes the
   field's id from `useFieldControlProps_unstable({ id }, { supportsLabelFor: true })`, and only
   the id where a Fluent control inside it reads the field itself: `DateField`'s picker got all of
   the field's props, and its own `Input` added the hint again (`aria-describedby="…__hint
   …__hint"`). `PeoplePicker` takes the field's label inside a `Field`, else `aria-label`. PnP's
   `ModernTaxonomyPicker` takes its input's props as `termPickerProps.inputProps`, which replace
   PnP's own name and placeholder (both its placeholder text): the edit panel's taxonomy fields name
   the input after the field and give it the field's id (`FieldElements/FieldTaxonomyPicker.tsx`,
   `termPickerProps.ts`); with PnP's own id (`combobox-id__12`) a click on the label reached
   nothing. A placeholder is no label.
4. **What can be clicked is a button**: Fluent's `Button` or a `<button>`, never a `div` or `span`
   with `onClick` (found: `FilterPanel/Filter`, `DocumentTemplateItem`'s header). An expand toggle
   has `aria-expanded`, and `aria-controls` when the content is elsewhere. What goes somewhere is
   a link with `href` (Fluent's `Link`), not a button calling `window.open` (`FileNameColumn`); a
   `Link` without `href` renders a button, right for an action (`DialogColumn`). A link that looks
   like a button is `Button as='a'` with `href` (Fluent keeps the link role while there is one),
   in a `SplitButton` `primaryActionButton={{ as: 'a', href }}`, in a menu `MenuItemLink` (the
   footer). What does nothing
   is no control: tags that only label are `Tag`s, not `InteractionTag`s (`OverflowTagMenu`).
5. **Decoration is hidden, meaning is named.** Fluent's icons are hidden from assistive technology
   already, so an icon that says something alone is named: `role="img"` and an `aria-label` from
   the strings on its container (`TrendColumn`). A decorative `<img>` has `alt=''`
   (`FileTypeIcon`), a meaningful one an `alt` from the strings (`ProjectLogo`,
   `SustainabilityGoals`); a `ProgressBar` beside a text that says the same is `aria-hidden`, and
   so is an `Avatar` beside the name it shows (`PeoplePicker`, `UserColumn`).
6. **Status messages are announced** (4.1.3): searches and counts, loading done, saved, failed.
   `const { announce } = useAnnounce()` from `@fluentui/react-components`, then
   `announce(format(strings.X, n), { polite: true })`; a completed action may be a toast instead
   (the `Toaster` has its own live region). Fluent's `MessageBar` (`UserMessage`) announces itself
   the same way. Both speak only under an `AriaLiveAnnouncer`, which only our root providers render.
   An action that changes content (an upload, a new document, a deletion) says that it did, and
   why it did not, in a toast seen by all (the shared `useNotify(toasterId)`); a search or a
   filter tells the count it leaves once typing stops, not per keystroke, and a refresh that it
   is done (the shared `useResultsAnnouncement` and `useRefreshAnnouncement`).
7. **Focus is kept and shown.** Fluent's `Dialog` and `OverlayDrawer` move focus in and back; an
   overlay of our own does both. Never `outline: none` or `outline: 0` without a `:focus-visible`
   style in its place (found: `EditViewColumnsPanel`, `PackageDetails`). A sticky header must not
   cover the focused element (2.4.11): give what scrolls under it `scroll-margin-top`, the
   focusable descendants too (`ProjectStatus`'s `BaseSection`: `* { scroll-margin-top: 80px }`).
   A view that replaces the element with focus (an item or folder opened from a list, a toolbar
   swapped for a spinner) drops focus to the page's start (2.4.3): give it to the new view's
   heading or the breadcrumb's current crumb, and on going back to the link left
   (the shared `useNavigationFocus`, with `ListItemView`'s heading and the links marked
   `NAVIGATION_KEY_ATTRIBUTE`; `DocumentTemplateDialog/useFolderFocus.ts`); keep a
   toolbar mounted while its action runs. A list draws its rows a render after the
   screen, and a list fetched from SharePoint later still: look for the link again for a while,
   and leave the focus alone if the user has moved it meanwhile (`useFolderFocus`). A view with
   a menu that stays beside it (the idea module) passes `useNavigationFocus` `onlyWhenLost`: the
   focus moves only when the element that had it left the page, so a menu link keeps it and a
   page load moves nothing. Fluent's `NavDrawer` is a `div` with `role="navigation"`, not a
   `nav`: its current item is `[role="navigation"] [aria-current="page"]` (`folderFocusSelector`).
   In a test, keep the views apart (a `key`, an element of their own): React reuses a link in the
   same place for the next view's, and the focus stays on it.
8. **Related controls form a group**: `role="group"` with `aria-labelledby` (a toolbar section, a
   pair of move buttons).
9. **Colour** comes from Fluent's tokens, not hex: 4.5:1 for text, 3:1 for large text and for
   non-text that carries meaning (borders of inputs, focus, status icons). Colour is never alone:
   a matrix cell or a status shows its value or its text as well, and a status icon shown without
   its text has a `StatusMark` beside it (a check, a warning or a cross from its colour's hue, or
   the status value's own `GtPortfolioColumnIconName`). A status shown as a shape alone, on a
   tile of its colour (the status report column), takes a shape of its own for every colour of a
   section while one is free (`getStatusShapes`: own icons first, each kept for one colour and
   reserving the built-in shape it is drawn as, then a check, a warning or a cross by the hue,
   then neutral shapes; «?» for a value without configuration or a colour it cannot read), in an
   ink at 4.5:1 on its tile (`getStatusTile`), whatever the row's state and the site's theme. An
   own icon is told by its name, a UI Fabric alias by the icon it is drawn as (`Asterisk` is
   `Warning`); an icon of the UI Fabric font that only looks like a shape (`Cancel`, `Accept`)
   reserves nothing. Colours from configuration
   (the timeline's) go through `util/contrast.ts`: `getReadableTextColor` keeps the configured
   text colour where it reads 4.5:1 and puts black or white in its place where it does not;
   `getContrastingShade` darkens a configured colour just until it reaches 3:1 against the
   fainter background (the timeline's grey rows, `#f2f2f2`), for an edge; `getTint` makes the
   light tone a bar is filled with. A configured colour is the customer's choice: draw it so it
   holds whatever it is, rather than changing it. An icon is framed the same way: its regular
   variant, the filled one's outline, drawn over it in the shade (`TrendColumn`, where gold and
   green were under 3:1). `parseColor` reads hex, `rgb()` and CSS's colour names (`namedColors.ts`;
   until 2026-11-17 it read no names, so a status value configured as «green» drew a grey «?»
   tile in the status report column). A timeline bar whose fill fades (the resource
   allocation's) names its full colour as `data.edgeColor`, and the timeline edges it in that,
   darkened the same way.
10. **Headings**: `WebPartTitle` is the web part's `h2`; a section inside is an `h3`
    (`WebPartTitle headingLevel={3}`, as the project information's parent projects). Panels and
    dialogs take their heading from `DrawerHeaderTitle` and `DialogTitle`. Name and value pairs
    are a description list (`dl`, `dt`, `dd`), as the project properties are. The status
    report's sections are headed by their status element (`StatusElement asHeading`), and a
    status shown by an icon alone is named by its section and its value.
11. **Targets** are at least 24 by 24 CSS pixels (2.5.8); a transparent button with no padding is
    smaller than it looks.
12. **Drag and drop** has a keyboard way and a single-pointer way (2.1.1, 2.5.7): the move buttons
    of `EditViewColumnsPanel` are the model.
13. **A visualisation without a keyboard model** (`react-calendar-timeline` has none) gets one
    where we render its parts: the timeline's items are buttons through our `itemRenderer`, its
    scroll area a named, focusable group through `scrollRef`. Where that is not enough, an
    equivalent with the same information in the same place: the project timeline's
    `TimelineList` is the model.
14. **Text comes from the loc triad**: names, announcements, alt texts, never literals.

## The audit of one component

1. **axe in the browser** over the component and every surface it opens: no violation of impact
   serious or critical; the rest listed with a decision.
2. **jest-axe** on its key states, where it has component tests.
3. **Keyboard**: everything reachable and operable, focus visible and in order, no trap, Escape
   closes an overlay and focus returns to what opened it.
4. **Screen reader**: NVDA with Edge or Chrome, VoiceOver with Safari, on the Norwegian test hub:
   names, roles, states and values as shown; status messages announced.
5. **Visual**: zoom 200 %, reflow at 320 CSS px (1280 px wide at 400 %; data tables are exempt),
   text spacing (1.4.12), contrast, Windows contrast themes, colour never alone.
6. **Forms**: labels tied, required marked, errors in text and announced, suggestions given,
   nothing asked twice.
7. **Recorded** (below).

Tools: Accessibility Insights for Web (Microsoft, free: «FastPass» runs axe and shows tab stops,
«Assessment» walks WCAG 2.1 AA by hand), the browser's accessibility tree in DevTools, and
`page.emulateMedia({ forcedColors: 'active' })` in Playwright for contrast themes. Record what was
checked by hand and with which reader and browser: axe finds only part of what WCAG asks.

## Tests

- **Jest**: `import { axeComponent } from 'pp365-jest-config/lib/axe'`, then
  `expect(await axeComponent(container)).toHaveNoViolations()`. WCAG 2.1 A and AA and 2.2 AA
  rules; `color-contrast` is off (jsdom has no layout). Requiring the module registers the matcher.
  A missing name gets a failing test first, `getByRole(role, { name })` where the tree is small
  (pp365-testing on slow queries in large Fluent trees).
  Scan a component drawn alone, never a part of a drawn web part: the scan's time grows with what
  else is in the document. The awaiting-setup card took 4.1 s to scan in the project list's
  drawing and 0.07 s alone, by the same 13 rules on the same elements, and in CI the first went
  past the 30 s a test has (`AwaitingSetupCard.test.tsx`, 2026-12-16).
- **Browser**: `scanAccessibility(page, { component, include, exclude })` from
  `e2e/tests/fixtures/a11y.ts`. Web parts come from `channelWebPartsOnPage(page)` (the channel
  under test's ids, so another channel's package is never scanned as ours); dialogs, drawers and
  popovers and menus from `SURFACES`. The pages are listed once, in `e2e/tests/fixtures/pages.ts`:
  `a11y-baseline.spec.ts` scans them, and `a11y-visual.spec.ts` measures them for the visual step
  (reflow at 320 px, text cut off by 1.4.12's spacing, pictures in forced colours; it reports and
  fails nothing). A surface is scanned in the spec that opens it; `a11y-surfaces.spec.ts` opens
  those no other spec does, closes each with Escape and expects the focus back on its opener. A
  new panel, dialog or menu gets a step there.
- **A fix in a shared wrapper changes the markup the consumers' tests read.** Run every solution's
  `npm test` before handing it over, not only the library's: the status header's test read
  `WebPartTitle`'s old `title`, and the release build failed on three pushes before it was seen
  (2026-10-15); a failing solution also stops those that depend on it from being tested.
- **Report, then blocking** (the plan's D2): a scan attaches `axe-<component>.json` and an `a11y`
  annotation and fails nothing until its name is in `A11Y_BLOCKING`; from there a serious or
  critical violation fails the run. A component clean in a run goes in then, its hand round still
  to come (decided 2026-10-19: the 24 clean in run 39248212569).
  The annotations are in the HTML report on the test report site (pp365-release, «After the run»).

## Recording

- The component's row in `.development-guide/spfx/tilgjengelighet.md`: date, axe, keyboard,
  screen reader, visual, forms, and what was found, fixed or deferred with an issue.
- Its box in #1788, with the commit or pull request.
- The plan's slice log: what was done, found and left.

## Traps found

- `useAnnounce()` returns a function that does nothing when no `AriaLiveAnnouncer` is above it
  (`@fluentui/react-shared-contexts`), and `FluentProvider` renders none: every `MessageBar` was
  silent until our root providers rendered one. A provider of ours inside a wrapper is still wrong
  (pp365-ui); the announcer goes where the root provider is. A root of ours that renders
  `FluentProvider` itself needs none of its own as long as it is mounted through `renderReact`,
  which wraps every root in one (`reactRoot.ts`): the template package catalog carried a second,
  nested one until 2026-10-21.
- Messages announced while a root mounts (a child's first effect) wait in the announcer's queue:
  its live region is made in its own effect, which runs after its children's on the first render.
  Announce what follows an action or a load, as status messages do.
- Fluent's `InfoLabel` names its info button "information", in English, when the label is empty
  (`WebPartTitle`'s was): pass `infoButton={{ 'aria-label': … }}` from the strings.
- axe measuring a dialog, drawer or popover while Fluent animates it in reports contrast that is
  not there (the text blends with the backdrop): `scanAccessibility` waits for finite animations
  first (`waitForAnimations`).
- Fluent's `TagGroup` is a `toolbar` and its `InteractionTag` a button, whatever the tags do:
  labels are `Tag`s with `role='listitem'` in a `TagGroup role='list'` (`OverflowTagMenu`).
- `MenuTrigger` puts `aria-haspopup` and `aria-expanded` on its child. Around an `InteractionTag`
  that is the tag's `div`, not the button inside it: wrap the `InteractionTagPrimary`. A box that
  hides the item (`<div hidden>`) goes outside the trigger, or it takes them: the toolbar's menu
  buttons did until 2026-10-19 (`useToolbarMenuRender`).
- A panel or dialog a menu item opens, opens from state after the menu has closed, so the focus
  goes back to the last restore target or to the page's start: mark the menu's button with
  `useRestoreFocusTarget()` too (the toolbar's, the view form).
- A menu that loads its items after it opens holds nothing to focus while it loads, and the focus
  stays on its button, outside the menu: the arrow keys miss the items and Escape does not close
  it. Move the focus to the first item once they are there (`usePromotedLinks`).
- On SharePoint's list pages its own Tabster (in `splistwebpack.js`) runs beside ours, and a
  command run from its «Mer» menu runs while that menu closes: what renders then gets
  `aria-hidden="true"` from SharePoint and keeps it, so a dialog is invisible to screen readers
  (the template package catalog, 2026-10-19). Render a command set's surface after
  `await whenHostMenuHasClosed()` (shared-library), and take the opener for the focus after it.
- On SharePoint's list pages, SPFx 1.24 RC sometimes gives an extension a different React than
  `react-dom-18-bundle` renders it with. With a cold cache the list view host
  (`listview-host-assembly`) often runs twice, each run registers SPFx's React module, and when
  `react-dom` registers between the two, the first hook throws "Cannot read properties of null
  (reading 'useContext')" and nothing shows (7 of 10 cold loads of a document library on
  2026-10-21; rare with a warm cache, so CI's fresh contexts meet it far more than people do).
  Not ours: the bundles hold no React of their own. Reported as SharePoint/sp-dev-docs#11068
  with the traces; check again on SPFx 1.24 GA. The e2e suite's `onListPage` loads a list page
  once more when it strikes: the CI retry starts a cold context again.
- Spreading a data object onto a Fluent component passes its every key as a prop: the project
  list's people carried `role` (the field's internal name) from the data adapter, and every
  `Avatar` got `role="GtProjectManager"`, axe's critical `aria-roles` 36 times; the idea
  module's `Persona` got the login name as its `id`. Pick the props.
- Steps or phases shown in order, one of them current, are an ordered list with
  `aria-current="step"`, not a `TabList` of tabs that do nothing (`IdeaPhaseBar`). A list styled
  without markers keeps `role="list"` explicit: Safari drops the role otherwise.
- Two buttons that toggle the same thing from different places, each gone when the other shows
  (the idea module's menu button in the menu and beside the content), take the focus over from
  each other: a ref each, focused after the toggle (`useIdeaModule`).
- `@hello-pangea/dnd` announces drags and explains its handles in English: give
  `DragDropContext` `dragHandleUsageInstructions` from the strings and announce through the
  responders' `provided.announce` (`EditViewColumnsPanel`). A control shown only on `:hover` is out
  of the keyboard's reach, `display: none` taking it from the tab order: show it on
  `:focus-within` too.
- A link inside a `MenuItem` is out of the keyboard's reach: the item takes the focus and does
  nothing on Enter. Use `MenuItemLink` with `href` (`ProjectMenu`). So is a link inside a
  `Tooltip`: the footer's useful links held the list's in theirs; it is a menu item now.
- A `SplitButton`'s menu button with no name of its own is named by the primary button, so both
  read the same: give it one. `MenuTrigger` goes round a render function that hands its props
  to `menuButton`; round a `Tooltip` round the split button, the trigger's state lands on the
  split button's frame. A tooltip that describes the primary button goes on it through the slot's
  render function, `primaryActionButton={{ children: (Component, props) => <Tooltip …><Component
  {...props} /></Tooltip> }}`, which gets the slot's text in `props` (the footer's
  `SiteSettings`).
- A button with a `title` and a `Tooltip` of the same text as its description is read twice:
  give the tooltip `relationship='label'` and drop the title (the project card's panel button).
- A `Tooltip` on a menu's trigger took the first Escape from the open menu, which stayed open.
  Fluent draws no tooltip beside its open menu, but a tooltip the pointer shows then still
  listens for Escape and cancels it, and the menu ignores a cancelled Escape. The pointer shows it
  without moving when the menu, as it is placed, passes over the button under it (the footer's
  useful links, run 42790371312). Spread `useMenuTriggerTooltip(open)` (shared-library) on the
  tooltip, with the menu's `open` in state (`PromotedLinks`, `ProjectMenu`). A popover's surface
  closes on a cancelled Escape too.
- Fluent's `Avatar` is an `img` named by its `name`, so beside the same name in text a screen
  reader reads the name twice: `aria-hidden` there; alone, it keeps its name. Fluent's `Persona`
  does not hide its own: pass `avatar={{ 'aria-hidden': true, … }}` (`ProjectProperty`,
  `TimelineList`).
- `DialogTitle` and `DrawerHeaderTitle` render a heading (`h2`): put the text in them, not a
  heading of your own, or one heading sits inside another (the program's add dialog). Nor
  buttons: the heading names the drawer, which «Vis eller skjul kolonner» did as «BrukTilbakestill
  rekkefølge». A panel's actions go in `BasePanel`'s `headerActions`, under the title.
- A Fluent `Tooltip` hides itself when its surface has «escaped» the target's clipping context: a
  tooltip on something in a cell that clips its content (`TableCellLayout`) never showed. Place it
  against a virtual element, which has no clipping ancestors: `positioning={{ target: {
  getBoundingClientRect } }}` (`UserColumn`'s `PersonInitials`; `useStatusElement`, whose cell in
  the status summary has `overflow: hidden`). Any ancestor that clips does it, and it came with a
  Fluent upgrade, not a change of ours: the status summary on the project's front page showed in
  1.14 and never from 1.15.0 (#1814). The tooltip is in the page then, with `visibility: hidden`
  and `data-popper-escaped`, which is how to tell this from a tooltip that never opens. jsdom lays
  nothing out, so a Jest test can only hold the tooltip to its stand-in (`StatusElement.test.tsx`);
  seeing it takes a browser.
- A row that moves in the page (a reordered list) loses the focus of the button in it: give the
  focus back after the render, to an element that can take it; `display: none` cannot, so fade
  such controls out instead (`EditViewColumnsPanel`). A
  `SearchBox` with only a `placeholder` has no name: give it an `aria-label`. Its clear button
  is named «clear», in English: give every search box `dismiss={getSearchBoxDismissProps()}`
  from `pp365-shared-library`, which names it «Tøm søket».
- A Fluent `Dialog` is named by its `DialogTitle`, described by nothing, and opens with focus on
  its first button: a dialog whose text is the point (a confirmation) points `aria-describedby`
  on `DialogSurface` at its `DialogContent` (`useConfirmationDialog`), and a confirmation opens
  with the focus on its surface, not on an answer (`useFocusContentOnOpen`, below): Enter there
  answers nothing, where on «Slett» it deleted. Fluent gives the first control the focus as the
  dialog opens whatever `autoFocus` says (`useFocusFirstElement`): move it in the next frame.
- Fluent gives the focus back as a dialog closes through tabster's restorer, to the last focused
  restore target (a `DialogTrigger`'s child, the shared toolbar's buttons), and only after keyboard
  use or once the dialog has left the page. Answered with the mouse, or by a screen reader's
  click, the focus leaves the dialog while it fades out and stays on the page (the dynamic list's
  «Slett», 8.12.2026). `useConfirmationDialog` keeps what had the focus as it opened and gives it
  back in `surfaceMotion`'s `onMotionFinish` for the exit, unless that control has left the page
  or the focus has moved on; `BasePanel` does the like after a click on its backdrop
  (`useReturnFocusOnLightDismiss`). Test it with the mouse, not only with keys.
- Fluent's `PopoverTrigger` makes its child a button (`useARIAButtonProps`) even with
  `disableButtonEnhancement`: on an `li` that takes the item's role, and the list has none (axe's
  `list`). Put a `<button>` in the `li` (`ProjectPhases/ProjectPhase`). Round a `div` of icons it
  made a button with no name, one per row of a list (the status report column's icons, axe's
  `aria-command-name`): give it a native `<button>` named from the strings (the column's strip,
  «Statusrapport 3. nov. 2026: 1 rød, 4 gule, 3 grønne», described by every section), and render
  no button where there is nothing to open: «Ingen publisert rapport» is text, and a report with
  no section to show renders nothing (its empty strip was a 4 px target, 2.5.8). The trigger sets
  `aria-expanded` from `open` and no `aria-haspopup`, and spreads its child's props after its
  own, so the child's `aria-expanded` wins. A trigger that opens a dialog sets
  `aria-haspopup='dialog'` itself; where the same popover also shows a preview that is no dialog,
  its `aria-expanded` says whether the dialog is open (the strip's `aria-expanded={pinned}`), or
  it tells a screen reader the dialog is expanded while only the preview shows.
- A text shown only where it fits (the status report column's date beside its strip) must not
  hang on a fixed width: the font, the UI language («28. Sept. 2025») and 1.4.12's spacing change
  it, and a container query from 88 px cut «28. sep. 2025» off, 92 px wide with the spacing in
  Segoe UI (measured in Chromium, 2026-11-16). Make its box one line high (`height: 1lh;
  overflow: hidden`) with an empty `inline-block` before the text and the text an `inline-block`
  that does not wrap: a text too wide for the room breaks to the hidden second line, so it shows
  whole or not at all (`StatusColumn.module.scss`). Give the box `white-space: normal`: a Fluent
  `TableCellLayout` sets `nowrap` on its content, and with it inherited the line cannot break
  before the text, which stays on the first line, cut off. A test page without that ancestor
  passed; the dev hub's list showed it (2026-11-17).
- A panel's body scrolls (`BasePanel`'s `DrawerBody`); with nothing focusable in it the keyboard
  cannot scroll it (axe's `scrollable-region-focusable`). A panel read rather than worked in sets
  `isBodyFocusable`, which makes the body a region named by the header that takes the focus (the
  project information panel, the panel of all properties); a panel of fields leaves it off. Any
  other box with its own `overflow: auto` and a height limit that holds only text does the same:
  `tabIndex={0}` and a name, as a region unless it has a role of its own (the status snapshot's
  frame, the catalog's file preview and conflict list, the setup's task log). axe in Jest never
  sees one (jsdom lays nothing out), and the browser suite only where the box overflows at its
  viewport: the panel of all properties was found by the hand round at 200 % zoom (2026-10-26).
  Keeping a box to its width can make a child scroll that did not: the install popover's release
  notes, once kept to the surface, let a long command's `pre` scroll sideways (2026-11-13). Where
  the content is text, wrap it (`white-space: pre-wrap`) rather than scroll it.
- Every restore target changes where the focus goes for each dialog opened from state after it:
  Tabster gives the focus to the latest target. A dialog opened from state inside a dialog or a
  panel then sends it out, behind what is still open (the status snapshot's copy dialog, held in
  full screen, which the browser suite then could not leave; the column forms' delete
  confirmation, to the column header). Mark the inner opener too.
- A `Popover` with controls in it needs `trapFocus`. Without it the surface sits in a portal at the
  end of the page, and Tab from its last control went to the top of the page, leaving the popover
  open. With it, Fluent names the surface a dialog: name it (`aria-labelledby` its heading). A
  popover with no control in it (a gauge, a text) leaves the focus on its trigger, and nothing is
  heard to open: `tabIndex={-1}` on `PopoverSurface` makes Fluent focus the surface, named and
  described by what it shows (`InstrumentColumn`, the timeline's `DetailsPopover`, whose
  milestones and phases have no link).
- A button that cannot be used yet but explains why in its `title` is `disabledFocusable`, not
  `disabled` (`Toolbar` does so for every disabled item since #1788): a disabled button is skipped by the keyboard and its reason never reached. It also
  keeps the focus while an action it started runs (the change-phase dialog's statuses).
- A field that cannot change is `readOnly`, not `disabled`, and its hint says why: a read-only input
  is reached by the keyboard and its value read and copied (the column forms, 2026-10-20). A
  Fluent `Tab` cannot be `disabledFocusable`: keep the tab and let its panel say why it is empty
  (`ProjectSetupDialog`). A save that waits for required fields names what it waits for in its
  description, and the fields it waits for are marked required (the view forms' search query
  was not). A required field shows its error once it has been left empty, not as the form opens
  (the news dialog's «Mal», `useNewsForm`, which also says what «Opprett» waits for).
- A status message in Jest: the announcer writes each message as `innerText` on a new span, which
  jsdom keeps as a property, not as text, and clears the region through `innerText` too, which
  jsdom ignores: the newest message is the last span's `innerText`, and a second message read
  from the first span reads as the first. `announced()` from `pp365-jest-config/lib/announce`
  reads it so. The announcer sends a moment after `announce`: `await waitFor(...)`.
- A card or item that is chosen from a list: the list's cell is the `listitem`, the card a
  `button` named by the item, the chosen one `aria-current` (the catalog's `PackageCard`).
  `aria-selected` belongs to options, rows, tabs and grid cells, not to list items.
- `role='toolbar'` promises one stop and the arrow keys; a search box, lists and a switch in a
  row are a `search` (or a named `group`), each its own stop (the catalog's `CatalogToolbar`).
- A pane that replaces the one holding the focused button (details for a progress, and back)
  takes the focus: a named region or heading with `tabIndex={-1}`, focused as it mounts, and a
  flag in state for the way back (`InstallProgress`, `usePackageDetails`'s `focusDetails`).
- A `UserMessage` (Fluent's `MessageBar`) announces itself when it mounts, hidden or not: one in a
  `hidden` container was read out on every project setup («Prosjektdata funnet»), and one in a
  `FieldContainer` with `hidden` on every opening of the portfolio overview's view form. Render it
  only when it applies. A message announced while the root mounts waits in the queue and comes out
  with the next announcement, so a test that triggers one sees it. Nor is a message bar an empty
  state in a list's cells: in a field customizer each row's announces itself (the risk actions'
  «no actions», now a button with its look).
- A `Popover` with `trapFocus` is a `dialog` to `getByRole`: a browser test that found «the»
  dialog by role alone finds two when a dialog opens from the popover; find dialogs by name. A
  `Dialog` opened from inside such a popover still takes the focus and gives it back on Escape
  (probed with the real components, `RiskActionPopover`).
- jest-axe over a stand-in judges the stand-in. The combobox family (`Autocomplete`,
  `PeoplePicker`, `ColumnSearchPropertyField`) runs on stand-ins in Jest: assert names there and
  let the browser scans judge the markup.
- Fluent's `TagPicker` draws a button that opens the list unless `expandIcon` is null, and names
  it after the input, in English («Open …»); where there is no input (`PeoplePicker`'s field for
  one that holds one) it has no name. Give it `expandIcon={{ 'aria-label': …, children: <icon> }}`
  from the strings, or null where it has nothing to show. Fluent's `Combobox` names its own
  «Open», in English, and in a `Field` adds nothing of the field: every combobox takes
  `expandIcon={getComboboxExpandIconProps()}` from `pp365-shared-library` («Vis alternativer»).
  A `Dropdown`'s chevron is inside its button and needs nothing, but every single-select
  `Dropdown` renders a clear button named «Clear selection», in English, hidden unless
  `clearable`: every dropdown takes `clearButton={getDropdownClearButtonProps()}` («Fjern
  valget»). A `Combobox`'s clear icon is `aria-hidden` and needs nothing.
- Fluent's `Overflow` measures its container's whole width, padding too: padding on a `TabList`
  kept that many pixels of tabs past the edge (`SectionTabs`). Put the padding on a wrapper.
- A submenu's trigger inside a `MenuList` is a `MenuItem`; a button there makes the menu one
  without the children it must have (axe's `aria-required-children`, `Toolbar`'s submenus).
- A drag handle from `@hello-pangea/dnd` is a button (`role="button"`, `tabIndex`): on a row that
  holds controls it is a button with controls inside, which a screen reader cannot reach (axe's
  `nested-interactive`, `EditViewColumnsPanel`). Spread its props without `role`, `tabIndex` and
  `aria-describedby`, so the row drags with the mouse only, and give the keyboard move buttons.
- What sits over the page at a fixed height (the footer, absolute over a 40 px spacer) covers
  the end of the content once it wraps on a narrow screen: put it in the flow there (2.4.11).
  The footer is in the flow at every width now and wraps as soon as it does not fit; kept on one
  line down to 480 px, it ran past the edge up to about 950 px. Only the minimized footer lies
  over the page.
- Fluent's drawer gives the focus back on Escape and from its close button, but not after a click
  on its dimmed background (`backdropClick`): the focus went to the page's start. `BasePanel`
  gives it back to what had it when the panel opened (`useReturnFocusOnLightDismiss`), frame by
  frame while the drawer lets go, and only while the focus is nowhere else.
- Fluent's `TagGroup` moves between its tags on every arrow key (Tabster's mover, which listens
  on the window before the tag's own handlers), so a menu trigger in it never got ArrowDown.
  Give the trigger `data-tabster` with `focusable.ignoreKeydown` for the keys it needs
  (`OverflowTagMenu`).
- `opacity: 0` hides nothing from a screen reader or the keyboard: the matrices drew both the
  before and after positions and faded one out, and both were read. Hide with `visibility`, and
  transition it with the opacity so the fade still runs (`MatrixElement.module.scss`). Where it
  is shown on `:hover`, show it on `:focus-within` too, or the keyboard works in the dark (the
  minimized footer). The exception is a surface about to take the focus: Fluent focuses a
  `PopoverSurface` as it opens, before positioning has stamped `data-popper-placement`, and an
  element hidden by `visibility` cannot take it, so the focus would stay behind. Keep it
  transparent for that moment instead, `&:not([data-popper-placement]) { opacity: 0 !important }`
  (`!important` over Fluent's fade-in; the status report column's `StatusColumn.module.scss`).
- A grid whose rows and columns mean something is a table: `role="table"` named by its title,
  `row`, `columnheader`, `rowheader` and `cell` on the divs (`DynamicMatrix`), so a screen reader
  tells where an element sits. Its look stays the grid's.
- Content only in a tooltip is out of the keyboard's reach: make the trigger focusable (the
  tooltip then shows on focus) and give the content as its description, `aria-describedby` a
  hidden copy, with the tooltip's `relationship='inaccessible'` so it is not read twice
  (`MatrixElement`). Where the tooltip holds the name only, the focus is enough: several people
  in a `UserColumn` cell, the project cards' people, phase and type. In the hub's grid such
  stops are reached by the arrow keys, not Tab. Give them a `:focus-visible` outline.
- A description that points at an element named by `aria-label` (a drawing's `img`) comes out
  without it under Testing Library: `dom-accessibility-api` uses a referenced `aria-label` for
  names only. Put the text in a hidden element that both names the drawing (`aria-labelledby`)
  and describes the surface (`InstrumentColumn`).
- `react-calendar-timeline` 0.28 has no keyboard handling and no roles, but it draws each item
  with our `itemRenderer` and hands its scroll area (`.rct-scroll`) to `scrollRef`: that is where
  roles, names and keys go (`ProjectTimeline/Timeline/useItemRenderer.tsx`, `useTimeline.ts`).
  Its scroll area scrolls with the arrow keys once it can take focus. Its header writes moment's
  global language, English: give `DateHeader` a `labelFormat` (`formatHeaderLabel`, `Intl` in
  SharePoint's UI language) rather than setting moment's language for the page. Its markers lie
  under the items (z-index 80): a marker's label takes a z-index above them.
- SharePoint's pages run a Tabster of their own (in `sp-pages-assembly`) that moves the focus on
  Tab itself, from a listener on its root, above ours. In the timeline it went from the scroll
  area past the items and from the last item round to the first (traced with the focus's stack
  on 2026-11-12). Where its order goes wrong, take Tab in a React handler on our own element, and
  `preventDefault` and `stopPropagation` (React's handler runs at our root, before SharePoint's):
  `useTimeline`'s `onTimelineKeyDown`, which also finds the next stop after the timeline. Jest has
  no SharePoint: the browser suite checks the order (`tests/smoke/portfolio.spec.ts`).
- A field customizer's controls lie in SharePoint's list row, which acts on the keys that reach
  it: Enter on a button in the cell opened the item's form, and Space selected the row. Stop Enter
  and Space (keydown and keyup) at the cell's own element; the button still acts on them
  (`RiskActionFieldValue`'s `stopRowKeys`).
- A colour that carries meaning (a matrix cell's zone) gives way to the theme's background in
  Windows contrast themes: `forced-color-adjust: none` keeps it, and the meaning goes in text as
  well (`DynamicMatrix`'s `getMatrixZones`: the configured name, else «Nivå 2 av 4» by the
  colours' rank).
- A Fluent `Popover` positioned on an element, with no `PopoverTrigger`, gives focus back to
  nothing when it closes: return it on Escape yourself (`useTimeline`'s `onDetailsDismiss`).
- A Fluent `Dialog` or drawer opened from state, with no `DialogTrigger`, gives focus back to
  nothing either: Tabster's restorer returns it only to an element marked as a restore target,
  which `DialogTrigger` marks. Spread `useRestoreFocusTarget()` on the button that opens it
  (`ProjectCardFooter`, `NewsDialog`); `ProjectInformationPanel` marks the toggle element it
  renders, and `Toolbar` every button (the filter panels open from state). It works under jsdom, so a test can press Escape and expect the focus back, but that
  proves less than it seems: Tabster returns the focus only to the element it saw, and a list
  that remakes its rows (react-window given an inline row function, as the project list was)
  replaces that button while the drawer closes. A row component goes to `FixedSizeList` once,
  at module scope, with its data in `itemData` (`ProjectList/useProjectListRenderer.tsx`).
  Check the focus in the browser suite as well.
- An inline `outline: none` (the timeline items' configured style) beats a stylesheet's
  `:focus-visible` outline unless that outline is `!important`.
- A shape cut out with `clip-path` (the timeline's diamonds and triangles) takes no border: draw
  it in the edge's colour and lay the fill on top in a `::after` cut out by the same polygon
  scaled about the shape's centre (`Timeline.module.scss`). A drop shadow as the edge is thinner
  on the slopes than on the straight sides.
- A `brightness()` above 1 under the pointer fades an edge against its background and white text
  against its fill; darken instead (the timeline's `brightness(0.95)`). CSS `brightness()` scales
  the sRGB channels, so the hover colour can be measured as the colour times the factor.
- axe scoped to our markup still judges rules that need the page (landmarks, the page's headings);
  such findings belong to SharePoint's page and are noted, not fixed in our code.
- Under jsdom contrast cannot be measured, and Fluent's menus and popovers are slow
  (pp365-testing): test names and roles there, contrast and focus in the browser.
- A Fluent v8 picker (PnP's `ModernTaxonomyPicker`) left without a choice keeps the typed text,
  completed to the first suggestion; it is not saved. Do not clear it as the field is left: its
  `Autofill.clear()` sets the selection, and in Safari the focus follows a selection set in the
  input's blur (WebKit bug 224425, closed as intended), which traps the keyboard in the field.
- Fluent's column resize handle (`TableResizeHandle`, the `aside` that
  `columnSizing.getTableHeaderCellProps` returns) is named «Resize column» and its value
  «… pixels», in English, and read once the keyboard mode puts the focus on it: pass the header
  cell's props through `nameColumnResizeHandle(props, name, width)` (shared-library), which
  names the `aside` from `SharedLibraryStrings` (`ListGrid`, which the hub and the dynamic list render).
  `enableKeyboardMode(id)` returns a handler that calls `preventDefault` and
  `nativeEvent.stopPropagation` on its event: start it from a menu item with the item's own event
  (the hub's column menus; `renderMenuItem` passed `null` until 2026-11-12).
- A `title` equal to the visible text is read twice by NVDA («Prosjektinformasjon overskrift
  Prosjektinformasjon»): keep `title` for text cut short with «…» (`WebPartTitle` dropped its
  own, 2026-11-13), and then give it the whole text, as text: a phase's sub text, which is HTML,
  has a `title` only when `truncateString` shortened it (`useProjectPhase`).
- PnP's `ModernTaxonomyPicker` takes neither a name for its «Tag» button (an icon button, axe
  `button-name`, critical) nor a description for its input: Fluent v8's BasePicker sets the
  input's `aria-describedby` after `inputProps`, to the list of the terms picked or to nothing.
  Set both in the DOM after PnP renders, and again when it renders them anew
  (`useTaxonomyPickerAria`, a `MutationObserver` that sets an attribute only when it differs).
- A click on a label is a click on its control: a date or choice field (a `combobox`) opened its
  calendar or list from its label, and the calendar took the focus. `FieldContainer`'s label calls
  `preventDefault` and focuses such a control (`focusWithoutOpening`); a checkbox or a switch
  still toggles. A `Field` of Fluent's own, outside `FieldContainer`, does not do this.
- Where a picker for one holds its one value, it has no input, and the field's label and hint
  belong to nothing: name the list of the values after the field and describe it by the hint
  (`PeoplePicker`, «Nytteeier, valgte personer», from `useFieldContext_unstable`).
- Tab into a table lands on the first focusable in it, the header's «Velg alle», and the next Tab
  leaves it: the rows were reached only with the arrows. `ListGrid` with `enterAtFirstRow` marks
  where Tab enters (`data-tabster` `focusable.isDefault` on the check of the first row not in
  `lockedItems`, which are disabled and passed over), as the pickers ask (D53). To press Tab and the arrows in Jest, give Tabster a layout first
  (`pp365-jest-config/lib/tabsterLayout`): jsdom's `offsetParent` is always null, and Tabster
  takes every element for hidden, so the focus fell to the page.
- A dialog or popover with text before its first action opens with the focus on its surface, not on
  that action, or a screen reader reads the action first and the text only backwards (VoiceOver,
  testing#132). A `DialogSurface` takes `{...useFocusContentOnOpen(open)}` (Fluent focuses the
  first control as it opens; this moves the focus in the frame after); a `PopoverSurface` takes
  `useFocusContentProps()`, whose tab index makes Fluent focus the surface. Not for panels and
  forms that start with a heading and a close button or a field. Not `modalType="alert"` for a
  confirmation: Fluent then ignores Escape.
- Shapes drawn with coloured borders (the phases' arrows) turn into blocks of the text colour in a
  contrast theme. In `@media (forced-colors: active)` leave them out, edge each item in
  `CanvasText`, and mark the current one with `Highlight`/`HighlightText` (`ProjectPhase`; the
  smoke test reads it under `page.emulateMedia({ forcedColors: 'active' })`).

## Do not

- Do not call a component accessible on axe's word alone.
- Do not add `aria-*` to quiet axe without hearing the result in a screen reader:
  `aria-hidden` on something focusable, or a role on an element without its keyboard behaviour,
  makes things worse.
- Do not hard-code a name, an announcement or an alt text.
