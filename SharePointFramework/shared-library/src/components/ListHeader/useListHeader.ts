import strings from 'SharedLibraryStrings'
import { IListHeaderProps } from './types'

/**
 * Component logic hook for `ListHeader`: whether an error takes the commands' place, whether the
 * search box shows and its name, and whether the toolbar gives way inside the line. The search
 * box is named by what it searches, the text it shows («Søk i Alle prosjekter...»), not by the
 * fallback «Søk...» (WCAG 2.5.3).
 */
export function useListHeader(props: IListHeaderProps) {
  const hasError = !!props.error
  const searchLabel =
    props.searchBox?.['aria-label'] ??
    props.searchBox?.placeholder ??
    strings.ListSearchBoxPlaceholder
  const searchHidden = !props.searchBox || !!props.searchBox.hidden
  const showTitle = !!props.title || !!props.titleLoading
  // A toolbar with a selector that shrinks (the hub's view selector) gives way inside the line;
  // one without (the dynamic list's, unless its view selector is on) is kept whole, and the line
  // wraps instead. A hidden selector counts, as in the toolbar's own rule, which keeps its buttons
  // on one line while the selector's element is there.
  const toolbarGivesWay = [...(props.menuItems ?? []), ...(props.farMenuItems ?? [])].some(
    (item) => !!item?.shrinkable
  )
  return { hasError, searchLabel, searchHidden, showTitle, toolbarGivesWay } as const
}
