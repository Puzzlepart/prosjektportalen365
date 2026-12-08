import { RefObject, useEffect, useRef } from 'react'

/** Marks the element an opened item takes the focus on: its heading, or its fields without one. */
export const NAVIGATION_FOCUS_ATTRIBUTE = 'data-navigation-focus'

/** Marks the link of an item or a folder in a list, by its id or its name. */
export const NAVIGATION_KEY_ATTRIBUTE = 'data-navigation-key'

/**
 * Where a list is: an item open in its place, or the list, in a library a folder of it.
 */
export interface IListLocation {
  /**
   * Whether an item is open in place of the list.
   */
  isItemOpen: boolean

  /**
   * The key of the item open, or of the last one opened: its link's `NAVIGATION_KEY_ATTRIBUTE`.
   */
  itemKey?: string

  /**
   * The folder shown: its path below the library's root, empty at the root.
   */
  folderPath?: string
}

/**
 * The link of the item or folder with the key given.
 *
 * @param root The list's container
 * @param key The item's id or the folder's name
 */
function linkTo(root: HTMLElement, key?: string): HTMLElement | undefined {
  if (!key) return undefined
  return Array.from(root.querySelectorAll<HTMLElement>(`[${NAVIGATION_KEY_ATTRIBUTE}]`)).find(
    (link) => link.getAttribute(NAVIGATION_KEY_ATTRIBUTE) === key
  )
}

/**
 * Keeps the focus where the user is when a list moves to another view (WCAG 2.4.3). The link that
 * opened an item or a folder leaves the page as the view changes, which drops the focus to the
 * page's start. An opened item takes the focus on the element marked `NAVIGATION_FOCUS_ATTRIBUTE`
 * (its heading, as `ListItemView` marks it), an opened folder on the folder trail's current folder
 * (`nav [aria-current="page"]`), and going back gives it to the link marked
 * `NAVIGATION_KEY_ATTRIBUTE` with the key of the item or folder left.
 *
 * @param location Where the list is
 * @param container The list's container
 */
export function useNavigationFocus(location: IListLocation, container: RefObject<HTMLElement>) {
  const { isItemOpen, itemKey } = location
  const folder = location.folderPath ?? ''
  const previous = useRef({ isItemOpen, folder, itemKey })

  useEffect(() => {
    const before = previous.current
    previous.current = { isItemOpen, folder, itemKey }
    const root = container.current
    if (!root) return

    let target: HTMLElement | null | undefined
    if (isItemOpen && !before.isItemOpen) {
      target = root.querySelector<HTMLElement>(`[${NAVIGATION_FOCUS_ATTRIBUTE}]`)
    } else if (!isItemOpen && before.isItemOpen) {
      target = linkTo(root, before.itemKey)
    } else if (folder !== before.folder) {
      const wentDown = before.folder ? folder.startsWith(`${before.folder}/`) : !!folder
      // Going up, the folder left is the first one below the folder now shown.
      target = wentDown
        ? root.querySelector<HTMLElement>('nav [aria-current="page"]')
        : linkTo(root, before.folder.slice(folder ? folder.length + 1 : 0).split('/')[0])
    }
    target?.focus()
  }, [isItemOpen, folder])
}
