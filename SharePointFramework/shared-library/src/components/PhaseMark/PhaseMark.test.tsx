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
import { buildPhaseAppearances, getPhaseAppearance } from '../../data/phaseAppearances'
import { format } from '../../util/format'
import { PhaseAppearancesProvider } from './PhaseAppearancesProvider'
import { PhaseMark } from './PhaseMark'
import { usePhaseAppearance } from './usePhaseAppearances'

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
      term('A'),
      term('BP2', { DecisionPoint: 'true' }),
      term('Beslutningspunkt 3', { DecisionPoint: 'true', PhaseLetter: 'B3' })
    ]
  }
])

/** Renders the mark of a project whose phase text is `name`, for the step named `step`. */
function renderMark(name: string, step = name) {
  return render(<PhaseMark name={name} appearance={getPhaseAppearance(APPEARANCES, step)} />)
}

/**
 * The step a project stands in, as a badge in the shape of the phase selector's arrow: a phase by
 * its letter, a decision point by its name. The step's name is what is read.
 */
describe('PhaseMark', () => {
  it("holds a phase's letter, and reads its whole name", () => {
    const { container } = renderMark('Konsept')
    const mark = container.querySelector('[data-phase-mark]')
    expect(mark).toHaveAttribute('data-phase-mark', 'phase')
    expect(mark.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^K$/)
    expect(screen.getByText('Konsept')).toBeInTheDocument()
  })

  it('shows a name that is its own letter once, hidden from no one', () => {
    const { container } = renderMark('A')
    expect(container.querySelector('[data-phase-mark]')).toHaveTextContent(/^A$/)
    expect(container.querySelector('[aria-hidden]')).toBeNull()
  })

  it("holds a decision point's name, and names it as one to a screen reader (WCAG 2.5.3)", () => {
    const { container } = renderMark('BP2')
    const mark = container.querySelector('[data-phase-mark]')
    expect(mark).toHaveAttribute('data-phase-mark', 'decisionPoint')
    expect(mark.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^BP2$/)
    expect(screen.getByText(format(strings.Aria.DecisionPointNameLabel, 'BP2'))).toBeInTheDocument()
  })

  it("holds a decision point's letter where its name is long", () => {
    const { container } = renderMark('Beslutningspunkt 3')
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^B3$/)
    expect(
      screen.getByText(format(strings.Aria.DecisionPointNameLabel, 'Beslutningspunkt 3'))
    ).toBeInTheDocument()
  })

  it("shows the project's own text for the step, which may be in another language", () => {
    const { container } = renderMark('DP2', 'BP2')
    expect(container.querySelector('[aria-hidden="true"]')).toHaveTextContent(/^DP2$/)
    expect(screen.getByText(format(strings.Aria.DecisionPointNameLabel, 'DP2'))).toBeInTheDocument()
  })

  it('has no accessibility violations', async () => {
    const { container } = renderMark('BP2')
    expect(await axeComponent(container)).toHaveNoViolations()
  })
})

/** What a component below the provider knows of the step named `name`. */
const Step: React.FC<{ name: string }> = ({ name }) => {
  const appearance = usePhaseAppearance(name)
  if (!appearance) return <span>unknown</span>
  return <span>{appearance.isDecisionPoint ? 'decision point' : 'phase'}</span>
}

describe('PhaseAppearancesProvider', () => {
  const web = { toUrl: () => 'https://contoso.sharepoint.com/sites/hub' } as any

  beforeEach(() => fetchPhaseAppearances.mockReset())

  it('reads the term sets of the hub, and the steps are then known below it', async () => {
    fetchPhaseAppearances.mockResolvedValue(APPEARANCES)
    render(
      <PhaseAppearancesProvider web={web}>
        <Step name='BP2' />
      </PhaseAppearancesProvider>
    )
    expect(screen.getByText('unknown')).toBeInTheDocument()
    expect(await screen.findByText('decision point')).toBeInTheDocument()
    expect(fetchPhaseAppearances).toHaveBeenCalledWith(web)
  })

  it('knows no step where the term sets cannot be read', async () => {
    fetchPhaseAppearances.mockRejectedValue(new Error('No access'))
    render(
      <PhaseAppearancesProvider web={web}>
        <Step name='BP2' />
      </PhaseAppearancesProvider>
    )
    await Promise.resolve()
    expect(screen.getByText('unknown')).toBeInTheDocument()
  })

  it('reads nothing without a web', () => {
    render(
      <PhaseAppearancesProvider web={undefined}>
        <Step name='BP2' />
      </PhaseAppearancesProvider>
    )
    expect(fetchPhaseAppearances).not.toHaveBeenCalled()
    expect(screen.getByText('unknown')).toBeInTheDocument()
  })
})
