import {
  FluentProvider,
  IdPrefixProvider,
  Menu,
  MenuList,
  MenuPopover
} from '@fluentui/react-components'
import React, { FC } from 'react'
import { customLightTheme } from '../../../util/theme'
import { renderMenuItem } from './renderMenuItem'
import { IListGridColumnMenuProps } from './types'
import { useListGridColumnMenu } from './useListGridColumnMenu'

/**
 * The column menu of a `ListGrid`, the same for every list, each choosing its commands: sort by
 * the column both ways, named by its type, by the column's own orders, group by it, change its
 * width with the arrow keys, where only a drag on the header's edge could (WCAG 2.1.1), and its
 * settings. It checks what the list is sorted and grouped by. It opens on a right click on a
 * header, and on Shift+F10 or the menu key from the keyboard, which fire the same event;
 * `ListGrid` marks such a header as where the focus returns when the menu closes. The menu
 * renders in a portal, so it carries the providers of its own.
 */
export const ListGridColumnMenu: FC<IListGridColumnMenuProps> = (props) => {
  const { items, checkedValues, layout, onOpenChange, fluentProviderId } =
    useListGridColumnMenu(props)
  return (
    <Menu
      open={!!props.menu}
      onOpenChange={onOpenChange}
      positioning={{ target: props.menu?.target }}
      checkedValues={checkedValues}
    >
      <IdPrefixProvider value={fluentProviderId}>
        <FluentProvider theme={customLightTheme}>
          <MenuPopover>
            <MenuList {...layout}>
              {items.map((item) => renderMenuItem(item, onOpenChange, checkedValues))}
            </MenuList>
          </MenuPopover>
        </FluentProvider>
      </IdPrefixProvider>
    </Menu>
  )
}
