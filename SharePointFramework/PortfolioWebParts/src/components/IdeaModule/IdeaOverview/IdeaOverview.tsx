import { Link, Toaster } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import {
  IListColumn,
  ListGrid,
  ListGridColumnMenu,
  ListHeader,
  renderItemColumn,
  UserMessage
} from 'pp365-shared-library'
import React, { FC } from 'react'
import { usePinnedListHeader } from '../../List/usePinnedListHeader'
import { PHASE_COLUMN_KEY } from '../phaseColumn'
import { PhaseTag } from '../PhaseTag'
import { PriorityLabel } from '../PriorityLabel'
import { StatusTag } from '../StatusTag'
import styles from './IdeaOverview.module.scss'
import { ScoreCell } from './ScoreCell'
import { IIdeaOverviewProps } from './types'
import { STATUS_FIELDS, useIdeaOverview } from './useIdeaOverview'

/**
 * The open view's ideas in a table (the shared `ListGrid`, D14), in the columns of the list's
 * default view (D27) with the phase, the score and the priority after the title (R5, D99), under the
 * shared list header: the view's name, the search box and the toolbar, which registers a new idea,
 * groups by phase or priority, exports to Excel and opens the filters. A header opens the column menu every list has; the title opens the
 * idea. The header stays in place while the ideas scroll, as in the hub's lists. Without ideas, or
 * none the search and the filters leave, the view says so. An idea opened from it covers it, and
 * it is as the user left it on the way back (D97).
 */
export const IdeaOverview: FC<IIdeaOverviewProps> = ({ isBehindIdea }) => {
  const {
    title,
    toasterId,
    searchBox,
    menuItems,
    filterPanelProps,
    hasIdeas,
    hideCommands,
    items,
    groups,
    groupedBy,
    onGroupBy,
    columns,
    linkColumnKey,
    ideaLink,
    openMenu,
    onSort,
    onClearSort,
    menu,
    onDismissMenu
  } = useIdeaOverview(isBehindIdea)
  const { commandBarRef, pinnedHeaderStyle } = usePinnedListHeader()

  const renderCell = (item: Record<string, any>, _index: number, column: IListColumn) => {
    if (column.key === PHASE_COLUMN_KEY) return <PhaseTag name={item[PHASE_COLUMN_KEY]} />
    if (column.fieldName === 'GtIdeaScore') return <ScoreCell item={item} />
    if (column.fieldName === 'GtIdeaPriority') return <PriorityLabel label={item.GtIdeaPriority} />
    if (STATUS_FIELDS.includes(column.fieldName))
      return <StatusTag label={item[column.fieldName]} />
    const content = renderItemColumn(item, column)
    if (column.key !== linkColumnKey) return content
    return <Link {...ideaLink(item)}>{content}</Link>
  }

  return (
    <div
      className={`${styles.overview} ${isBehindIdea ? styles.behindIdea : ''}`}
      style={{ ...pinnedHeaderStyle, visibility: isBehindIdea ? 'hidden' : undefined }}
      // React 18 knows no `inert` and passes it on as it is.
      {...(isBehindIdea ? { inert: '' } : {})}
    >
      <ListHeader
        title={title}
        searchBox={searchBox}
        menuItems={menuItems}
        filterPanelProps={filterPanelProps}
        hideCommands={hideCommands}
        commandBarRef={commandBarRef}
        pinned
      />
      {items.length === 0 ? (
        <div className={styles.message}>
          <UserMessage
            title={strings.Idea.NoIdeasInViewTitle}
            text={hasIdeas ? strings.Idea.NoIdeasFoundText : strings.Idea.NoIdeasInViewText}
            intent='info'
          />
        </div>
      ) : (
        <>
          <ListGrid
            title={title}
            items={items}
            groups={groups}
            groupedBy={groupedBy}
            columns={columns}
            selectionMode='none'
            onColumnHeaderClick={openMenu}
            onColumnHeaderContextMenu={openMenu}
            headerOpensMenu
            renderCell={renderCell}
          />
          <ListGridColumnMenu
            menu={menu}
            onSort={onSort}
            onClearSort={onClearSort}
            groupBy={groupedBy}
            onGroupBy={onGroupBy}
            onDismiss={onDismissMenu}
          />
        </>
      )}
      <Toaster toasterId={toasterId} />
    </div>
  )
}
