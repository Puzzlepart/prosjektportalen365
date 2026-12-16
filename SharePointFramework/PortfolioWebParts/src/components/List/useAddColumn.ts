import strings from 'PortfolioWebPartsStrings'
import styles from './List.module.scss'
import { IListColumn } from 'pp365-shared-library'

/**
 * Hook for the add column of a hub list: a header that opens the column menu with adding a
 * column and showing or hiding the view's columns (the shared `ListGridColumnMenu` gives it those
 * two, by `isAddColumn`).
 *
 * @param condition Whether the list shows the add column
 * @param key Key for the add column (default: `ADD_COLUMN`)
 */
export function useAddColumn(condition = true, key = 'ADD_COLUMN') {
  const addColumn: IListColumn = {
    key,
    fieldName: '',
    name: strings.ToggleColumnFormPanelLabel,
    iconName: 'CalculatorAddition',
    iconClassName: styles.addColumnIcon,
    minWidth: 175,
    data: {
      isHidden: !condition
    }
  }

  /**
   * Identify the synthetic column that opens creation and ordering commands.
   */
  const isAddColumn = (column: IListColumn) => column.key === addColumn.key

  return {
    addColumn,
    isAddColumn
  }
}
