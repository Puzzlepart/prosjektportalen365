import { UnknownAction } from '@reduxjs/toolkit'
import { ToastIntent } from '@fluentui/react-components'
import type { IIdeaPermissions } from 'data/ideaData'
import { IdeaConfigurationModel } from 'models'
import { IListData, useListItemActions } from 'pp365-shared-library'
import { createContext, Dispatch, useContext } from 'react'
import { IIdeaModuleChoices } from './ideaModuleStorage'
import { IIdeaViewEntry } from './ideaViews'
import { IIdea, IIdeaModuleLocation, IIdeaModuleProps, IIdeaModuleState } from './types'

/**
 * The module's props and state, what is open, and the ways to go elsewhere, for its parts: the
 * start page, the overview and the idea page.
 */
export interface IIdeaModuleContext {
  props: IIdeaModuleProps
  state: IIdeaModuleState
  dispatch: Dispatch<UnknownAction>

  /**
   * The process shown.
   */
  process?: IdeaConfigurationModel

  /**
   * The process's idea list, as the shared list read gives it.
   */
  list?: IListData

  /**
   * What the user may do in the process's list: add ideas, and edit every idea (D34).
   */
  permissions: IIdeaPermissions

  /**
   * The user's id on the hub, as the list's person fields hold it.
   */
  userId?: number

  /**
   * Adds, updates and deletes ideas in the process's list (the shared item hook).
   */
  itemActions: Pick<ReturnType<typeof useListItemActions>, 'addItem' | 'updateItem' | 'deleteItems'>
  /**
   * Adds and updates rows in Prosjektdata, an approved idea's project data (D39).
   */
  projectDataActions: Pick<ReturnType<typeof useListItemActions>, 'addItem' | 'updateItem'>

  /**
   * Tells the outcome of an action in the module's toaster.
   */
  notify: (intent: ToastIntent, title: string, body?: string) => void

  /**
   * The processes the user can pick, for the dropdown where there are several.
   */
  pickableProcesses: IdeaConfigurationModel[]

  /**
   * The views the user has of the process, with their ideas: the start page's cards and queues.
   */
  views: IIdeaViewEntry[]

  /**
   * The view open, whose ideas the menu shows.
   */
  view?: IIdeaViewEntry

  /**
   * The idea open.
   */
  idea?: IIdea

  /**
   * Where «Tilbake» goes from the idea open, and what it says: where the idea was opened from, or
   * its view's overview.
   */
  back?: { target: IIdeaModuleLocation; description: string }

  /**
   * The ids of the ideas the overview behind the idea open showed, in its order, as the idea was
   * opened (D109): what «Forrige idé» and «Neste idé» go by.
   */
  overviewOrder?: number[]

  /**
   * Keeps the overview's order while an idea opened from it is open, or forgets it.
   */
  setOverviewOrder: (ids: number[] | undefined) => void

  /**
   * What the user chose on this device.
   */
  choices: IIdeaModuleChoices

  /**
   * The address of a location in the module, for a link.
   */
  hrefFor: (target: IIdeaModuleLocation) => string

  /**
   * Shows a location, and puts it in the address.
   */
  navigate: (target: IIdeaModuleLocation) => void

  /**
   * Shows a process's start page, and remembers it on this device (D7).
   */
  chooseProcess: (processId: number) => void

  /**
   * Opens «Alle ideer» rather than the start page from now on, on this device (D15).
   */
  setOpenInOverview: (openInOverview: boolean) => void
}

/** Shared state for the idea module's start page, menu, overview and idea page. */
export const IdeaModuleContext = createContext<IIdeaModuleContext>(null)

/**
 * Hook to get the `IdeaModuleContext`
 */
export function useIdeaModuleContext() {
  return useContext(IdeaModuleContext)
}
