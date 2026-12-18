import { AriaLiveAnnouncer } from '@fluentui/react-components'
import { act, render, waitFor } from '@testing-library/react'
import { announced } from 'pp365-jest-config/lib/announce'
import * as React from 'react'
import strings from 'SharedLibraryStrings'
import { format } from './format'
import {
  RESULTS_ANNOUNCE_DELAY,
  useRefreshAnnouncement,
  useResultsAnnouncement
} from './useListAnnouncements'

/**
 * What a list tells screen readers that they cannot see (WCAG 4.1.3): how many items a search or
 * a filter leaves, once the typing stops, and that the list has been fetched again. The lists that
 * tell it (the dynamic list) are tested with them.
 */
interface IResultsProps {
  shown: number
  total: number
  searchTerm: string
  filters?: unknown
}

/** A list's count, as the list renders it after its search and filters. */
const Results: React.FC<IResultsProps> = (props) => {
  useResultsAnnouncement(props.shown, props.total, props.searchTerm, props.filters)
  return null
}

/** A list fetched again from its refresh button. */
const Refresh: React.FC<{ isRefetching: boolean }> = ({ isRefetching }) => {
  useRefreshAnnouncement(isRefetching)
  return null
}

/** Every message the announcer has said, in order, where `announced` gives the newest. */
function everythingAnnounced(): string[] {
  return Array.from(document.body.querySelectorAll<HTMLElement>('[aria-live] span')).map(
    (span) => span.innerText || span.textContent
  )
}

/** Lets the announcement's delay pass. */
const afterTheDelay = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, RESULTS_ANNOUNCE_DELAY + 150)))

describe('useResultsAnnouncement', () => {
  it('tells how many items a search leaves once the typing stops, not as the list first shows', async () => {
    const { rerender } = render(
      <AriaLiveAnnouncer>
        <Results shown={5} total={5} searchTerm='' />
      </AriaLiveAnnouncer>
    )
    await afterTheDelay()
    expect(everythingAnnounced()).toEqual([])
    rerender(
      <AriaLiveAnnouncer>
        <Results shown={2} total={5} searchTerm='a' />
      </AriaLiveAnnouncer>
    )
    rerender(
      <AriaLiveAnnouncer>
        <Results shown={1} total={5} searchTerm='ab' />
      </AriaLiveAnnouncer>
    )
    await waitFor(() => expect(announced()).toContain(format(strings.ListItemsShown, 1, 5)), {
      timeout: 10_000
    })
    // The count after the first letter was never said.
    expect(everythingAnnounced()).not.toContain(format(strings.ListItemsShown, 2, 5))
  })

  it('tells the count when the filters change, also when it stays as it was', async () => {
    const { rerender } = render(
      <AriaLiveAnnouncer>
        <Results shown={3} total={5} searchTerm='' filters={{ GtStatus: ['Pågår'] }} />
      </AriaLiveAnnouncer>
    )
    rerender(
      <AriaLiveAnnouncer>
        <Results shown={3} total={5} searchTerm='' filters={{ GtStatus: ['Pågår', 'Ferdig'] }} />
      </AriaLiveAnnouncer>
    )
    await waitFor(() => expect(announced()).toContain(format(strings.ListItemsShown, 3, 5)), {
      timeout: 10_000
    })
  })
})

describe('useRefreshAnnouncement', () => {
  it('tells when the list has been fetched again, and not before', async () => {
    const { rerender } = render(
      <AriaLiveAnnouncer>
        <Refresh isRefetching={false} />
      </AriaLiveAnnouncer>
    )
    rerender(
      <AriaLiveAnnouncer>
        <Refresh isRefetching={true} />
      </AriaLiveAnnouncer>
    )
    await afterTheDelay()
    expect(everythingAnnounced()).toEqual([])
    rerender(
      <AriaLiveAnnouncer>
        <Refresh isRefetching={false} />
      </AriaLiveAnnouncer>
    )
    await waitFor(() => expect(announced()).toContain(strings.ListRefreshDone))
  })
})
