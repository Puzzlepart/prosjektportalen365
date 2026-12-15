import { ListGrid } from 'pp365-shared-library'
import * as React from 'react'
import { useContext } from 'react'
import styles from './List.module.scss'
import { ListContext } from './context'
import { useList } from './useList'

/**
 * Render configured project metadata in the shared table, sorted by a column's header. The
 * title's link and the menu are controls the arrow keys move between, as in every list.
 */
export const List = () => {
  const context = useContext(ListContext)
  const { items, columns, onColumnHeaderClick } = useList()

  return (
    <div className={styles.list}>
      <ListGrid
        items={items}
        columns={columns}
        onColumnHeaderClick={onColumnHeaderClick}
        getRowId={(item) => item.url ?? item.title}
        getRowName={(item) => item.title}
        selectionMode='none'
        size={context.size}
        justified
        embedded
      />
    </div>
  )
}
