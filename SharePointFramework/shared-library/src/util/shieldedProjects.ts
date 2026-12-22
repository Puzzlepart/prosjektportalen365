/** A site ID compared without braces and case, which search and the page context write differently. */
export function normalizeSiteId(id: unknown): string {
  return `${id ?? ''}`.replace(/[{}]/g, '').toLowerCase()
}

/**
 * Whether search found a project's item on the project's own site, where a shielded project has
 * it, and not in the hub's list of projects.
 *
 * @param project The project's search result, with `SiteId`: the site the item is on
 * @param siteIdProperty The managed property with the project's site ID
 */
export function isOnProjectSite(
  project: Record<string, any>,
  siteIdProperty = 'GtSiteIdOWSTEXT'
): boolean {
  const siteId = normalizeSiteId(project[siteIdProperty])
  return !!siteId && normalizeSiteId(project.SiteId) === siteId
}

/**
 * The projects search found, each shielded one only as its own site has it. A project shielded
 * after its setup can still have its entry in the hub's list, which is no longer updated, and
 * search then finds the project twice.
 *
 * @param projects Search results for projects, with `SiteId`: the site each item is on
 * @param siteIdProperty The managed property with the project's site ID
 */
export function withoutOutdatedHubEntries<T extends Record<string, any>>(
  projects: T[],
  siteIdProperty = 'GtSiteIdOWSTEXT'
): T[] {
  const shieldedSiteIds = new Set(
    projects
      .filter((project) => isOnProjectSite(project, siteIdProperty))
      .map((project) => normalizeSiteId(project[siteIdProperty]))
  )
  return projects.filter(
    (project) =>
      isOnProjectSite(project, siteIdProperty) ||
      !shieldedSiteIds.has(normalizeSiteId(project[siteIdProperty]))
  )
}
