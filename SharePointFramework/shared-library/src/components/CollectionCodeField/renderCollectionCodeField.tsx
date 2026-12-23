import React from 'react'
import { CollectionCodeField } from './CollectionCodeField'
import { ICollectionCodeField, ICollectionCodeFieldProps } from './types'

/**
 * Renders a `CollectionCodeField`: the `onCustomRender` of a `CustomCollectionFieldType.custom`
 * field, together with `renderThemedPanelBody` on the panel.
 */
export function renderCollectionCodeField(
  field: ICollectionCodeField,
  value: string,
  onUpdate: ICollectionCodeFieldProps['onUpdate']
) {
  return <CollectionCodeField field={field} value={value} onUpdate={onUpdate} />
}
