// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The data adapter reads the project's documents and lists, the
// document types and the archive log; each read is recorded in `reads`, and the documents fail
// with what `adapter.failDocuments` holds.
const reads: unknown[][] = []
const adapter: { failDocuments?: Error } = {}
const history = new Map([
  ['doc-1', { date: new Date(2026, 9, 1), status: 'Arkivert', operation: 'Faseovergang' }]
])
jest.mock('../../../../../data', () => ({
  __esModule: true,
  default: {
    getDocumentsForArchive: (refreshCache: boolean) => {
      reads.push(['documents', refreshCache])
      return adapter.failDocuments
        ? Promise.reject(adapter.failDocuments)
        : Promise.resolve([
            { id: 1, title: 'Prosjektmandat.docx', documentTypeId: 'mandat' },
            { id: 2, title: 'Notat.docx', documentTypeId: 'notat' }
          ])
    },
    getListsForArchive: (refreshCache: boolean) => {
      reads.push(['lists', refreshCache])
      return Promise.resolve([
        { title: 'Usikkerhet', itemCount: 4 },
        { title: 'Endringsanalyse', itemCount: 0 }
      ])
    },
    getTermFieldContext: (fieldName: string) =>
      Promise.resolve({ fieldName, termSetId: `terms-${fieldName}` }),
    getArchiveHistoryForItems: (webUrl: string) => {
      reads.push(['history', webUrl])
      return Promise.resolve(history)
    },
    project: {
      getDocumentTypes: (termSetId: string, refreshCache: boolean) => {
        reads.push(['document types', termSetId, refreshCache])
        return Promise.resolve([
          { id: 'mandat', name: 'Prosjektmandat', isArchiveable: true },
          { id: 'notat', name: 'Notat', isArchiveable: false }
        ])
      }
    }
  }
}))

import { fetchArchiveData } from './fetchArchiveData'

beforeEach(() => {
  reads.length = 0
  delete adapter.failDocuments
})

/**
 * What the phase change's archive step offers. It reads past the cache when it opens, since the
 * web part may have loaded long before, and a read that fails is an error for the step to show,
 * not an empty selection (F6).
 */
describe('fetchArchiveData', () => {
  it('offers a document when its type can be archived, and a list when it has items', async () => {
    const data = await fetchArchiveData('/sites/frisbee')
    // Each document carries its type's name, which the step shows and filters on.
    expect(data.documents).toMatchObject([
      { id: 1, selected: false, disabled: false, documentTypeName: 'Prosjektmandat' },
      { id: 2, selected: false, disabled: true, documentTypeName: 'Notat' }
    ])
    expect(data.lists).toMatchObject([
      { title: 'Usikkerhet', selected: false, disabled: false },
      { title: 'Endringsanalyse', selected: false, disabled: true }
    ])
    // What was archived before, for the step to say so beside each item.
    expect(data.history).toBe(history)
  })

  it('reads past the cache when asked, and the history of the project it is given', async () => {
    await fetchArchiveData('/sites/frisbee', true)
    expect(reads).toEqual([
      ['documents', true],
      ['lists', true],
      ['history', '/sites/frisbee'],
      ['document types', 'terms-GtDocumentType', true]
    ])
  })

  it('fails when the documents cannot be read, rather than offering nothing', async () => {
    adapter.failDocuments = Object.assign(new Error('403 FORBIDDEN'), { status: 403 })
    await expect(fetchArchiveData('/sites/frisbee', true)).rejects.toBe(adapter.failDocuments)
  })
})
