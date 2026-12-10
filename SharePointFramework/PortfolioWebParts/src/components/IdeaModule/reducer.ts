import { createAction, createReducer } from '@reduxjs/toolkit'
import { IdeaConfigurationModel } from 'models'
import { DataSource } from 'pp365-shared-library'
import { IIdea, IIdeaModuleError, IIdeaModuleState, IIdeaProcessData } from './types'

/**
 * The processes and what was read of each, and the process to show.
 */
export const DATA_FETCHED = createAction<{
  processes: IdeaConfigurationModel[]
  processData: Record<number, IIdeaProcessData>
  selectedProcessId?: number
}>('DATA_FETCHED')

/**
 * Idékonfigurasjon could not be read: the module shows why instead of a process.
 */
export const DATA_FETCH_FAILED = createAction<IIdeaModuleError>('DATA_FETCH_FAILED')

/**
 * Open the overview in a view.
 */
export const SELECT_VIEW = createAction<DataSource>('SELECT_VIEW')

/**
 * Open an idea.
 */
export const SELECT_IDEA = createAction<IIdea>('SELECT_IDEA')

/**
 * The idea or view the address names could not be found.
 */
export const SET_ERROR = createAction<IIdeaModuleError>('SET_ERROR')

/**
 * The module before anything is read.
 */
export const getInitialState = (): IIdeaModuleState => ({
  loading: true,
  processes: [],
  processData: {}
})

/**
 * The idea module's state: what was read, and the idea or view open.
 */
export default createReducer(getInitialState(), (builder) => {
  builder
    .addCase(DATA_FETCHED, (state, { payload }) => {
      state.loading = false
      state.loadError = undefined
      state.processes = payload.processes
      state.processData = payload.processData
      state.selectedProcessId = payload.selectedProcessId
    })
    .addCase(DATA_FETCH_FAILED, (state, { payload }) => {
      state.loading = false
      state.loadError = payload
    })
    .addCase(SELECT_VIEW, (state, { payload }) => {
      state.selectedView = payload
      state.selectedIdea = null
      state.error = undefined
    })
    .addCase(SELECT_IDEA, (state, { payload }) => {
      state.selectedIdea = payload
      state.selectedView = null
      state.error = undefined
    })
    .addCase(SET_ERROR, (state, { payload }) => {
      state.error = payload
    })
})
