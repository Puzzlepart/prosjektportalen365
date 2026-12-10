// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted.
const fetchPhaseAppearances = jest.fn()
jest.mock('../../data/fetchPhaseAppearances', () => ({
  fetchPhaseAppearances: (web: unknown) => fetchPhaseAppearances(web)
}))

import { render, screen } from '@testing-library/react'
import { axeComponent } from 'pp365-jest-config/lib/axe'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import {
  buildPhaseAppearances,
  getPhaseAppearance,
  PhaseAppearances
} from '../../data/phaseAppearances'
import { format } from '../../util/format'
import { DEFAULT_DECISION_POINT_COLORS, DEFAULT_PHASE_COLORS } from '../../util/phaseColors'
import { PhaseAppearancesContext } from './context'
import { PhaseAppearancesProvider } from './PhaseAppearancesProvider'
import { PhaseMark } from './PhaseMark'
import { IPhaseMarkProps } from './types'

const TERM_SET = '11111111-1111-1111-1111-111111111111'

/** A term with a Norwegian label and local properties in the term set. */
function term(name: string, properties: Record<string, string> = {}) {
  return {
    id: name,
    labels: [{ name, languageTag: 'nb-NO', isDefault: true }],
    localProperties: [
      {
        setId: TERM_SET,
        properties: Object.entries(properties).map(([key, value]) => ({ key, value }))
      }
    ]
  } as any
}

const APPEARANCES = buildPhaseAppearances([
  {
    termSetId: TERM_SET,
    terms: [
      term('Konsept', { PhaseLevel: 'Portfolio' }),
      term('BP2', { DecisionPoint: 'true' }),
      term('Beslutningspunkt 3', { DecisionPoint: 'true', PhaseLetter: 'B3' })
    ]
  }
])

/** Renders a mark below the steps the term sets gave, or below none (`'unread'`). */
function renderMark(
  props: IPhaseMarkProps,
  appearances: PhaseAppearances | 'unread' = APPEARANCES
) {
  return render(
    <PhaseAppearancesContext.Provider value={appearances === 'unread' ? undefined : appearances}>
      <PhaseMark {...props} />
    </PhaseAppearancesContext.Provider>
  )
}

/**
 * The step a project stands in, where the phase is a text: the phase selector's arrow with the
 * step's name or short form, in the step's colour. A decision point is told as one.
 */
describe('PhaseMark', () => {
  it("draws a phase as an arrow holding its name, in the level's colour", () => {
    const { container } = renderMark({ name: 'Konsept' })
    const mark = container.querySelector('[data-phase-mark]') as HTMLElement
    expect(mark).toHaveAttribute('data-phase-mark', 'phase')
    expect(mark).toHaveTextContent('Konsept')
    expect(mark.style.getPropertyValue('--phase-mark-color')).toBe(
      DEFAULT_PHASE_COLORS.portfolio[0]
    )
    expect(mark.style.getPropertyValue('--phase-mark-text')).toBe('#000000')
    // The name shown is the name read: nothing is hidden from a screen reader.
    expect(mark.querySelector('[aria-hidden]')).toBeNull()
  })

  it('draws a decision point in teal, and names it as one to a screen reader (WCAG 1.4.1)', () => {
    const { container } = renderMark({ name: 'BP2' })
    const mark = container.querySelector('[data-phase-mark]') as HTMLElement
    expect(mark).toHaveAttribute('data-phase-mark', 'decisionPoint')
    expect(mark.style.getPropertyValue('--phase-mark-color')).toBe(DEFAULT_DECISION_POINT_COLORS[0])
    expect(mark.querySelector('[aria-hidden="true"]')).toHaveTextContent('BP2')
    expect(screen.getByText(format(strings.Aria.DecisionPointNameLabel, 'BP2'))).toBeInTheDocument()
  })

  it("holds a phase's letter in its short form, and reads its whole name", () => {
    const { container } = renderMark({ name: 'Konsept', content: 'short', size: 'large' })
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^K$/)
    expect(screen.getByText('Konsept')).toBeInTheDocument()
  })

  it("holds a decision point's name in its short form where it is short, otherwise its letter", () => {
    const short = renderMark({ name: 'BP2', content: 'short' })
    expect(short.container.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^BP2$/)
    short.unmount()
    const long = renderMark({ name: 'Beslutningspunkt 3', content: 'short' })
    expect(long.container.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^B3$/)
    expect(
      screen.getByText(format(strings.Aria.DecisionPointNameLabel, 'Beslutningspunkt 3'))
    ).toBeInTheDocument()
  })

  it('shows the fallback for a name no term set has, and the name as text without one', () => {
    const withFallback = renderMark({ name: 'Ukjent', fallback: <em>Ukjent fase</em> })
    expect(withFallback.container.querySelector('[data-phase-mark]')).toBeNull()
    expect(screen.getByText('Ukjent fase')).toBeInTheDocument()
    withFallback.unmount()
    const { container } = renderMark({ name: 'Ukjent' })
    expect(container).toHaveTextContent(/^Ukjent$/)
    expect(container.querySelector('[data-phase-mark]')).toBeNull()
  })

  it('shows the name as text while the term sets are read', () => {
    const { container } = renderMark({ name: 'Konsept' }, 'unread')
    expect(container).toHaveTextContent(/^Konsept$/)
    expect(container.querySelector('[data-phase-mark]')).toBeNull()
  })

  it('draws the appearance it is given, without looking the name up', () => {
    const { container } = renderMark(
      { name: 'Fase 2', appearance: getPhaseAppearance(APPEARANCES, 'BP2') },
      'unread'
    )
    expect(container.querySelector('[data-phase-mark]')).toHaveAttribute(
      'data-phase-mark',
      'decisionPoint'
    )
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent('Fase 2')
  })

  it('has no accessibility violations', async () => {
    const { container } = renderMark({ name: 'BP2' })
    expect(await axeComponent(container)).toHaveNoViolations()
  })
})

describe('PhaseAppearancesProvider', () => {
  const web = { toUrl: () => 'https://contoso.sharepoint.com/sites/hub' } as any

  beforeEach(() => fetchPhaseAppearances.mockReset())

  it('reads the term sets of the hub, and the marks below it are then drawn', async () => {
    fetchPhaseAppearances.mockResolvedValue(APPEARANCES)
    const { container } = render(
      <PhaseAppearancesProvider web={web}>
        <PhaseMark name='BP2' />
      </PhaseAppearancesProvider>
    )
    expect(container.querySelector('[data-phase-mark]')).toBeNull()
    expect(
      await screen.findByText(format(strings.Aria.DecisionPointNameLabel, 'BP2'))
    ).toBeInTheDocument()
    expect(fetchPhaseAppearances).toHaveBeenCalledWith(web)
  })

  it('leaves the phases as texts where the term sets cannot be read', async () => {
    fetchPhaseAppearances.mockRejectedValue(new Error('No access'))
    const { container } = render(
      <PhaseAppearancesProvider web={web}>
        <PhaseMark name='BP2' />
      </PhaseAppearancesProvider>
    )
    await Promise.resolve()
    expect(container).toHaveTextContent(/^BP2$/)
  })

  it('reads nothing without a web', () => {
    render(
      <PhaseAppearancesProvider web={undefined}>
        <PhaseMark name='BP2' />
      </PhaseAppearancesProvider>
    )
    expect(fetchPhaseAppearances).not.toHaveBeenCalled()
  })
})
