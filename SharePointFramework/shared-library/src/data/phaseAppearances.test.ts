import { DEFAULT_DECISION_POINT_COLORS, DEFAULT_PHASE_COLORS } from '../util/phaseColors'
import { buildPhaseAppearances, getPhaseAppearance, IPhaseTermSet } from './phaseAppearances'

const PHASES = '11111111-1111-1111-1111-111111111111'
const WITH_DECISION_POINTS = '22222222-2222-2222-2222-222222222222'

/** A term as the term store gives it, with its local custom properties in `termSetId`. */
function term(
  termSetId: string,
  labels: Record<string, string>,
  properties: Record<string, string> = {}
) {
  return {
    id: `${termSetId}-${Object.values(labels)[0]}`,
    labels: Object.entries(labels).map(([languageTag, name]) => ({
      name,
      languageTag,
      isDefault: true
    })),
    localProperties: [
      {
        setId: termSetId,
        properties: Object.entries(properties).map(([key, value]) => ({ key, value }))
      }
    ]
  } as any
}

const TERM_SETS: IPhaseTermSet[] = [
  {
    termSetId: PHASES,
    terms: [
      term(PHASES, { 'nb-NO': 'Konsept', 'en-US': 'Starting up' }, { PhaseLevel: 'Portfolio' }),
      term(PHASES, { 'nb-NO': 'Planlegge' }, { PhaseLevel: 'Project', PhaseLetter: 'P' }),
      term(PHASES, { 'nb-NO': 'Egen farge' }, { PhaseColor: '#102030' })
    ]
  },
  {
    termSetId: WITH_DECISION_POINTS,
    terms: [
      term(WITH_DECISION_POINTS, { 'nb-NO': 'Konsept' }, { PhaseLevel: 'Project' }),
      term(
        WITH_DECISION_POINTS,
        { 'nb-NO': 'BP2', 'en-US': 'DP2' },
        { DecisionPoint: 'true', PhaseLetter: 'B', 'PhaseLetter_en-us': 'D' }
      )
    ]
  }
]

/**
 * The portfolio has a project's phase as text. The lookup tells from the name alone how the
 * phase selector draws the step: its colour, its letter, and whether it is a decision point.
 */
describe('phaseAppearances', () => {
  const appearances = buildPhaseAppearances(TERM_SETS)

  it("gives a phase its level's colour, with black text on it", () => {
    expect(getPhaseAppearance(appearances, 'Konsept')).toEqual({
      name: 'Konsept',
      letter: 'K',
      isDecisionPoint: false,
      color: DEFAULT_PHASE_COLORS.portfolio[0],
      textColor: '#000000'
    })
    expect(getPhaseAppearance(appearances, 'Planlegge').color).toBe(DEFAULT_PHASE_COLORS.project[0])
  })

  it('gives a term its own colour, with the text colour that reads on it', () => {
    expect(getPhaseAppearance(appearances, 'Egen farge')).toMatchObject({
      color: '#102030',
      textColor: '#ffffff'
    })
  })

  it('knows a decision point, in teal', () => {
    expect(getPhaseAppearance(appearances, 'BP2')).toMatchObject({
      isDecisionPoint: true,
      color: DEFAULT_DECISION_POINT_COLORS[0],
      textColor: '#000000'
    })
  })

  it('finds a step by its label in every language, with the letter of that language', () => {
    expect(getPhaseAppearance(appearances, 'Starting up')).toMatchObject({
      name: 'Starting up',
      letter: 'S',
      color: DEFAULT_PHASE_COLORS.portfolio[0]
    })
    expect(getPhaseAppearance(appearances, 'BP2').letter).toBe('B')
    expect(getPhaseAppearance(appearances, 'DP2')).toMatchObject({
      name: 'DP2',
      letter: 'D',
      isDecisionPoint: true
    })
  })

  it('compares names without their case and surrounding spaces', () => {
    expect(getPhaseAppearance(appearances, ' konsept ')).toBe(
      getPhaseAppearance(appearances, 'Konsept')
    )
  })

  it('keeps the first term set for a name two term sets share', () => {
    expect(getPhaseAppearance(appearances, 'Konsept').color).toBe(DEFAULT_PHASE_COLORS.portfolio[0])
    expect(
      getPhaseAppearance(buildPhaseAppearances([...TERM_SETS].reverse()), 'Konsept').color
    ).toBe(DEFAULT_PHASE_COLORS.project[0])
  })

  it('knows nothing of a name no term set has, of no name, and before the term sets are read', () => {
    expect(getPhaseAppearance(appearances, 'Ukjent fase')).toBeUndefined()
    expect(getPhaseAppearance(appearances, '')).toBeUndefined()
    expect(getPhaseAppearance(appearances, undefined)).toBeUndefined()
    expect(getPhaseAppearance(undefined, 'Konsept')).toBeUndefined()
  })

  it('reads term sets without terms, and terms without labels or properties', () => {
    const sparse = buildPhaseAppearances([
      { termSetId: PHASES, terms: undefined },
      {
        termSetId: PHASES,
        terms: [{ id: 'a' } as any, { id: 'b', labels: [{ name: ' ' }] } as any]
      },
      { termSetId: PHASES, terms: [{ id: 'c', labels: [{ name: 'Uten egenskaper' }] } as any] }
    ])
    expect(sparse.size).toBe(1)
    expect(getPhaseAppearance(sparse, 'Uten egenskaper')).toMatchObject({
      letter: 'U',
      isDecisionPoint: false,
      color: DEFAULT_PHASE_COLORS.project[0]
    })
    expect(buildPhaseAppearances(undefined).size).toBe(0)
  })
})
