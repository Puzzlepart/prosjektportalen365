import {
  InteractionTag,
  InteractionTagPrimary,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  Overflow,
  OverflowItem,
  Tag,
  TagGroup,
  useIsOverflowItemVisible,
  useOverflowMenu
} from '@fluentui/react-components'
import React, { FC } from 'react'
import strings from 'SharedLibraryStrings'
import _ from 'underscore'
import styles from './OverflowTagMenu.module.scss'
import { IOverflowTagMenuProps, OverflowMenuItemProps } from './types'
import { useOverflowTagMenu } from './useOverflowTagMenu'
import { format, withDefaults } from '../../util'

/**
 * Renders a tag in the overflow menu only when it is hidden from the visible list.
 */
const OverflowMenuItem: FC<OverflowMenuItemProps> = (props) => {
  const { tag } = props
  const isVisible = useIsOverflowItemVisible(tag?.value ?? '')

  if (isVisible || !tag?.value) return null

  return (
    <MenuItem key={tag.value} className={styles.menuItem}>
      <Tag className={styles.tag} title={tag.value} appearance='brand' size='small'>
        {tag.value}
      </Tag>
    </MenuItem>
  )
}

/**
 * Leaves ArrowDown and ArrowUp on the `+n` button to its menu, which opens on them (WCAG 2.1.1):
 * the tag group moves between its tags on every arrow key (Fluent's `TagGroup`, Tabster's mover,
 * which listens before the button), and the menu never got them. Tabster reads this attribute.
 */
const OPENS_WITH_ARROW_KEYS = {
  'data-tabster': JSON.stringify({
    focusable: { ignoreKeydown: { ArrowDown: true, ArrowUp: true } }
  })
}

/**
 * The `+n` button for the tags out of room, and the menu that lists them. An item of the tags'
 * list, so the list holds items only. The button is named by how many tags it holds, and takes the
 * menu trigger's state (`aria-haspopup`, `aria-expanded`) on itself, the element that has focus.
 * Registered with `Overflow` through `ref`, which keeps room for it; without it only `padding` was
 * kept free, and the button could be cut off at the end of the cell. It never shrinks, and while it
 * shows the tags leave room for it (`.overflowMenu` in the stylesheet): in a column narrower than
 * the one tag always shown and the button, the tag pushed the button out of the cell.
 */
const OverflowMenu: FC<{
  tags: {
    key: string
    value: string
    primaryText: string
    children: string
  }[]
}> = (props) => {
  const { tags } = props
  const { ref, isOverflowing, overflowCount } = useOverflowMenu<HTMLDivElement>()

  if (!isOverflowing) {
    return null
  }

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation()
  }

  const name = format(strings.Aria.MenuOverflowCount, overflowCount)

  return (
    <div
      ref={ref}
      role='listitem'
      className={styles.overflowMenu}
      onClick={handleClick}
      onMouseDown={handleClick}
    >
      <InteractionTag appearance='brand'>
        <Menu closeOnScroll>
          <MenuTrigger disableButtonEnhancement>
            <InteractionTagPrimary
              aria-label={name}
              title={name}
              primaryText={`+${overflowCount}`}
              {...OPENS_WITH_ARROW_KEYS}
            />
          </MenuTrigger>
          <MenuPopover style={{ maxWidth: 600 }}>
            <MenuList hasCheckmarks={false}>
              {!_.isEmpty(tags) &&
                tags
                  .slice(-overflowCount)
                  .map((tag) => <OverflowMenuItem key={tag.key} tag={tag} />)}
            </MenuList>
          </MenuPopover>
        </Menu>
      </InteractionTag>
    </div>
  )
}

const OVERFLOW_TAG_MENU_DEFAULT_PROPS: Partial<IOverflowTagMenuProps> = {
  minimumVisibleTags: 1
}

/**
 * Tags as a list of labels; those that do not fit go behind a `+n` button that opens a menu of
 * them. The tags are text, not buttons, since they do nothing when clicked, and the list is named
 * by `text` when it has one (WCAG 4.1.2).
 *
 * Fluent's `Overflow` measures the box the tags are in, so the host gives that box the width the
 * tags may take, not the width of the tags shown: a Fluent `TableCellLayout`'s content is as wide
 * as what it shows unless it is made to fill the cell (`ListGrid`'s `cellContent`). Otherwise the
 * tags behind `+n` never come back when the column grows.
 */
export const OverflowTagMenu: FC<IOverflowTagMenuProps> = (incomingProps) => {
  const props = withDefaults(incomingProps, OVERFLOW_TAG_MENU_DEFAULT_PROPS)
  const { tags, icon } = useOverflowTagMenu(props)
  const Icon = icon
  const shouldApplyPreviewStyles = props.isTagPreview && tags.length > 1

  return (
    <div className={styles.tags} hidden={props.hidden}>
      {!_.isEmpty(tags) && (
        <Overflow minimumVisible={props.minimumVisibleTags} padding={12}>
          {/* A list, not Fluent's default toolbar: the tags are not controls. */}
          <TagGroup className={styles.tagGroup} size='small' role='list' aria-label={props.text}>
            {tags.map((tag) => (
              <OverflowItem key={tag.key} id={tag.key}>
                <Tag
                  role='listitem'
                  className={[styles.tag, shouldApplyPreviewStyles && styles.tagPreview]
                    .filter(Boolean)
                    .join(' ')}
                  appearance='brand'
                  size='small'
                  title={tag.value}
                  icon={props.icon && <Icon />}
                  primaryText={{
                    className: shouldApplyPreviewStyles ? styles.tagPrimary : undefined
                  }}
                >
                  {tag.value}
                </Tag>
              </OverflowItem>
            ))}
            <OverflowMenu tags={tags} />
          </TagGroup>
        </Overflow>
      )}
    </div>
  )
}
