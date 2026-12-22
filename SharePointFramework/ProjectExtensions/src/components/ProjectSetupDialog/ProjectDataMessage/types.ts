import { IUnusedProjectData } from '../ProjectDataSection/types'

/** The message that project data was found for the project. */
export interface IProjectDataMessageProps {
  /**
   * The id of the tab that shows the project data, which the message points at.
   */
  tabId: string

  /**
   * What of the data the setup leaves out with the template chosen, which makes the message a
   * warning.
   */
  unused?: IUnusedProjectData
}
