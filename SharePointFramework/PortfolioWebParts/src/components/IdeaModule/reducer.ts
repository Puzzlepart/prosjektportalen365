import { createAction, createReducer } from '@reduxjs/toolkit'
import { IdeaConfigurationModel } from 'models'
import {
  IdeaStep,
  IIdeaModuleError,
  IIdeaModuleLocation,
  IIdeaModuleState,
  IIdeaProcessData
} from './types'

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
 * Open the dialog of a step for an idea: its recommendation or its decision.
 */
export const OPEN_DIALOG = createAction<{ step: IdeaStep; ideaId: number }>('OPEN_DIALOG')

/**
 * Close the step's dialog.
 */
export const CLOSE_DIALOG = createAction('CLOSE_DIALOG')

/**
 * Keep the row made in Prosjektdata for an idea until it is linked to the idea.
 */
export const PROJECT_DATA_CREATED = createAction<{ ideaId: number; projectDataId: number }>(
  'PROJECT_DATA_CREATED'
)

/**
 * Forget the row kept for an idea: it is linked.
 */
export const PROJECT_DATA_LINKED = createAction<{ ideaId: number }>('PROJECT_DATA_LINKED')

/**
 * Read the processes again: the settings gave one another list, or added one (D43).
 */
export const DATA_RELOAD = createAction('DATA_RELOAD')

/**
 * Keep a process the settings saved, in its place (D43).
 */
export const PROCESS_SAVED = createAction<IdeaConfigurationModel>('PROCESS_SAVED')

/**
 * Open the scoring drawer for an idea (R5, D41).
 */
export const OPEN_SCORING = createAction<{ ideaId: number }>('OPEN_SCORING')

/**
 * Close the scoring drawer.
 */
export const CLOSE_SCORING = createAction('CLOSE_SCORING')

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
      // Every part of a location is optional, which leaves the payload without a type here.
      const target = payload as IIdeaModuleLocation
      // Kept from one idea to the next, as the menu opens them.
      if (!target.ideaId) state.openedFrom = undefined
      else if (!state.location.ideaId) state.openedFrom = state.location
      state.location = target
      // A step's dialog and the scoring drawer belong to the idea they were opened on.
      state.dialog = undefined
      state.scoring = undefined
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
    .addCase(OPEN_DIALOG, (state, { payload }) => {
      state.dialog = payload
    })
    .addCase(CLOSE_DIALOG, (state) => {
      state.dialog = undefined
    })
    .addCase(PROJECT_DATA_CREATED, (state, { payload }) => {
      state.unlinkedProjectData = {
        ...state.unlinkedProjectData,
        [payload.ideaId]: payload.projectDataId
      }
    })
    .addCase(PROJECT_DATA_LINKED, (state, { payload }) => {
      if (state.unlinkedProjectData) delete state.unlinkedProjectData[payload.ideaId]
    })
    .addCase(DATA_RELOAD, (state) => {
      state.loading = true
      state.reload = (state.reload ?? 0) + 1
    })
    .addCase(PROCESS_SAVED, (state, { payload }) => {
      const index = state.processes.findIndex((process) => process.id === payload.id)
      if (index !== -1) state.processes[index] = payload
    })
    .addCase(OPEN_SCORING, (state, { payload }) => {
      state.scoring = payload
    })
    .addCase(CLOSE_SCORING, (state) => {
      state.scoring = undefined
    })
})
