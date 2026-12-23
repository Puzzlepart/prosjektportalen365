import * as strings from 'PortfolioWebPartsStrings'
import {
  IListColumn,
  IListData,
  NAVIGATION_KEY_ATTRIBUTE,
  useColumnRenderComponentRegistry
} from 'pp365-shared-library'
import { useMemo } from 'react'
import { useIdeaModuleContext } from '../../context'
import { getIdeaPhase, getPhaseName } from '../../ideaFlow'
import { useLinkTo } from '../../useLinkTo'

/** The phase's column, which is no field of the list: the recommendation and the decision say it. */
export const PHASE_COLUMN_KEY = 'phase'

/**
 * The columns: the list's own title and date of the last change, named as the list names them,
 * with the phase between them. Their widths share what the page gives; the date's is what a long
 * one takes («torsdag 24. sep. 2026»), which a narrower one cut short beside the queues.
 *
 * @param list The idea list, as the shared list read gives it
 */
function getColumns(list: IListData): IListColumn[] {
  const columnOf = (fieldName: string, minWidth: number, maxWidth: number) => {
    const column = list.listColumns.find((listColumn) => listColumn.fieldName === fieldName)
    return column ? [{ ...column, minWidth, maxWidth }] : []
  }
  return [
    ...columnOf('Title', 140, 320),
    {
      key: PHASE_COLUMN_KEY,
      fieldName: PHASE_COLUMN_KEY,
      name: strings.Idea.GroupByPhase,
      minWidth: 130,
      maxWidth: 180
    },
    ...columnOf('Modified', 140, 180)
  ]
}

/**
 * Component logic hook for `LatestIdeas`: the columns, an idea's phase by name, and its link, which
 * opens it among the user's own ideas and takes the focus back when it closes
 * (`useNavigationFocus`, by the idea's id).
 */
export function useLatestIdeas() {
  const { process, list } = useIdeaModuleContext()
  const linkTo = useLinkTo()
  useColumnRenderComponentRegistry()
  const columns = useMemo(() => getColumns(list), [list])
  return {
    columns,
    phaseOf: (item: Record<string, any>) => getPhaseName(getIdeaPhase(item, process)),
    ideaLink: (item: Record<string, any>) => ({
      ...linkTo({ processId: process.id, view: 'mine', ideaId: item.Id }),
      [NAVIGATION_KEY_ATTRIBUTE]: String(item.Id)
    })
  } as const
}
