import { ListGrid, ListGridColumnMenu } from 'pp365-shared-library'
import * as React from 'react'
import { useContext } from 'react'
import styles from './List.module.scss'
import { ListContext } from './context'
import { useList } from './useList'

/**
 * Render configured project metadata in the shared table, with the portfolio overview's column
 * menu on every named column's header: sort both ways, group, and change the width. The title's
 * link and the menu are controls the arrow keys move between, as in every list.
 */
export const List = () => {
  const context = useContext(ListContext)
  const { items, groups, groupedBy, columns, onColumnHeaderClick, menuProps } = useList()

  return (
    <div className={styles.list}>
      <ListGrid
        items={items}
        columns={columns}
        groups={groups}
        groupedBy={groupedBy}
        onColumnHeaderClick={onColumnHeaderClick}
        onColumnHeaderContextMenu={onColumnHeaderClick}
        headerOpensMenu
        getRowId={(item) => item.url ?? item.title}
        getRowName={(item) => item.title}
        selectionMode='none'
        size={context.size}
        justified
        embedded
      />
      <ListGridColumnMenu {...menuProps} />
    </div>
  )
}
