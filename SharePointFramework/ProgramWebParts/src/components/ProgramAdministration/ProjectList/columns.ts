import strings from 'ProgramWebPartsStrings'
import { IListColumn } from 'pp365-shared-library'
import resource from 'SharedResources'

/**
 * The project lists' columns: the title (with the project's logo), the phase and the date the
 * project's site was created, named as the portfolio's site columns are. Their widths are shares
 * of the list's width (`justified`). The type of data orders the rows by the column, and names
 * the column menu's sorts («A til Å», «Eldste til nyeste»).
 */
export const PROJECT_LIST_COLUMNS: (IListColumn & { dataType: string })[] = [
  {
    key: 'Title',
    fieldName: 'Title',
    name: strings.TitleLabel,
    dataType: 'text',
    minWidth: 220,
    maxWidth: 440,
    isResizable: true
  },
  {
    key: 'Phase',
    fieldName: 'Phase',
    name: resource.SiteFields_GtProjectPhase_DisplayName,
    dataType: 'text',
    minWidth: 100,
    maxWidth: 180,
    isResizable: true
  },
  {
    key: 'Created',
    fieldName: 'Created',
    name: resource.SiteFields_Created_DisplayName,
    dataType: 'date',
    minWidth: 140,
    maxWidth: 220,
    isResizable: true
  }
]
