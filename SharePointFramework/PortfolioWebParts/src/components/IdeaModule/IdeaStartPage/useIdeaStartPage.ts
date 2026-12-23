import { useId } from '@fluentui/react-components'
import * as strings from 'PortfolioWebPartsStrings'
import { format } from 'pp365-shared-library'
import { useIdeaModuleContext } from '../context'
import { getLatestIdeas, IIdeaViewEntry } from '../ideaViews'
import { OPEN_FORM } from '../reducer'
import { useLinkTo } from '../useLinkTo'
import { IIdeaViewLink } from './types'

/**
 * How many ideas, as text: «1 idé», «3 ideer».
 *
 * @param count The number
 */
export function getIdeaCountText(count: number): string {
  return count === 1 ? strings.Idea.IdeaCountOne : format(strings.Idea.IdeaCountOther, count)
}

/**
 * Component logic hook for `IdeaStartPage`: the process's heading and sentence (from its settings,
 * else the module's own), the registration for a user who can add to the list, the views everyone
 * has as cards and the processors' as queues (D34), each with its number of ideas, the user's
 * latest ideas, the settings for a site administrator (D16) and the switch to open in the overview
 * (D15).
 */
export function useIdeaStartPage() {
  const context = useIdeaModuleContext()
  const linkTo = useLinkTo()
  const idPrefix = useId('idea-view')
  const { process, views } = context

  const toViewLink = ({ view, ideas }: IIdeaViewEntry): IIdeaViewLink => ({
    key: view.key,
    title: view.title,
    description: view.description,
    descriptionId: `${idPrefix}-${view.key}`,
    count: ideas.length,
    label: `${view.title} ${getIdeaCountText(ideas.length)}`,
    iconName: view.iconName,
    ...linkTo({ processId: process.id, view: view.key })
  })

  return {
    heading: process.description?.startHeading || strings.Idea.StartPageHeading,
    intro: process.description?.startIntro || strings.Idea.StartPageIntro,
    // For a user who can add to the list: the registration, in the shared form (slice 6).
    register: context.permissions.canAdd ? () => context.dispatch(OPEN_FORM({})) : undefined,
    cards: views.filter(({ view }) => !view.forProcessors).map(toViewLink),
    queues: views.filter(({ view }) => view.forProcessors).map(toViewLink),
    latestIdeas: getLatestIdeas(views.find(({ view }) => view.key === 'mine')?.ideas ?? []),
    // The process's settings, for a site administrator (R1, D16).
    settings: context.props.isSiteAdmin
      ? linkTo({ processId: process.id, view: 'settings' })
      : undefined,
    openInOverview: !!context.choices.openInOverview,
    setOpenInOverview: context.setOpenInOverview
  } as const
}
