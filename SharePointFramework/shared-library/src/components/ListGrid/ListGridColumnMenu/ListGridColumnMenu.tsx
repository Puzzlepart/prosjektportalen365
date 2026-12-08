import {
  FluentProvider,
  IdPrefixProvider,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  useId
} from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import React, { FC } from 'react'
import { customLightTheme } from '../../../util/theme'
import { IListGridColumnMenuProps } from './types'

/**
 * The column menu of a `ListGrid` that sorts its own rows (the dynamic list): sort ascending, sort
 * descending, and change the column's width with the arrow keys, where only a drag on the
 * header's edge could (WCAG 2.1.1). It opens on a right click on a header, and on Shift+F10 or the
 * menu key from the keyboard, which fire the same event; `ListGrid` marks such a header as where
 * the focus returns when the menu closes. The menu renders in a portal, so it carries the
 * providers of its own.
 */
export const ListGridColumnMenu: FC<IListGridColumnMenuProps> = ({ menu, onSort, onDismiss }) => {
  const fluentProviderId = useId('fp-list-grid-column-menu')
  return (
    <Menu
      open={!!menu}
      onOpenChange={(_event, data) => {
        if (!data.open) onDismiss()
      }}
      positioning={{ target: menu?.target }}
    >
      <IdPrefixProvider value={fluentProviderId}>
        <FluentProvider theme={customLightTheme}>
          <MenuPopover>
            <MenuList>
              <MenuItem onClick={() => menu && onSort(menu.column, false)}>
                {strings.ListSortAscendingLabel}
              </MenuItem>
              <MenuItem onClick={() => menu && onSort(menu.column, true)}>
                {strings.ListSortDescendingLabel}
              </MenuItem>
              {menu?.resizeColumn && (
                <MenuItem onClick={(event) => menu.resizeColumn(event)}>
                  {strings.ListResizeColumnLabel}
                </MenuItem>
              )}
            </MenuList>
          </MenuPopover>
        </FluentProvider>
      </IdPrefixProvider>
    </Menu>
  )
}
