import { ProjectListModel } from 'pp365-shared-library'

/**
 * A project's title in the list view, and how its project information opens.
 */
export interface IProjectTitleProps {
  /**
   * The project.
   */
  project: ProjectListModel

  /**
   * Opens the project information panel the project cards open, for the project. Without it the
   * title has no button.
   */
  onShowProjectInformation?: (project: ProjectListModel) => void
}
