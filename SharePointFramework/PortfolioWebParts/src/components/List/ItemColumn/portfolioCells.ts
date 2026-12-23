import { IUseOnRenderItemColumnOptions } from 'pp365-shared-library'
import { HubColumn } from './HubColumn'
import { ProjectInformationColumn } from './ProjectInformationColumn'
import { StatusReportColumn } from './StatusReportColumn'
import { TitleColumn } from './TitleColumn'

/**
 * What the hub's lists add to the shared cell renderer (P22): their own cell types, registered
 * with the shared ones, and the title cell, which links to the project and opens its information
 * while the title column renders as text.
 */
export const PORTFOLIO_CELLS: IUseOnRenderItemColumnOptions = {
  components: [StatusReportColumn, ProjectInformationColumn, HubColumn],
  fieldComponents: { Title: TitleColumn }
}
