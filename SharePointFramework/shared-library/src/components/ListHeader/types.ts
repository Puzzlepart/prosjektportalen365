import { SearchBoxProps } from '@fluentui/react-components'
import { Ref } from 'react'
import { IFilterPanelProps } from '../FilterPanel'
import { ListMenuItem } from '../Toolbar'

/**
 * The command bar over a list: its title, its search box, its toolbar and filter panel, or the
 * error that took their place.
 */
export interface IListHeaderProps {
  /**
   * The list's title, the web part's heading.
   */
  title?: string

  /**
   * The title's information text (HTML), shown by the title's information button.
   */
  description?: string

  /**
   * Shows a placeholder where the title goes while the list loads. It is hidden from screen
   * readers: the list's own loading placeholder names the loading.
   */
  titleLoading?: boolean

  /**
   * The search box beside the toolbar, named by what it searches (its `aria-label`, else its
   * placeholder). Without it, or `hidden`, there is no search box.
   */
  searchBox?: SearchBoxProps

  /**
   * The toolbar's items.
   */
  menuItems?: ListMenuItem[]

  /**
   * The toolbar's items at its far end.
   */
  farMenuItems?: ListMenuItem[]

  /**
   * The filter panel the toolbar opens.
   */
  filterPanelProps?: IFilterPanelProps

  /**
   * An error shown in place of the search box and the toolbar.
   */
  error?: Error

  /**
   * Leaves out the search box and the toolbar, keeping the title.
   */
  hideCommands?: boolean

  /**
   * Keeps the command bar at the top while the list under it scrolls in the page, as the hub's
   * lists do. A list that scrolls its rows in a box of its own leaves it where it is.
   */
  pinned?: boolean

  /**
   * A command bar flush with the web part's edges and on its background, with no padding or
   * background of its own, over a list whose content starts at the edge too (the front page's
   * project list). The other lists keep 32 pixels at the sides and a background to pin by.
   */
  embedded?: boolean
  /**
   * The command bar, which the hub's list measures to pin its column headers under it.
   */
  commandBarRef?: Ref<HTMLDivElement>
}
