/**
 * Moves Fluent v8's default layer host to just after the surface `element` is in, when the host
 * comes before it in the page. PnP's `ModernTaxonomyPicker` opens its term panel and its
 * suggestions in that host. SharePoint has made the host before a panel of ours opens, and the
 * host and the v9 drawer's portal have the same `z-index`, so the one later in the page is in
 * front: the term panel opened behind «Rediger prosjektinformasjon». PnP takes no layer props.
 *
 * @param element An element of the picker, in the surface its layers must be in front of
 */
export function raiseLayerHost(element: HTMLElement): void {
  const { body } = element.ownerDocument
  const host = element.ownerDocument.getElementById('fluent-default-layer-host')
  if (!host || host.parentElement !== body) return
  let surface: HTMLElement | null = element
  while (surface && surface.parentElement !== body) surface = surface.parentElement
  if (!surface || surface === host) return
  if (host.compareDocumentPosition(surface) & Node.DOCUMENT_POSITION_FOLLOWING) surface.after(host)
}
