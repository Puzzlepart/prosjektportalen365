/** The query parameter a link to the template options list carries to open the catalog. */
export const OPEN_CATALOG_PARAM = 'openCatalog'

/**
 * Whether the page was loaded again (a reload, or the browser's back button) with the parameter in
 * its address. SharePoint puts it back there when the list is sorted or filtered, long after the
 * catalog was opened and closed.
 */
function isLoadedAgain(): boolean {
  const [load] = (performance.getEntriesByType?.('navigation') ??
    []) as PerformanceNavigationTiming[]
  return (
    (load?.type === 'reload' || load?.type === 'back_forward') &&
    new RegExp(`[?&]${OPEN_CATALOG_PARAM}=`, 'i').test(load.name)
  )
}

/**
 * Checks whether the page was opened by a link that asks for the catalog
 * (`?openCatalog=1` or `=true`, the key in any case), and takes the parameter out of the address
 * so a copied link does not open the catalog.
 *
 * @returns `true` when a link asked for the catalog, `false` when the page was only loaded again.
 */
export function takeOpenCatalogRequest(): boolean {
  try {
    const url = new URL(window.location.href)
    let requested = false
    Array.from(url.searchParams.keys())
      .filter((key) => key.toLowerCase() === OPEN_CATALOG_PARAM.toLowerCase())
      .forEach((key) => {
        const value = (url.searchParams.get(key) ?? '').toLowerCase()
        requested = requested || value === '1' || value === 'true'
        url.searchParams.delete(key)
      })
    if (!requested) return false
    window.history.replaceState(window.history.state, '', url.toString())
    return !isLoadedAgain()
  } catch {
    return false
  }
}
