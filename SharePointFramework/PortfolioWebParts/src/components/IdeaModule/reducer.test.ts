import { IdeaConfigurationModel } from 'models'
import reducer, {
  DATA_FETCH_FAILED,
  DATA_FETCHED,
  getInitialState,
  SELECT_IDEA,
  SELECT_VIEW,
  SET_ERROR
} from './reducer'
import { IdeaPhase } from './types'

const process = new IdeaConfigurationModel({
  Id: 3,
  Title: 'Standard',
  GtIdeaRegistrationList: 'Ideer'
} as any)
const idea = { item: { Id: 1, Title: 'Sykkelparkering' }, phase: IdeaPhase.Registration }
const view: any = { id: 1, title: 'Alle ideer' }
const error = { title: 'Ingen idé funnet', message: 'Idéen finnes ikke.' }

describe('the idea module reducer', () => {
  it('starts loading, with no process', () => {
    expect(getInitialState()).toEqual({ loading: true, processes: [], processData: {} })
  })

  it('keeps the processes, what was read of each and the process to show', () => {
    const processData = { 3: { list: { listItems: [], listColumns: [] } } }
    const state = reducer(
      { ...getInitialState(), loadError: error },
      DATA_FETCHED({ processes: [process], processData, selectedProcessId: 3 })
    )
    expect(state.loading).toBe(false)
    expect(state.loadError).toBeUndefined()
    expect(state.processes).toEqual([process])
    expect(state.processData).toEqual(processData)
    expect(state.selectedProcessId).toBe(3)
  })

  it('stops loading and keeps why, when Idékonfigurasjon cannot be read', () => {
    const state = reducer(getInitialState(), DATA_FETCH_FAILED(error))
    expect(state.loading).toBe(false)
    expect(state.loadError).toEqual(error)
  })

  it('opens a view in place of the idea, and forgets the error', () => {
    const state = reducer({ ...getInitialState(), selectedIdea: idea, error }, SELECT_VIEW(view))
    expect(state.selectedView).toEqual(view)
    expect(state.selectedIdea).toBeNull()
    expect(state.error).toBeUndefined()
  })

  it('opens an idea in place of the view, and forgets the error', () => {
    const state = reducer({ ...getInitialState(), selectedView: view, error }, SELECT_IDEA(idea))
    expect(state.selectedIdea).toEqual(idea)
    expect(state.selectedView).toBeNull()
    expect(state.error).toBeUndefined()
  })

  it('keeps the error for an idea or view the address names and the module cannot find', () => {
    expect(reducer(getInitialState(), SET_ERROR(error)).error).toEqual(error)
  })
})
