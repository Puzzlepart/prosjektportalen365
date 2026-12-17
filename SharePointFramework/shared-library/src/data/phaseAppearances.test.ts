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
      term(PHASES, { 'nb-NO': 'Planlegge' }, { PhaseLevel: 'Project', PhaseLetter: 'PL' })
    ]
  },
  {
    termSetId: WITH_DECISION_POINTS,
    terms: [
      term(WITH_DECISION_POINTS, { 'nb-NO': 'Konsept' }, { PhaseLetter: 'KO' }),
      term(
        WITH_DECISION_POINTS,
        { 'nb-NO': 'BP2', 'en-US': 'DP2' },
        { DecisionPoint: 'true', PhaseLetter: 'B', 'PhaseLetter_en-us': 'D' }
      )
    ]
  }
]

/**
 * The portfolio has a project's phase as text. The lookup tells from the name alone what the
 * step is shown by: its letter, and whether it is a decision point.
 */
describe('phaseAppearances', () => {
  const appearances = buildPhaseAppearances(TERM_SETS)

  it("gives a phase its letter: the term's own, or the first letter of its name", () => {
    expect(getPhaseAppearance(appearances, 'Konsept')).toEqual({
      name: 'Konsept',
      letter: 'K',
      isDecisionPoint: false
    })
    expect(getPhaseAppearance(appearances, 'Planlegge').letter).toBe('PL')
  })

  it('knows a decision point', () => {
    expect(getPhaseAppearance(appearances, 'BP2')).toMatchObject({ isDecisionPoint: true })
  })

  it('finds a step by its label in every language, with the letter of that language', () => {
    expect(getPhaseAppearance(appearances, 'Starting up')).toMatchObject({
      name: 'Starting up',
      letter: 'S'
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
    expect(getPhaseAppearance(appearances, 'Konsept').letter).toBe('K')
    expect(
      getPhaseAppearance(buildPhaseAppearances([...TERM_SETS].reverse()), 'Konsept').letter
    ).toBe('KO')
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
    expect(getPhaseAppearance(sparse, 'Uten egenskaper')).toEqual({
      name: 'Uten egenskaper',
      letter: 'U',
      isDecisionPoint: false
    })
    expect(buildPhaseAppearances(undefined).size).toBe(0)
  })
})
