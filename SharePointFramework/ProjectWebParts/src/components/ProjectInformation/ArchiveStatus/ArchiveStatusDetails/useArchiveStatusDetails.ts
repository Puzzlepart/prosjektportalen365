import React, { useState } from 'react'
import {
  createTableColumn,
  useTableFeatures,
  useTableSort,
  TableColumnDefinition,
  TableColumnId
} from '@fluentui/react-components'
import { ARCHIVE_LOG_STATUS, archiveLogText } from '../../../../data/archiveLog'
import { IArchiveOperation } from '../../../../data/SPDataAdapter/types'

export type StatusFilter = 'all' | 'success' | 'pending' | 'failed'

/**
 * The colour of each archive status's icon, by its stored value. Each stands out from the row its
 * tag sits in by at least 3:1 (WCAG 1.4.11): the warning is Fluent's orange (4.6:1), where CSS
 * orange had 1.8:1. The tag's text keeps its own colour, since the status colours read under 4.5:1
 * as text (1.4.3).
 */
export const ARCHIVE_STATUS_COLORS: Record<string, string> = {
  [ARCHIVE_LOG_STATUS.archived]: '#107c10',
  [ARCHIVE_LOG_STATUS.error]: '#d13438',
  [ARCHIVE_LOG_STATUS.warning]: '#bc4b09',
  [ARCHIVE_LOG_STATUS.toArchive]: '#0078d4'
}

/**
 * Highest-severity status across an operation's scopes (error > warning > to archive >
 * archived), as its stored value (`ARCHIVE_LOG_STATUS`).
 */
export function primaryStatusOf(operation: IArchiveOperation): string {
  const statuses = (operation.scopes || []).map((s) => s.status)
  if (statuses.includes(ARCHIVE_LOG_STATUS.error)) return ARCHIVE_LOG_STATUS.error
  if (statuses.includes(ARCHIVE_LOG_STATUS.warning)) return ARCHIVE_LOG_STATUS.warning
  if (statuses.includes(ARCHIVE_LOG_STATUS.toArchive)) return ARCHIVE_LOG_STATUS.toArchive
  return ARCHIVE_LOG_STATUS.archived
}

/** Whether an operation matches the active status filter chip. */
function operationFilter(operation: IArchiveOperation, filter: StatusFilter): boolean {
  if (filter === 'all') return true
  const statuses = (operation.scopes || []).map((s) => s.status)
  if (filter === 'success') return statuses.includes(ARCHIVE_LOG_STATUS.archived)
  if (filter === 'pending') return statuses.includes(ARCHIVE_LOG_STATUS.toArchive)
  if (filter === 'failed')
    return (
      statuses.includes(ARCHIVE_LOG_STATUS.error) || statuses.includes(ARCHIVE_LOG_STATUS.warning)
    )
  return true
}

const columns: TableColumnDefinition<IArchiveOperation>[] = [
  createTableColumn<IArchiveOperation>({
    columnId: 'time',
    compare: (a, b) => a.date.getTime() - b.date.getTime()
  }),
  createTableColumn<IArchiveOperation>({
    columnId: 'operation',
    compare: (a, b) => archiveLogText(a.operation).localeCompare(archiveLogText(b.operation))
  }),
  createTableColumn<IArchiveOperation>({
    columnId: 'status',
    compare: (a, b) =>
      archiveLogText(primaryStatusOf(a)).localeCompare(archiveLogText(primaryStatusOf(b)))
  }),
  createTableColumn<IArchiveOperation>({
    columnId: 'documents',
    compare: (a, b) => a.documentCount - b.documentCount
  }),
  createTableColumn<IArchiveOperation>({
    columnId: 'lists',
    compare: (a, b) => a.listCount - b.listCount
  })
]

/**
 * Component logic for `ArchiveStatusDetails`: the status filter plus the sorted,
 * filtered rows for the operations table.
 */
export function useArchiveStatusDetails(operations: IArchiveOperation[]) {
  const [filter, setFilter] = useState<StatusFilter>('all')
  const filtered = operations.filter((op) => operationFilter(op, filter))

  const {
    sort: { getSortDirection, toggleColumnSort, sort },
    getRows
  } = useTableFeatures({ columns, items: filtered }, [
    useTableSort({ defaultSortState: { sortColumn: 'time', sortDirection: 'descending' } })
  ])
  const sortedRows = sort(getRows())

  const headerSortProps = (columnId: TableColumnId) => ({
    onClick: (e: React.MouseEvent) => toggleColumnSort(e, columnId),
    sortDirection: getSortDirection(columnId)
  })

  return { filter, setFilter, sortedRows, headerSortProps }
}
