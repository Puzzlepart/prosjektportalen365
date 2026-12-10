import { createAction, createReducer } from '@reduxjs/toolkit'
import { IdeaConfigurationModel } from 'models'
import { IIdeaModuleError, IIdeaModuleLocation, IIdeaModuleState, IIdeaProcessData } from './types'

/**
 * The processes and what was read of each, and what to show first.
 */
export const DATA_FETCHED = createAction<{
  processes: IdeaConfigurationModel[]
  processData: Record<number, IIdeaProcessData>
  location: IIdeaModuleLocation
}>('DATA_FETCHED')

/**
 * Idékonfigurasjon could not be read: the module shows why instead of a process.
 */
export const DATA_FETCH_FAILED = createAction<IIdeaModuleError>('DATA_FETCH_FAILED')

/**
 * Show another process, view or idea, or the start page.
 */
export const NAVIGATE = createAction<IIdeaModuleLocation>('NAVIGATE')

/**
 * The module before anything is read.
 */
export const getInitialState = (): IIdeaModuleState => ({
  loading: true,
  processes: [],
  processData: {},
  location: {}
})

/**
 * The idea module's state: what was read, and what is open.
 */
export default createReducer(getInitialState(), (builder) => {
  builder
    .addCase(DATA_FETCHED, (state, { payload }) => {
      state.loading = false
      state.loadError = undefined
      state.processes = payload.processes
      state.processData = payload.processData
      state.location = payload.location
    })
    .addCase(DATA_FETCH_FAILED, (state, { payload }) => {
      state.loading = false
      state.loadError = payload
    })
    .addCase(NAVIGATE, (state, { payload }) => {
      state.location = payload
    })
})
