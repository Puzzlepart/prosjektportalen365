import { IdeaConfigurationModel } from 'models'
import reducer, { DATA_FETCH_FAILED, DATA_FETCHED, getInitialState, NAVIGATE } from './reducer'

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
})
