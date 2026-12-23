import { IdeaConfigurationModel } from 'models'
import * as strings from 'PortfolioWebPartsStrings'
import { FluentIconName } from 'pp365-shared-library'
import { choiceValue, getIdeaPhase, getIdeaStage, isFullyScored } from './ideaFlow'
import { IdeaPhase, IdeaViewKey } from './types'

/** What a view needs to know besides the idea: the process's choices and who the user is. */
export interface IIdeaViewContext {
  /**
   * The process, whose choices say what approves and what is under consideration.
   */
  process: Pick<IdeaConfigurationModel, 'registration' | 'processing'>

  /**
   * The user's id on the hub, as the list's person fields hold it.
   */
  userId?: number
}

/**
 * A view of a process's ideas: a card or a queue on the start page, and the menu's heading once
 * opened.
 */
export interface IIdeaView {
  key: IdeaViewKey
  title: string
  description: string
  iconName: FluentIconName

  /**
   * Only processors have the view (D34): the queues.
   */
  forProcessors: boolean

  /**
   * Whether the view holds the idea.
   *
   * @param item The idea's row
   * @param context The process and the user
   */
  includes: (item: Record<string, any>, context: IIdeaViewContext) => boolean
}

/** A view the user has, with the ideas it holds. */
export interface IIdeaViewEntry {
  view: IIdeaView
  ideas: Record<string, any>[]
}

/**
 * The ids a person field holds on a row read with `*`: `AuthorId` and `GtIdeaReporterId` are a
 * number, a field for several persons an array.
 *
 * @param value The field's id value
 */
function idsOf(value: unknown): number[] {
  if (Array.isArray(value)) return value
  if (Array.isArray((value as any)?.results)) return (value as any).results
  return typeof value === 'number' ? [value] : []
}

/**
 * Whether the user registered the idea, reported it or owns it.
 *
 * @param item The idea's row
 * @param userId The user's id on the hub
 */
export function isOwnIdea(item: Record<string, any>, userId?: number): boolean {
  if (!userId) return false
  return [item.AuthorId, item.GtIdeaReporterId, item.GtIdeaOwnerId].some((value) =>
    idsOf(value).includes(userId)
  )
}

/**
 * The views, in the start page's order: «Mine ideer» and «Alle ideer» for everyone, and the four
 * queues for processors. «Til anbefaling» and «Til beslutning» hold the ideas without a choice and
 * those under consideration, until they are approved or rejected (D20). A rejected idea waits for
 * nothing, so «Til vurdering» leaves it out too (D98).
 */
export const IDEA_VIEWS: IIdeaView[] = [
  {
    key: 'mine',
    title: strings.Idea.ViewMineTitle,
    description: strings.Idea.ViewMineDescription,
    iconName: 'Person',
    forProcessors: false,
    includes: (item, { userId }) => isOwnIdea(item, userId)
  },
  {
    key: 'all',
    title: strings.Idea.ViewAllTitle,
    description: strings.Idea.ViewAllDescription,
    iconName: 'Lightbulb',
    forProcessors: false,
    includes: () => true
  },
  {
    key: 'recommend',
    title: strings.Idea.ViewRecommendTitle,
    description: strings.Idea.ViewRecommendDescription,
    iconName: 'ClipboardTask',
    forProcessors: true,
    includes: (item, { process }) =>
      !item.GtIdeaRecommendation ||
      item.GtIdeaRecommendation === choiceValue(process.registration, 'consideration')
  },
  {
    key: 'score',
    title: strings.Idea.ViewScoreTitle,
    description: strings.Idea.ViewScoreDescription,
    iconName: 'DataBarVertical',
    forProcessors: true,
    includes: (item, { process }) =>
      getIdeaStage(item, process) === IdeaPhase.Processing && !isFullyScored(item)
  },
  {
    key: 'decide',
    title: strings.Idea.ViewDecideTitle,
    description: strings.Idea.ViewDecideDescription,
    iconName: 'CheckmarkCircle',
    forProcessors: true,
    includes: (item, { process }) =>
      getIdeaPhase(item, process) === IdeaPhase.Processing &&
      (!item.GtIdeaDecision ||
        item.GtIdeaDecision === choiceValue(process.processing, 'consideration'))
  },
  {
    key: 'projectData',
    title: strings.Idea.ViewProjectDataTitle,
    description: strings.Idea.ViewProjectDataDescription,
    iconName: 'Database',
    forProcessors: true,
    includes: (item, { process }) =>
      getIdeaPhase(item, process) === IdeaPhase.ApprovedForConcept && !item.GtIdeaProjectDataId
  }
]

/**
 * The views the user has: the queues only for a processor.
 *
 * @param isProcessor Whether the user can edit every idea in the process's list (D34)
 */
export function getAvailableViews(isProcessor: boolean): IIdeaView[] {
  return IDEA_VIEWS.filter((view) => isProcessor || !view.forProcessors)
}

/** How many of the user's own ideas the start page shows. */
const LATEST_IDEAS = 5

/**
 * The ideas changed last, the last one first: «Mine siste ideer» on the start page.
 *
 * @param ideas The user's own ideas
 */
export function getLatestIdeas(ideas: Record<string, any>[]): Record<string, any>[] {
  // The dates are SharePoint's own, all in UTC and one format, so their text sorts as they do.
  const changed = (item: Record<string, any>) => String(item.Modified ?? '')
  return [...ideas]
    .sort((a, b) => changed(b).localeCompare(changed(a)) || b.Id - a.Id)
    .slice(0, LATEST_IDEAS)
}

/**
 * Whether a value from the address names a view.
 *
 * @param value The value
 */
export function isIdeaViewKey(value: unknown): value is IdeaViewKey {
  return IDEA_VIEWS.some((view) => view.key === value)
}
