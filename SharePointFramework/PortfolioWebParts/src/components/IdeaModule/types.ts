import { IListData } from 'pp365-shared-library'
import { IdeaConfigurationModel, ILegacyIdeaList } from 'models'
import { IBaseComponentProps } from 'components/types'
import type { IIdeaPermissions } from 'data/ideaData'

/** The idea processes to read, the overview's commands and the fields the idea page hides. */
export interface IIdeaModuleProps extends IBaseComponentProps {
  /**
   * The title of the list of idea processes, Idékonfigurasjon: one row per process.
   */
  ideaConfigurationList?: string

  /**
   * Shows the overview's filter panel button.
   */
  showFilters?: boolean

  /**
   * Shows the overview's Excel export button.
   */
  showExcelExportButton?: boolean

  /**
   * Fields the idea page leaves out of the registration.
   */
  hiddenRegFields?: string[]

  /**
   * Fields the idea page leaves out of the processing.
   */
  hiddenProcFields?: string[]
}

/** What the module read of one idea process. */
export interface IIdeaProcessData {
  /**
   * The process's idea list, as the shared list read gives it: for a process on one list.
   */
  list?: IListData

  /**
   * What the user may do in the list: add ideas, and edit every idea, which makes the user a
   * processor (D34).
   */
  permissions?: IIdeaPermissions

  /**
   * The old lists, for a pair not moved yet: the module links to them instead of showing ideas.
   */
  legacyLists?: ILegacyIdeaList[]

  /**
   * The idea list could not be read: it does not exist, or the user has no access to it.
   */
  failed?: boolean
}

/** An idea opened in the module: its row and where it is in the flow. */
export interface IIdea {
  /**
   * The row, as the shared list read gives it.
   */
  item: Record<string, any>

  /**
   * Where the idea is in the flow, from its recommendation and decision (D36): what the user may do
   * with it follows this.
   */
  phase: IdeaPhase

  /**
   * Where the module shows the idea: its phase, or «Avvist» (D98).
   */
  stage: IdeaStage
}

/** A message shown in place of a process's ideas, and the title and text it has. */
export interface IIdeaModuleError {
  title: string
  message: string
}

/** The views of a process's ideas: the start page's cards. */
export type IdeaViewKey = 'mine' | 'all' | 'recommend' | 'score' | 'decide' | 'projectData'

/**
 * What the module shows, as its address holds it (`#process=2&view=recommend&ideaId=5`): the start
 * page without a view or an idea, the picker of processes without a process.
 */
export interface IIdeaModuleLocation {
  /**
   * The process's id.
   */
  processId?: number

  /**
   * The view open, and the menu's ideas; or the process's settings, for a site administrator
   * (D16).
   */
  view?: IdeaViewKey | 'settings'

  /**
   * The idea open.
   */
  ideaId?: number
}

/** The idea processes, what was read of each, and what is open. */
export interface IIdeaModuleState {
  /**
   * The processes and their lists are being read.
   */
  loading: boolean

  /**
   * Idékonfigurasjon could not be read, so the module has no process to show.
   */
  loadError?: IIdeaModuleError

  /**
   * Every idea process: one per row in Idékonfigurasjon.
   */
  processes: IdeaConfigurationModel[]

  /**
   * What was read of each process, by the process's id.
   */
  processData: Record<number, IIdeaProcessData>

  /**
   * What is open: the process, the view and the idea.
   */
  location: IIdeaModuleLocation

  /**
   * Where the idea open was opened from, for «Tilbake»: a view's overview or the start page. None
   * for an idea opened by its address.
   */
  openedFrom?: IIdeaModuleLocation

  /**
   * The idea form open: a new idea, or the idea with `ideaId`.
   */
  form?: { ideaId?: number }

  /**
   * The receipt for the idea just registered, shown in the panel (D38).
   */
  receipt?: { ideaId: number }
  /**
   * The dialog open on the idea page: the step a processor takes on the idea with `ideaId`.
   */
  dialog?: { step: IdeaStep; ideaId: number }
  /**
   * Rows made in Prosjektdata that could not be linked to their idea yet, by the idea's id: the
   * next try links the row rather than making another, as the old command did.
   */
  unlinkedProjectData?: Record<number, number>
  /**
   * The scoring drawer open, for the idea with `ideaId` (R5, D41).
   */
  scoring?: { ideaId: number }
  /**
   * How many times the processes have been read again: the settings read them again when a
   * process gets another list or a new process is added (D43).
   */
  reload?: number
}

/** A step a processor takes on an idea in its dialog: the recommendation or the decision (D3). */
export type IdeaStep = 'recommendation' | 'decision'

/** A message shown in place of the ideas: why there are none to show, and what to do. */
export interface IIdeaModuleNotice {
  title: string
  text: string
  intent: 'info' | 'error'

  /**
   * The old lists of a process not moved yet, linked to under the text.
   */
  legacyLists?: ILegacyIdeaList[]

  /**
   * What an administrator can do about it.
   */
  adminText?: string
  /**
   * The process whose settings a site administrator can open from the message, to correct its
   * list (D43).
   */
  settingsProcessId?: number
}

/** Stages of the idea-to-project workflow. */
export enum IdeaPhase {
  Registration,
  Processing,
  ApprovedForConcept,
  Provisioned
}

/**
 * Where the menu, the overview's groups, the start page and the phase bar place an idea: in its
 * phase, or among the rejected (D98).
 */
export type IdeaStage = IdeaPhase | 'rejected'
