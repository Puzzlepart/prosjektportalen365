import { FluentProvider, IdPrefixProvider, Toaster } from '@fluentui/react-components'
import { customLightTheme, ListGrid, ListGridColumnMenu, ListHeader } from 'pp365-shared-library'
import * as React from 'react'
import { FC } from 'react'
import styles from './TimelineList.module.scss'
import { useTimelineList } from './useTimelineList'

/**
 * The project timeline's list on the shared list shell (D52): the header with the list's title,
 * a search box, the commands and the filters, over the shared table with its selection, sorting
 * and column menu.
 */
export const TimelineList: FC = () => {
  const {
    fluentProviderId,
    toasterId,
    title,
    searchBox,
    menuItems,
    farMenuItems,
    filterPanelProps,
    hideCommands,
    items,
    groups,
    groupedBy,
    onGroupBy,
    columns,
    selectedItems,
    onSelectionChange,
    onColumnHeaderClick,
    onColumnHeaderContextMenu,
    onSort,
    onClearSort,
    menu,
    onDismissMenu,
    confirmDialog
  } = useTimelineList()

  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme} className={styles.timelineList}>
        <ListHeader
          title={title}
          searchBox={searchBox}
          menuItems={menuItems}
          farMenuItems={farMenuItems}
          filterPanelProps={filterPanelProps}
          hideCommands={hideCommands}
        />
        <div className={styles.scrollContainer}>
          <ListGrid
            title={title}
            items={items}
            columns={columns}
            groups={groups}
            groupedBy={groupedBy}
            headerOpensMenu
            getRowId={(item) => item.Id ?? item.Title}
            getRowName={(item) => item.Title}
            selectedItems={selectedItems}
            onSelectionChange={onSelectionChange}
            onColumnHeaderClick={onColumnHeaderClick}
            onColumnHeaderContextMenu={onColumnHeaderContextMenu}
            subtleSelection
            justified
            embedded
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
        {confirmDialog}
        <Toaster toasterId={toasterId} />
      </FluentProvider>
    </IdPrefixProvider>
  )
}
