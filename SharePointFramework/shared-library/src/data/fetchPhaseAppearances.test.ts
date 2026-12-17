// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted.
const termSets: Record<string, any[] | Error> = {}
const termSetReads: string[] = []
jest.mock('../taxonomy/termStore', () => ({
  getTermStore: () => ({
    sets: {
      getById: (termSetId: string) => ({
        terms: {
          select: () => ({
            using: () => ({
              all: () => {
                termSetReads.push(termSetId)
                const terms = termSets[termSetId]
                return !terms || terms instanceof Error
                  ? Promise.reject(terms ?? new Error('Not found'))
                  : Promise.resolve(terms)
              }
            })
          })
        }
      })
    }
  })
}))

import { getPhaseAppearance } from './phaseAppearances'
import {
  DEFAULT_PHASE_TERM_SET_ID,
  fetchPhaseAppearances,
  fetchPhaseTermSets
} from './fetchPhaseAppearances'

const OWN = '33333333-3333-3333-3333-333333333333'

/** A term with one Norwegian label and local properties in `termSetId`. */
function term(termSetId: string, name: string, properties: Record<string, string> = {}) {
  return {
    id: name,
    labels: [{ name, languageTag: 'nb-NO', isDefault: true }],
    localProperties: [
      {
        setId: termSetId,
        properties: Object.entries(properties).map(([key, value]) => ({ key, value }))
      }
    ]
  }
}

/**
 * A stand-in for the hub's web: its template options, or the error their read fails with.
 *
 * @param url The web's address, which one read per page is kept by
 * @param templates The template options' rows
 */
function hubWeb(url: string, templates: { GtProjectPhaseTermId?: string }[] | Error) {
  const read = jest.fn(() =>
    templates instanceof Error ? Promise.reject(templates) : Promise.resolve(templates)
  )
  const items: any = { select: () => items, top: () => items, using: () => read }
  return { web: { toUrl: () => url, lists: { getByTitle: () => ({ items }) } } as any, read }
}

/**
 * The portfolio reads the installation's phase term sets to draw a project's phase: «Fase», and
 * those the template options name.
 */
describe('fetchPhaseAppearances', () => {
  beforeEach(() => {
    termSetReads.length = 0
    for (const key of Object.keys(termSets)) delete termSets[key]
    termSets[DEFAULT_PHASE_TERM_SET_ID] = [term(DEFAULT_PHASE_TERM_SET_ID, 'Konsept')]
    termSets[OWN] = [term(OWN, 'BP1', { DecisionPoint: 'true' })]
  })

  it('reads «Fase» first, then each term set the template options name, once', async () => {
    const { web } = hubWeb('https://contoso/sites/a', [
      { GtProjectPhaseTermId: undefined },
      { GtProjectPhaseTermId: ` ${OWN.toUpperCase()} ` },
      { GtProjectPhaseTermId: OWN },
      { GtProjectPhaseTermId: DEFAULT_PHASE_TERM_SET_ID }
    ])
    const read = await fetchPhaseTermSets(web)
    expect(read.map(({ termSetId }) => termSetId)).toEqual([DEFAULT_PHASE_TERM_SET_ID, OWN])
    expect(termSetReads).toEqual([DEFAULT_PHASE_TERM_SET_ID, OWN])
  })

  it('leaves out a term set that cannot be read, and keeps the others', async () => {
    termSets[OWN] = new Error('Deleted')
    const { web } = hubWeb('https://contoso/sites/b', [{ GtProjectPhaseTermId: OWN }])
    const read = await fetchPhaseTermSets(web)
    expect(read.map(({ termSetId }) => termSetId)).toEqual([DEFAULT_PHASE_TERM_SET_ID])
  })

  it('has «Fase» to go by where the template options cannot be read', async () => {
    const { web } = hubWeb('https://contoso/sites/c', new Error('No access'))
    const appearances = await fetchPhaseAppearances(web)
    expect(getPhaseAppearance(appearances, 'Konsept')).toBeDefined()
    expect(getPhaseAppearance(appearances, 'BP1')).toBeUndefined()
  })

  it('gives the steps of every term set by name', async () => {
    const { web } = hubWeb('https://contoso/sites/d', [{ GtProjectPhaseTermId: OWN }])
    const appearances = await fetchPhaseAppearances(web)
    expect(getPhaseAppearance(appearances, 'Konsept').isDecisionPoint).toBe(false)
    expect(getPhaseAppearance(appearances, 'BP1').isDecisionPoint).toBe(true)
  })

  it('reads once for a hub, however many web parts ask', async () => {
    const { web, read } = hubWeb('https://contoso/sites/e', [])
    const [first, second] = await Promise.all([
      fetchPhaseAppearances(web),
      fetchPhaseAppearances(web)
    ])
    expect(second).toBe(first)
    expect(await fetchPhaseAppearances(web)).toBe(first)
    expect(read).toHaveBeenCalledTimes(1)
    expect(termSetReads).toEqual([DEFAULT_PHASE_TERM_SET_ID])
  })
})
