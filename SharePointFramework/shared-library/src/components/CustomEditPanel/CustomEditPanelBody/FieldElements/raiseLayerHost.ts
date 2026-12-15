import { HTMLAttributes, SyntheticEvent } from 'react'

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

/** Raises the layer host for the element the event is handled on. */
function raiseForCurrentTarget(event: SyntheticEvent<HTMLElement>): void {
  raiseLayerHost(event.currentTarget)
}

/**
 * Props for the element a v8 picker is in, which raise the layer host before the picker opens
 * anything: as something in it takes the focus, and as it is pressed. The press is for Safari,
 * which gives a button no focus when it is clicked, so a click on the picker's «Tag» button moved
 * no host there and the term panel still opened behind the drawer.
 */
export const raiseLayerHostProps: Pick<
  HTMLAttributes<HTMLElement>,
  'onFocusCapture' | 'onPointerDownCapture'
> = {
  onFocusCapture: raiseForCurrentTarget,
  onPointerDownCapture: raiseForCurrentTarget
}
