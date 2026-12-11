import { IdeaConfigurationModel } from 'models'
import reducer, {
  CLOSE_FORM,
  CLOSE_RECEIPT,
  DATA_FETCH_FAILED,
  DATA_FETCHED,
  getInitialState,
  IDEA_SAVED,
  IDEAS_DELETED,
  NAVIGATE,
  OPEN_FORM,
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
})
