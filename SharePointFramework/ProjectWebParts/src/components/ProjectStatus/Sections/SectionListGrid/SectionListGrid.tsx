import { ListGrid, ListGridColumnMenu } from 'pp365-shared-library'
import React, { FC } from 'react'
import { ISectionListGridProps } from './types'
import { useSectionListGrid } from './useSectionListGrid'

/**
 * A status report section's rows on the shared table, as the other lists have them: the columns
 * share the section's width, a note shows in full, and a header's menu, on a click or a right
 * click, sorts both ways, groups by the column where its values repeat, and changes its width.
 * Publishing captures the report as it shows, so the picture has the sort, the groups and the
 * widths the user chose; the data saved with it is the list view's.
 */
export const SectionListGrid: FC<ISectionListGridProps> = (props) => {
  const { items, groups, groupedBy, columns, openMenu, menuProps } = useSectionListGrid(props)
  return (
    <>
      <ListGrid
        items={items}
        columns={columns}
        groups={groups}
        groupedBy={groupedBy}
        onColumnHeaderClick={openMenu}
        onColumnHeaderContextMenu={openMenu}
        headerOpensMenu
        selectionMode='none'
        justified
        wrapMultiline
        embedded
      />
      <ListGridColumnMenu {...menuProps} />
    </>
  )
}
