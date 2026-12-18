import { useId } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import { NAVIGATION_FOCUS_ATTRIBUTE } from '../../util/useNavigationFocus'
import { useColumnRenderComponentRegistry } from '../ItemColumn/registry'
import { IListItemViewProps } from './types'

/**
 * Component logic hook for `ListItemView`: the title, from the item's title or its file name, and
 * the element an item opened from its list takes the focus on (`useNavigationFocus`): the heading,
 * or the fields without one. Registers the shared library's cell renderers, which draw the fields.
 */
export function useListItemView(props: IListItemViewProps) {
  useColumnRenderComponentRegistry()
  const fluentProviderId = useId('fp-list-item-view')
  const showTitle = props.showTitle ?? true
  const title = props.item?.Title || props.item?.FileLeafRef || strings.ListItemUntitled
  const focusTarget = { [NAVIGATION_FOCUS_ATTRIBUTE]: true, tabIndex: -1 }
  return { fluentProviderId, showTitle, title, focusTarget }
}
