import { ProjectPhaseModel } from './ProjectPhaseModel'

const TERM_SET_ID = '11111111-1111-1111-1111-111111111111'

/**
 * A phase model from a term as the term store gives it, with its local custom properties in the
 * phase term set.
 */
function phase(name: string, properties: Record<string, string> = {}) {
  return new ProjectPhaseModel(
    {
      id: '22222222-2222-2222-2222-222222222222',
      labels: [{ name, isDefault: true, languageTag: 'nb-NO' }],
      localProperties: [
        {
          setId: TERM_SET_ID,
          properties: Object.entries(properties).map(([key, value]) => ({ key, value }))
        }
      ]
    } as any,
    TERM_SET_ID,
    undefined
  )
}

/**
 * A term in a phase term set is a decision point when it carries the local custom property
 * `DecisionPoint` set to `true`. Every other term is a phase, so a term set without the property
 * gives phases only.
 */
describe('ProjectPhaseModel', () => {
  describe('isDecisionPoint', () => {
    it('is a decision point when the term is marked as one', () => {
      expect(phase('BP 1', { DecisionPoint: 'true' }).isDecisionPoint).toBe(true)
    })

    it('reads the mark whatever its case and spaces, as it is typed by hand in the term store', () => {
      expect(phase('BP 1', { DecisionPoint: 'True' }).isDecisionPoint).toBe(true)
      expect(phase('BP 1', { DecisionPoint: ' TRUE ' }).isDecisionPoint).toBe(true)
    })

    it('is a phase without the mark', () => {
      expect(phase('Konsept').isDecisionPoint).toBe(false)
      expect(phase('Konsept', { ShowOnFrontpage: 'true' }).isDecisionPoint).toBe(false)
    })

    it('is a phase when the mark is anything but true', () => {
      expect(phase('Konsept', { DecisionPoint: 'false' }).isDecisionPoint).toBe(false)
      expect(phase('Konsept', { DecisionPoint: '' }).isDecisionPoint).toBe(false)
      expect(phase('Konsept', { DecisionPoint: '1' }).isDecisionPoint).toBe(false)
      expect(phase('Konsept', { DecisionPoint: 'ja' }).isDecisionPoint).toBe(false)
    })

    it('is a phase when the term has no properties in the term set', () => {
      const model = new ProjectPhaseModel(
        { id: 'a', labels: [{ name: 'Konsept', isDefault: true, languageTag: 'nb-NO' }] } as any,
        TERM_SET_ID,
        undefined
      )
      expect(model.isDecisionPoint).toBe(false)
    })
  })
})
