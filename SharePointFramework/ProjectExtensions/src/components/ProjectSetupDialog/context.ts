import { UnknownAction } from '@reduxjs/toolkit'
import { createContext, useContext } from 'react'
import { IProjectDataView, IUnusedProjectData } from './ProjectDataSection/types'
import { IProjectSetupDialogProps, IProjectSetupDialogState } from './types'

/** Setup inputs, selections and actions shared by the wizard sections. */
export interface IProjectSetupDialogContext {
  props: IProjectSetupDialogProps
  state: IProjectSetupDialogState
  dispatch: React.Dispatch<UnknownAction>

  /**
   * The project's row in the hub's Prosjektdata as the «Prosjektdata» tab shows it, read once
   * for the dialog. Not set by a caller with no such tab.
   */
  projectData?: IProjectDataView

  /**
   * What of the project's data the setup leaves out with the template chosen, if anything.
   */
  unusedProjectData?: IUnusedProjectData
}

/** Shares wizard configuration and selection state with its sections. */
export const ProjectSetupDialogContext = createContext<IProjectSetupDialogContext>(null)

/** Reads the setup wizard's inputs, selections and dispatch. */
export function useProjectSetupDialogContext() {
  return useContext(ProjectSetupDialogContext)
}
