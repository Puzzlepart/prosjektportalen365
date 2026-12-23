import {
  Button,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Tooltip
} from '@fluentui/react-components'
import { bundleIcon, MoreHorizontal20Filled, MoreHorizontal20Regular } from '@fluentui/react-icons'
import * as strings from 'PortfolioWebPartsStrings'
import { getFluentIcon } from 'pp365-shared-library'
import React, { FC } from 'react'
import { IIdeaMoreActionsProps } from './types'
import { useIdeaMoreActions } from './useIdeaMoreActions'

const More = bundleIcon(MoreHorizontal20Filled, MoreHorizontal20Regular)

/**
 * The idea page's menu behind three dots (D110): «Slett», out of the way of the steps that take the
 * idea on.
 */
export const IdeaMoreActions: FC<IIdeaMoreActionsProps> = ({ onDelete }) => {
  const { open, onOpenChange, tooltip, restoreFocusTarget } = useIdeaMoreActions()
  return (
    <Menu open={open} onOpenChange={onOpenChange}>
      <MenuTrigger disableButtonEnhancement>
        <Tooltip {...tooltip} content={strings.Idea.MoreActionsText} relationship='label' withArrow>
          <Button {...restoreFocusTarget} appearance='subtle' icon={<More />} />
        </Tooltip>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuItem icon={getFluentIcon('Delete', { size: 20 })} onClick={onDelete}>
            {strings.Idea.DeleteIdeaText}
          </MenuItem>
        </MenuList>
      </MenuPopover>
    </Menu>
  )
}
