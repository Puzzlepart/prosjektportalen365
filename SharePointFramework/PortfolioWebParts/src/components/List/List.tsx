import { FluentProvider, IdPrefixProvider, useId } from '@fluentui/react-components'
import { customLightTheme, ListGrid, ListHeader, withDefaults } from 'pp365-shared-library'
import React, { CSSProperties, FC } from 'react'
import { ListContext } from './context'
import styles from './List.module.scss'
import { IListProps } from './types'
import { useList } from './useList'

const LIST_DEFAULT_PROPS: Partial<IListProps<any>> = {
  items: [],
  columns: [],
  menuItems: [],
  isListLayoutModeJustified: false
}

/**
 * The hub's list, for the portfolio overview and the aggregated overview: a header with the
 * title, the search box and the toolbar, and the rows on Fluent UI v9's `Table`, grouped or not.
 * The list fills SharePoint's main content area and scrolls there, with the command bar and the
 * column headers pinned at its top.
 */
export const List: FC<IListProps<any>> = (incomingProps) => {
  const props = withDefaults(incomingProps, LIST_DEFAULT_PROPS)
  const fluentProviderId = useId('fp-list')
  const {
    columns,
    onRenderItemColumn,
    onColumnHeaderClick,
    renderHeaderAddon,
    getColumnMinWidth,
    commandBarRef,
    stickyTop
  } = useList(props)

  return (
    <IdPrefixProvider value={fluentProviderId}>
      <FluentProvider theme={customLightTheme}>
        <ListContext.Provider value={{ props }}>
          <div
            className={styles.scrollContainer}
            style={{ '--pp-list-sticky-top': `${stickyTop}px` } as CSSProperties}
          >
            <ListHeader
              title={props.title}
              searchBox={props.searchBox}
              menuItems={props.menuItems}
              filterPanelProps={props.filterPanelProps}
              error={props.error}
              commandBarRef={commandBarRef}
              pinned
            />
            {!props.error && (
              <ListGrid
                title={props.title}
                items={props.items}
                columns={columns}
                groups={props.groups}
                groupedBy={props.groupedBy}
                loading={props.enableShimmer}
                compact={props.compact}
                justified={props.isListLayoutModeJustified}
                onColumnHeaderClick={onColumnHeaderClick}
                onColumnHeaderContextMenu={onColumnHeaderClick}
                headerOpensMenu
                onSelectionChange={props.onSelectionChange}
                renderCell={onRenderItemColumn}
                renderHeaderAddon={renderHeaderAddon}
                getColumnMinWidth={getColumnMinWidth}
              />
            )}
          </div>
        </ListContext.Provider>
      </FluentProvider>
    </IdPrefixProvider>
  )
}
