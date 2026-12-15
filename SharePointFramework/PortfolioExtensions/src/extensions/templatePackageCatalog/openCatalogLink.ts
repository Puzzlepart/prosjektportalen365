/** The query parameter a link to the template options list carries to open the catalog. */
export const OPEN_CATALOG_PARAM = 'openCatalog'

/**
 * Checks whether the page was opened by a link that asks for the catalog
 * (`?openCatalog=1` or `=true`, the key in any case), and takes the parameter out of the address
 * so a reload or a copied link does not open the catalog again.
 *
 * @returns `true` when the address asked for the catalog.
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
    return true
  } catch {
    return false
  }
}
