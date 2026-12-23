import * as React from 'react'
import { FC, useContext } from 'react'
import { DynamicListContext } from '../../context'
import { useFilteredData } from '../../useFilteredData'
import { useListColumns } from '../../useListColumns'
import { DynamicListGrid } from '../DynamicListGrid'
import styles from './DynamicListView.module.scss'
import * as strings from 'ProjectWebPartsStrings'

/**
 * Renders list data in a multi-column table view with sorting, filtering, and selection.
 */
export const DynamicListView: FC = () => {
  const context = useContext(DynamicListContext)
  const columns = useListColumns()
  const filteredItems = useFilteredData()

  const handleFirstColumnClick = (item: Record<string, any>) => {
    context.setState({
      selectedItem: item,
      isDrilledDown: true
    })
  }

  return (
    <DynamicListGrid
      columns={columns}
      items={filteredItems}
      total={context.state.data?.listItems?.length}
      onFirstColumnClick={handleFirstColumnClick}
      emptyMessage={strings.DynamicList.NoItemsToShow}
      noColumnsMessage={strings.DynamicList.NoColumnsToShow}
      className={styles.dynamicListView}
    />
  )
}
