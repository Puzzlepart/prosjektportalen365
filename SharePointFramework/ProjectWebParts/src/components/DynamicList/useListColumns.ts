import {
  IListColumn,
  isGroupableType,
  useColumnRenderComponentRegistry
} from 'pp365-shared-library'
import { useContext, useMemo } from 'react'
import { DynamicListContext } from './context'

/**
 * A column's least width when the hub's column configuration gives it none.
 */
const DEFAULT_MIN_WIDTH = 120

/**
 * A column's starting width when the hub's column configuration gives it none.
 */
const DEFAULT_WIDTH = 160

/**
 * The columns the list and the item view show: the view's columns, less those the web part hides
 * and those the source view leaves out, in the web part's column order (the others after them).
 * A column is at least as wide as the hub's column configuration says, or 120 pixels, and starts
 * at the configuration's width, or 160 (`ListGrid` starts a column at its `maxWidth`). A column
 * can be grouped by as the configuration says («Kan grupperes»), else by its field's type
 * (`isGroupableType`). Registers the shared library's cell renderers, which `renderItemColumn`
 * draws the cells with.
 */
export function useListColumns(): IListColumn[] {
  const context = useContext(DynamicListContext)
  useColumnRenderComponentRegistry()

  return useMemo(() => {
    if (!context.state.data?.listColumns) {
      return []
    }

    let columns = context.state.data.listColumns
    const manualHiddenColumns = context.props.hiddenViewColumns || []
    const autoHiddenColumns = context.state.data.autoHiddenViewColumns || []
    const effectiveHiddenColumns = new Set([...manualHiddenColumns, ...autoHiddenColumns])

    if (effectiveHiddenColumns.size > 0) {
      columns = columns.filter(
        (column) => !effectiveHiddenColumns.has((column.fieldName || column.key) as string)
      )
    }

    if (context.props.columnOrder && context.props.columnOrder.length > 0) {
      const orderMap = new Map<string, number>()
      context.props.columnOrder.forEach((columnName, index) => {
        orderMap.set(columnName, index)
      })

      columns = [...columns].sort((a, b) => {
        const aOrder = orderMap.get(a.fieldName || a.key)
        const bOrder = orderMap.get(b.fieldName || b.key)

        if (aOrder !== undefined && bOrder !== undefined) {
          return aOrder - bOrder
        }
        if (aOrder !== undefined) {
          return -1
        }
        if (bOrder !== undefined) {
          return 1
        }
        return 0
      })
    }

    return columns.map((column) => ({
      ...column,
      minWidth: column.minWidth || DEFAULT_MIN_WIDTH,
      maxWidth: column.maxWidth || DEFAULT_WIDTH,
      data: {
        ...column.data,
        isGroupable:
          column.data?.isGroupable ?? isGroupableType(column.data?.fieldType ?? column['dataType'])
      }
    }))
  }, [
    context.state.data?.listColumns,
    context.state.data?.autoHiddenViewColumns,
    context.props.hiddenViewColumns,
    context.props.columnOrder
  ])
}
