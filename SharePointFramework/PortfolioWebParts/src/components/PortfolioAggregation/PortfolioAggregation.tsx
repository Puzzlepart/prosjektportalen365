import { Toaster } from '@fluentui/react-components'
import { WebPartContext } from '@microsoft/sp-webpart-base'
import { Fluent, withDefaults } from 'pp365-shared-library'
import React, { FC } from 'react'
import { EditViewColumnsPanel } from '../EditViewColumnsPanel'
import { List } from '../List'
import { ColumnContextMenu } from './ColumnContextMenu'
import { ColumnFormPanel } from './ColumnFormPanel'
import styles from './PortfolioAggregation.module.scss'
import { ViewFormPanel } from './ViewFormPanel'
import { PortfolioAggregationContext } from './context'
import { IPortfolioAggregationProps } from './types'
import { usePortfolioAggregation } from './usePortfolioAggregation'

const PORTFOLIO_AGGREGATION_DEFAULT_PROPS: Partial<IPortfolioAggregationProps> = {
  showCommandBar: true,
  showExcelExportButton: true,
  showFilters: true,
  lockedColumns: false
}

/** Show a filterable, grouped data-source overview with column and view editors. */
export const PortfolioAggregation: FC<IPortfolioAggregationProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, PORTFOLIO_AGGREGATION_DEFAULT_PROPS)
  const {
    context,
    searchBox,
    editViewColumnsPanelProps,
    onColumnContextMenu,
    menuItems,
    filterPanelProps,
    onSelectionChange
  } = usePortfolioAggregation(props)

  return (
    <div className={styles.portfolioAggregation}>
      <PortfolioAggregationContext.Provider value={context}>
        <div className={styles.container}>
          <List
            key={context.state.currentView?.id}
            title={props.title}
            enableShimmer={context.state.loading || context.state.isChangingView}
            items={context.items}
            columns={context.state.columns}
            hiddenColumns={props.hiddenColumns}
            groups={context.groups}
            groupedBy={context.state.groupBy?.fieldName}
            onSelectionChange={onSelectionChange}
            searchBox={searchBox}
            onColumnContextMenu={onColumnContextMenu}
            compact={context.state.isCompact}
            isListLayoutModeJustified={props.isListLayoutModeJustified}
            webPartContext={props.spfxContext as WebPartContext}
            menuItems={menuItems}
            filterPanelProps={filterPanelProps}
            error={context.state.error}
          />
        </div>
        <ColumnContextMenu />
        <ColumnFormPanel />
        <EditViewColumnsPanel {...editViewColumnsPanelProps} />
        <ViewFormPanel />
        <Fluent>
          <Toaster toasterId={context.toasterId} />
        </Fluent>
      </PortfolioAggregationContext.Provider>
    </div>
  )
}
