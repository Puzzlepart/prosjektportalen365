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
 * An idea saved, as read again: added to its process's ideas, or put in place of the one it was.
 */
export const IDEA_SAVED = createAction<{ processId: number; item: Record<string, any> }>(
  'IDEA_SAVED'
)

/**
 * Ideas deleted from a process's list.
 */
export const IDEAS_DELETED = createAction<{ processId: number; ids: number[] }>('IDEAS_DELETED')

/**
 * Open the idea form: for a new idea, or for the idea with `ideaId`.
 */
export const OPEN_FORM = createAction<{ ideaId?: number }>('OPEN_FORM')

/**
 * Close the idea form.
 */
export const CLOSE_FORM = createAction('CLOSE_FORM')

/**
 * Show the receipt for an idea just registered, in the panel's place (D38).
 */
export const SHOW_RECEIPT = createAction<{ ideaId: number }>('SHOW_RECEIPT')

/**
 * Close the receipt.
 */
export const CLOSE_RECEIPT = createAction('CLOSE_RECEIPT')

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
    .addCase(IDEA_SAVED, (state, { payload }) => {
      const list = state.processData[payload.processId]?.list
      if (!list) return
      const index = list.listItems.findIndex((item) => item.Id === payload.item.Id)
      if (index === -1) list.listItems.unshift(payload.item)
      else list.listItems[index] = payload.item
    })
    .addCase(IDEAS_DELETED, (state, { payload }) => {
      const list = state.processData[payload.processId]?.list
      if (!list) return
      list.listItems = list.listItems.filter((item) => !payload.ids.includes(item.Id))
    })
    .addCase(OPEN_FORM, (state, { payload }) => {
      state.form = payload
      state.receipt = undefined
    })
    .addCase(CLOSE_FORM, (state) => {
      state.form = undefined
    })
    .addCase(SHOW_RECEIPT, (state, { payload }) => {
      state.form = undefined
      state.receipt = payload
    })
    .addCase(CLOSE_RECEIPT, (state) => {
      state.receipt = undefined
    })
})
