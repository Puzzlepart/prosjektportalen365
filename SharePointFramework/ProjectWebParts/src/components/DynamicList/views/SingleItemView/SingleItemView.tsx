import { ListItemView } from 'pp365-shared-library'
import * as React from 'react'
import { FC, useContext } from 'react'
import { DynamicListContext } from '../../context'
import { useListColumns } from '../../useListColumns'

/**
 * The item opened from the list, or in single mode the selected item or the list's first, in the
 * shared library's item view (`ListItemView`): its title as a heading under the web part's, its
 * fields in the list's columns, and the heading the focus goes to as it opens
 * (`useNavigationFocus`).
 */
export const SingleItemView: FC = () => {
  const context = useContext(DynamicListContext)
  const columns = useListColumns()
  return (
    <ListItemView
      item={context.state.selectedItem || context.state.data?.listItems?.[0]}
      columns={columns}
      showTitle={context.props.showItemTitle === undefined || context.props.showItemTitle}
    />
  )
}
