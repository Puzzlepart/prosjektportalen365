import { ListHeader } from 'pp365-shared-library'
import React, { FC } from 'react'
import { useCommands } from './useCommands'

/**
 * The search box and the toolbar over the projects (presentation and card sort), on the lists'
 * shared command bar, flush with the tabs and the projects as `embedded`. Until 1.16 the project
 * list had a copy of its own, whose search box stayed 227 pixels wide on every width.
 */
export const Commands: FC = () => {
  const { toolbarItems, searchBox } = useCommands()
  return <ListHeader embedded searchBox={searchBox} menuItems={toolbarItems} />
}
