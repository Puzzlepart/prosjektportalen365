import strings from 'PortfolioWebPartsStrings'
import { useListExcelExport } from 'pp365-shared-library'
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
 * The aggregated overview's export to Excel, on the lists' one export (`useListExcelExport`,
 * D58): the selected rows, or else the rows the list shows (filtered and searched as the list
 * does), with trend values as their achievement, and a measurements sheet when the category has
 * measurements.
 */
export function useExcelExport(context: IPortfolioAggregationContext) {
  const exportToExcel = useListExcelExport({
    toasterId: context.toasterId,
    selectedItems: () => context.state.selectedItems,
    shownItems: () => getFilteredItems(context.state),
    toExported: (items) => toExportedItems(context, items),
    columns: context.state.columns,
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
  return { exportToExcel }
}
