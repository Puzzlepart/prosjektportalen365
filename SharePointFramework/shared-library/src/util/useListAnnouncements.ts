import { useAnnounce } from '@fluentui/react-components'
import strings from 'SharedLibraryStrings'
import { useEffect, useRef } from 'react'
import { format } from './format'

/**
 * How long a search waits after the last keystroke before it tells how many items it shows, so a
 * screen reader is not told the count after every letter.
 */
export const RESULTS_ANNOUNCE_DELAY = 500

/**
 * Tells how many of a list's items a search or a filter leaves shown (WCAG 4.1.3), once the user
 * stops typing; not when the list first shows. It follows the search and the filters, so a search
 * that leaves the count as it was is told too.
 *
 * @param shown The number of items shown
 * @param total The number of items before the search and the filters
 * @param searchTerm The search
 * @param filters The active filters, a new object when they change
 */
export function useResultsAnnouncement(
  shown: number,
  total: number,
  searchTerm: string,
  filters?: unknown
): void {
  const { announce } = useAnnounce()
  const isFirst = useRef(true)

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false
      return undefined
    }
    const timer = setTimeout(
      () => announce(format(strings.ListItemsShown, shown, total), { polite: true }),
      RESULTS_ANNOUNCE_DELAY
    )
    return () => clearTimeout(timer)
  }, [searchTerm, filters])
}

/**
 * Tells when a list has been fetched again from its refresh button (WCAG 4.1.3): the spinner that
 * shows meanwhile says nothing to a screen reader.
 *
 * @param isRefetching Whether the list is being fetched again
 */
export function useRefreshAnnouncement(isRefetching: boolean): void {
  const { announce } = useAnnounce()
  const wasRefetching = useRef(isRefetching)

  useEffect(() => {
    if (wasRefetching.current && !isRefetching) {
      announce(strings.ListRefreshDone, { polite: true })
    }
    wasRefetching.current = isRefetching
  }, [isRefetching])
}
