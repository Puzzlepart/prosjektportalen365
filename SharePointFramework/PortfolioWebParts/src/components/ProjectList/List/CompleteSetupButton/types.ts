import { ButtonProps } from '@fluentui/react-components'
import { ProjectListModel } from 'pp365-shared-library'

/**
 * The list view's «Fullfør oppsett» for a site that awaits the setup.
 */
export interface ICompleteSetupButtonProps {
  /**
   * The site that awaits the setup.
   */
  project: ProjectListModel

  /**
   * The button's size, as the quick menu's beside it.
   */
  size?: ButtonProps['size']
}
