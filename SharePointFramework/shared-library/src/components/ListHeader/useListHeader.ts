import strings from 'SharedLibraryStrings'
import { IListHeaderProps } from './types'

/**
 * Component logic hook for `ListHeader`: whether an error takes the commands' place, whether the
 * search box shows, and its name. The search box is named by what it searches, the text it shows
 * («Søk i Alle prosjekter...»), not by the fallback «Søk...» (WCAG 2.5.3).
 */
export function useListHeader(props: IListHeaderProps) {
  const hasError = !!props.error
  const searchLabel =
    props.searchBox?.['aria-label'] ??
    props.searchBox?.placeholder ??
    strings.ListSearchBoxPlaceholder
  const searchHidden = !props.searchBox || !!props.searchBox.hidden
  const showTitle = !!props.title || !!props.titleLoading
  return { hasError, searchLabel, searchHidden, showTitle } as const
}
