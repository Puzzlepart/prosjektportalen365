import { IProgramHub } from 'data/types'
import { IListGroup } from 'pp365-shared-library'

/**
 * Groups with fewer projects than this start expanded.
 */
export const AUTO_EXPAND_BELOW = 10

/** Hub labels and initial group-expansion settings for project rows. */
export interface IProjectRowsOptions {
  /**
   * Whether the projects come from more than one hub, before the search: the groups stay while a
   * search finds projects in one hub only.
   */
  isGrouped: boolean

  /**
   * A search is active, which opens every group.
   */
  isSearching?: boolean

  /**
   * The program's hubs, which name the groups.
   */
  programHubs?: IProgramHub[]

  /**
   * Start every group expanded, whatever its size.
   */
  defaultGroupsExpanded?: boolean
}

/**
 * The rows to show and, when the projects come from more than one hub, their groups.
 */
export interface IProjectRows {
  rows: Record<string, any>[]
  groups?: IListGroup[]
}

/**
 * Names a hub's group: by the program's own name for the hub, else as the row knows it.
 */
function hubName(project: Record<string, any>, programHubs: IProgramHub[] = []) {
  const hub = programHubs.find((h) => h.hubSiteId === project.HubSiteId)
  return (
    hub?.title || hub?.url || project.HubSiteTitle || project.HubSiteUrl || project.HubSiteId || ''
  )
}

/**
 * The projects whose title contains the search term, ignoring case.
 */
export function findProjects(projects: Record<string, any>[], searchTerm = '') {
  const term = searchTerm.toLowerCase()
  return projects.filter((project) => (project.Title ?? '').toLowerCase().includes(term))
}

/**
 * Whether the projects come from more than one hub, which gives the list a group per hub.
 */
export function hasSeveralHubs(projects: Record<string, any>[]) {
  return new Set(projects.map((project) => project.HubSiteId).filter(Boolean)).size > 1
}

/**
 * Gathers sorted project rows per hub, the hubs by name, when the list spans several. The rows
 * keep their order within each. Groups expand during search, when requested, or below
 * `AUTO_EXPAND_BELOW`.
 */
export function createProjectRows(
  sorted: Record<string, any>[],
  { isGrouped, isSearching, programHubs, defaultGroupsExpanded }: IProjectRowsOptions
): IProjectRows {
  if (!isGrouped) return { rows: sorted }

  const byHub = new Map<string, Record<string, any>[]>()
  sorted.forEach((project) => {
    const key = project.HubSiteId ?? ''
    byHub.set(key, [...(byHub.get(key) ?? []), project])
  })
  const hubs = Array.from(byHub.entries())
    .map(([key, rows]) => ({ key, name: hubName(rows[0], programHubs), rows }))
    .sort((a, b) => a.name.localeCompare(b.name, 'nb'))

  let startIndex = 0
  const groups = hubs.map<IListGroup>(({ key, name, rows }) => {
    const group = {
      key,
      name,
      startIndex,
      count: rows.length,
      isCollapsed: !defaultGroupsExpanded && !isSearching && rows.length >= AUTO_EXPAND_BELOW
    }
    startIndex += rows.length
    return group
  })
  return { rows: hubs.flatMap(({ rows }) => rows), groups }
}
