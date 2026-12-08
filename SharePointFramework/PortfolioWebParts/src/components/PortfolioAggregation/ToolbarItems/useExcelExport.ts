import _ from 'lodash'
import strings from 'PortfolioWebPartsStrings'
import { useExportToExcel } from 'pp365-shared-library'
import { useCallback } from 'react'
import { IPortfolioAggregationContext } from '../context'
import { getFilteredItems } from '../usePortfolioAggregationFilteredItems'

/**
 * The name of the category's column with `internalName`, which names a column of the
 * measurements sheet.
 */
function getColumnName(context: IPortfolioAggregationContext, internalName: string) {
  return context.state.allColumnsForCategory?.find((col) => col.internalName === internalName)?.name
}

/**
 * The rows as exported: a trend value (a measurement's JSON) as its achievement, 0 when it has
 * none that reads as a number, and empty when there is no measurement; the other values as they
 * are, for the export to round and format.
 */
function toExportedItems(context: IPortfolioAggregationContext, items: Record<string, any>[]) {
  return items.map((item) => {
    const exportedItem = { ...item }
    context.state.columns
      .filter((column) => column.dataType === 'trend' && column.fieldName in exportedItem)
      .forEach(({ fieldName }) => {
        const json = exportedItem[fieldName]?.trim()
        if (!json || json === '{}') {
          exportedItem[fieldName] = ''
        } else {
          const achievement = Number(JSON.parse(json)?.Achievement)
          exportedItem[fieldName] = isNaN(achievement) ? 0 : achievement
        }
      })
    return exportedItem
  })
}

/**
 * Hook that provides functionality for exporting data to Excel.
 *
 * Exports the selected rows, or else the rows the list shows (filtered and searched as the list
 * does), with trend values as their achievement, and a measurements sheet when the category has
 * measurements. The export itself, its usage statistics and the toast when it fails are the
 * shared library's (`useExportToExcel`), counted for the web part the overview is in.
 */
export function useExcelExport(context: IPortfolioAggregationContext) {
  const exportItems = useExportToExcel(context.toasterId)

  const exportToExcel = useCallback(() => {
    const getItems = () =>
      toExportedItems(
        context,
        !_.isEmpty(context.state.selectedItems)
          ? context.state.selectedItems
          : getFilteredItems(context.state)
      )
    exportItems(getItems, context.state.columns, {
      name: context.props.title,
      measurementsSheetConfiguration: context.state.allColumnsForCategory
        ? {
            renameKeys: {
              Title: { name: strings.MeasurementSheetTitleKey },
              Value: { name: getColumnName(context, 'GtMeasurementValue') },
              Comment: { name: getColumnName(context, 'GtMeasurementComment') },
              Achievement: { name: getColumnName(context, 'MeasurementAchievement') },
              Date: { name: getColumnName(context, 'GtMeasurementDate'), dataType: 'date' }
            },
            titleKey: getColumnName(context, 'Title')
          }
        : undefined
    })
  }, [context.state, context.props, exportItems])

  return { exportToExcel }
}
