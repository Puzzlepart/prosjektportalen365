import strings from 'PortfolioWebPartsStrings'
import { IColumnFormVisibilityOption, ProjectColumn } from 'pp365-shared-library'

/** Column-editor visibility and optional existing column to edit. */
export interface IColumnFormPanel {
  /**
   * Whether the panel is showing. This is component state, so it keeps its own
   * name rather than tracking the panel's `open` prop.
   */
  isOpen?: boolean
  column?: ProjectColumn
}

/** Pages on which a project column can be displayed. */
export const visibilityOptions: IColumnFormVisibilityOption[] = [
  {
    value: 'ProjectStatus',
    text: strings.ShowFieldProjectStatusLabel
  },
  {
    value: 'Frontpage',
    text: strings.ShowFieldFrontpageLabel
  },
  {
    value: 'Portfolio',
    text: strings.ShowFieldPortfolioLabel
  }
]
