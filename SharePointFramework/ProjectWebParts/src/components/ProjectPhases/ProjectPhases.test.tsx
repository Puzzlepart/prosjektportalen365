// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The data fetch dispatches what `fetched.data` holds, and keeps
// the dispatch for a test that acts once the phases are in, as a phase change does; the data
// adapter and the hooks that change the phase (all reach SharePoint) are stand-ins.
const fetched: { data: any; error?: Error; dispatch?: (action: any) => void } = { data: null }
jest.mock('./useProjectPhasesDataFetch', () => ({
  useProjectPhasesDataFetch: (_props: any, dispatch: any) => {
    const { useEffect } = jest.requireActual('react')
    const { INIT_DATA } = jest.requireActual('./reducer')
    fetched.dispatch = dispatch
    useEffect(() => {
      if (fetched.data) dispatch(INIT_DATA({ data: fetched.data, error: fetched.error }))
    }, [])
  }
}))
jest.mock('data/SPDataAdapter', () => ({
  __esModule: true,
  default: {
    portalDataService: { web: { lists: { getByTitle: () => ({}) } } },
    project: { updateChecklistItem: jest.fn() }
  }
}))
// Fluent positions an open popover against its trigger, and under jsdom that blocked a test for
// 13 s on a loaded machine and for more than a minute in CI. The phases' popovers are stood in for
// by a plain one: its trigger toggles it through `onOpenChange`, and its surface shows while open,
// named as it is told, which is the part of Fluent's contract the phase selector relies on. Fluent
// traps focus in a popover asked to (`trapFocus`); the stand-in records whether it was asked, and
// the browser suite presses the keys.
const popover: { trapFocus?: boolean } = {}
jest.mock('@fluentui/react-components', () => {
  const actual = jest.requireActual('@fluentui/react-components')
  const React = jest.requireActual('react')
  const PopoverContext = React.createContext({ open: false, toggle: (_event: any) => undefined })
  /** Shares phase-popover state and records focus trapping without positioning work. */
  const Popover = ({ open, onOpenChange, trapFocus, children }: any) => {
    popover.trapFocus = trapFocus
    return React.createElement(
      PopoverContext.Provider,
      { value: { open, toggle: (event: any) => onOpenChange?.(event, { open: !open }) } },
      children
    )
  }
  /** Toggles the phase-popover stand-in when its trigger is clicked. */
  const PopoverTrigger = ({ children }: any) => {
    const { toggle } = React.useContext(PopoverContext)
    return React.cloneElement(children, { onClick: toggle })
  }
  /** Shows the open phase details with the configured accessible heading and description. */
  const PopoverSurface = ({ children, ...props }: any) => {
    const { open } = React.useContext(PopoverContext)
    return open
      ? React.createElement(
          'div',
          {
            role: 'dialog',
            'aria-labelledby': props['aria-labelledby'],
            'aria-describedby': props['aria-describedby'],
            tabIndex: props.tabIndex
          },
          children
        )
      : null
  }
  return { __esModule: true, ...actual, Popover, PopoverTrigger, PopoverSurface }
})
jest.mock('./useChangePhase', () => ({ useChangePhase: () => jest.fn() }))
jest.mock('./usePhaseHooks', () => ({ usePhaseHooks: () => [jest.fn(), jest.fn()] }))
// Whether the row shows names only is measured in the page, and jsdom lays nothing out: the
// measuring has tests of its own (useNamesOnly.test.tsx), and here it answers what a test sets.
const row: { namesOnly: boolean } = { namesOnly: false }
jest.mock('./useNamesOnly', () => ({ useNamesOnly: () => row.namesOnly }))

import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import { announced } from 'pp365-jest-config/lib/announce'
import strings from 'ProjectWebPartsStrings'
import { format, getContrastRatio } from 'pp365-shared-library'
import * as React from 'react'
import { DEFAULT_DECISION_POINT_COLORS } from './ProjectPhase/useProjectPhase'
import { ProjectPhases } from './ProjectPhases'
import { HUB_SYNC_FAILED, SET_PHASE } from './reducer'
import { checklistItem, phase } from './testFixtures'

/**
 * The phase selector: the visible phases in order with the current one marked, the end phase
 * shown only near the end, the popover a phase opens with its description, checklist status and
 * the change-phase action by permission, and the dialog that action opens.
 */
const phases = [
  phase('p1', 'Konsept', { PhaseSubText: 'Ideen vurderes' }),
  phase('p2', 'Planlegge', { PhaseDescription: 'Prosjektet planlegges' }, [
    checklistItem(1, 'Mandat godkjent'),
    checklistItem(2, 'Plan laget', strings.StatusClosed)
  ]),
  phase('p3', 'Gjennomføre'),
  phase('p4', 'Skjult', { ShowOnFrontpage: 'false' }),
  phase('p5', 'Avslutte', { EndPhase: 'true' })
]

function renderPhases(
  currentPhase: any,
  data: Record<string, any> = {},
  props: Record<string, any> = {},
  error?: Error
) {
  fetched.error = error
  fetched.data = {
    phases,
    currentPhase,
    userHasChangePhasePermission: true,
    phaseSitePages: [],
    ...data
  }
  render(
    <ProjectPhases
      phaseField='Fase'
      currentPhaseViewName='Gjeldende fase'
      showSubText
      subTextTruncateLength={50}
      syncPropertiesAfterPhaseChange
      useStartArrow={false}
      useEndArrow={false}
      showPhaseSitePageMessage={false}
      useDynamicHomepage={false}
      usePhaseHooks={false}
      hookUrl=''
      hookAuth=''
      useArchive={false}
      hookArchiveUrl=''
      hookArchiveAuth=''
      commentMinLength={4}
      webAbsoluteUrl='https://contoso.sharepoint.com/sites/alfa'
      {...props}
    />,
    // Under an `AriaLiveAnnouncer`, as every root of ours is (`renderReact`), so what the phase
    // selector announces can be read.
    { wrapper: AriaLiveAnnouncer }
  )
}

const phaseItems = () =>
  Array.from(screen.getByRole('list').querySelectorAll('li')).map(
    (li) => li.querySelector('span')?.textContent
  )

/**
 * A phase's name in its button in the selector. Found by its text: the name has no `title`, which
 * repeated it (Puzzlepart/prosjektportalen365-testing#126).
 */
const PHASE_NAME = 'li button > span'
const phaseName = (name: string) => screen.getByText(name, { selector: PHASE_NAME })
const findPhaseName = (name: string) => screen.findByText(name, { selector: PHASE_NAME })

describe('ProjectPhases', () => {
  // The change-phase dialog keeps working asynchronously after it opens; a test that leaves it open
  // must unmount it and let that work finish, or the work fires after the environment is torn down
  // and takes the Jest worker down with it.
  afterEach(async () => {
    cleanup()
    await act(() => new Promise<void>((resolve) => setTimeout(resolve, 50)))
  })

  it('lists the visible phases in order, marks the current one and shows the sub text', async () => {
    renderPhases(phases[0])
    expect(await findPhaseName('Konsept')).toBeInTheDocument()
    expect(phaseItems()).toEqual(['Konsept', 'Planlegge', 'Gjennomføre'])
    expect(phaseName('Konsept').closest('li')).toHaveClass('isCurrentPhase')
    expect(phaseName('Planlegge').closest('li')).not.toHaveClass('isCurrentPhase')
    expect(screen.getByText('Ideen vurderes')).toBeInTheDocument()
  })

  it('reads each name once, and titles a sub text only when it is cut short, with the whole of it (Puzzlepart/prosjektportalen365-testing#126)', async () => {
    const long = 'Prosjektet gjennomføres etter planen, med <b>ukentlige</b> statusmøter'
    renderPhases(phases[0], {
      phases: [
        phase('p1', 'Konsept', { PhaseSubText: 'Ideen vurderes' }),
        phase('p2', 'Gjennomføre', { PhaseSubText: long })
      ]
    })
    // A title equal to the text shown was read twice by NVDA («Konsept Konsept»).
    expect(await findPhaseName('Konsept')).not.toHaveAttribute('title')
    expect(phaseName('Gjennomføre')).not.toHaveAttribute('title')
    expect(screen.getByText('Ideen vurderes')).not.toHaveAttribute('title')
    // Cut short at 50 characters («…»), the sub text's title holds the whole of it, as text: the
    // sub text is HTML, and its markup stays out of the title.
    const cut = phaseName('Gjennomføre').nextElementSibling
    expect(cut.textContent).toMatch(/…$/)
    expect(cut).toHaveAttribute(
      'title',
      'Prosjektet gjennomføres etter planen, med ukentlige statusmøter'
    )
  })

  it('shows the end phase once the current phase is one of the last two', async () => {
    renderPhases(phases[2])
    await findPhaseName('Konsept')
    expect(phaseItems()).toEqual(['Konsept', 'Planlegge', 'Gjennomføre', 'Avslutte'])
  })

  it('opens a phase in a popover with its checklist status and the change-phase action', async () => {
    renderPhases(phases[0])
    fireEvent.click(await findPhaseName('Planlegge'))
    expect(await screen.findByText('Planlegge', { selector: 'h2' })).toBeInTheDocument()
    // Named by the phase and described by its description, which was read only by moving
    // through the popover (Puzzlepart/prosjektportalen365-testing#126).
    expect(screen.getByRole('dialog', { name: 'Planlegge' })).toHaveAccessibleDescription(
      'Prosjektet planlegges'
    )
    // With a tab index Fluent's popover gives the surface the focus as it opens, not its first
    // link: a screen reader reads it from the phase's name (Puzzlepart/prosjektportalen365-testing#132).
    expect(screen.getByRole('dialog', { name: 'Planlegge' })).toHaveAttribute('tabindex', '-1')
    expect(
      screen.getByText(format(strings.CheckPointsStatus, 1, strings.StatusOpen.toLowerCase()))
    ).toBeInTheDocument()
    expect(screen.getByText(strings.PhaseChecklistLinkText).closest('a')).not.toBeNull()
    const change = screen.getByTitle(strings.ChangePhaseText)
    expect(change).toBeEnabled()
    fireEvent.click(change)
    expect(
      await screen.findByText(format(strings.ChangePhaseDialogTitle, 'Planlegge'))
    ).toBeInTheDocument()
    expect(
      screen.getByText(format(strings.ChangePhaseDialogSubtitle, 'Konsept', 'Planlegge'))
    ).toBeInTheDocument()
  })

  it('does not offer to change to the phase the project is in, and lets the keyboard reach why', async () => {
    renderPhases(phases[0])
    fireEvent.click(await findPhaseName('Konsept'))
    expect(await screen.findByText('Konsept', { selector: 'h2' })).toBeInTheDocument()
    // Disabled but focusable, so the keyboard and a screen reader reach the reason in its title.
    const change = screen.getByTitle(strings.Aria.CurrentPhaseText)
    expect(change).toHaveAttribute('aria-disabled', 'true')
    expect(change).not.toHaveAttribute('disabled')
    fireEvent.click(change)
    expect(screen.queryByText(format(strings.ChangePhaseDialogTitle, 'Konsept'))).toBeNull()
  })

  /**
   * Opens the change-phase dialog for the phase named `name`, through its popover. Its buttons are
   * found with `hidden: true`: Tabster marks the dialog `aria-hidden` on a timer while focus is
   * outside it (as after a checkpoint's button is disabled during the save), which under load can
   * land between two queries.
   */
  async function openChangePhaseDialog(name: string) {
    fireEvent.click(await findPhaseName(name))
    fireEvent.click(await screen.findByTitle(strings.ChangePhaseText))
    return screen.findByText(format(strings.ChangePhaseDialogTitle, name))
  }

  it('opens the dialog afresh each time: a skipped checklist does not carry over to the next', async () => {
    renderPhases(phases[1])
    await openChangePhaseDialog('Gjennomføre')
    expect(screen.getByText('Mandat godkjent')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: strings.Skip, hidden: true }))
    expect(
      await screen.findByText(format(strings.ConfirmChangePhase, 'Gjennomføre'))
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: strings.CancelText, hidden: true }))
    expect(screen.queryByText(format(strings.ChangePhaseDialogTitle, 'Gjennomføre'))).toBeNull()
    await openChangePhaseDialog('Konsept')
    expect(screen.getByText('Mandat godkjent')).toBeInTheDocument()
    expect(screen.queryByText(format(strings.ConfirmChangePhase, 'Konsept'))).toBeNull()
  })

  it('keeps a checkpoint answered when the dialog is cancelled and opened again', async () => {
    renderPhases(phases[1])
    await openChangePhaseDialog('Gjennomføre')
    fireEvent.click(screen.getByRole('button', { name: strings.StatusClosed, hidden: true }))
    expect(
      await screen.findByRole('button', { name: strings.MoveOn, hidden: true })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: strings.CancelText, hidden: true }))
    await openChangePhaseDialog('Gjennomføre')
    expect(screen.getByRole('button', { name: strings.MoveOn, hidden: true })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: strings.StatusClosed, hidden: true })).toBeNull()
  })

  it('tells the user when loading the phases fails', async () => {
    renderPhases(phases[0], {}, {}, new Error('Termlageret svarte ikke'))
    expect(await screen.findByText('Termlageret svarte ikke')).toBeInTheDocument()
  })

  it('offers no change-phase action without the permission', async () => {
    renderPhases(phases[0], { userHasChangePhasePermission: false })
    fireEvent.click(await findPhaseName('Planlegge'))
    expect(await screen.findByText('Planlegge', { selector: 'h2' })).toBeInTheDocument()
    expect(screen.queryByTitle(strings.ChangePhaseText)).toBeNull()
  })

  it('is a named list of the phases, each a button, the current one marked (WCAG 1.3.1, 4.1.2)', async () => {
    renderPhases(phases[0])
    const list = await screen.findByRole('list', { name: strings.Aria.PhaseListLabel })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    expect(within(items[0]).getByRole('button', { name: /^Konsept/ })).toHaveAttribute(
      'aria-current',
      'step'
    )
    expect(within(items[1]).getByRole('button', { name: /^Planlegge/ })).not.toHaveAttribute(
      'aria-current'
    )
    expect(await axeComponent(list)).toHaveNoViolations()
  })

  it('opens a phase as a dialog named by the phase, holding the focus (WCAG 2.4.3)', async () => {
    renderPhases(phases[0])
    fireEvent.click(await findPhaseName('Planlegge'))
    const dialog = await screen.findByRole('dialog')
    expect(dialog).toHaveAccessibleName('Planlegge')
    expect(popover.trapFocus).toBe(true)
    expect(await axeComponent(dialog)).toHaveNoViolations()
  })

  it('writes a phase in a colour readable on it, at rest and under the pointer (WCAG 1.4.3)', async () => {
    renderPhases(phases[0], {
      phases: [
        phase('p1', 'Konsept'),
        phase('p2', 'Planlegge'),
        phase('p3', 'Mørk', { PhaseColor: '#1f4e79' }),
        phase('p4', 'Portefølje', { PhaseLevel: 'Portfolio' })
      ]
    })
    const style = (name: string) => phaseName(name).closest('li').style
    const fontColor = (name: string) => style(name).getPropertyValue('--font-color')
    expect(await findPhaseName('Konsept')).toBeInTheDocument()
    // The default phases are light with black text, at rest and under the pointer (7.7:1 or
    // more); the current phase is dark with white text (6:1 or more), where white on the old
    // colours read 1.7 to 2.7:1 and black on the current phase under the pointer 4.2:1.
    expect(fontColor('Konsept')).toBe('#ffffff')
    expect(fontColor('Planlegge')).toBe('#000000')
    expect(fontColor('Portefølje')).toBe('#000000')
    // A colour of the customer's own picks its text by the same measure, and a phase in it under
    // the pointer takes its current colour, as before.
    expect(fontColor('Mørk')).toBe('#ffffff')
    expect(style('Mørk').getPropertyValue('--phase-hover-color')).toBe(
      style('Mørk').getPropertyValue('--phase-current-color')
    )
  })

  it('tells when a phase change did not reach the hub, in words under the phases and to a screen reader (WCAG 4.1.3)', async () => {
    renderPhases(phases[0])
    await findPhaseName('Konsept')
    const warning = format(
      strings.PhaseNotSyncedToHubText,
      format(strings.HubSyncNoWriteAccessReason, 'Prosjekter')
    )
    // As the change-phase hook does when the hub does not take the change.
    act(() => {
      fetched.dispatch?.(SET_PHASE({ phase: phases[1] }))
      fetched.dispatch?.(HUB_SYNC_FAILED({ warning }))
    })
    const message = (await screen.findByText(strings.HubSyncWarningTitle)).closest(
      '.fui-MessageBar'
    )
    expect(message).toHaveTextContent(warning)
    expect(phaseName('Planlegge').closest('li')).toHaveClass('isCurrentPhase')
    await waitFor(() => expect(announced()).toContain(warning))
    expect(await axeComponent(message as HTMLElement)).toHaveNoViolations()
  })

  /**
   * Decision points: a term marked with the local custom property `DecisionPoint` is a step
   * between two phases that the project can stand in. It is drawn in a shape of its own and named
   * as what it is, unless the web part is set not to show decision points.
   */
  describe('decision points', () => {
    const steps = [
      phase('k', 'Konsept', { PhaseSubText: 'Ideen vurderes' }),
      phase('bp2', 'BP2', {
        DecisionPoint: 'true',
        PhaseSubText: 'Beslutte oppstart',
        PhaseDescription: 'Beslutte oppstart av planleggingsfasen'
      }),
      phase('p', 'Planlegge')
    ]
    const item = (name: string) => phaseName(name).closest('li')

    it('draws a marked term in a shape of its own between the phases, with nothing set on the web part', async () => {
      renderPhases(steps[0], { phases: steps })
      await findPhaseName('Konsept')
      expect(phaseItems()).toEqual(['Konsept', 'BP2', 'Planlegge'])
      expect(item('BP2')).toHaveClass('decisionPoint')
      expect(item('BP2')).not.toHaveClass('projectPhase')
      expect(item('Konsept')).toHaveClass('projectPhase')
      expect(item('Konsept')).not.toHaveClass('decisionPoint')
      // Its name alone is in the shape; its sub text is in its popover.
      expect(screen.queryByText('Beslutte oppstart')).toBeNull()
      expect(screen.getByText('Ideen vurderes')).toBeInTheDocument()
    })

    it('names a decision point by its name and what it is, the name first (WCAG 2.5.3, 4.1.2)', async () => {
      renderPhases(steps[0], { phases: steps })
      const list = await screen.findByRole('list', { name: strings.Aria.PhaseListLabel })
      expect(within(list).getAllByRole('listitem')).toHaveLength(3)
      const button = within(list).getByRole('button', {
        name: format(strings.Aria.DecisionPointLabel, 'BP2')
      })
      expect(button).toHaveTextContent(/^BP2$/)
      expect(button).not.toHaveAttribute('aria-current')
      expect(await axeComponent(list)).toHaveNoViolations()
    })

    it('marks the decision point the project stands in as the current step', async () => {
      renderPhases(steps[1], { phases: steps })
      await findPhaseName('BP2')
      expect(item('BP2')).toHaveClass('isCurrentPhase')
      expect(within(item('BP2')).getByRole('button')).toHaveAttribute('aria-current', 'step')
      expect(item('Konsept')).not.toHaveClass('isCurrentPhase')
      expect(within(item('Konsept')).getByRole('button')).not.toHaveAttribute('aria-current')
    })

    it('draws a marked term as a phase when the web part is set not to show decision points', async () => {
      renderPhases(steps[1], { phases: steps }, { showDecisionPoints: false })
      await findPhaseName('BP2')
      expect(item('BP2')).toHaveClass('projectPhase')
      expect(item('BP2')).not.toHaveClass('decisionPoint')
      expect(item('Konsept')).not.toHaveClass('amongDecisionPoints')
      // As a phase it is named by its text and shows its sub text, in the phases' colours.
      expect(within(item('BP2')).getByRole('button')).not.toHaveAttribute('aria-label')
      expect(screen.getByText('Beslutte oppstart')).toBeInTheDocument()
      expect(item('BP2').style.getPropertyValue('--font-color')).toBe('#ffffff')
    })

    it('gives the phases a smallest width in a row with decision points', async () => {
      renderPhases(steps[0], { phases: steps })
      await findPhaseName('Konsept')
      expect(item('Konsept')).toHaveClass('amongDecisionPoints')
      expect(item('Planlegge')).toHaveClass('amongDecisionPoints')
      expect(item('BP2')).not.toHaveClass('amongDecisionPoints')
    })

    it('lets a row of phases alone share its width as it always has', async () => {
      renderPhases(steps[0], { phases: [steps[0], steps[2]] })
      await findPhaseName('Konsept')
      expect(item('Konsept')).not.toHaveClass('amongDecisionPoints')
      expect(item('Planlegge')).not.toHaveClass('amongDecisionPoints')
    })

    it('shows every step by its name only in a row too narrow for the sub texts', async () => {
      row.namesOnly = true
      try {
        renderPhases(steps[0], { phases: steps })
        await findPhaseName('Konsept')
        expect(item('Konsept')).toHaveClass('namesOnly')
        expect(item('BP2')).toHaveClass('namesOnly')
        expect(item('Planlegge')).toHaveClass('namesOnly')
        // The stylesheet leaves the sub text out of such a row; the phase is still named by its
        // name, and marked when the project stands in it.
        expect(within(item('Konsept')).getByRole('button')).toHaveAttribute('aria-current', 'step')
      } finally {
        row.namesOnly = false
      }
    })

    it('shows the sub texts in a row that holds them', async () => {
      renderPhases(steps[0], { phases: steps })
      await findPhaseName('Konsept')
      expect(item('Konsept')).not.toHaveClass('namesOnly')
      expect(item('BP2')).not.toHaveClass('namesOnly')
    })

    it("shows a name longer than the shape holds by the term's letter, and names it in full", async () => {
      renderPhases(steps[0], {
        phases: [
          steps[0],
          phase('bp', 'Beslutningspunkt 2', { DecisionPoint: 'true', PhaseLetter: 'BP2' }),
          steps[2]
        ]
      })
      await findPhaseName('Konsept')
      const button = screen.getByRole('button', {
        name: format(strings.Aria.DecisionPointLabel, 'Beslutningspunkt 2')
      })
      expect(button).toHaveTextContent(/^BP2$/)
    })

    it('writes a decision point in a colour readable on it: at rest, under the pointer, current and in a colour of its own (WCAG 1.4.3)', async () => {
      // The colours the stylesheet falls back to: light with black text, dark with white text.
      const [rest, hover, current, currentHover] = DEFAULT_DECISION_POINT_COLORS
      for (const light of [rest, hover]) {
        expect(getContrastRatio('#000000', light)).toBeGreaterThanOrEqual(4.5)
      }
      for (const dark of [current, currentHover]) {
        expect(getContrastRatio('#ffffff', dark)).toBeGreaterThanOrEqual(4.5)
      }
      renderPhases(steps[1], {
        phases: [
          ...steps,
          phase('bp3', 'BP3', { DecisionPoint: 'true' }),
          phase('bp4', 'BP4', { DecisionPoint: 'true', PhaseColor: '#1f4e79' })
        ]
      })
      await findPhaseName('BP2')
      const fontColor = (name: string) => item(name).style.getPropertyValue('--font-color')
      expect(fontColor('BP2')).toBe('#ffffff')
      expect(fontColor('BP3')).toBe('#000000')
      // The term's own colour takes the place of the teal, and picks its text by the same measure.
      expect(fontColor('BP4')).toBe('#ffffff')
      expect(item('BP4').style.getPropertyValue('--phase-color')).toBe('#1f4e79')
    })

    it('offers to go to a decision point in words of its own', async () => {
      renderPhases(steps[0], { phases: steps })
      fireEvent.click(await findPhaseName('BP2'))
      const go = await screen.findByTitle(strings.ChangeToDecisionPointText)
      expect(go).toBeEnabled()
      expect(go).toHaveTextContent(strings.ChangeToDecisionPointText)
      expect(screen.queryByTitle(strings.ChangePhaseText)).toBeNull()
    })

    it('does not offer to go to the decision point the project stands in, and says why', async () => {
      renderPhases(steps[1], { phases: steps })
      fireEvent.click(await findPhaseName('BP2'))
      const go = await screen.findByTitle(strings.Aria.CurrentDecisionPointText)
      expect(go).toHaveAttribute('aria-disabled', 'true')
      expect(screen.queryByTitle(strings.Aria.CurrentPhaseText)).toBeNull()
    })

    it('words the change to a decision point without calling it a phase', async () => {
      renderPhases(steps[0], { phases: steps })
      fireEvent.click(await findPhaseName('BP2'))
      fireEvent.click(await screen.findByTitle(strings.ChangeToDecisionPointText))
      expect(
        await screen.findByText(format(strings.ChangeToDecisionPointDialogTitle, 'BP2'))
      ).toBeInTheDocument()
      expect(
        screen.getByText(format(strings.ChangeToDecisionPointDialogSubtitle, 'Konsept', 'BP2'))
      ).toBeInTheDocument()
      // The phase the project leaves has no checkpoints, so the dialog opens on its question.
      expect(
        screen.getByText(format(strings.ConfirmChangeToDecisionPoint, 'BP2'))
      ).toBeInTheDocument()
      expect(screen.queryByText(format(strings.ChangePhaseDialogTitle, 'BP2'))).toBeNull()
    })

    it('shows the checkpoints of the decision point the project leaves, and words the change to a phase as before', async () => {
      const withCheckpoint = [
        steps[0],
        phase('bp2', 'BP2', { DecisionPoint: 'true' }, [
          checklistItem(7, 'Beslutningsgrunnlaget er godkjent')
        ]),
        steps[2]
      ]
      renderPhases(withCheckpoint[1], { phases: withCheckpoint })
      fireEvent.click(await findPhaseName('Planlegge'))
      fireEvent.click(await screen.findByTitle(strings.ChangePhaseText))
      expect(
        await screen.findByText(format(strings.ChangePhaseDialogTitle, 'Planlegge'))
      ).toBeInTheDocument()
      expect(
        screen.getByText(format(strings.ChangePhaseDialogSubtitle, 'BP2', 'Planlegge'))
      ).toBeInTheDocument()
      expect(screen.getByText('Beslutningsgrunnlaget er godkjent')).toBeInTheDocument()
    })

    it('words a marked term as a phase throughout when the web part is set not to show decision points', async () => {
      renderPhases(steps[0], { phases: steps }, { showDecisionPoints: false })
      fireEvent.click(await findPhaseName('BP2'))
      fireEvent.click(await screen.findByTitle(strings.ChangePhaseText))
      expect(
        await screen.findByText(format(strings.ChangePhaseDialogTitle, 'BP2'))
      ).toBeInTheDocument()
      expect(
        screen.getByText(format(strings.ChangePhaseDialogSubtitle, 'Konsept', 'BP2'))
      ).toBeInTheDocument()
    })

    it('opens a decision point as a dialog named by it and described by its description', async () => {
      renderPhases(steps[0], { phases: steps })
      fireEvent.click(await findPhaseName('BP2'))
      const dialog = await screen.findByRole('dialog')
      expect(dialog).toHaveAccessibleName('BP2')
      expect(dialog).toHaveAccessibleDescription('Beslutte oppstart av planleggingsfasen')
      expect(within(dialog).getByText('Beslutte oppstart')).toBeInTheDocument()
      expect(await axeComponent(dialog)).toHaveNoViolations()
    })
  })
})
