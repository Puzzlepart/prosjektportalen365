import { IdeaConfigurationModel } from 'models'
import * as strings from 'PortfolioWebPartsStrings'
import { IListGroup } from 'pp365-shared-library'
import { getIdeaStage, getPhaseName, IDEA_STAGES } from './ideaFlow'

/** What the overview groups its ideas by. */
export type IdeaGroupBy = 'phase' | 'priority'

/** A group's key, name and place among the groups. */
interface IGroupOf {
  key: string
  name: string
  rank: string
}

/**
 * The priority's group: the label the formula gives, which starts with a space character that
 * SharePoint sorts on («Må ha» first, «Ikke satt» last), shown without it. No priority is «Ikke
 * satt», as the formula says while a criterion is not set (D12).
 *
 * @param item The idea's row
 */
function priorityGroupOf(item: Record<string, any>): IGroupOf {
  const label = typeof item.GtIdeaPriority === 'string' ? item.GtIdeaPriority : ''
  const name = label.trim() || strings.NotSet
  // The formula's «Ikke satt» starts with U+2006, after the four priorities' U+2000 to U+2003.
  return { key: name, name, rank: label.trim() ? label : ' ' }
}

/**
 * The ideas the overview shows, grouped: by phase in the flow's order with the rejected last
 * (D36, D98), or by priority from «Må ha» to «Ikke satt» (D11, D12). The rows keep their order within each group, so a sort by a
 * column sorts within the groups. Without a grouping, the rows as they are and no groups.
 *
 * @param items The ideas, sorted
 * @param groupBy What to group by
 * @param process The ideas' process, whose choices say the phase
 */
export function groupIdeas(
  items: Record<string, any>[],
  groupBy: IdeaGroupBy | undefined,
  process: Pick<IdeaConfigurationModel, 'registration' | 'processing'>
): { items: Record<string, any>[]; groups?: IListGroup[] } {
  if (!groupBy) return { items }
  const groupOf =
    groupBy === 'phase'
      ? (item: Record<string, any>): IGroupOf => {
          const stage = getIdeaStage(item, process)
          return {
            key: `phase${stage}`,
            name: getPhaseName(stage),
            rank: String(IDEA_STAGES.indexOf(stage))
          }
        }
      : priorityGroupOf
  const byGroup = new Map<string, { group: IGroupOf; items: Record<string, any>[] }>()
  for (const item of items) {
    const group = groupOf(item)
    const entry = byGroup.get(group.key) ?? { group, items: [] }
    if (group.rank < entry.group.rank) entry.group = group
    entry.items.push(item)
    byGroup.set(group.key, entry)
  }
  const entries = [...byGroup.values()].sort((a, b) =>
    a.group.rank < b.group.rank ? -1 : a.group.rank > b.group.rank ? 1 : 0
  )
  let startIndex = 0
  const groups = entries.map<IListGroup>(({ group, items: groupItems }) => {
    const listGroup = {
      key: group.key,
      name: group.name,
      startIndex,
      count: groupItems.length
    }
    startIndex += groupItems.length
    return listGroup
  })
  return { items: entries.flatMap((entry) => entry.items), groups }
}
