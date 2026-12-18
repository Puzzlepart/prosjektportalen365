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
import { PriorityBadge } from '../PriorityBadge'
import styles from './IdeaOverview.module.scss'
import { ScoreCell } from './ScoreCell'
import { useIdeaOverview } from './useIdeaOverview'

/**
 * The open view's ideas in a table (the shared `ListGrid`, D14), in the columns of the list's
 * default view (D27) and the scoring's score and priority (R5), under the shared list header: the
 * view's name, the search box and the toolbar, which groups by phase or priority, exports to
 * Excel and opens the filters. A header's
 * click sorts, its right click opens the sort menu; the title opens the idea. Without ideas, or
 * none the search and the filters leave, the view says so.
 */
export const IdeaOverview: FC = () => {
  const {
    title,
    toasterId,
    searchBox,
    menuItems,
    filterPanelProps,
    hasIdeas,
    items,
    groups,
    columns,
    linkColumnKey,
    ideaLink,
    onColumnHeaderClick,
    onColumnHeaderContextMenu,
    onSort,
    onClearSort,
    menu,
    onDismissMenu
  } = useIdeaOverview()

  const renderCell = (item: Record<string, any>, _index: number, column: IListColumn) => {
    if (column.fieldName === 'GtIdeaScore') return <ScoreCell item={item} />
    if (column.fieldName === 'GtIdeaPriority') return <PriorityBadge label={item.GtIdeaPriority} />
    const content = renderItemColumn(item, column)
    if (column.key !== linkColumnKey) return content
    return <Link {...ideaLink(item)}>{content}</Link>
  }

  return (
    <div className={styles.overview}>
      <ListHeader
        title={title}
        searchBox={searchBox}
        menuItems={menuItems}
        filterPanelProps={filterPanelProps}
        hideCommands={!hasIdeas}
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
            columns={columns}
            selectionMode='none'
            onColumnHeaderClick={onColumnHeaderClick}
            onColumnHeaderContextMenu={onColumnHeaderContextMenu}
            renderCell={renderCell}
          />
          <ListGridColumnMenu
            menu={menu}
            onSort={onSort}
            onClearSort={onClearSort}
            onDismiss={onDismissMenu}
          />
        </>
      )}
      <Toaster toasterId={toasterId} />
    </div>
  )
}
