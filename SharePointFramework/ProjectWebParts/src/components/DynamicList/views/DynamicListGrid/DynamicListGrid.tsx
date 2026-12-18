import { FluentProvider, IdPrefixProvider, Link } from '@fluentui/react-components'
import {
  customLightTheme,
  IListColumn,
  ListGrid,
  ListGridColumnMenu,
  NAVIGATION_KEY_ATTRIBUTE,
  renderItemColumn,
  UserMessage
} from 'pp365-shared-library'
import * as strings from 'ProjectWebPartsStrings'
import React, { FC, ReactNode } from 'react'
import styles from './DynamicListGrid.module.scss'
import { IDynamicListGridProps } from './types'
import { useDynamicListGrid } from './useDynamicListGrid'

/**
 * The first column's content as the link that opens its row: a file in a library opens itself in
 * a new tab, and an item, or a folder, opens in the list. Marked by the item's id, or a file's or
 * folder's name, so going back gives it the focus (`useNavigationFocus`).
 */
const ItemLink: FC<{
  item: Record<string, any>
  isDocumentLibrary?: boolean
  onOpen: (item: Record<string, any>) => void
  children: ReactNode
}> = ({ item, isDocumentLibrary, onOpen, children }) => {
  const navigationKey = {
    [NAVIGATION_KEY_ATTRIBUTE]: String(isDocumentLibrary ? item.FileLeafRef : item.Id)
  }
  const fileUrl = isDocumentLibrary && item.FSObjType !== 1 ? item.FileRef : null
  return fileUrl ? (
    <Link href={fileUrl} target='_blank' rel='noopener noreferrer' {...navigationKey}>
      {children}
    </Link>
  ) : (
    <Link onClick={() => onOpen(item)} {...navigationKey}>
      {children}
    </Link>
  )
}

/**
 * The dynamic list's rows on the shared library's table (`ListGrid`), as the hub's lists show
 * theirs: the columns sized from the hub's column configuration and resizable, a header's menu on
 * a click or a right click (sort both ways, group by the column, or change the width with the
 * arrow keys), and a selection by check, by a click on the row, by Shift-click ranges or all at
 * once. The first column opens the item. With no rows, or no columns, the list says so instead.
 */
export const DynamicListGrid: FC<IDynamicListGridProps> = (props) => {
  const {
    fluentProviderId,
    title,
    items,
    groups,
    groupedBy,
    onGroupBy,
    columns,
    firstColumnKey,
    selectedItems,
    onSelectionChange,
    onColumnHeaderClick,
    onColumnHeaderContextMenu,
    onSort,
    onClearSort,
    menu,
    onDismissMenu,
    getRowName
  } = useDynamicListGrid(props)

  if (!props.items.length) {
    return (
      <div className={styles.message}>
        <UserMessage
          title={strings.DynamicList.NoItemsFound}
          text={props.emptyMessage ?? strings.DynamicList.NoItemsToShow}
          intent='info'
        />
      </div>
    )
  }

  if (!props.columns.length) {
    return (
      <div className={styles.message}>
        <UserMessage
          title={strings.DynamicList.NoItemsFound}
          text={props.noColumnsMessage ?? strings.DynamicList.NoColumnsToShow}
          intent='info'
        />
      </div>
    )
  }

  const renderCell = (item: Record<string, any>, _index: number, column: IListColumn) => {
    const content = renderItemColumn(item, column)
    if (column.key !== firstColumnKey || !props.onFirstColumnClick) return content
    return (
      <ItemLink
        item={item}
        isDocumentLibrary={props.isDocumentLibrary}
        onOpen={props.onFirstColumnClick}
      >
        {content}
      </ItemLink>
    )
  }

  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme} className={props.className}>
        <div className={styles.scrollContainer}>
          <ListGrid
            title={title}
            items={items}
            columns={columns}
            groups={groups}
            groupedBy={groupedBy}
            headerOpensMenu
            selectedItems={selectedItems}
            onSelectionChange={onSelectionChange}
            onColumnHeaderClick={onColumnHeaderClick}
            onColumnHeaderContextMenu={onColumnHeaderContextMenu}
            getRowName={getRowName}
            renderCell={renderCell}
          />
        </div>
        <ListGridColumnMenu
          menu={menu}
          onSort={onSort}
          onClearSort={onClearSort}
          groupBy={groupedBy}
          onGroupBy={onGroupBy}
          onDismiss={onDismissMenu}
        />
      </FluentProvider>
    </IdPrefixProvider>
  )
}
