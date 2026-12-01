// jest.mock must come before the imports: Heft runs Jest on TypeScript's CommonJS output without
// Babel, so mocks are not hoisted. The data adapter writes to the hub; here it records each entry
// and answers with the error `answers` gives its title, or none.
const written: any[] = []
const answers: Record<string, Error> = {}
jest.mock('../../../../data', () => {
  const writeToArchiveLog = (entry: any) => {
    written.push(entry)
    return Promise.resolve(answers[entry.title] ?? null)
  }
  return { __esModule: true, default: { writeToArchiveLog } }
})
// An English page: what the log stores must not follow the page's language (D4).
jest.mock('ProjectWebPartsStrings', () => ({
  ...jest.requireActual('ProjectWebPartsStrings'),
  ArchiveLogStatusSuccess: 'Archived',
  ArchiveLogStatusError: 'Error',
  ArchiveLogStatusWarning: 'Warning',
  ArchiveLogStatusInProgress: 'To archive',
  ArchiveLogScopeDocument: 'Document',
  ArchiveLogScopeList: 'List',
  ArchiveLogOperationPhaseTransition: 'Phase Transition',
  ArchiveLogOperationManual: 'Manual archive'
}))

import { logArchiveOperations } from './logArchiveOperations'

const configuration: any = {
  documents: [
    { title: 'Mandat', url: '/sites/p/Dokumenter/Mandat.docx' },
    { title: 'Langt navn', url: '/sites/p/Dokumenter/' + 'a'.repeat(300) },
    { title: 'Sluttrapport', url: '/sites/p/Dokumenter/Sluttrapport.docx' }
  ],
  lists: [{ title: 'Usikkerhet', url: '/sites/p/Lists/Usikkerhet' }]
}

beforeEach(() => {
  written.length = 0
  for (const title of Object.keys(answers)) delete answers[title]
})

const titles = () => written.map(({ title }) => title)

/**
 * The archive log entries a phase change writes: one for each document and list, every entry
 * the hub takes written even when another is refused, and none sent once the hub denies access.
 * The values the archive flows read are the same whatever the page's language (D4), and the
 * entries of one phase change share a batch id and name the phases (F4).
 */
describe('logArchiveOperations', () => {
  it('writes an entry for each document and list', async () => {
    expect(await logArchiveOperations(configuration, '/sites/p')).toBeNull()
    expect(titles()).toEqual(['Mandat', 'Langt navn', 'Sluttrapport', 'Usikkerhet'])
  })

  it('writes the other entries when the hub refuses one, and gives that error', async () => {
    const tooLong = new Error('The value of GtLogReference is too long')
    answers['Langt navn'] = tooLong
    expect(await logArchiveOperations(configuration, '/sites/p')).toBe(tooLong)
    expect(titles()).toEqual(['Mandat', 'Langt navn', 'Sluttrapport', 'Usikkerhet'])
  })

  it('sends no more entries once the hub denies access', async () => {
    const denied = Object.assign(new Error('403 FORBIDDEN'), { status: 403 })
    answers['Mandat'] = denied
    expect(await logArchiveOperations(configuration, '/sites/p')).toBe(denied)
    expect(titles()).toEqual(['Mandat'])
  })

  it('stores the fixed Norwegian values on an English page', async () => {
    await logArchiveOperations(configuration, '/sites/p', 'Gjennomføre', 'Avslutte')
    expect(written.map(({ status, operation, scope }) => [status, operation, scope])).toEqual([
      ['Til arkiv', 'Faseovergang', 'Dokument'],
      ['Til arkiv', 'Faseovergang', 'Dokument'],
      ['Til arkiv', 'Faseovergang', 'Dokument'],
      ['Til arkiv', 'Faseovergang', 'Liste']
    ])
  })

  it('gives the entries of one phase change one batch id, and the phases it moves between', async () => {
    await logArchiveOperations(configuration, '/sites/p', 'Gjennomføre', 'Avslutte')
    const batchIds = new Set(written.map(({ batchId }) => batchId))
    expect(batchIds.size).toBe(1)
    expect([...batchIds][0]).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
    )
    expect(written.map(({ fromPhase, toPhase }) => [fromPhase, toPhase])).toEqual(
      Array(4).fill(['Gjennomføre', 'Avslutte'])
    )
    await logArchiveOperations(configuration, '/sites/p', 'Gjennomføre', 'Avslutte')
    expect(new Set(written.map(({ batchId }) => batchId)).size).toBe(2)
  })
})
