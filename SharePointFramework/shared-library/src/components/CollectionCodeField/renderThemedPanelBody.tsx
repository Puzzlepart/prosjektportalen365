import React, { ReactNode } from 'react'
import { Fluent } from '../Fluent'

/**
 * Gives the panel of PnP's `PropertyFieldCollectionData` Fluent v9's theme, once for all its rows:
 * the `onRenderBody` of its `panelProps`. The panel is Fluent v8's and has none of its own.
 */
export function renderThemedPanelBody<TProps>(
  props?: TProps,
  defaultRender?: (props?: TProps) => ReactNode
) {
  return <Fluent transparent>{defaultRender?.(props)}</Fluent>
}
