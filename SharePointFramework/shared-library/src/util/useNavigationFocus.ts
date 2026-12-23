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

/** How `useNavigationFocus` moves the focus. */
export interface INavigationFocusOptions {
  /**
   * Moves the focus only when the change took it away: the element in the list that had it has
   * left the page or is kept behind what shows now (`inert`), and nothing else has it. An item
   * closed whose link is no longer in the list then gives it to what `folderFocusSelector` finds. A menu that stays as the view changes keeps the focus
   * on the link the user chose, and a list that settles where it is as the page loads leaves the
   * focus alone (the idea module).
   */
  onlyWhenLost?: boolean

  /**
   * Where an opened folder takes the focus: the first element the selector finds. By default the
   * folder trail's current folder, `nav [aria-current="page"]`.
   */
  folderFocusSelector?: string
}

/**
 * Whether an element is out of the user's reach: it has left the page, or the part it is in is kept
 * behind what the list now shows (`inert`), where the browser takes the focus off it only as it
 * draws the page again.
 *
 * @param element The element
 */
function isGone(element: Element): boolean {
  return !element.isConnected || !!element.closest('[inert]')
}

/**
 * Whether the focus is nowhere, though an element in the list had it, which is gone.
 *
 * @param lastFocused The element in the list that had the focus last
 */
function isFocusLost(lastFocused: Element | undefined): boolean {
  const active = document.activeElement
  const isNowhere = !active || active === document.body || isGone(active)
  return isNowhere && !!lastFocused && isGone(lastFocused)
}

/**
 * Keeps the focus where the user is when a list moves to another view (WCAG 2.4.3). The link that
 * opened an item or a folder leaves the page as the view changes, which drops the focus to the
 * page's start. An opened item takes the focus on the element marked `NAVIGATION_FOCUS_ATTRIBUTE`
 * (its heading, as `ListItemView` marks it), an opened folder on the folder trail's current folder
 * (`nav [aria-current="page"]`, or what `folderFocusSelector` finds), and going back gives it to
 * the link marked `NAVIGATION_KEY_ATTRIBUTE` with the key of the item or folder left. An item
 * closed as the folder changes, which leaves no link to it, goes by the folder.
 *
 * @param location Where the list is
 * @param container The list's container
 * @param options How the focus is moved
 */
export function useNavigationFocus(
  location: IListLocation,
  container: RefObject<HTMLElement>,
  options: INavigationFocusOptions = {}
) {
  const { isItemOpen, itemKey } = location
  const folder = location.folderPath ?? ''
  const { onlyWhenLost, folderFocusSelector = 'nav [aria-current="page"]' } = options
  const previous = useRef({ isItemOpen, folder, itemKey })
  const lastFocused = useRef<Element | undefined>(undefined)

  // The element in the list that had the focus last, to tell a change that took the focus away
  // from one that found it elsewhere.
  useEffect(() => {
    const root = container.current
    if (!root || !onlyWhenLost) return undefined
    const onFocusIn = (event: FocusEvent) => {
      lastFocused.current = event.target as Element
    }
    root.addEventListener('focusin', onFocusIn)
    return () => root.removeEventListener('focusin', onFocusIn)
  }, [container, onlyWhenLost])

  useEffect(() => {
    const before = previous.current
    previous.current = { isItemOpen, folder, itemKey }
    const root = container.current
    if (!root) return
    if (onlyWhenLost && !isFocusLost(lastFocused.current)) return

    let target: HTMLElement | null | undefined
    if (isItemOpen && !before.isItemOpen) {
      target = root.querySelector<HTMLElement>(`[${NAVIGATION_FOCUS_ATTRIBUTE}]`)
    } else if (!isItemOpen && before.isItemOpen) {
      target = linkTo(root, before.itemKey)
    }
    if (!target && folder !== before.folder) {
      const wentDown = before.folder ? folder.startsWith(`${before.folder}/`) : !!folder
      // Going up, the folder left is the first one below the folder now shown.
      target = wentDown
        ? root.querySelector<HTMLElement>(folderFocusSelector)
        : linkTo(root, before.folder.slice(folder ? folder.length + 1 : 0).split('/')[0])
    }
    // The item closed has no link to go back to: an idea its queue no longer holds.
    if (!target && onlyWhenLost && !isItemOpen && before.isItemOpen) {
      target = root.querySelector<HTMLElement>(folderFocusSelector)
    }
    target?.focus()
  }, [isItemOpen, folder])
}
