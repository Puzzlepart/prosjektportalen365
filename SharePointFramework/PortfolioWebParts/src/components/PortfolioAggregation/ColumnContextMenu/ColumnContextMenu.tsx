import { ListGridColumnMenu } from 'pp365-shared-library'
import React, { FC } from 'react'
import { useColumnContextMenu } from './useColumnContextMenu'

/** The aggregated overview's column menu: the lists' shared one, with the overview's commands. */
export const ColumnContextMenu: FC = () => {
  const menuProps = useColumnContextMenu()
  return <ListGridColumnMenu {...menuProps} />
}
