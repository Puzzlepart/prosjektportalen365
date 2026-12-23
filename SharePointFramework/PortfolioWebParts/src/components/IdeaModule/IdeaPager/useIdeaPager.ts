import { useAnnounce } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { useState } from 'react'
import { useIdeaModuleContext } from '../context'
import { getInitialOrder } from '../IdeaOverview/useIdeaOverview'
import { isPlainClick } from '../ideaLocation'
import { useLinkTo } from '../useLinkTo'
import { IIdeaPagerLink } from './types'

/**
 * Component logic hook for `IdeaPager` (D109): the ideas before and after the one open, in the order
 * of the overview it was opened from, with its search, filters, sort and grouping. An idea opened
 * otherwise, or one the overview's search leaves out (the menu has them all), has the view's own
 * order around it, the newest first. Either order is the one there was as the first idea was
 * opened: an idea that is recommended or decided leaves its queue but keeps its place here, so the
 * user goes on to the next one. Ideas deleted since are left out. The idea gone to is told to
 * screen readers, as the focus stays on the button (WCAG 4.1.3).
 *
 * @returns what the pager shows, or nothing for an idea with none beside it
 */
export function useIdeaPager() {
  const { idea, view, process, list, overviewOrder } = useIdeaModuleContext()
  const linkTo = useLinkTo()
  const { announce } = useAnnounce()
  const [viewOrder] = useState(() => getInitialOrder(list, view.ideas))

  const titles = new Map(list.listItems.map((item) => [item.Id as number, item.Title as string]))
  const order = (overviewOrder?.includes(idea.item.Id) ? overviewOrder : viewOrder).filter((id) =>
    titles.has(id)
  )
  const index = order.indexOf(idea.item.Id)
  if (index === -1 || order.length < 2) return undefined

  /**
   * The button to the idea at a place in the order.
   *
   * @param target The place
   * @param text What the button does
   */
  const linkAt = (target: number, text: string): IIdeaPagerLink => {
    const ideaId = order[target]
    const isDisabled = ideaId === undefined
    // Without an idea that way, the link is the open idea's own, which Fluent takes away: a link
    // that is disabled, not a button.
    const link = linkTo({
      processId: process.id,
      view: view.view.key,
      ideaId: ideaId ?? idea.item.Id
    })
    return {
      href: link.href,
      onClick: (event) => {
        link.onClick(event)
        if (!isPlainClick(event)) return
        announce(
          format(strings.Idea.IdeaOpenedAnnouncement, titles.get(ideaId), target + 1, order.length),
          { polite: true }
        )
      },
      label: isDisabled ? text : format(strings.NameValueLabel, text, titles.get(ideaId)),
      isDisabled
    }
  }

  return {
    label: format(strings.Idea.PagerLabel, view.view.title),
    positionText: format(strings.Idea.PagerPositionText, index + 1, order.length),
    previous: linkAt(index - 1, strings.Idea.PreviousIdeaText),
    next: linkAt(index + 1, strings.Idea.NextIdeaText)
  } as const
}
