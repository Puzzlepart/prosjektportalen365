import {
  Menu,
  MenuDivider,
  MenuItem,
  MenuItemCheckbox,
  MenuItemProps,
  MenuList,
  MenuPopover,
  MenuProps,
  MenuTrigger
} from '@fluentui/react-components'
import React from 'react'
import { FluentIconName, getFluentIcon } from '../../../icons'
import { IMenuItem } from '../../../types'
import { getMenuListLayout } from './useListGridColumnMenu'

/**
 * Render a column-menu command, checkable item, divider or nested submenu. A submenu gets the
 * menu's checked values too: a nested v9 menu keeps its own, and showed no check without them.
 *
 * @param item The item
 * @param onOpenChange Closes the menu after an item's click
 * @param checkedValues The checked items' values, by their name
 */
export function renderMenuItem(
  item: IMenuItem,
  onOpenChange: MenuProps['onOpenChange'],
  checkedValues?: MenuProps['checkedValues']
) {
  switch (item.itemType) {
    case 'divider':
      return <MenuDivider key={item.key} />
    default: {
      const baseProps: MenuItemProps = {
        title: item.title,
        disabled: item.disabled,
        // With the item's own event: «Endre kolonnebredde» hands it to Fluent's keyboard mode.
        onClick: (event) => {
          if (item.onClick) {
            item.onClick(event, item)
          }
          onOpenChange(null, { open: false } as any)
        }
      }
      if (item.iconProps?.iconName) {
        baseProps.icon = getFluentIcon(item.iconProps.iconName as FluentIconName)
      }
      if (item.canCheck) {
        return (
          <MenuItemCheckbox
            {...baseProps}
            key={item.key}
            name={item.data?.name}
            value={item.data?.value}
          >
            {item.text}
          </MenuItemCheckbox>
        )
      }
      if (item.subMenuProps?.items) {
        // The trigger opens its submenu: without the click that closes the menu.
        const triggerProps: MenuItemProps = { ...baseProps, onClick: undefined }
        return (
          <Menu key={item.key} checkedValues={checkedValues}>
            <MenuTrigger disableButtonEnhancement>
              <MenuItem {...triggerProps} hasSubmenu>
                {item.text}
              </MenuItem>
            </MenuTrigger>
            {/* In a list of its own: the checks and the arrow keys are the list's. */}
            <MenuPopover>
              <MenuList {...getMenuListLayout(item.subMenuProps.items)}>
                {item.subMenuProps?.items.map((item) =>
                  renderMenuItem(item, onOpenChange, checkedValues)
                )}
              </MenuList>
            </MenuPopover>
          </Menu>
        )
      }
      return (
        <MenuItem {...baseProps} key={item.key}>
          {item.text}
        </MenuItem>
      )
    }
  }
}
