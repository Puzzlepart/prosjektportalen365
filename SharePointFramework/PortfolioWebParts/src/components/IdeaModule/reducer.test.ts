import { IdeaConfigurationModel } from 'models'
import reducer, {
  CLOSE_DIALOG,
  CLOSE_FORM,
  CLOSE_RECEIPT,
  CLOSE_SCORING,
  DATA_RELOAD,
  DATA_FETCH_FAILED,
  DATA_FETCHED,
  getInitialState,
  IDEA_SAVED,
  IDEAS_DELETED,
  NAVIGATE,
  OPEN_DIALOG,
  OPEN_FORM,
  OPEN_SCORING,
  PROCESS_SAVED,
  PROJECT_DATA_CREATED,
  PROJECT_DATA_LINKED,
  SHOW_RECEIPT
} from './reducer'

const process = new IdeaConfigurationModel({
  Id: 3,
  Title: 'Standard',
  GtIdeaRegistrationList: 'Ideer'
} as any)
const error = { title: 'Idékonfigurasjonen kunne ikke leses', message: 'Listen finnes ikke.' }

describe('the idea module reducer', () => {
  it('starts loading, with no process and nothing open', () => {
    expect(getInitialState()).toEqual({
      loading: true,
      processes: [],
      processData: {},
      location: {}
    })
  })

  it('keeps the processes, what was read of each and what to show first', () => {
    const processData = { 3: { list: { listItems: [], listColumns: [] }, isProcessor: true } }
    const state = reducer(
      { ...getInitialState(), loadError: error },
      DATA_FETCHED({ processes: [process], processData, location: { processId: 3, view: 'all' } })
    )
    expect(state.loading).toBe(false)
    expect(state.loadError).toBeUndefined()
    expect(state.processes).toEqual([process])
    expect(state.processData).toEqual(processData)
    expect(state.location).toEqual({ processId: 3, view: 'all' })
  })

  it('stops loading and keeps why, when Idékonfigurasjon cannot be read', () => {
    const state = reducer(getInitialState(), DATA_FETCH_FAILED(error))
    expect(state.loading).toBe(false)
    expect(state.loadError).toEqual(error)
  })

  it('shows what it is told to, in place of what was open', () => {
    const state = reducer(
      { ...getInitialState(), location: { processId: 3, view: 'all', ideaId: 5 } },
      NAVIGATE({ processId: 3 })
    )
    expect(state.location).toEqual({ processId: 3 })
  })

  it('remembers where an idea was opened from, from one idea to the next, until it is closed (D97)', () => {
    const overview = { processId: 3, view: 'all' as const }
    const opened = reducer(
      { ...getInitialState(), location: overview },
      NAVIGATE({ ...overview, ideaId: 5 })
    )
    expect(opened.openedFrom).toEqual(overview)
    const next = reducer(opened, NAVIGATE({ ...overview, ideaId: 6 }))
    expect(next.openedFrom).toEqual(overview)
    expect(reducer(next, NAVIGATE(overview)).openedFrom).toBeUndefined()
  })

  /** The state with «Ideer» read: two ideas. */
  const withIdeas = () =>
    reducer(
      getInitialState(),
      DATA_FETCHED({
        processes: [process],
        processData: {
          3: {
            list: {
              listItems: [
                { Id: 1, Title: 'Sykkelparkering' },
                { Id: 2, Title: 'Solceller' }
              ],
              listColumns: []
            }
          }
        },
        location: { processId: 3 }
      })
    )
  const titles = (state: ReturnType<typeof withIdeas>) =>
    state.processData[3].list.listItems.map((item) => item.Title)

  it('puts a saved idea first when it is new, and in its place when it was there', () => {
    let state = reducer(
      withIdeas(),
      IDEA_SAVED({ processId: 3, item: { Id: 3, Title: 'Grønt tak' } })
    )
    expect(titles(state)).toEqual(['Grønt tak', 'Sykkelparkering', 'Solceller'])
    state = reducer(state, IDEA_SAVED({ processId: 3, item: { Id: 1, Title: 'Sykkelhotell' } }))
    expect(titles(state)).toEqual(['Grønt tak', 'Sykkelhotell', 'Solceller'])
    // A process without a list read is left as it is.
    expect(reducer(state, IDEA_SAVED({ processId: 9, item: { Id: 1 } }))).toBe(state)
  })

  it('takes deleted ideas out of their process', () => {
    expect(titles(reducer(withIdeas(), IDEAS_DELETED({ processId: 3, ids: [1] })))).toEqual([
      'Solceller'
    ])
  })

  it('opens and closes the form, and the receipt in its place', () => {
    let state = reducer(withIdeas(), OPEN_FORM({}))
    expect(state.form).toEqual({})
    state = reducer(state, SHOW_RECEIPT({ ideaId: 3 }))
    expect([state.form, state.receipt]).toEqual([undefined, { ideaId: 3 }])
    state = reducer(state, OPEN_FORM({ ideaId: 1 }))
    expect([state.form, state.receipt]).toEqual([{ ideaId: 1 }, undefined])
    state = reducer(state, CLOSE_FORM())
    expect(state.form).toBeUndefined()
    state = reducer(reducer(state, SHOW_RECEIPT({ ideaId: 3 })), CLOSE_RECEIPT())
    expect(state.receipt).toBeUndefined()
  })

  it("opens and closes a step's dialog, and closes it when the module goes elsewhere", () => {
    let state = reducer(withIdeas(), OPEN_DIALOG({ step: 'recommendation', ideaId: 1 }))
    expect(state.dialog).toEqual({ step: 'recommendation', ideaId: 1 })
    state = reducer(state, CLOSE_DIALOG())
    expect(state.dialog).toBeUndefined()
    state = reducer(state, OPEN_DIALOG({ step: 'decision', ideaId: 3 }))
    state = reducer(state, NAVIGATE({ processId: 3, view: 'all' }))
    expect([state.dialog, state.location]).toEqual([undefined, { processId: 3, view: 'all' }])
  })

  it('keeps a row made in Prosjektdata by its idea until it is linked', () => {
    let state = reducer(withIdeas(), PROJECT_DATA_CREATED({ ideaId: 1, projectDataId: 21 }))
    state = reducer(state, PROJECT_DATA_CREATED({ ideaId: 3, projectDataId: 22 }))
    expect(state.unlinkedProjectData).toEqual({ 1: 21, 3: 22 })
    state = reducer(state, PROJECT_DATA_LINKED({ ideaId: 1 }))
    expect(state.unlinkedProjectData).toEqual({ 3: 22 })
    // An idea with no row kept leaves the state as it is.
    expect(reducer(getInitialState(), PROJECT_DATA_LINKED({ ideaId: 1 }))).toEqual(
      getInitialState()
    )
  })

  it('opens and closes the scoring drawer, and closes it when the module goes elsewhere', () => {
    let state = reducer(withIdeas(), OPEN_SCORING({ ideaId: 2 }))
    expect(state.scoring).toEqual({ ideaId: 2 })
    state = reducer(state, CLOSE_SCORING())
    expect(state.scoring).toBeUndefined()
    state = reducer(reducer(state, OPEN_SCORING({ ideaId: 3 })), NAVIGATE({ view: 'all' }))
    expect(state.scoring).toBeUndefined()
  })

  it('reads the processes again, loading, each time the settings ask (D43)', () => {
    let state = reducer(withIdeas(), DATA_RELOAD())
    expect([state.loading, state.reload]).toEqual([true, 1])
    state = reducer(state, DATA_RELOAD())
    expect(state.reload).toBe(2)
  })

  it('keeps a process the settings saved, in its place (D43)', () => {
    const renamed = new IdeaConfigurationModel({
      Id: 3,
      Title: 'Innovasjon',
      GtIdeaRegistrationList: 'Ideer'
    } as any)
    const state = reducer(withIdeas(), PROCESS_SAVED(renamed))
    expect(state.processes.map((process) => process.title)).toEqual(['Innovasjon'])
    // A process the module does not have is left out.
    const other = new IdeaConfigurationModel({ Id: 9, Title: 'Annen' } as any)
    expect(reducer(state, PROCESS_SAVED(other)).processes).toEqual(state.processes)
  })
})
