import { DataSource, IListData } from 'pp365-shared-library'
import { IdeaConfigurationModel, ILegacyIdeaList } from 'models'
import { Slot, MessageBarProps } from '@fluentui/react-components'
import { IPortfolioAggregationProps } from 'components/PortfolioAggregation'

/** An idea-module error carrying its intended message-bar severity. */
export class IdeaModuleErrorMessage extends Error {
  constructor(
    public message: string,
    public type: MessageBarProps['intent']
  ) {
    super(message)
  }
}

/** Idea configuration, field visibility and inherited overview options. */
export interface IIdeaModuleProps extends IPortfolioAggregationProps {
  ideaConfigurationList: string
  ideaConfiguration: string
  sortBy?: string
  showSearchBox?: boolean
  showRenderModeSelector?: boolean
  showSortBy?: boolean
  defaultRenderMode?: IdeaListRenderMode
  listSize?: 'extra-small' | 'small' | 'medium'
  hiddenRegFields?: string[]
  hiddenProcFields?: string[]

  /**
   * Whether the user is a site administrator, from the site context the web part passes: the
   * message for a process not moved tells administrators how to move it.
   */
  isSiteAdmin?: boolean
}

/** What the module read of one idea process. */
export interface IIdeaProcessData {
  /**
   * The process's idea list, as the shared list read gives it: for a process on one list.
   */
  list?: IListData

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
   * Where the idea is in the flow, from its recommendation and decision.
   */
  phase: IdeaPhase
}

/** A message shown in place of a process's ideas, and the title and text it has. */
export interface IIdeaModuleError {
  title: string
  message: string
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
   * An idea or a view the address names could not be found.
   */
  error?: IIdeaModuleError

  /**
   * Every idea process: one per row in Idékonfigurasjon.
   */
  processes: IdeaConfigurationModel[]

  /**
   * What was read of each process, by the process's id.
   */
  processData: Record<number, IIdeaProcessData>

  /**
   * The id of the process shown.
   */
  selectedProcessId?: number

  /**
   * The idea open.
   */
  selectedIdea?: IIdea

  /**
   * The overview's view open.
   */
  selectedView?: DataSource
}

/** Supported idea-list presentation modes. */
export type IdeaListRenderMode = 'tiles' | 'list' | 'compactList'

/** The process, and the idea or overview, stored in the URL fragment. */
export interface IIdeaModuleHashState {
  /**
   * The process's id: the fragment's values are read as numbers (`parseUrlHash`). Left out for
   * the first process.
   */
  process?: number
  viewId?: string
  ideaId?: string
}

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
}

/** An idea phase with its display name and optional icon slot. */
export interface IIdeaPhase {
  phase: IdeaPhase
  name: string
  icon?: Slot<'span'>
}

/** Stages of the idea-to-project workflow. */
export enum IdeaPhase {
  Registration,
  Processing,
  ApprovedForConcept,
  Provisioned
}
